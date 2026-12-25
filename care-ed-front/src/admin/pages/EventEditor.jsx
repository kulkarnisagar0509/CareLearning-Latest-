import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Save, Loader2, CheckCircle2, AlertTriangle, FileText, CalendarDays, Video, Image as ImageIcon,
  Phone, Globe, Mail, Upload, Plus, Trash2, Send, ExternalLink, Users, Lock
} from 'lucide-react';
import { eventsAPI, mediaAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StickySaveBar from '../components/StickySaveBar';
import {
  TIME_ZONES, dateToZonedInput, zonedInputToDate, formatEventDate, formatEventTimes
} from '../../utils/eventTime';

const REMINDER_OPTIONS = [
  { hours: 48, label: '2 days before' },
  { hours: 24, label: '1 day before' },
  { hours: 3, label: '3 hours before' },
  { hours: 1, label: '1 hour before' }
];

const NEW_EVENT = {
  title: '',
  slug: '',
  summary: '',
  description: '',
  audience: '',
  topicsHeading: 'Topics',
  topicsText: '',
  highlight: '',
  primaryTimeZone: 'America/Vancouver',
  startLocal: '',
  endLocal: '',
  displayTimeZones: ['America/Vancouver', 'America/Edmonton', 'America/Toronto', 'America/Moncton'],
  locationLabel: 'Online — Microsoft Teams',
  meetingLink: '',
  poster: { url: '', publicId: '', alt: '' },
  partners: [{ name: 'Care-Ed Learning Centre', logo: {} }],
  contactEmail: 'info@carelearning.ca',
  contactPhone: '506-634-8906',
  footerNote: 'Care-Ed Learning Centre is registered under the New Brunswick Private Occupational Training Act.',
  disclaimer: '',
  status: 'draft',
  featuredOnHome: false,
  registrationOpen: true,
  registerButtonText: 'Register for Free',
  closedButtonText: 'Enquire About Our Programs',
  closedButtonLink: '/contact',
  notifyRecipientsText: '',
  reminderHours: [24, 1]
};

const slugify = (text) =>
  text.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

const fromApi = (e) => ({
  ...NEW_EVENT,
  ...e,
  topicsText: (e.topics || []).join('\n'),
  startLocal: dateToZonedInput(e.startAt, e.primaryTimeZone),
  endLocal: dateToZonedInput(e.endAt, e.primaryTimeZone),
  poster: { url: '', publicId: '', alt: '', ...(e.poster || {}) },
  partners: e.partners || [],
  notifyRecipientsText: (e.notifyRecipients || []).join(', ')
});


const toPayload = (f) => {
  const startAt = zonedInputToDate(f.startLocal, f.primaryTimeZone);
  const endAt = zonedInputToDate(f.endLocal, f.primaryTimeZone);
  const ev = { startAt, endAt, primaryTimeZone: f.primaryTimeZone, displayTimeZones: f.displayTimeZones };
  return {
  // Labels exactly as this browser shows them; the server reuses them in emails
  displaySnapshot: startAt && endAt ? {
    startAt: startAt.toISOString(),
    endAt: endAt.toISOString(),
    date: formatEventDate(ev),
    times: formatEventTimes(ev).map(({ timeZone, label, time }) => ({ timeZone, label, time }))
  } : undefined,
  title: f.title.trim(),
  slug: f.slug.trim(),
  summary: f.summary,
  description: f.description,
  audience: f.audience,
  topicsHeading: f.topicsHeading,
  topics: f.topicsText.split('\n').map((t) => t.trim()).filter(Boolean),
  highlight: f.highlight,
  primaryTimeZone: f.primaryTimeZone,
  startAt: startAt?.toISOString(),
  endAt: endAt?.toISOString(),
  displayTimeZones: f.displayTimeZones,
  locationLabel: f.locationLabel,
  meetingLink: f.meetingLink.trim(),
  poster: f.poster,
  partners: f.partners.filter((p) => p.name.trim() || p.logo?.url),
  contactEmail: f.contactEmail.trim(),
  contactPhone: f.contactPhone.trim(),
  footerNote: f.footerNote,
  disclaimer: f.disclaimer,
  status: f.status,
  featuredOnHome: f.featuredOnHome,
  registrationOpen: f.registrationOpen,
  registerButtonText: f.registerButtonText,
  closedButtonText: f.closedButtonText,
  closedButtonLink: f.closedButtonLink.trim(),
  notifyRecipients: f.notifyRecipientsText.split(/[,;\s]+/).map((s) => s.trim()).filter(Boolean),
  reminderHours: f.reminderHours
  };
};

const inputClass = 'w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary focus:border-secondary outline-none text-sm sm:text-base';
const labelClass = 'block text-sm font-medium text-gray-700 mb-1';

const Card = ({ icon, title, description, children }) => {
  const Icon = icon;
  return (
  <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6 space-y-4">
    <div className="flex items-start gap-3">
      <div className="w-9 h-9 rounded-lg bg-secondary/10 text-secondary flex items-center justify-center flex-shrink-0"><Icon size={18} /></div>
      <div>
        <h3 className="font-semibold text-primary">{title}</h3>
        {description && <p className="text-xs sm:text-sm text-gray-500 mt-0.5">{description}</p>}
      </div>
    </div>
    {children}
  </div>
  );
};

const Toggle = ({ checked, onChange, label, description }) => (
  <label className="flex items-start gap-3 cursor-pointer">
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 flex-shrink-0 rounded-full transition-colors mt-0.5 ${checked ? 'bg-secondary' : 'bg-gray-300'}`}>
      <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${checked ? 'translate-x-5' : 'translate-x-0.5'}`} />
    </button>
    <span>
      <span className="block text-sm font-medium text-gray-800">{label}</span>
      {description && <span className="block text-xs text-gray-500 mt-0.5">{description}</span>}
    </span>
  </label>
);

