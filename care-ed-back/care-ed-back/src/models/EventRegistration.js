import mongoose from 'mongoose';

// Form options. Placeholders until the client confirms the final form fields.
export const PROVINCES = [
  'Alberta', 'British Columbia', 'Manitoba', 'New Brunswick', 'Newfoundland and Labrador',
  'Northwest Territories', 'Nova Scotia', 'Nunavut', 'Ontario', 'Prince Edward Island',
  'Quebec', 'Saskatchewan', 'Yukon', 'Outside Canada'
];

export const CURRENT_STATUSES = [
  'Work permit', 'Study permit', 'Permanent resident', 'Canadian citizen', 'Visitor', 'Other'
];

export const INTERESTS = [
  'Healthcare training',
  'Construction training',
  'French language & test preparation',
  'Career counselling',
  'Moving to New Brunswick',
  'Permanent residence pathways'
];

const eventRegistrationSchema = new mongoose.Schema({
  event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 200 },
  phone: { type: String, trim: true, default: '', maxlength: 30 },
  province: { type: String, trim: true, default: '' },
  currentStatus: { type: String, trim: true, default: '' },
  interests: { type: [String], default: [] },
  questions: { type: String, trim: true, default: '', maxlength: 2000 },
  consent: { type: Boolean, required: true },

  status: { type: String, enum: ['registered', 'cancelled'], default: 'registered' },
  confirmationSentAt: Date,
  // Reminder offsets (hours) already handled for this registrant
  remindersSent: { type: [Number], default: [] },
  ipAddress: { type: String, select: false }
}, {
  timestamps: true
});

eventRegistrationSchema.index({ event: 1, email: 1 }, { unique: true });

const EventRegistration = mongoose.model('EventRegistration', eventRegistrationSchema);

export default EventRegistration;
