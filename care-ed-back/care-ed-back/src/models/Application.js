import mongoose from 'mongoose';

const applicationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    trim: true,
    lowercase: true,
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'Please provide a valid email'
    ]
  },
  phone: {
    type: String,
    trim: true,
    maxlength: [20, 'Phone cannot exceed 20 characters'],
    default: ''
  },
  city: {
    type: String,
    trim: true,
    maxlength: [120, 'City cannot exceed 120 characters'],
    default: ''
  },
  message: {
    type: String,
    trim: true,
    maxlength: [5000, 'Message cannot exceed 5000 characters'],
    default: ''
  },
  programId: {
    type: String,
    trim: true,
    default: ''
  },
  programTitle: {
    type: String,
    trim: true,
    maxlength: [200, 'Program title cannot exceed 200 characters'],
    default: ''
  },
  // 'inquiry' = short "Apply Now" modal on a program page
  // 'full'    = full student application form (/apply-now)
  type: {
    type: String,
    enum: ['inquiry', 'full'],
    default: 'inquiry'
  },
  // Full application form fields (only populated when type === 'full')
  details: {
    employerDirected: String,
    salutation: String,
    firstName: String,
    lastName: String,
    homePhone: String,
    mobilePhone: String,
    gender: String,
    dateOfBirth: String, // YYYY-MM-DD
    // SIN is stored AES-256-GCM encrypted and only ever shown masked
    sinEncrypted: { type: String, select: false },
    sinLast3: String,
    hasNursingLicence: String,
    nursingLicenceNumber: String,
    nursingLicenceProvince: String,
    country: String,
    address1: String,
    address2: String,
    city: String,
    province: String,
    postalCode: String,
    startYear: String,
    startMonth: String,
    highSchoolGradDate: String, // YYYY-MM-DD
    educationLevel: String,
    consent: Boolean
  },
  documents: [{
    docType: String, // hsDiploma | nursingLicence | photo
    originalName: String,
    url: String,
    publicId: String,
    resourceType: String,
    size: Number
  }],
  status: {
    type: String,
    enum: ['new', 'read', 'responded', 'closed'],
    default: 'new'
  },
  source: {
    type: String,
    enum: ['website', 'phone', 'email', 'social', 'other'],
    default: 'website'
  },
  ipAddress: {
    type: String
  },
  userAgent: {
    type: String
  },
  notes: [{
    note: String,
    addedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin'
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  }],
  respondedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin'
  },
  respondedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Indexes for efficient admin queries
applicationSchema.index({ status: 1, createdAt: -1 });
applicationSchema.index({ email: 1 });
applicationSchema.index({ programTitle: 1 });

// Static method to get counts by status
applicationSchema.statics.getCountsByStatus = async function() {
  return await this.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 }
      }
    }
  ]);
};

const Application = mongoose.model('Application', applicationSchema);

export default Application;