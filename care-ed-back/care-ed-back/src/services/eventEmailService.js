import EmailSettings from '../models/EmailSettings.js';
import {
  createTransport, fromAddress, escapeHtml, renderEmail, renderText, formatDate
} from './emailService.js';
import {
  buildIcs, eventPageUrl, formatEventDate, formatEventTimes, googleCalendarUrl, outlookCalendarUrl
} from '../utils/eventCalendar.js';

const BRAND = '#9e121a';
const GOLD = '#a07127';

const getSmtp = async () => {
  const settings = await EmailSettings.getSingleton();
  return settings.enabled && settings.host ? settings : null;
};

const button = (href, label, color = BRAND) =>
  `<a href="${escapeHtml(href)}" style="display:inline-block;background:${color};color:#ffffff;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:999px;font-size:15px;">${escapeHtml(label)}</a>`;

const smallLink = (href, label) =>
  `<a href="${escapeHtml(href)}" style="color:${BRAND};font-weight:600;text-decoration:none;">${escapeHtml(label)}</a>`;

// Body for confirmation + reminder emails sent to registrants
const renderAttendeeEmail = (event, registration, { heading, intro }) => {
  const times = formatEventTimes(event);
  const timeRows = times.map((t) => `
      <tr>
        <td style="padding:6px 0;color:#555;width:55%;">${escapeHtml(t.label)}</td>
        <td style="padding:6px 0;color:#222;font-weight:600;">${escapeHtml(t.time)}</td>
      </tr>`).join('');

  const joinBlock = event.meetingLink
    ? `<p style="margin:24px 0 8px;">${button(event.meetingLink, 'Join on Microsoft Teams')}</p>
       <p style="margin:0;font-size:12px;color:#888;word-break:break-all;">Or paste this link into your browser: ${escapeHtml(event.meetingLink)}</p>`
    : `<p style="margin:24px 0 0;padding:12px 14px;background:#fff7e6;border-radius:6px;color:#7a5b16;font-size:14px;">The Microsoft Teams joining link will be emailed to you before the session.</p>`;

  const calendarLinks = [
    smallLink(googleCalendarUrl(event, { includeLink: true }), 'Google Calendar'),
    smallLink(outlookCalendarUrl(event, { includeLink: true }), 'Outlook'),
    '<span style="color:#555;">Apple / other: open the attached .ics file</span>'
  ].join(' &nbsp;·&nbsp; ');

  const contact = [event.contactEmail, event.contactPhone].filter(Boolean).map(escapeHtml).join(' &nbsp;|&nbsp; ');

  return `
  <div style="font-family:Arial,Helvetica,sans-serif;background:#f6f6f6;padding:24px;">
    <div style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:8px;overflow:hidden;border:1px solid #e5e5e5;">
      <div style="background:${BRAND};color:#ffffff;padding:20px 24px;">
        <p style="margin:0 0 4px;font-size:12px;letter-spacing:1px;text-transform:uppercase;opacity:.85;">${escapeHtml(heading)}</p>
        <h2 style="margin:0;font-size:21px;line-height:1.3;">${escapeHtml(event.title)}</h2>
      </div>
      <div style="padding:24px;color:#333;font-size:15px;line-height:1.6;">
        <p style="margin:0 0 12px;">Hi ${escapeHtml(registration.name.split(' ')[0])},</p>
        <p style="margin:0 0 20px;">${escapeHtml(intro)}</p>

        <div style="border:1px solid #eee;border-left:4px solid ${GOLD};border-radius:6px;padding:14px 18px;">
          <p style="margin:0 0 8px;font-weight:700;color:${BRAND};">${escapeHtml(formatEventDate(event))}</p>
          <table style="width:100%;border-collapse:collapse;font-size:14px;">${timeRows}</table>
          <p style="margin:10px 0 0;font-size:14px;color:#555;">${escapeHtml(event.locationLabel || 'Online')}</p>
        </div>

        ${joinBlock}

        <p style="margin:24px 0 6px;font-weight:600;">Add to your calendar</p>
        <p style="margin:0;font-size:14px;">${calendarLinks}</p>

        <p style="margin:24px 0 0;font-size:14px;">Event details: ${smallLink(eventPageUrl(event), eventPageUrl(event))}</p>
        ${contact ? `<p style="margin:8px 0 0;font-size:14px;">Questions? ${contact}</p>` : ''}
      </div>
      <div style="padding:14px 24px;font-size:11px;color:#888;background:#fafafa;line-height:1.5;">
        ${event.footerNote ? `<p style="margin:0 0 6px;">${escapeHtml(event.footerNote)}</p>` : ''}
        ${event.disclaimer ? `<p style="margin:0;font-style:italic;">${escapeHtml(event.disclaimer)}</p>` : ''}
      </div>
    </div>
  </div>`;
};

