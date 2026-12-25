import nodemailer from 'nodemailer';
import EmailSettings from '../models/EmailSettings.js';
import { decrypt } from '../utils/crypto.js';

// Escape user-submitted values before placing them in the HTML email body
export const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// Build a nodemailer transport from a settings document. `passwordOverride`
// lets the admin test credentials before saving them.
export const createTransport = (settings, passwordOverride) => {
  const pass = passwordOverride || decrypt(settings.passwordEncrypted);

  return nodemailer.createTransport({
    host: settings.host,
    port: Number(settings.port) || 587,
    secure: Boolean(settings.secure),
    auth: settings.username ? { user: settings.username, pass } : undefined,
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000
  });
};

export const fromAddress = (settings) => {
  const email = settings.fromEmail || settings.username;
  return settings.fromName ? `"${settings.fromName.replace(/"/g, '')}" <${email}>` : email;
};

// Render a simple branded table of label/value rows
export const renderEmail = (title, rows, footerNote) => {
  const rowHtml = rows
    .filter(([, value]) => value !== undefined && value !== null && String(value).trim() !== '')
    .map(([label, value]) => `
      <tr>
        <td style="padding:10px 14px;border-bottom:1px solid #eee;font-weight:600;color:#555;width:160px;vertical-align:top;">${escapeHtml(label)}</td>
        <td style="padding:10px 14px;border-bottom:1px solid #eee;color:#222;white-space:pre-wrap;">${escapeHtml(value)}</td>
      </tr>`)
    .join('');

  return `
  <div style="font-family:Arial,Helvetica,sans-serif;background:#f6f6f6;padding:24px;">
    <div style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:8px;overflow:hidden;border:1px solid #e5e5e5;">
      <div style="background:#9e121a;color:#ffffff;padding:18px 22px;">
        <h2 style="margin:0;font-size:20px;">${escapeHtml(title)}</h2>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:14px;">${rowHtml}</table>
      <div style="padding:14px 22px;font-size:12px;color:#888;background:#fafafa;">${escapeHtml(footerNote)}</div>
    </div>
  </div>`;
};

export const renderText = (title, rows) =>
  [title, '', ...rows
    .filter(([, value]) => value !== undefined && value !== null && String(value).trim() !== '')
    .map(([label, value]) => `${label}: ${value}`)].join('\n');

export const formatDate = (date) =>
  new Date(date || Date.now()).toLocaleString('en-CA', { dateStyle: 'medium', timeStyle: 'short' });

// Load settings and decide whether a notification of this kind should go out
const getActiveSettings = async (kind) => {
  const settings = await EmailSettings.getSingleton();
  if (!settings.enabled || !settings.host) return null;

  const recipients = kind === 'contact' ? settings.contactRecipients : settings.applicationRecipients;
  const notify = kind === 'contact' ? settings.notifyOnContact : settings.notifyOnApplication;
  if (!notify || !recipients?.length) return null;

  return { settings, recipients };
};

const sendNotification = async (kind, { subject, title, rows, replyTo }) => {
  const active = await getActiveSettings(kind);
  if (!active) return { skipped: true };

  const { settings, recipients } = active;
  const transporter = createTransport(settings);

  return transporter.sendMail({
    from: fromAddress(settings),
    to: recipients.join(', '),
    replyTo,
    subject,
    text: renderText(title, rows),
    html: renderEmail(title, rows, 'Sent automatically from the Care-Ed Learning Center website. Reply to this email to respond to the sender.')
  });
};

// @desc  Notify admins of a new contact / enquiry form submission
export const sendContactNotification = (contact, formSource) =>
  sendNotification('contact', {
    subject: `New Website Enquiry: ${contact.name}${contact.subject ? ` - ${contact.subject}` : ''}`,
    title: 'New Website Enquiry',
    replyTo: contact.email,
    rows: [
      ['Name', contact.name],
      ['Email', contact.email],
      ['Phone', contact.phone],
      ['Subject', contact.subject],
      ['Inquiry Type', contact.inquiryType],
      ['Form', formSource],
      ['Message', contact.message],
      ['Submitted', formatDate(contact.createdAt)]
    ]
  });

