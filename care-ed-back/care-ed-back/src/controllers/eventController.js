import Event from '../models/Event.js';
import EventRegistration from '../models/EventRegistration.js';
import { successResponse, errorResponse, createdResponse, notFoundResponse } from '../utils/response.js';
import { buildIcs } from '../utils/eventCalendar.js';
import {
  sendRegistrationConfirmation, sendRegistrationNotification, sendEventTestEmail
} from '../services/eventEmailService.js';
import { isValidObjectId } from '../middlewares/validate.js';

const EDITABLE_FIELDS = [
  'title', 'slug', 'summary', 'description', 'topicsHeading', 'topics', 'highlight', 'audience',
  'startAt', 'endAt', 'primaryTimeZone', 'displayTimeZones', 'locationLabel', 'meetingLink',
  'poster', 'partners', 'contactEmail', 'contactPhone', 'footerNote', 'disclaimer',
  'status', 'featuredOnHome', 'registrationOpen', 'registerButtonText', 'closedButtonText',
  'closedButtonLink', 'notifyRecipients', 'reminderHours', 'displaySnapshot'
];

const pickEditable = (body) => {
  const data = {};
  for (const key of EDITABLE_FIELDS) {
    if (body[key] !== undefined) data[key] = body[key];
  }
  if (Array.isArray(data.topics)) data.topics = data.topics.map((t) => String(t).trim()).filter(Boolean);
  if (Array.isArray(data.notifyRecipients)) {
    data.notifyRecipients = data.notifyRecipients.map((e) => String(e).trim().toLowerCase()).filter(Boolean);
  }
  if (Array.isArray(data.reminderHours)) {
    data.reminderHours = [...new Set(data.reminderHours.map(Number).filter((h) => h > 0 && h <= 24 * 14))]
      .sort((a, b) => b - a);
  }
  return data;
};

const handleSaveError = (res, error, action) => {
  if (error.code === 11000) return errorResponse(res, 'Another event already uses this URL slug', 409);
  if (error.name === 'ValidationError') {
    return errorResponse(res, 'Validation failed', 400,
      Object.values(error.errors).map((e) => ({ field: e.path, message: e.message })));
  }
  console.error(`${action} event error:`, error);
  return errorResponse(res, `Failed to ${action} event`, 500);
};

// ================= PUBLIC ================= //

// @desc  Event to feature on the homepage (soonest upcoming, else most recent past)
// @route GET /api/events/featured
export const getFeaturedEvent = async (req, res) => {
  try {
    const base = { status: 'published', featuredOnHome: true };
    const event = await Event.findOne({ ...base, endAt: { $gt: new Date() } }).sort({ startAt: 1 })
      || await Event.findOne(base).sort({ startAt: -1 });
    return successResponse(res, event ? event.toPublicJSON() : null);
  } catch (error) {
    console.error('Get featured event error:', error);
    return errorResponse(res, 'Failed to load featured event', 500);
  }
};

// @desc  Published event by slug
// @route GET /api/events/slug/:slug
export const getEventBySlug = async (req, res) => {
  try {
    const filter = { slug: req.params.slug };
    if (!req.admin) filter.status = 'published';
    const event = await Event.findOne(filter);
    if (!event) return notFoundResponse(res, 'Event not found');
    return successResponse(res, event.toPublicJSON());
  } catch (error) {
    console.error('Get event error:', error);
    return errorResponse(res, 'Failed to load event', 500);
  }
};

// @desc  Public .ics file (without the private Teams link)
// @route GET /api/events/slug/:slug/calendar.ics
export const getEventCalendar = async (req, res) => {
  try {
    const event = await Event.findOne({ slug: req.params.slug, status: 'published' });
    if (!event) return notFoundResponse(res, 'Event not found');
    res.set('Content-Type', 'text/calendar; charset=utf-8');
    res.set('Content-Disposition', `attachment; filename="${event.slug}.ics"`);
    return res.send(buildIcs(event, { includeLink: false }));
  } catch (error) {
    console.error('Event calendar error:', error);
    return errorResponse(res, 'Failed to build calendar file', 500);
  }
};

// @desc  Register for an event
// @route POST /api/events/slug/:slug/register
export const registerForEvent = async (req, res) => {
  try {
    // Honeypot: real visitors never fill this hidden field
    if (req.body.website) return successResponse(res, null, 'Registration received');

    const event = await Event.findOne({ slug: req.params.slug, status: 'published' });
    if (!event) return notFoundResponse(res, 'Event not found');
    if (!event.isRegistrationOpen) return errorResponse(res, 'Registration for this event is closed', 400);

    const { name, email, phone, province, currentStatus, interests, questions } = req.body;
    const existing = await EventRegistration.findOne({ event: event._id, email });

    if (existing && existing.status === 'registered') {
      // Already registered: resend their details instead of creating a duplicate
      sendRegistrationConfirmation(event, existing)
        .catch((err) => console.error('Event confirmation resend error:', err.message));
      return successResponse(res, { alreadyRegistered: true },
        'You are already registered. We have re-sent your confirmation email.');
    }

    const fields = {
      name, email, phone, province, currentStatus,
      interests: Array.isArray(interests) ? interests : [],
      questions, consent: true, status: 'registered',
      ipAddress: req.headers['x-forwarded-for']?.split(',')[0]?.trim() || req.ip
    };

    const registration = existing
      ? Object.assign(existing, fields, { remindersSent: [] })
      : new EventRegistration({ event: event._id, ...fields });
    await registration.save();

    // Emails never block or fail the registration itself
    sendRegistrationNotification(event, registration)
      .catch((err) => console.error('Event registration notification error:', err.message));
    sendRegistrationConfirmation(event, registration)
      .then((result) => {
        if (!result?.skipped) {
          return EventRegistration.updateOne({ _id: registration._id }, { confirmationSentAt: new Date() });
        }
      })
      .catch((err) => console.error('Event confirmation email error:', err.message));

    return createdResponse(res, { alreadyRegistered: false },
      'You are registered! Check your email for the session details and joining link.');
  } catch (error) {
    if (error.code === 11000) {
      return successResponse(res, { alreadyRegistered: true }, 'You are already registered for this event.');
    }
    console.error('Event registration error:', error);
    return errorResponse(res, 'Registration failed. Please try again.', 500);
  }
};

