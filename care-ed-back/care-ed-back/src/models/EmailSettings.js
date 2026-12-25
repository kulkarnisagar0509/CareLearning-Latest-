import mongoose from 'mongoose';

// Single-document collection holding the SMTP configuration managed from the
// admin panel. The SMTP password is stored encrypted (see utils/crypto.js) and
// is never returned to the client.
const emailSettingsSchema = new mongoose.Schema({
  key: {
    type: String,
    default: 'default',
    unique: true
  },
  enabled: {
    type: Boolean,
    default: false
  },
  host: {
    type: String,
    trim: true,
    default: ''
  },
  port: {
    type: Number,
    default: 587
  },
  // true = SSL/TLS on connect (usually port 465), false = STARTTLS (usually 587)
  secure: {
    type: Boolean,
    default: false
  },
  username: {
    type: String,
    trim: true,
    default: ''
  },
  passwordEncrypted: {
    type: String,
    default: ''
  },
  fromName: {
    type: String,
    trim: true,
    default: 'Care-Ed Learning Center'
  },
  fromEmail: {
    type: String,
    trim: true,
    lowercase: true,
    default: ''
  },
  // Where enquiry (contact / careers form) notifications are delivered
  contactRecipients: {
    type: [String],
    default: []
  },
  notifyOnContact: {
    type: Boolean,
    default: true
  },
  // Where program application notifications are delivered
  applicationRecipients: {
    type: [String],
    default: []
  },
  notifyOnApplication: {
    type: Boolean,
    default: true
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Admin'
  }
}, {
  timestamps: true
});

// Always work with the single settings document, creating it on first use
emailSettingsSchema.statics.getSingleton = async function() {
  let settings = await this.findOne({ key: 'default' });
  if (!settings) {
    settings = await this.create({ key: 'default' });
  }
  return settings;
};

const EmailSettings = mongoose.model('EmailSettings', emailSettingsSchema);

export default EmailSettings;
