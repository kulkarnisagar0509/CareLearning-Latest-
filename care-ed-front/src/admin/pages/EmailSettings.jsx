import { useState, useEffect } from 'react';
import { Save, Loader2, Mail, Send, Server, Inbox, CheckCircle2, AlertTriangle, Eye, EyeOff } from 'lucide-react';
import { settingsAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StickySaveBar from '../components/StickySaveBar';

const EMPTY_SETTINGS = {
  enabled: false,
  host: '',
  port: 587,
  secure: false,
  username: '',
  fromName: 'Care-Ed Learning Center',
  fromEmail: '',
  contactRecipients: '',
  notifyOnContact: true,
  applicationRecipients: '',
  notifyOnApplication: true
};

// The API stores recipients as arrays; the form edits them as comma separated text
const fromApi = (data) => ({
  ...EMPTY_SETTINGS,
  ...data,
  contactRecipients: (data.contactRecipients || []).join(', '),
  applicationRecipients: (data.applicationRecipients || []).join(', ')
});

const inputClass = 'w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary focus:border-secondary outline-none text-sm sm:text-base';

const Toggle = ({ checked, onChange, label, description }) => (
  <label className="flex items-start gap-3 cursor-pointer">
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 flex-shrink-0 rounded-full transition-colors mt-0.5 ${checked ? 'bg-secondary' : 'bg-gray-300'}`}
    >
      <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${checked ? 'translate-x-5' : 'translate-x-0.5'}`} />
    </button>
    <span>
      <span className="block text-sm font-medium text-gray-800">{label}</span>
      {description && <span className="block text-xs text-gray-500 mt-0.5">{description}</span>}
    </span>
  </label>
);

const Card = ({ icon, title, description, children }) => {
  const Icon = icon;
  return (
  <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6 space-y-4">
    <div className="flex items-start gap-3">
      <div className="w-9 h-9 rounded-lg bg-secondary/10 text-secondary flex items-center justify-center flex-shrink-0">
        <Icon size={18} />
      </div>
      <div>
        <h3 className="font-semibold text-primary">{title}</h3>
        {description && <p className="text-xs sm:text-sm text-gray-500 mt-0.5">{description}</p>}
      </div>
    </div>
    {children}
  </div>
  );
};