// ================= ADMIN ================= //

// @route GET /api/events
export const listEvents = async (req, res) => {
  try {
    const events = await Event.find().sort({ startAt: -1 });
    const counts = await EventRegistration.aggregate([
      { $match: { status: 'registered' } },
      { $group: { _id: '$event', count: { $sum: 1 } } }
    ]);
    const countMap = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));
    const data = events.map((e) => ({ ...e.toJSON(), registrationCount: countMap[String(e._id)] || 0 }));
    return successResponse(res, data);
  } catch (error) {
    console.error('List events error:', error);
    return errorResponse(res, 'Failed to load events', 500);
  }
};

// @route GET /api/events/:id
export const getEvent = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) return notFoundResponse(res, 'Event not found');
    const event = await Event.findById(req.params.id);
    if (!event) return notFoundResponse(res, 'Event not found');
    return successResponse(res, event);
  } catch (error) {
    console.error('Get event error:', error);
    return errorResponse(res, 'Failed to load event', 500);
  }
};

// @route POST /api/events
export const createEvent = async (req, res) => {
  try {
    const event = await Event.create({
      ...pickEditable(req.body),
      createdBy: req.admin._id,
      updatedBy: req.admin._id
    });
    return createdResponse(res, event, 'Event created');
  } catch (error) {
    return handleSaveError(res, error, 'create');
  }
};

// @route PUT /api/events/:id
export const updateEvent = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) return notFoundResponse(res, 'Event not found');
    const event = await Event.findById(req.params.id);
    if (!event) return notFoundResponse(res, 'Event not found');

    const updates = pickEditable(req.body);
    // If the start time moves, previously-sent reminders no longer apply
    const startChanged = updates.startAt && new Date(updates.startAt).getTime() !== event.startAt.getTime();

    Object.assign(event, updates, { updatedBy: req.admin._id });
    await event.save();

    if (startChanged) {
      await EventRegistration.updateMany({ event: event._id }, { $set: { remindersSent: [] } });
    }
    return successResponse(res, event, 'Event saved');
  } catch (error) {
    return handleSaveError(res, error, 'update');
  }
};

// @route DELETE /api/events/:id
export const deleteEvent = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) return notFoundResponse(res, 'Event not found');
    const event = await Event.findByIdAndDelete(req.params.id);
    if (!event) return notFoundResponse(res, 'Event not found');
    await EventRegistration.deleteMany({ event: event._id });
    return successResponse(res, null, 'Event and its registrations deleted');
  } catch (error) {
    console.error('Delete event error:', error);
    return errorResponse(res, 'Failed to delete event', 500);
  }
};

// @route GET /api/events/:id/registrations
export const getRegistrations = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) return notFoundResponse(res, 'Event not found');
    const registrations = await EventRegistration.find({ event: req.params.id }).sort({ createdAt: -1 });
    return successResponse(res, registrations);
  } catch (error) {
    console.error('Get registrations error:', error);
    return errorResponse(res, 'Failed to load registrations', 500);
  }
};

// @route PUT /api/events/registrations/:regId/status
export const updateRegistrationStatus = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.regId)) return notFoundResponse(res, 'Registration not found');
    const registration = await EventRegistration.findByIdAndUpdate(
      req.params.regId, { status: req.body.status }, { new: true, runValidators: true }
    );
    if (!registration) return notFoundResponse(res, 'Registration not found');
    return successResponse(res, registration, 'Registration updated');
  } catch (error) {
    console.error('Update registration error:', error);
    return errorResponse(res, 'Failed to update registration', 500);
  }
};

// @route DELETE /api/events/registrations/:regId
export const deleteRegistration = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.regId)) return notFoundResponse(res, 'Registration not found');
    const registration = await EventRegistration.findByIdAndDelete(req.params.regId);
    if (!registration) return notFoundResponse(res, 'Registration not found');
    return successResponse(res, null, 'Registration deleted');
  } catch (error) {
    console.error('Delete registration error:', error);
    return errorResponse(res, 'Failed to delete registration', 500);
  }
};

// @route POST /api/events/:id/test-email   { to, type: 'confirmation' | 'reminder' }
export const testEventEmail = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) return notFoundResponse(res, 'Event not found');
    const event = await Event.findById(req.params.id);
    if (!event) return notFoundResponse(res, 'Event not found');
    await sendEventTestEmail(event, req.body.to, req.body.type);
    return successResponse(res, null, `Test ${req.body.type === 'reminder' ? 'reminder' : 'confirmation'} email sent to ${req.body.to}`);
  } catch (error) {
    console.error('Event test email error:', error.message);
    return errorResponse(res, error.message || 'Failed to send test email', error.statusCode || 500);
  }
};

export default {
  getFeaturedEvent, getEventBySlug, getEventCalendar, registerForEvent,
  listEvents, getEvent, createEvent, updateEvent, deleteEvent,
  getRegistrations, updateRegistrationStatus, deleteRegistration, testEventEmail
};
