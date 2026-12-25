import { useState } from 'react';
import { CheckCircle2, Loader2, AlertTriangle, Send } from 'lucide-react';
import { eventsAPI } from '../../services/api';

// Must match the lists in the backend EventRegistration model.
// Placeholders until the client confirms the final form fields.
const PROVINCES = [
  'Alberta', 'British Columbia', 'Manitoba', 'New Brunswick', 'Newfoundland and Labrador',
  'Northwest Territories', 'Nova Scotia', 'Nunavut', 'Ontario', 'Prince Edward Island',
  'Quebec', 'Saskatchewan', 'Yukon', 'Outside Canada'
];
const CURRENT_STATUSES = [
  'Work permit', 'Study permit', 'Permanent resident', 'Canadian citizen', 'Visitor', 'Other'
];
const INTERESTS = [
  'Healthcare training',
  'Construction training',
  'French language & test preparation',
  'Career counselling',
  'Moving to New Brunswick',
  'Permanent residence pathways'
];

const EMPTY = {
  name: '', email: '', phone: '', province: '', currentStatus: '',
  interests: [], questions: '', consent: false, website: ''
};

const input = 'w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary/30 focus:border-primary outline-none bg-white text-gray-800 placeholder:text-gray-400';
const labelCls = 'block text-sm font-medium text-gray-700 mb-1.5';

const EventRegistrationForm = ({ event }) => {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [serverError, setServerError] = useState('');

  const set = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  const toggleInterest = (value) =>
    set('interests', form.interests.includes(value)
      ? form.interests.filter((i) => i !== value)
      : [...form.interests, value]);

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Please enter your full name';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'Please enter a valid email';
    if (!/^[0-9+()\-.\s]{7,}$/.test(form.phone.trim())) e.phone = 'Please enter a valid phone number';
    if (!form.consent) e.consent = 'Please agree so we can send you the session details';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    setServerError('');
    if (!validate()) return;
    setSubmitting(true);
    try {
      const res = await eventsAPI.register(event.slug, { ...form, name: form.name.trim(), email: form.email.trim() });
      setResult(res);
      setForm(EMPTY);
    } catch (err) {
      setServerError(err.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <div className="text-center py-10 px-4" role="status">
        <div className="w-16 h-16 rounded-full bg-green-100 text-green-600 flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 size={34} />
        </div>
        <h3 className="text-2xl font-bold text-primary mb-3">
          {result.data?.alreadyRegistered ? 'You’re already registered' : 'You’re registered!'}
        </h3>
        <p className="text-gray-600 max-w-md mx-auto">{result.message}</p>
        <p className="text-sm text-gray-500 mt-4 max-w-md mx-auto">
          Don’t see the email? Check your spam or promotions folder, or contact us at{' '}
          <a className="text-primary font-medium" href={`mailto:${event.contactEmail}`}>{event.contactEmail}</a>.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {/* Honeypot — hidden from people, filled by bots */}
      <div className="hidden" aria-hidden="true">
        <label>Website<input tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => set('website', e.target.value)} /></label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="md:col-span-2">
          <label htmlFor="ev-name" className={labelCls}>Full name <span className="text-primary">*</span></label>
          <input id="ev-name" className={input} value={form.name} onChange={(e) => set('name', e.target.value)} autoComplete="name" aria-invalid={!!errors.name} />
          {errors.name && <p className="text-sm text-red-600 mt-1">{errors.name}</p>}
        </div>
        <div>
          <label htmlFor="ev-email" className={labelCls}>Email <span className="text-primary">*</span></label>
          <input id="ev-email" type="email" className={input} value={form.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" aria-invalid={!!errors.email} />
          {errors.email && <p className="text-sm text-red-600 mt-1">{errors.email}</p>}
        </div>
        <div>
          <label htmlFor="ev-phone" className={labelCls}>Phone <span className="text-primary">*</span></label>
          <input id="ev-phone" type="tel" className={input} value={form.phone} onChange={(e) => set('phone', e.target.value)} autoComplete="tel" aria-invalid={!!errors.phone} />
          {errors.phone && <p className="text-sm text-red-600 mt-1">{errors.phone}</p>}
        </div>
        <div>
          <label htmlFor="ev-province" className={labelCls}>Province / territory you live in</label>
          <select id="ev-province" className={input} value={form.province} onChange={(e) => set('province', e.target.value)}>
            <option value="">Select…</option>
            {PROVINCES.map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="ev-status" className={labelCls}>Current status in Canada</label>
          <select id="ev-status" className={input} value={form.currentStatus} onChange={(e) => set('currentStatus', e.target.value)}>
            <option value="">Select…</option>
            {CURRENT_STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
      </div>

      <fieldset>
        <legend className={labelCls}>I’m interested in <span className="text-gray-400 font-normal">(optional)</span></legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {INTERESTS.map((item) => {
            const checked = form.interests.includes(item);
            return (
              <label key={item} className={`flex items-center gap-3 px-4 py-3 rounded-xl border cursor-pointer text-sm transition-colors ${checked ? 'border-primary bg-primary-muted text-primary' : 'border-gray-200 hover:border-gray-300 text-gray-700'}`}>
                <input type="checkbox" className="w-4 h-4 accent-[#9e121a]" checked={checked} onChange={() => toggleInterest(item)} />
                {item}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div>
        <label htmlFor="ev-questions" className={labelCls}>Questions for our team <span className="text-gray-400 font-normal">(optional)</span></label>
        <textarea id="ev-questions" rows={3} className={input} value={form.questions} onChange={(e) => set('questions', e.target.value)} maxLength={2000} />
      </div>

      <div>
        <label className="flex items-start gap-3 cursor-pointer text-sm text-gray-700">
          <input type="checkbox" className="w-4 h-4 mt-0.5 accent-[#9e121a]" checked={form.consent} onChange={(e) => set('consent', e.target.checked)} aria-invalid={!!errors.consent} />
          <span>I agree to receive emails from Care-Ed Learning Centre about this session, including the joining link and reminders. <span className="text-primary">*</span></span>
        </label>
        {errors.consent && <p className="text-sm text-red-600 mt-1 ml-7">{errors.consent}</p>}
      </div>

      {serverError && (
        <div className="flex items-start gap-2 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm" role="alert">
          <AlertTriangle size={18} className="flex-shrink-0 mt-0.5" />
          <span>{serverError}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark text-white px-8 py-4 rounded-full font-semibold transition-colors disabled:opacity-60 shadow-lg shadow-primary/20"
      >
        {submitting ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
        {submitting ? 'Registering…' : (event.registerButtonText || 'Register for Free')}
      </button>
    </form>
  );
};

export default EventRegistrationForm;
