import Application from '../models/Application.js';
import { successResponse, errorResponse, paginatedResponse } from '../utils/response.js';
import { sendApplicationNotification, sendFullApplicationNotification } from '../services/emailService.js';
import { uploadApplicationDocument } from '../middlewares/upload.js';
import { encrypt, decrypt } from '../utils/crypto.js';

// @desc    Submit a program application
// @route   POST /api/applications
// @access  Public
export const submitApplication = async (req, res) => {
  try {
    const { name, email, phone, city, message, programId, programTitle } = req.body;

    // Validate required fields
    if (!name || !email) {
      return errorResponse(res, 'Please provide your name and email', 400);
    }

    // Create application
    const application = await Application.create({
      name,
      email,
      phone: phone || '',
      city: city || '',
      message: message || '',
      programId: programId || '',
      programTitle: programTitle || '',
      source: 'website',
      ipAddress: req.ip || req.connection?.remoteAddress,
      userAgent: req.headers['user-agent']
    });

    // Email the admin team in the background; a mail failure must not fail the submission
    sendApplicationNotification(application)
      .catch((err) => console.error('Application notification email error:', err.message));

    // Return success (without sensitive metadata)
    return successResponse(
      res,
      {
        id: application._id,
        name: application.name,
        email: application.email,
        programTitle: application.programTitle,
        createdAt: application.createdAt
      },
      'Your application has been submitted successfully. Our team will contact you soon.',
      201
    );
  } catch (error) {
    console.error('Submit application error:', error);
    return errorResponse(res, 'Server error during application submission', 500);
  }
};

// ---------- Full student application form ----------

const str = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const DOC_LABELS = { hsDiploma: 'High School Diploma', nursingLicence: 'Nursing Licence', photo: 'Passport Photo' };

// @desc    Submit the full student application form (multipart/form-data)
// @route   POST /api/applications/full
// @access  Public
export const submitFullApplication = async (req, res) => {
  try {
    const b = req.body || {};
    const d = {
      employerDirected: str(b.employerDirected, 10),
      salutation: str(b.salutation, 10),
      firstName: str(b.firstName, 60),
      lastName: str(b.lastName, 60),
      homePhone: str(b.homePhone, 20),
      mobilePhone: str(b.mobilePhone, 20),
      gender: str(b.gender, 20),
      dateOfBirth: str(b.dateOfBirth, 10),
      hasNursingLicence: str(b.hasNursingLicence, 10),
      nursingLicenceNumber: str(b.nursingLicenceNumber, 60),
      nursingLicenceProvince: str(b.nursingLicenceProvince, 60),
      country: str(b.country, 80),
      address1: str(b.address1, 200),
      address2: str(b.address2, 200),
      city: str(b.city, 120),
      province: str(b.province, 60),
      postalCode: str(b.postalCode, 12),
      startYear: str(b.startYear, 4),
      startMonth: str(b.startMonth, 12),
      highSchoolGradDate: str(b.highSchoolGradDate, 10),
      educationLevel: str(b.educationLevel, 30),
      consent: b.consent === 'true' || b.consent === true
    };
    const email = str(b.email, 120).toLowerCase();
    const sin = str(b.sin, 20).replace(/[\s-]/g, '');
    const programId = str(b.programId, 100);
    const programTitle = str(b.programTitle, 200);

    // Required fields (mirrors the client-side validation)
    const errors = [];
    if (!d.firstName) errors.push('First name is required');
    if (!d.lastName) errors.push('Last name is required');
    if (!isEmail(email)) errors.push('A valid email is required');
    if (!d.homePhone) errors.push('Home phone is required');
    if (!d.mobilePhone) errors.push('Mobile phone is required');
    if (!d.gender) errors.push('Gender is required');
    if (!isDate(d.dateOfBirth)) errors.push('Date of birth is required');
    if (!/^\d{9}$/.test(sin)) errors.push('SIN must be 9 digits');
    if (!d.country) errors.push('Country is required');
    if (!programTitle) errors.push('Program of interest is required');
    if (!d.educationLevel) errors.push('Highest level of completed education is required');
    if (d.highSchoolGradDate && !isDate(d.highSchoolGradDate)) errors.push('High school graduation date is invalid');
    if (!d.consent) errors.push('Please accept the consent statement');
    if (errors.length) return errorResponse(res, errors.join('. '), 400);

    // Upload any attached documents to Cloudinary
    const files = Object.values(req.files || {}).flat();
    const documents = [];
    for (const file of files) {
      const result = await uploadApplicationDocument(file);
      documents.push({
        docType: file.fieldname,
        originalName: file.originalname,
        url: result.secure_url,
        publicId: result.public_id,
        resourceType: result.resource_type,
        size: file.size
      });
    }

    const location = [d.city, d.province, d.country].filter(Boolean).join(', ');

    const application = await Application.create({
      type: 'full',
      name: `${d.firstName} ${d.lastName}`.trim(),
      email,
      phone: d.mobilePhone || d.homePhone,
      city: location,
      programId,
      programTitle,
      details: { ...d, sinEncrypted: encrypt(sin), sinLast3: sin.slice(-3) },
      documents,
      source: 'website',
      ipAddress: req.ip || req.connection?.remoteAddress,
      userAgent: req.headers['user-agent']
    });

    sendFullApplicationNotification(application, DOC_LABELS)
      .catch((err) => console.error('Full application notification email error:', err.message));

    return successResponse(
      res,
      { id: application._id, name: application.name, programTitle, createdAt: application.createdAt },
      'Your application has been submitted successfully. Our admissions team will contact you soon.',
      201
    );
  } catch (error) {
    console.error('Submit full application error:', error);
    return errorResponse(res, 'Server error during application submission. Please try again.', 500);
  }
};

