import EmailSettings from '../models/EmailSettings.js';
import { sendTestEmail } from '../services/emailService.js';
import { encrypt } from '../utils/crypto.js';
import { successResponse, errorResponse } from '../utils/response.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Accept recipients as an array or a comma/newline separated string
const parseRecipients = (value) => {
  const list = Array.isArray(value) ? value : String(value || '').split(/[,;\n]/);
  return [...new Set(list.map((e) => String(e).trim().toLowerCase()).filter(Boolean))];
};

// Never expose the stored password, only whether one exists
const toPublic = (settings) => ({
  enabled: settings.enabled,
  host: settings.host,
  port: settings.port,
  secure: settings.secure,
  username: settings.username,
  hasPassword: Boolean(settings.passwordEncrypted),
  fromName: settings.fromName,
  fromEmail: settings.fromEmail,
  contactRecipients: settings.contactRecipients,
  notifyOnContact: settings.notifyOnContact,
  applicationRecipients: settings.applicationRecipients,
  notifyOnApplication: settings.notifyOnApplication,
  updatedAt: settings.updatedAt
});

// Apply request body values onto a settings document (without saving)
const applyChanges = (settings, body) => {
  const fields = ['enabled', 'host', 'port', 'secure', 'username', 'fromName', 'fromEmail', 'notifyOnContact', 'notifyOnApplication'];
  fields.forEach((field) => {
    if (body[field] !== undefined) settings[field] = body[field];
  });
  if (body.port !== undefined) settings.port = Number(body.port);
  if (body.contactRecipients !== undefined) settings.contactRecipients = parseRecipients(body.contactRecipients);
  if (body.applicationRecipients !== undefined) settings.applicationRecipients = parseRecipients(body.applicationRecipients);
  return settings;
};

const validateSettings = (settings) => {
  const invalid = [...settings.contactRecipients, ...settings.applicationRecipients].filter((e) => !EMAIL_REGEX.test(e));
  if (invalid.length) return `Invalid recipient email(s): ${invalid.join(', ')}`;
  if (settings.fromEmail && !EMAIL_REGEX.test(settings.fromEmail)) return 'Invalid "From" email address';
  if (!Number.isInteger(settings.port) || settings.port < 1 || settings.port > 65535) return 'Port must be between 1 and 65535';
  if (settings.enabled) {
    if (!settings.host) return 'SMTP host is required to enable email notifications';
    if (!settings.fromEmail && !settings.username) return 'A "From" email (or SMTP username) is required';
  }
  return null;
};

// @desc    Get SMTP / email notification settings
// @route   GET /api/settings/email
// @access  Private (super_admin)
export const getEmailSettings = async (req, res) => {
  try {
    const settings = await EmailSettings.getSingleton();
    return successResponse(res, toPublic(settings), 'Email settings retrieved successfully');
  } catch (error) {
    console.error('Get email settings error:', error);
    return errorResponse(res, 'Server error', 500);
  }
};

// @desc    Update SMTP / email notification settings
// @route   PUT /api/settings/email
// @access  Private (super_admin)
export const updateEmailSettings = async (req, res) => {
  try {
    const settings = applyChanges(await EmailSettings.getSingleton(), req.body);

    // Only replace the password when a new one is provided; allow explicit clearing
    if (req.body.clearPassword) {
      settings.passwordEncrypted = '';
    } else if (req.body.password) {
      settings.passwordEncrypted = encrypt(req.body.password);
    }

    const validationError = validateSettings(settings);
    if (validationError) {
      return errorResponse(res, validationError, 400);
    }

    settings.updatedBy = req.admin._id;
    await settings.save();

    return successResponse(res, toPublic(settings), 'Email settings saved successfully');
  } catch (error) {
    console.error('Update email settings error:', error);
    return errorResponse(res, 'Server error', 500);
  }
};

// @desc    Send a test email (uses unsaved form values if provided)
// @route   POST /api/settings/email/test
// @access  Private (super_admin)
export const testEmailSettings = async (req, res) => {
  try {
    const { to, password, ...overrides } = req.body;
    const recipient = String(to || req.admin.email || '').trim();

    if (!EMAIL_REGEX.test(recipient)) {
      return errorResponse(res, 'Please provide a valid test recipient email', 400);
    }

    // Work on an in-memory copy so testing never changes saved settings
    const saved = await EmailSettings.getSingleton();
    const candidate = applyChanges(new EmailSettings(saved.toObject()), overrides);

    if (!candidate.host) {
      return errorResponse(res, 'SMTP host is required', 400);
    }
    if (!password && !candidate.passwordEncrypted && candidate.username) {
      return errorResponse(res, 'SMTP password is required', 400);
    }

    await sendTestEmail(candidate, recipient, password);

    return successResponse(res, { to: recipient }, `Test email sent to ${recipient}`);
  } catch (error) {
    console.error('Test email error:', error);
    return errorResponse(res, `SMTP test failed: ${error.message}`, 400);
  }
};

export default { getEmailSettings, updateEmailSettings, testEmailSettings };