const EmailSettings = () => {
  const { admin } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [settings, setSettings] = useState(EMPTY_SETTINGS);
  const [original, setOriginal] = useState(EMPTY_SETTINGS);
  const [hasPassword, setHasPassword] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [testTo, setTestTo] = useState('');
  const [message, setMessage] = useState(null);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const response = await settingsAPI.getEmail();
        if (response.success) {
          const loaded = fromApi(response.data);
          setSettings(loaded);
          setOriginal(loaded);
          setHasPassword(response.data.hasPassword);
        }
      } catch (err) {
        setMessage({ type: 'error', text: err.message || 'Failed to load email settings' });
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, []);

  useEffect(() => {
    if (admin?.email) setTestTo((prev) => prev || admin.email);
  }, [admin]);

  const update = (field, value) => {
    setSettings((prev) => ({ ...prev, [field]: value }));
    setHasChanges(true);
  };

  const buildPayload = () => ({
    ...settings,
    port: Number(settings.port),
    ...(password ? { password } : {})
  });

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const response = await settingsAPI.updateEmail(buildPayload());
      if (response.success) {
        const saved = fromApi(response.data);
        setSettings(saved);
        setOriginal(saved);
        setHasPassword(response.data.hasPassword);
        setPassword('');
        setHasChanges(false);
        setMessage({ type: 'success', text: 'Email settings saved successfully' });
      }
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Failed to save email settings' });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setSettings(original);
    setPassword('');
    setHasChanges(false);
  };

  const handleTest = async () => {
    setTesting(true);
    setMessage(null);
    try {
      const response = await settingsAPI.testEmail({ ...buildPayload(), to: testTo });
      setMessage({ type: 'success', text: response.message || 'Test email sent' });
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Test email failed' });
    } finally {
      setTesting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 size={32} className="animate-spin text-primary" />
      </div>
    );
  }

  if (admin && admin.role !== 'super_admin') {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 text-center mx-3 sm:mx-0">
        <AlertTriangle size={36} className="mx-auto text-secondary mb-3" />
        <p className="text-gray-700">Only super admins can manage email / SMTP settings.</p>
      </div>
    );
  }

  return (
    <>
    <div className="space-y-4 sm:space-y-6 px-3 sm:px-0 pb-20">

      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-primary">Email / SMTP Settings</h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Receive website enquiries and program applications by email
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving || !hasChanges}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 bg-secondary hover:bg-secondary-dark text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
        >
          {saving ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save size={16} />
              Save Changes
            </>
          )}
        </button>
      </div>

      {message && (
        <div className={`flex items-start gap-2 px-4 py-3 rounded-lg text-sm border ${message.type === 'success'
          ? 'bg-green-50 border-green-200 text-green-700'
          : 'bg-red-50 border-red-200 text-red-700'}`}
        >
          {message.type === 'success' ? <CheckCircle2 size={18} className="flex-shrink-0" /> : <AlertTriangle size={18} className="flex-shrink-0" />}
          <span className="break-words">{message.text}</span>
        </div>
      )}

      {/* Master switch */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6">
        <Toggle
          checked={settings.enabled}
          onChange={(v) => update('enabled', v)}
          label="Enable email notifications"
          description="When off, submissions are still saved in the admin panel but no emails are sent."
        />
      </div>

      {/* SMTP server */}
      <Card icon={Server} title="SMTP Server" description="Works with any SMTP provider. Enter the details from your email provider; the password is stored encrypted.">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">SMTP Host</label>
            <input className={inputClass} value={settings.host} onChange={(e) => update('host', e.target.value)} placeholder="smtp.example.com" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Port</label>
            <input className={inputClass} type="number" min="1" max="65535" value={settings.port} onChange={(e) => update('port', e.target.value)} />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Encryption</label>
          <select
            className={inputClass}
            value={settings.secure ? 'ssl' : 'starttls'}
            onChange={(e) => update('secure', e.target.value === 'ssl')}
          >
            <option value="starttls">STARTTLS (usually port 587)</option>
            <option value="ssl">SSL / TLS (usually port 465)</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
            <input className={inputClass} value={settings.username} onChange={(e) => update('username', e.target.value)} placeholder="you@carelearning.ca" autoComplete="off" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <div className="relative">
              <input
                className={`${inputClass} pr-10`}
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => { setPassword(e.target.value); setHasChanges(true); }}
                placeholder={hasPassword ? '•••••••• (saved, leave blank to keep)' : 'SMTP password or app password'}
                autoComplete="new-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-1">If your provider uses 2-step verification, you may need an app password.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">From Name</label>
            <input className={inputClass} value={settings.fromName} onChange={(e) => update('fromName', e.target.value)} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">From Email</label>
            <input className={inputClass} type="email" value={settings.fromEmail} onChange={(e) => update('fromEmail', e.target.value)} placeholder="Defaults to the username" />
          </div>
        </div>
      </Card>

      {/* Recipients */}
      <Card icon={Inbox} title="Notification Recipients" description="Separate multiple addresses with commas.">
        <div className="space-y-3">
          <Toggle
            checked={settings.notifyOnContact}
            onChange={(v) => update('notifyOnContact', v)}
            label="Enquiry forms"
            description="Contact page and Careers page forms"
          />
          <input
            className={inputClass}
            value={settings.contactRecipients}
            onChange={(e) => update('contactRecipients', e.target.value)}
            placeholder="info@carelearning.ca, admissions@carelearning.ca"
          />
        </div>
        <div className="space-y-3 pt-4 border-t border-gray-100">
          <Toggle
            checked={settings.notifyOnApplication}
            onChange={(v) => update('notifyOnApplication', v)}
            label="Program applications"
            description="“Apply Now” form on program pages"
          />
          <input
            className={inputClass}
            value={settings.applicationRecipients}
            onChange={(e) => update('applicationRecipients', e.target.value)}
            placeholder="admissions@carelearning.ca"
          />
        </div>
      </Card>

      {/* Test */}
      <Card icon={Mail} title="Send Test Email" description="Uses the values currently on this page, including unsaved changes.">
        <div className="flex flex-col sm:flex-row gap-3">
          <input className={`${inputClass} flex-1`} type="email" value={testTo} onChange={(e) => setTestTo(e.target.value)} placeholder="Send test to…" />
          <button
            onClick={handleTest}
            disabled={testing || !settings.host}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 bg-primary hover:bg-primary-dark text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base"
          >
            {testing ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            {testing ? 'Sending...' : 'Send Test'}
          </button>
        </div>
      </Card>
    </div>

    <StickySaveBar hasChanges={hasChanges} onSave={handleSave} onReset={handleReset} saving={saving} />
    </>
  );
};

export default EmailSettings;