const renderAttendeeText = (event, registration, intro) => {
  const lines = [
    `Hi ${registration.name.split(' ')[0]},`,
    '',
    intro,
    '',
    event.title,
    formatEventDate(event),
    ...formatEventTimes(event).map((t) => `  ${t.label}: ${t.time}`),
    event.locationLabel || 'Online',
    '',
    event.meetingLink
      ? `Join on Microsoft Teams: ${event.meetingLink}`
      : 'The Microsoft Teams joining link will be emailed to you before the session.',
    '',
    `Add to Google Calendar: ${googleCalendarUrl(event, { includeLink: true })}`,
    'Apple / Outlook: open the attached .ics file',
    '',
    `Event details: ${eventPageUrl(event)}`,
    [event.contactEmail, event.contactPhone].filter(Boolean).join(' | '),
    '',
    event.footerNote,
    event.disclaimer
  ];
  return lines.filter((l) => l !== undefined && l !== null).join('\n');
};

const icsAttachment = (event) => ({
  filename: `${event.slug}.ics`,
  content: buildIcs(event, { includeLink: true }),
  contentType: 'text/calendar; charset=utf-8; method=PUBLISH'
});

const sendAttendeeEmail = async (event, registration, { subject, heading, intro }, smtp) => {
  const settings = smtp || await getSmtp();
  if (!settings) return { skipped: true };

  return createTransport(settings).sendMail({
    from: fromAddress(settings),
    to: registration.email,
    replyTo: event.contactEmail || undefined,
    subject,
    text: renderAttendeeText(event, registration, intro),
    html: renderAttendeeEmail(event, registration, { heading, intro }),
    attachments: [icsAttachment(event)]
  });
};

export const sendRegistrationConfirmation = (event, registration, smtp) =>
  sendAttendeeEmail(event, registration, {
    subject: `You're registered: ${event.title}`,
    heading: 'Registration confirmed',
    intro: 'Thank you for registering for our free online information session. Here are your session details. Please keep this email — it contains your joining link.'
  }, smtp);

// Wording from the actual time left until the session starts
const reminderWhen = (hoursLeft) => {
  if (hoursLeft >= 36) return `in ${Math.round(hoursLeft / 24)} days`;
  if (hoursLeft >= 12) return 'tomorrow';
  if (hoursLeft >= 1.5) return `in about ${Math.round(hoursLeft)} hours`;
  if (hoursLeft >= 0.75) return 'in about an hour';
  return `in ${Math.max(1, Math.round(hoursLeft * 60))} minutes`;
};

export const sendEventReminder = (event, registration, hoursLeft, smtp) =>
  sendAttendeeEmail(event, registration, {
    subject: `Reminder: ${event.title} starts ${reminderWhen(hoursLeft)}`,
    heading: 'Session reminder',
    intro: `This is a friendly reminder that the information session you registered for starts ${reminderWhen(hoursLeft)}. Use the button below to join on Microsoft Teams.`
  }, smtp);

// Admin notification for each new registration
export const sendRegistrationNotification = async (event, registration) => {
  const settings = await getSmtp();
  if (!settings) return { skipped: true };

  const recipients = event.notifyRecipients?.length
    ? event.notifyRecipients
    : (settings.notifyOnContact ? settings.contactRecipients : []);
  if (!recipients?.length) return { skipped: true };

  const rows = [
    ['Event', event.title],
    ['Date', formatEventDate(event)],
    ['Name', registration.name],
    ['Email', registration.email],
    ['Phone', registration.phone],
    ['Province / Territory', registration.province],
    ['Current Status', registration.currentStatus],
    ['Interested In', (registration.interests || []).join(', ')],
    ['Questions', registration.questions],
    ['Registered', formatDate(registration.createdAt)]
  ];

  return createTransport(settings).sendMail({
    from: fromAddress(settings),
    to: recipients.join(', '),
    replyTo: registration.email,
    subject: `New Event Registration: ${registration.name} - ${event.title}`,
    text: renderText('New Event Registration', rows),
    html: renderEmail('New Event Registration', rows, 'Sent automatically from the Care-Ed Learning Center website. View all registrations in the admin panel under Events.')
  });
};

// Admin "send test" from the event editor, using a sample registrant
export const sendEventTestEmail = async (event, to, type) => {
  const settings = await getSmtp();
  if (!settings) {
    const err = new Error('Email is not enabled. Configure and enable SMTP under Email / SMTP first.');
    err.statusCode = 400;
    throw err;
  }
  const sample = { name: 'Test Attendee', email: to, createdAt: new Date() };
  if (type === 'reminder') return sendEventReminder(event, sample, event.reminderHours?.[0] || 24, settings);
  return sendRegistrationConfirmation(event, sample, settings);
};

export default {
  sendRegistrationConfirmation,
  sendEventReminder,
  sendRegistrationNotification,
  sendEventTestEmail
};