// @desc    Reveal an applicant's SIN (admin)
// @route   GET /api/applications/:id/sin
// @access  Private (super_admin)
export const revealSin = async (req, res) => {
  try {
    const application = await Application.findById(req.params.id).select('+details.sinEncrypted');
    if (!application?.details?.sinEncrypted) {
      return errorResponse(res, 'SIN not found for this application', 404);
    }
    return successResponse(res, { sin: decrypt(application.details.sinEncrypted) }, 'SIN retrieved');
  } catch (error) {
    console.error('Reveal SIN error:', error);
    return errorResponse(res, 'Server error', 500);
  }
};

// @desc    Get all applications (admin)
// @route   GET /api/applications
// @access  Private
export const getApplications = async (req, res) => {
  try {
    const { page = 1, limit = 20, status, search, startDate, endDate, type } = req.query;

    const query = {};

    // Filter by application type (inquiry | full); legacy docs have no type
    if (type === 'full') query.type = 'full';
    if (type === 'inquiry') query.type = { $ne: 'full' };

    // Filter by status
    if (status) {
      query.status = status;
    }

    // Filter by date range
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    // Search in name, email, phone, program title
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { programTitle: { $regex: search, $options: 'i' } }
      ];
    }

    const total = await Application.countDocuments(query);
    const applications = await Application.find(query)
      .populate('respondedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    return paginatedResponse(
      res,
      applications,
      parseInt(page),
      parseInt(limit),
      total,
      'Applications retrieved successfully'
    );
  } catch (error) {
    console.error('Get applications error:', error);
    return errorResponse(res, 'Server error', 500);
  }
};

// @desc    Get single application
// @route   GET /api/applications/:id
// @access  Private
export const getApplication = async (req, res) => {
  try {
    const application = await Application.findById(req.params.id)
      .populate('respondedBy', 'name email')
      .populate('notes.addedBy', 'name email');

    if (!application) {
      return errorResponse(res, 'Application not found', 404);
    }

    // Mark as read if new
    if (application.status === 'new') {
      application.status = 'read';
      await application.save();
    }

    return successResponse(res, application, 'Application retrieved successfully');
  } catch (error) {
    console.error('Get application error:', error);
    return errorResponse(res, 'Server error', 500);
  }
};

