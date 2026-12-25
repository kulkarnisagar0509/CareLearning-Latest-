import mongoose from 'mongoose';

// Time zones an admin can choose to display on the event page / emails.
// Keys are stored on the event; labels are rendered next to the time.
export const DISPLAY_TIME_ZONES = {
  'America/Vancouver': 'British Columbia',
  'America/Edmonton': 'Alberta',
  'America/Regina': 'Saskatchewan',
  'America/Winnipeg': 'Manitoba',
  'America/Toronto': 'Ontario & Quebec',
  'America/Moncton': 'New Brunswick, Nova Scotia & PEI',
  'America/St_Johns': 'Newfoundland & Labrador'
};

const imageSchema = new mongoose.Schema({
  url: { type: String, default: '' },
  publicId: { type: String, default: '' },
  alt: { type: String, default: '' }
}, { _id: false });

const partnerSchema = new mongoose.Schema({
  name: { type: String, trim: true, default: '' },
  logo: { type: imageSchema, default: () => ({}) }
}, { _id: false });

const eventSchema = new mongoose.Schema({
  title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 200 },
  slug: {
    type: String,
    required: [true, 'Slug is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug may only contain lowercase letters, numbers and dashes']
  },
  // Short line used on the homepage card and in link previews
  summary: { type: String, trim: true, default: '', maxlength: 500 },
  // Main body. Plain text; blank lines separate paragraphs, **text** is bold.
  description: { type: String, default: '', maxlength: 10000 },
  topicsHeading: { type: String, trim: true, default: 'What we will cover' },
  topics: { type: [String], default: [] },
  highlight: { type: String, trim: true, default: '' },
  // Short audience line, e.g. "Ideal for people in Canada on work permits…"
  audience: { type: String, trim: true, default: '' },

  startAt: { type: Date, required: [true, 'Start date/time is required'] },
  endAt: { type: Date, required: [true, 'End date/time is required'] },
  // Zone the admin entered the time in (shown first)
  primaryTimeZone: { type: String, default: 'America/Vancouver' },
  displayTimeZones: {
    type: [String],
    default: ['America/Vancouver', 'America/Edmonton', 'America/Toronto', 'America/Moncton']
  },

  // Date/time labels as rendered by the admin's browser when saving. Emails use
  // these so they match the website even if the server's time-zone data is older.
  displaySnapshot: {
    startAt: Date,
    endAt: Date,
    date: String,
    times: [{ _id: false, timeZone: String, label: String, time: String }]
  },

  locationLabel: { type: String, trim: true, default: 'Online — Microsoft Teams' },
  // Private: only ever sent to registrants by email, never returned publicly
  meetingLink: { type: String, trim: true, default: '' },

  poster: { type: imageSchema, default: () => ({}) },
  partners: { type: [partnerSchema], default: [] },

  contactEmail: { type: String, trim: true, default: 'info@carelearning.ca' },
  contactPhone: { type: String, trim: true, default: '506-634-8906' },
  footerNote: { type: String, trim: true, default: '' },
  disclaimer: { type: String, trim: true, default: '' },

  status: { type: String, enum: ['draft', 'published'], default: 'draft' },
  featuredOnHome: { type: Boolean, default: false },
  // Manual switch; registration also closes automatically once the event ends
  registrationOpen: { type: Boolean, default: true },
  registerButtonText: { type: String, trim: true, default: 'Register for Free' },
  closedButtonText: { type: String, trim: true, default: 'Enquire About Our Programs' },
  closedButtonLink: { type: String, trim: true, default: '/contact' },

  // Admin notification recipients; empty = use the enquiry recipients from Email / SMTP settings
  notifyRecipients: { type: [String], default: [] },
  // Hours before startAt at which reminder emails go out
  reminderHours: { type: [Number], default: [24, 1] },

  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Admin' }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

eventSchema.index({ status: 1, featuredOnHome: 1, startAt: 1 });

eventSchema.virtual('hasEnded').get(function () {
  return this.endAt ? this.endAt.getTime() <= Date.now() : false;
});

// Registration is accepted only while published, manually open and not yet ended
eventSchema.virtual('isRegistrationOpen').get(function () {
  return this.status === 'published' && this.registrationOpen && !this.hasEnded;
});

eventSchema.pre('validate', function (next) {
  if (this.startAt && this.endAt && this.endAt <= this.startAt) {
    this.invalidate('endAt', 'End time must be after the start time');
  }
  next();
});

// Public shape: strips the private meeting link and admin-only fields
eventSchema.methods.toPublicJSON = function () {
  const obj = this.toJSON();
  delete obj.meetingLink;
  delete obj.notifyRecipients;
  delete obj.reminderHours;
  delete obj.displaySnapshot;
  delete obj.createdBy;
  delete obj.updatedBy;
  delete obj.__v;
  obj.hasMeetingLink = Boolean(this.meetingLink);
  return obj;
};

const Event = mongoose.model('Event', eventSchema);

export default Event;
