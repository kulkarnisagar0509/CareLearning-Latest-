// Time zone + calendar helpers shared by the public event page and the admin editor.

export const TIME_ZONES = [
  { value: 'America/Vancouver', label: 'British Columbia', short: 'BC' },
  { value: 'America/Edmonton', label: 'Alberta', short: 'AB' },
  { value: 'America/Regina', label: 'Saskatchewan', short: 'SK' },
  { value: 'America/Winnipeg', label: 'Manitoba', short: 'MB' },
  { value: 'America/Toronto', label: 'Ontario & Quebec', short: 'ON/QC' },
  { value: 'America/Moncton', label: 'New Brunswick, Nova Scotia & PEI', short: 'NB' },
  { value: 'America/St_Johns', label: 'Newfoundland & Labrador', short: 'NL' }
];

export const zoneLabel = (tz) => TIME_ZONES.find((z) => z.value === tz)?.label || tz;
export const zoneShort = (tz) => TIME_ZONES.find((z) => z.value === tz)?.short || tz;

const zoneAbbr = (date, timeZone) =>
  new Intl.DateTimeFormat('en-CA', { timeZone, timeZoneName: 'short' })
    .formatToParts(date)
    .find((p) => p.type === 'timeZoneName')?.value || '';

// "1 p.m." / "1:30 p.m."
const formatClock = (date, timeZone) => {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit', hour12: true })
    .formatToParts(date);
  const hour = parts.find((p) => p.type === 'hour')?.value;
  const minute = parts.find((p) => p.type === 'minute')?.value;
  const period = parts.find((p) => p.type === 'dayPeriod')?.value?.toLowerCase() === 'pm' ? 'p.m.' : 'a.m.';
  return `${hour}${minute && minute !== '00' ? `:${minute}` : ''} ${period}`;
};

export const formatEventDate = (event, opts = {}) =>
  new Intl.DateTimeFormat('en-CA', {
    timeZone: event.primaryTimeZone || 'America/Vancouver',
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', ...opts
  }).format(new Date(event.startAt));

export const formatEventTimes = (event) => {
  const start = new Date(event.startAt);
  const end = new Date(event.endAt);
  const zones = [...new Set([event.primaryTimeZone, ...(event.displayTimeZones || [])].filter(Boolean))];
  return zones.map((tz) => ({
    timeZone: tz,
    label: zoneLabel(tz),
    short: zoneShort(tz),
    start: formatClock(start, tz),
    time: `${formatClock(start, tz)} – ${formatClock(end, tz)} ${zoneAbbr(start, tz)}`
  }));
};

// Offset (ms) of a time zone from UTC at a given instant
const tzOffset = (date, timeZone) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit'
    }).formatToParts(date).map((p) => [p.type, p.value])
  );
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
};

// "2026-12-11T13:00" interpreted in `timeZone` → Date (UTC instant)
export const zonedInputToDate = (value, timeZone) => {
  if (!value) return null;
  const [d, t] = value.split('T');
  const [y, m, day] = d.split('-').map(Number);
  const [h, min] = (t || '00:00').split(':').map(Number);
  const guess = Date.UTC(y, m - 1, day, h, min);
  let result = guess - tzOffset(new Date(guess), timeZone);
  // Second pass handles the DST boundary
  result = guess - tzOffset(new Date(result), timeZone);
  return new Date(result);
};

// Date → "2026-12-11T13:00" as wall time in `timeZone` (for datetime-local inputs)
export const dateToZonedInput = (date, timeZone) => {
  if (!date) return '';
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit'
    }).formatToParts(new Date(date)).map((p) => [p.type, p.value])
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
};

const calDate = (date) => new Date(date).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

const publicDetails = (event) => [
  event.summary,
  '',
  'The Microsoft Teams joining link is sent to registered attendees by email.',
  '',
  `Event page: ${window.location.origin}/events/${event.slug}`
].filter((l) => l !== undefined).join('\n');

export const googleCalendarUrl = (event) =>
  `https://calendar.google.com/calendar/render?${new URLSearchParams({
    action: 'TEMPLATE',
    text: event.title,
    dates: `${calDate(event.startAt)}/${calDate(event.endAt)}`,
    details: publicDetails(event),
    location: event.locationLabel || 'Online'
  })}`;

export const outlookCalendarUrl = (event) =>
  `https://outlook.office.com/calendar/0/deeplink/compose?${new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: event.title,
    startdt: new Date(event.startAt).toISOString(),
    enddt: new Date(event.endAt).toISOString(),
    body: publicDetails(event),
    location: event.locationLabel || 'Online'
  })}`;

export const hasEventEnded = (event) => new Date(event.endAt).getTime() <= Date.now();

export const isRegistrationOpen = (event) =>
  event.status === 'published' && event.registrationOpen && !hasEventEnded(event);