// @desc    Update application status
// @route   PUT /api/applications/:id/status
// @access  Private
export const updateStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['new', 'read', 'responded', 'closed'];

    if (!status || !validStatuses.includes(status)) {
      return errorResponse(res, 'Invalid status', 400);
    }

    const application = await Application.findById(req.params.id);

    if (!application) {
      return errorResponse(res, 'Application not found', 404);
    }

    application.status = status;

    if (status === 'responded') {
      application.respondedBy = req.admin._id;
      application.respondedAt = new Date();
    }

    await application.save();

    return successResponse(res, application, 'Status updated successfully');
  } catch (error) {
    console.error('Update application status error:', error);
    return errorResponse(res, 'Server error', 500);
  }
};

// @desc    Add note to application
// @route   POST /api/applications/:id/notes
// @access  Private
export const addNote = async (req, res) => {
  try {
    const { note } = req.body;

    if (!note || note.trim() === '') {
      return errorResponse(res, 'Note cannot be empty', 400);
    }

    const application = await Application.findById(req.params.id);

    if (!application) {
      return errorResponse(res, 'Application not found', 404);
    }

    application.notes.push({
      note: note.trim(),
      addedBy: req.admin._id,
      addedAt: new Date()
    });

    await application.save();

    return successResponse(res, application.notes, 'Note added successfully', 201);
  } catch (error) {
    console.error('Add application note error:', error);
    return errorResponse(res, 'Server error', 500);
  }
};

// @desc    Delete application
// @route   DELETE /api/applications/:id
// @access  Private (super_admin)
export const deleteApplication = async (req, res) => {
  try {
    const application = await Application.findByIdAndDelete(req.params.id);

    if (!application) {
      return errorResponse(res, 'Application not found', 404);
    }

    return successResponse(res, null, 'Application deleted successfully');
  } catch (error) {
    console.error('Delete application error:', error);
    return errorResponse(res, 'Server error', 500);
  }
};

// @desc    Get application statistics
// @route   GET /api/applications/stats
// @access  Private
export const getStats = async (req, res) => {
  try {
    const totalCounts = await Application.countDocuments();
    const newCounts = await Application.countDocuments({ status: 'new' });
    const readCounts = await Application.countDocuments({ status: 'read' });
    const respondedCounts = await Application.countDocuments({ status: 'responded' });
    const closedCounts = await Application.countDocuments({ status: 'closed' });

    // Counts by program
    const byProgram = await Application.aggregate([
      { $match: { programTitle: { $ne: '' } } },
      {
        $group: {
          _id: '$programTitle',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Recent applications (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recent = await Application.countDocuments({
      createdAt: { $gte: sevenDaysAgo }
    });

    return successResponse(
      res,
      {
        total: totalCounts,
        byStatus: {
          new: newCounts,
          read: readCounts,
          responded: respondedCounts,
          closed: closedCounts
        },
        byProgram: byProgram.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {}),
        recent
      },
      'Statistics retrieved successfully'
    );
  } catch (error) {
    console.error('Get application stats error:', error);
    return errorResponse(res, 'Server error', 500);
  }
};

// @desc    Bulk update status
// @route   POST /api/applications/bulk-status
// @access  Private
export const bulkUpdateStatus = async (req, res) => {
  try {
    const { ids, status } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return errorResponse(res, 'Please provide an array of application IDs', 400);
    }

    const validStatuses = ['new', 'read', 'responded', 'closed'];
    if (!validStatuses.includes(status)) {
      return errorResponse(res, 'Invalid status', 400);
    }

    const result = await Application.updateMany(
      { _id: { $in: ids } },
      { status }
    );

    return successResponse(res, { modifiedCount: result.modifiedCount }, 'Status updated successfully');
  } catch (error) {
    console.error('Bulk update application status error:', error);
    return errorResponse(res, 'Server error', 500);
  }
};

export default {
  submitApplication,
  submitFullApplication,
  revealSin,
  getApplications,
  getApplication,
  updateStatus,
  addNote,
  deleteApplication,
  getStats,
  bulkUpdateStatus
};