const ImageField = ({ value, onChange, label, folder, aspect = 'aspect-[4/5]' }) => {
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');

  const handleFile = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) return setErr('Please choose an image file');
    if (file.size > 10 * 1024 * 1024) return setErr('Image must be under 10MB');
    setErr('');
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', folder);
      const res = await mediaAPI.uploadImage(fd);
      if (!res?.data?.url) throw new Error('Upload failed');
      onChange({ url: res.data.url, publicId: res.data.publicId || '', alt: value?.alt || '' });
    } catch (e) {
      setErr(e.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      {label && <span className={labelClass}>{label}</span>}
      <div className="flex items-start gap-3">
        <div className={`w-28 ${aspect} rounded-lg border border-dashed border-gray-300 bg-gray-50 flex items-center justify-center overflow-hidden flex-shrink-0`}>
          {value?.url ? <img src={value.url} alt="" className="w-full h-full object-contain" /> : <ImageIcon size={22} className="text-gray-300" />}
        </div>
        <div className="space-y-2 min-w-0">
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-300 text-sm cursor-pointer hover:bg-gray-50">
            {uploading ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
            {uploading ? 'Uploading…' : value?.url ? 'Replace' : 'Upload'}
            <input type="file" accept="image/*" className="hidden" disabled={uploading} onChange={(e) => { handleFile(e.target.files?.[0]); e.target.value = ''; }} />
          </label>
          {value?.url && (
            <button type="button" onClick={() => onChange({ url: '', publicId: '', alt: '' })} className="block text-xs text-red-600 hover:underline">Remove</button>
          )}
          {err && <p className="text-xs text-red-600">{err}</p>}
        </div>
      </div>
    </div>
  );
};

const EventEditor = () => {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();
  const { admin } = useAuth();

  const [form, setForm] = useState(NEW_EVENT);
  const [original, setOriginal] = useState(NEW_EVENT);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [testTo, setTestTo] = useState('');
  const [testing, setTesting] = useState('');

  const hasChanges = useMemo(() => JSON.stringify(form) !== JSON.stringify(original), [form, original]);

  useEffect(() => {
    if (admin?.email) setTestTo((p) => p || admin.email);
  }, [admin]);

  useEffect(() => {
    if (isNew) return;
    eventsAPI.getById(id)
      .then((res) => { const f = fromApi(res.data); setForm(f); setOriginal(f); })
      .catch((err) => setMessage({ type: 'error', text: err.message }))
      .finally(() => setLoading(false));
  }, [id, isNew]);

  const update = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setFieldErrors((e) => ({ ...e, [field]: undefined }));
  };

  const setTitle = (value) => {
    setForm((f) => ({ ...f, title: value, ...(slugTouched ? {} : { slug: slugify(value) }) }));
  };

  // Keep the chosen zones in west-to-east order
  const toggleZone = (tz) =>
    update('displayTimeZones', form.displayTimeZones.includes(tz)
      ? form.displayTimeZones.filter((z) => z !== tz)
      : TIME_ZONES.map((z) => z.value).filter((z) => z === tz || form.displayTimeZones.includes(z)));

  const toggleReminder = (h) =>
    update('reminderHours', form.reminderHours.includes(h)
      ? form.reminderHours.filter((x) => x !== h)
      : [...form.reminderHours, h].sort((a, b) => b - a));

  const updatePartner = (i, patch) =>
    update('partners', form.partners.map((p, idx) => (idx === i ? { ...p, ...patch } : p)));

  const preview = useMemo(() => {
    const start = zonedInputToDate(form.startLocal, form.primaryTimeZone);
    const end = zonedInputToDate(form.endLocal, form.primaryTimeZone);
    if (!start || !end || end <= start) return null;
    const ev = { startAt: start, endAt: end, primaryTimeZone: form.primaryTimeZone, displayTimeZones: form.displayTimeZones };
    return { date: formatEventDate(ev), times: formatEventTimes(ev) };
  }, [form.startLocal, form.endLocal, form.primaryTimeZone, form.displayTimeZones]);

  const clientValidate = () => {
    const e = {};
    if (!form.title.trim()) e.title = 'Title is required';
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug)) e.slug = 'Use lowercase letters, numbers and dashes';
    if (!form.startLocal) e.startLocal = 'Start is required';
    if (!form.endLocal) e.endLocal = 'End is required';
    if (form.startLocal && form.endLocal && !preview) e.endLocal = 'End must be after start';
    if (form.meetingLink && !/^https:\/\/\S+$/i.test(form.meetingLink.trim())) e.meetingLink = 'Must be a full https:// link';
    setFieldErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    setMessage(null);
    if (!clientValidate()) {
      setMessage({ type: 'error', text: 'Please fix the highlighted fields.' });
      return;
    }
    setSaving(true);
    try {
      const payload = toPayload(form);
      const res = isNew ? await eventsAPI.create(payload) : await eventsAPI.update(id, payload);
      const saved = fromApi(res.data);
      setForm(saved);
      setOriginal(saved);
      setMessage({ type: 'success', text: res.message || 'Event saved' });
      if (isNew) navigate(`/admin/events/${res.data._id}`, { replace: true });
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Failed to save' });
    } finally {
      setSaving(false);
    }
  };

  const handleTest = async (type) => {
    setTesting(type);
    setMessage(null);
    try {
      const res = await eventsAPI.sendTestEmail(id, { to: testTo, type });
      setMessage({ type: 'success', text: res.message });
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setTesting('');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><Loader2 size={32} className="animate-spin text-primary" /></div>;
  }

  const err = (f) => fieldErrors[f] && <p className="text-xs text-red-600 mt-1">{fieldErrors[f]}</p>;

  return (
    <>
      <div className="space-y-4 sm:space-y-6 px-3 sm:px-0 pb-24">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <Link to="/admin/events" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-primary mb-1"><ArrowLeft size={14} /> All events</Link>
            <h2 className="text-xl sm:text-2xl font-bold text-primary truncate">{isNew ? 'New Event' : form.title || 'Edit Event'}</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {!isNew && (
              <>
                <Link to={`/admin/events/${id}/registrations`} className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-300 text-sm hover:bg-gray-50"><Users size={15} /> Registrations</Link>
                <a href={`/events/${original.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-300 text-sm hover:bg-gray-50"><ExternalLink size={15} /> {original.status === 'published' ? 'View page' : 'Preview'}</a>
              </>
            )}
            <button onClick={handleSave} disabled={saving || (!isNew && !hasChanges)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-secondary hover:bg-secondary-dark text-white rounded-lg disabled:opacity-50 text-sm sm:text-base">
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              {isNew ? 'Create Event' : 'Save Changes'}
            </button>
          </div>
        </div>

        {message && (
          <div className={`flex items-start gap-2 px-4 py-3 rounded-lg text-sm border ${message.type === 'success' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
            {message.type === 'success' ? <CheckCircle2 size={18} className="flex-shrink-0" /> : <AlertTriangle size={18} className="flex-shrink-0" />}
            <span className="break-words">{message.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] gap-4 sm:gap-6 items-start">
          <div className="space-y-4 sm:space-y-6 min-w-0">
            <Card icon={FileText} title="Event content">
              <div>
                <label className={labelClass}>Title *</label>
                <input className={inputClass} value={form.title} onChange={(e) => setTitle(e.target.value)} />
                {err('title')}
              </div>
              <div>
                <label className={labelClass}>Page URL *</label>
                <div className="flex items-center rounded-lg border border-gray-300 focus-within:ring-2 focus-within:ring-secondary overflow-hidden">
                  <span className="px-3 py-2 bg-gray-50 text-gray-500 text-sm border-r border-gray-300 whitespace-nowrap">/events/</span>
                  <input className="flex-1 min-w-0 px-3 py-2 outline-none text-sm sm:text-base" value={form.slug}
                    onChange={(e) => { setSlugTouched(true); update('slug', e.target.value.toLowerCase()); }} />
                </div>
                {err('slug')}
              </div>
              <div>
                <label className={labelClass}>Short summary</label>
                <textarea rows={2} className={inputClass} value={form.summary} onChange={(e) => update('summary', e.target.value)} maxLength={500} />
                <p className="text-xs text-gray-500 mt-1">Shown under the title and on the homepage card.</p>
              </div>
              <div>
                <label className={labelClass}>Description</label>
                <textarea rows={5} className={inputClass} value={form.description} onChange={(e) => update('description', e.target.value)} />
                <p className="text-xs text-gray-500 mt-1">Leave a blank line between paragraphs. Wrap text in **double asterisks** to make it bold.</p>
              </div>
              <div>
                <label className={labelClass}>Who it’s for</label>
                <textarea rows={2} className={inputClass} value={form.audience} onChange={(e) => update('audience', e.target.value)} />
              </div>
              <div>
                <label className={labelClass}>Highlight</label>
                <input className={inputClass} value={form.highlight} onChange={(e) => update('highlight', e.target.value)} placeholder="e.g. 21 of our graduates have received job offers…" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={labelClass}>Topics heading</label>
                  <input className={inputClass} value={form.topicsHeading} onChange={(e) => update('topicsHeading', e.target.value)} />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Topics (one per line)</label>
                  <textarea rows={6} className={inputClass} value={form.topicsText} onChange={(e) => update('topicsText', e.target.value)} />
                </div>
              </div>
            </Card>

            <Card icon={CalendarDays} title="Date & time">
              <div>
                <label className={labelClass}>Times are entered in</label>
                <select className={inputClass} value={form.primaryTimeZone} onChange={(e) => update('primaryTimeZone', e.target.value)}>
                  {TIME_ZONES.map((z) => <option key={z.value} value={z.value}>{z.label} time</option>)}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Starts *</label>
                  <input type="datetime-local" className={inputClass} value={form.startLocal} onChange={(e) => update('startLocal', e.target.value)} />
                  {err('startLocal')}
                </div>
                <div>
                  <label className={labelClass}>Ends *</label>
                  <input type="datetime-local" className={inputClass} value={form.endLocal} onChange={(e) => update('endLocal', e.target.value)} />
                  {err('endLocal')}
                </div>
              </div>
              <div>
                <span className={labelClass}>Also show the time for</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {TIME_ZONES.map((z) => (
                    <label key={z.value} className="flex items-center gap-2 text-sm text-gray-700">
                      <input type="checkbox" className="accent-[#a07127]" checked={form.displayTimeZones.includes(z.value) || z.value === form.primaryTimeZone}
                        disabled={z.value === form.primaryTimeZone} onChange={() => toggleZone(z.value)} />
                      {z.label}
                    </label>
                  ))}
                </div>
              </div>
              {preview && (
                <div className="rounded-lg bg-gray-50 border border-gray-200 p-3 text-sm">
                  <p className="font-semibold text-primary mb-1">{preview.date}</p>
                  {preview.times.map((t) => (
                    <p key={t.timeZone} className="flex justify-between gap-3"><span className="text-gray-600">{t.label}</span><span className="font-medium">{t.time}</span></p>
                  ))}
                </div>
              )}
            </Card>

            <Card icon={Video} title="Online meeting">
              <div>
                <label className={labelClass}>Location label</label>
                <input className={inputClass} value={form.locationLabel} onChange={(e) => update('locationLabel', e.target.value)} />
              </div>
              <div>
                <label className={labelClass}>Microsoft Teams joining link</label>
                <input className={inputClass} value={form.meetingLink} onChange={(e) => update('meetingLink', e.target.value)} placeholder="https://teams.microsoft.com/l/meetup-join/…" />
                {err('meetingLink')}
                <p className="text-xs text-gray-500 mt-1 flex items-center gap-1"><Lock size={12} /> Private — never shown on the website. Only sent to registrants in the confirmation and reminder emails.</p>
              </div>
            </Card>

            <Card icon={ImageIcon} title="Poster & branding" description="Logos appear at the top of the event page. Leave a logo empty to show the name as text.">
              <ImageField label="Event poster" value={form.poster} folder="events" onChange={(v) => update('poster', v)} />
              <div className="space-y-3 pt-2 border-t border-gray-100">
                <span className={labelClass}>Partners</span>
                {form.partners.map((p, i) => (
                  <div key={i} className="flex flex-col sm:flex-row sm:items-start gap-3 p-3 rounded-lg border border-gray-200">
                    <ImageField value={p.logo} folder="events" aspect="aspect-[3/2]" onChange={(v) => updatePartner(i, { logo: v })} />
                    <div className="flex-1 flex items-start gap-2">
                      <input className={inputClass} value={p.name} placeholder="Partner name" onChange={(e) => updatePartner(i, { name: e.target.value })} />
                      <button type="button" onClick={() => update('partners', form.partners.filter((_, idx) => idx !== i))} className="p-2 text-gray-400 hover:text-red-600" aria-label="Remove partner"><Trash2 size={16} /></button>
                    </div>
                  </div>
                ))}
                {form.partners.length < 6 && (
                  <button type="button" onClick={() => update('partners', [...form.partners, { name: '', logo: {} }])} className="inline-flex items-center gap-1.5 text-sm text-secondary font-medium"><Plus size={15} /> Add partner</button>
                )}
              </div>
            </Card>

            <Card icon={Phone} title="Contact & footer">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelClass}>Contact email</label>
                  <input className={inputClass} value={form.contactEmail} onChange={(e) => update('contactEmail', e.target.value)} />
                </div>
                <div>
                  <label className={labelClass}>Contact phone</label>
                  <input className={inputClass} value={form.contactPhone} onChange={(e) => update('contactPhone', e.target.value)} />
                </div>
              </div>
              <div>
                <label className={labelClass}>Footer note</label>
                <textarea rows={2} className={inputClass} value={form.footerNote} onChange={(e) => update('footerNote', e.target.value)} />
              </div>
              <div>
                <label className={labelClass}>Disclaimer</label>
                <textarea rows={3} className={inputClass} value={form.disclaimer} onChange={(e) => update('disclaimer', e.target.value)} />
              </div>
            </Card>
          </div>

          {/* Right column */}
          <div className="space-y-4 sm:space-y-6 xl:sticky xl:top-4">
            <Card icon={Globe} title="Publishing">
              <div>
                <label className={labelClass}>Status</label>
                <select className={inputClass} value={form.status} onChange={(e) => update('status', e.target.value)}>
                  <option value="draft">Draft (hidden)</option>
                  <option value="published">Published</option>
                </select>
              </div>
              <Toggle checked={form.featuredOnHome} onChange={(v) => update('featuredOnHome', v)} label="Feature on homepage" description="Shows a banner for this event on the Home page." />
              <Toggle checked={form.registrationOpen} onChange={(v) => update('registrationOpen', v)} label="Registration open" description="Closes automatically when the event ends." />
              <div>
                <label className={labelClass}>Register button text</label>
                <input className={inputClass} value={form.registerButtonText} onChange={(e) => update('registerButtonText', e.target.value)} />
              </div>
              <div className="pt-3 border-t border-gray-100 space-y-3">
                <p className="text-xs text-gray-500">After the event or when registration is closed, the register button is replaced with:</p>
                <div>
                  <label className={labelClass}>Button text</label>
                  <input className={inputClass} value={form.closedButtonText} onChange={(e) => update('closedButtonText', e.target.value)} />
                </div>
                <div>
                  <label className={labelClass}>Button link</label>
                  <input className={inputClass} value={form.closedButtonLink} onChange={(e) => update('closedButtonLink', e.target.value)} placeholder="/contact" />
                </div>
              </div>
            </Card>

            <Card icon={Mail} title="Emails" description="Uses the SMTP settings under Email / SMTP.">
              <div>
                <label className={labelClass}>Send registration alerts to</label>
                <input className={inputClass} value={form.notifyRecipientsText} onChange={(e) => update('notifyRecipientsText', e.target.value)} placeholder="Leave blank to use the enquiry recipients" />
              </div>
              <div>
                <span className={labelClass}>Reminder emails to registrants</span>
                <div className="grid grid-cols-2 gap-2">
                  {REMINDER_OPTIONS.map((r) => (
                    <label key={r.hours} className="flex items-center gap-2 text-sm text-gray-700">
                      <input type="checkbox" className="accent-[#a07127]" checked={form.reminderHours.includes(r.hours)} onChange={() => toggleReminder(r.hours)} />
                      {r.label}
                    </label>
                  ))}
                </div>
              </div>
              <div className="pt-3 border-t border-gray-100 space-y-2">
                <span className={labelClass}>Send a test email</span>
                {isNew || hasChanges ? (
                  <p className="text-xs text-gray-500">Save the event first; tests use the saved details.</p>
                ) : (
                  <>
                    <input className={inputClass} type="email" value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="you@example.com" />
                    <div className="grid grid-cols-2 gap-2">
                      {['confirmation', 'reminder'].map((type) => (
                        <button key={type} type="button" onClick={() => handleTest(type)} disabled={!!testing || !testTo}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-white text-sm hover:bg-primary-dark disabled:opacity-50 capitalize">
                          {testing === type ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />} {type}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </Card>
          </div>
        </div>
      </div>

      {!isNew && <StickySaveBar hasChanges={hasChanges} onSave={handleSave} onReset={() => { setForm(original); setFieldErrors({}); }} saving={saving} />}
    </>
  );
};

export default EventEditor;