// @desc  Notify admins of a new program application
export const sendApplicationNotification = (application) =>
  sendNotification('application', {
    subject: `New Program Application: ${application.name}${application.programTitle ? ` - ${application.programTitle}` : ''}`,
    title: 'New Program Application',
    replyTo: application.email,
    rows: [
      ['Program', application.programTitle],
      ['Name', application.name],
      ['Email', application.email],
      ['Phone', application.phone],
      ['City / Location', application.city],
      ['Message', application.message],
      ['Submitted', formatDate(application.createdAt)]
    ]
  });

// @desc  Notify admins of a full student application, and send the applicant
//        an acknowledgement. Both use the SMTP settings from the admin panel.
export const sendFullApplicationNotification = async (application, docLabels = {}) => {
  const d = application.details || {};
  const docs = application.documents || [];
  const startDate = [d.startMonth, d.startYear].filter(Boolean).join(' ');

  const adminResult = await sendNotification('application', {
    subject: `New Student Application: ${application.name}${application.programTitle ? ` - ${application.programTitle}` : ''}`,
    title: 'New Student Application',
    replyTo: application.email,
    rows: [
      ['Program', application.programTitle],
      ['Desired Start', startDate],
      ['Name', [d.salutation, application.name].filter(Boolean).join(' ')],
      ['Email', application.email],
      ['Home Phone', d.homePhone],
      ['Mobile', d.mobilePhone],
      ['Gender', d.gender],
      ['Date of Birth', d.dateOfBirth],
      ['SIN', d.sinLast3 ? `***-***-${d.sinLast3} (full number in admin panel)` : ''],
      ['Employer Directed', d.employerDirected],
      ['Nursing Licence', d.hasNursingLicence],
      ['Licence Number', d.nursingLicenceNumber],
      ['Licence Province', d.nursingLicenceProvince],
      ['Address', [d.address1, d.address2].filter(Boolean).join(', ')],
      ['City', d.city],
      ['Province', d.province],
      ['Postal Code', d.postalCode],
      ['Country', d.country],
      ['High School Grad Date', d.highSchoolGradDate],
      ['Education Level', d.educationLevel],
      ...docs.map((doc) => [docLabels[doc.docType] || doc.docType, doc.url]),
      ['Submitted', formatDate(application.createdAt)]
    ]
  });

  // Applicant acknowledgement (skipped when SMTP is disabled / not configured)
  const settings = await EmailSettings.getSingleton();
  if (settings.enabled && settings.host) {
    const title = 'We Received Your Application';
    const rows = [
      ['Name', application.name],
      ['Program', application.programTitle],
      ['Desired Start', startDate],
      ['Submitted', formatDate(application.createdAt)]
    ];
    await createTransport(settings).sendMail({
      from: fromAddress(settings),
      to: application.email,
      replyTo: settings.applicationRecipients?.[0] || undefined,
      subject: 'Your Care-Ed Learning Center Application',
      text: `Thank you for applying to Care-Ed Learning Center. Our admissions team will review your application and contact you soon.\n\n${renderText(title, rows)}`,
      html: renderEmail(title, rows, 'Thank you for applying to Care-Ed Learning Center. Our admissions team will review your application and contact you soon.')
    }).catch((err) => console.error('Applicant acknowledgement email error:', err.message));
  }

  return adminResult;
};

// @desc  Send a test email using saved settings merged with unsaved form values
export const sendTestEmail = async (settings, to, passwordOverride) => {
  const transporter = createTransport(settings, passwordOverride);
  await transporter.verify();

  return transporter.sendMail({
    from: fromAddress(settings),
    to,
    subject: 'Care-Ed SMTP Test Email',
    text: 'Your SMTP settings are working. Website enquiries and applications will be delivered to the configured recipients.',
    html: renderEmail('SMTP Test Successful', [
      ['SMTP Host', `${settings.host}:${settings.port}`],
      ['Encryption', settings.secure ? 'SSL/TLS' : 'STARTTLS / None'],
      ['Sent', formatDate()]
    ], 'Your SMTP settings are working. Website enquiries and applications will be delivered to the configured recipients.')
  });
};

export default { sendContactNotification, sendApplicationNotification, sendFullApplicationNotification, sendTestEmail };
