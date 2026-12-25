import { DISPLAY_TIME_ZONES } from '../models/Event.js';

export const siteUrl = () =>
  (process.env.PUBLIC_SITE_URL || process.env.CLIENT_URL || 'https://carelearning.ca').replace(/\/+$/, '');

export const eventPageUrl = (event) => `${siteUrl()}/events/${event.slug}`;

const zoneAbbr = (date, timeZone) => {
  const part = new Intl.DateTimeFormat('en-CA', { timeZone, timeZoneName: 'short' })
    .formatToParts(date)
    .find((p) => p.type === 'timeZoneName');
  return part ? part.value : '';
};

// "1 p.m." / "1:30 p.m."
const formatClock = (date, timeZone) => {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit', hour12: true })
    .formatToParts(date);
  const hour = parts.find((p) => p.type === 'hour')?.value;
  const minute = parts.find((p) => p.type === 'minute')?.value;
  const period = parts.find((p) => p.type === 'dayPeriod')?.value?.toLowerCase() === 'pm' ? 'p.m.' : 'a.m.';
  return `${hour}${minute && minute !== '00' ? `:${minute}` : ''} ${period}`;
};

// Use the admin-browser snapshot only if it was taken for the current start/end
const validSnapshot = (event) => {
  const snap = event.displaySnapshot;
  return snap?.times?.length && snap.startAt && snap.endAt
    && new Date(snap.startAt).getTime() === new Date(event.startAt).getTime()
    && new Date(snap.endAt).getTime() === new Date(event.endAt).getTime()
    ? snap : null;
};

export const formatEventDate = (event) => validSnapshot(event)?.date ||
  new Intl.DateTimeFormat('en-CA', {
    timeZone: event.primaryTimeZone || 'America/Vancouver',
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  }).format(event.startAt);

// [{ label: 'British Columbia', time: '1 p.m. – 2:30 p.m. PST' }, …] in the order chosen by the admin,
// with the primary zone first.
export const formatEventTimes = (event) => {
  const snap = validSnapshot(event);
  if (snap) return snap.times.map(({ timeZone, label, time }) => ({ timeZone, label, time }));
  const zones = [...new Set([event.primaryTimeZone, ...(event.displayTimeZones || [])].filter(Boolean))];
  return zones.map((tz) => ({
    timeZone: tz,
    label: DISPLAY_TIME_ZONES[tz] || tz,
    time: `${formatClock(event.startAt, tz)} – ${formatClock(event.endAt, tz)} ${zoneAbbr(event.startAt, tz)}`
  }));
};

const icsDate = (date) => new Date(date).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

const icsEscape = (value) =>
  String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');

// RFC 5545: lines longer than 75 octets are folded with CRLF + space
const foldLine = (line) => {
  const out = [];
  let current = '';
  for (const char of line) {
    if (Buffer.byteLength(current + char) > 74) {
      out.push(current);
      current = ` ${char}`;
    } else {
      current += char;
    }
  }
  out.push(current);
  return out.join('\r\n');
};

const calendarDescription = (event, includeLink) => {
  const lines = [];
  if (event.summary) lines.push(event.summary);
  if (includeLink && event.meetingLink) lines.push('', `Join on Microsoft Teams: ${event.meetingLink}`);
  else lines.push('', 'The Microsoft Teams joining link is sent to registered attendees by email.');
  lines.push('', `Event page: ${eventPageUrl(event)}`);
  if (event.contactEmail || event.contactPhone) {
    lines.push(`Questions: ${[event.contactEmail, event.contactPhone].filter(Boolean).join(' / ')}`);
  }
  return lines.join('\n');
};

// includeLink=true only for files sent privately to registrants
export const buildIcs = (event, { includeLink = false } = {}) => {
  const location = includeLink && event.meetingLink ? event.meetingLink : (event.locationLabel || 'Online');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Care-Ed Learning Centre//Events//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event._id}@carelearning.ca`,
    `DTSTAMP:${icsDate(new Date())}`,
    `DTSTART:${icsDate(event.startAt)}`,
    `DTEND:${icsDate(event.endAt)}`,
    `SUMMARY:${icsEscape(event.title)}`,
    `DESCRIPTION:${icsEscape(calendarDescription(event, includeLink))}`,
    `LOCATION:${icsEscape(location)}`,
    `URL:${eventPageUrl(event)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsEscape(event.title)}`,
    'TRIGGER:-PT30M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR'
  ];
  return `${lines.map(foldLine).join('\r\n')}\r\n`;
};

const gDate = (date) => icsDate(date);

export const googleCalendarUrl = (event, { includeLink = false } = {}) => {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${gDate(event.startAt)}/${gDate(event.endAt)}`,
    details: calendarDescription(event, includeLink),
    location: includeLink && event.meetingLink ? event.meetingLink : (event.locationLabel || 'Online')
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

export const outlookCalendarUrl = (event, { includeLink = false } = {}) => {
  const params = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: event.title,
    startdt: new Date(event.startAt).toISOString(),
    enddt: new Date(event.endAt).toISOString(),
    body: calendarDescription(event, includeLink),
    location: includeLink && event.meetingLink ? event.meetingLink : (event.locationLabel || 'Online')
  });
  return `https://outlook.office.com/calendar/0/deeplink/compose?${params.toString()}`;
};
