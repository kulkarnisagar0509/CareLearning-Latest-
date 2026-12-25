import { Fragment, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2, Download, Search, AlertTriangle, Trash2, Users, MailCheck, Bell } from 'lucide-react';
import { eventsAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatEventDate } from '../../utils/eventTime';

const csvCell = (v) => {
  const s = String(v ?? '');
  // Prefix formula-like values so spreadsheets don't execute them
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

const formatDateTime = (d) => new Date(d).toLocaleString('en-CA', { dateStyle: 'medium', timeStyle: 'short' });

const EventRegistrations = () => {
  const { id } = useParams();
  const { admin } = useAuth();
  const [event, setEvent] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [showCancelled, setShowCancelled] = useState(false);
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    Promise.all([eventsAPI.getById(id), eventsAPI.getRegistrations(id)])
      .then(([e, r]) => { setEvent(e.data); setRegistrations(r.data || []); })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return registrations.filter((r) =>
      (showCancelled || r.status === 'registered') &&
      (!q || [r.name, r.email, r.phone, r.province].some((v) => v?.toLowerCase().includes(q))));
  }, [registrations, query, showCancelled]);

  const activeCount = registrations.filter((r) => r.status === 'registered').length;

  const exportCsv = () => {
    const headers = ['Name', 'Email', 'Phone', 'Province/Territory', 'Current status', 'Interests', 'Questions', 'Status', 'Confirmation sent', 'Reminders sent (hours before)', 'Registered at'];
    const rows = visible.map((r) => [
      r.name, r.email, r.phone, r.province, r.currentStatus, (r.interests || []).join('; '), r.questions, r.status,
      r.confirmationSentAt ? formatDateTime(r.confirmationSentAt) : '', (r.remindersSent || []).join('; '), formatDateTime(r.createdAt)
    ]);
    const csv = [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
    const blob = new Blob([String.fromCharCode(0xfeff) + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${event?.slug || 'event'}-registrations.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const setStatus = async (reg, status) => {
    try {
      const res = await eventsAPI.updateRegistrationStatus(reg._id, status);
      setRegistrations((list) => list.map((r) => (r._id === reg._id ? res.data : r)));
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (reg) => {
    if (!window.confirm(`Permanently delete ${reg.name}'s registration?`)) return;
    try {
      await eventsAPI.deleteRegistration(reg._id);
      setRegistrations((list) => list.filter((r) => r._id !== reg._id));
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 size={32} className="animate-spin text-primary" /></div>;

  return (
    <div className="space-y-4 sm:space-y-6 px-3 sm:px-0 pb-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <Link to={`/admin/events/${id}`} className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-primary mb-1"><ArrowLeft size={14} /> Back to event</Link>
          <h2 className="text-xl sm:text-2xl font-bold text-primary">Registrations</h2>
          {event && <p className="text-xs sm:text-sm text-gray-500 mt-0.5 truncate">{event.title} · {formatEventDate(event)}</p>}
        </div>
        <button onClick={exportCsv} disabled={!visible.length} className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-secondary hover:bg-secondary-dark text-white rounded-lg disabled:opacity-50 text-sm">
          <Download size={16} /> Export CSV
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 px-4 py-3 rounded-lg text-sm border bg-red-50 border-red-200 text-red-700"><AlertTriangle size={18} /> {error}</div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
          <Users className="text-secondary" size={22} />
          <div><p className="text-2xl font-bold text-gray-900">{activeCount}</p><p className="text-xs text-gray-500">Registered</p></div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
          <MailCheck className="text-secondary" size={22} />
          <div><p className="text-2xl font-bold text-gray-900">{registrations.filter((r) => r.confirmationSentAt).length}</p><p className="text-xs text-gray-500">Confirmations sent</p></div>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 flex items-center gap-3">
          <Bell className="text-secondary" size={22} />
          <div><p className="text-2xl font-bold text-gray-900">{registrations.filter((r) => r.remindersSent?.length).length}</p><p className="text-xs text-gray-500">Reminded</p></div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, email, phone, province…"
            className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary outline-none text-sm" />
        </div>
        <label className="flex items-center gap-2 text-sm text-gray-700">
          <input type="checkbox" checked={showCancelled} onChange={(e) => setShowCancelled(e.target.checked)} /> Show cancelled
        </label>
      </div>

      {visible.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-500">No registrations yet.</div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-gray-600">
              <tr>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 font-medium hidden md:table-cell">Province</th>
                <th className="px-4 py-3 font-medium hidden lg:table-cell">Status in Canada</th>
                <th className="px-4 py-3 font-medium hidden md:table-cell">Registered</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {visible.map((r) => (
                <Fragment key={r._id}>
                  <tr className={`align-top ${r.status === 'cancelled' ? 'opacity-50' : ''}`}>
                    <td className="px-4 py-3">
                      <button onClick={() => setExpanded(expanded === r._id ? null : r._id)} className="font-medium text-gray-900 hover:text-primary text-left">{r.name}</button>
                      {r.status === 'cancelled' && <span className="ml-2 text-xs text-red-600">cancelled</span>}
                    </td>
                    <td className="px-4 py-3">
                      <a href={`mailto:${r.email}`} className="block text-primary break-all">{r.email}</a>
                      <span className="text-gray-500">{r.phone}</span>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell text-gray-700">{r.province || '—'}</td>
                    <td className="px-4 py-3 hidden lg:table-cell text-gray-700">{r.currentStatus || '—'}</td>
                    <td className="px-4 py-3 hidden md:table-cell text-gray-500 whitespace-nowrap">{formatDateTime(r.createdAt)}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button onClick={() => setStatus(r, r.status === 'registered' ? 'cancelled' : 'registered')} className="text-xs px-2 py-1 rounded border border-gray-200 hover:bg-gray-50">
                        {r.status === 'registered' ? 'Cancel' : 'Restore'}
                      </button>
                      {admin?.role === 'super_admin' && (
                        <button onClick={() => remove(r)} className="ml-1 p-1 text-gray-400 hover:text-red-600 align-middle" aria-label={`Delete ${r.name}`}><Trash2 size={15} /></button>
                      )}
                    </td>
                  </tr>
                  {expanded === r._id && (
                    <tr className="bg-gray-50">
                      <td colSpan={6} className="px-4 py-3 text-gray-700 space-y-1">
                        <p><span className="font-medium">Interests:</span> {(r.interests || []).join(', ') || '—'}</p>
                        <p className="whitespace-pre-wrap"><span className="font-medium">Questions:</span> {r.questions || '—'}</p>
                        <p className="text-xs text-gray-500">
                          Confirmation: {r.confirmationSentAt ? formatDateTime(r.confirmationSentAt) : 'not sent'} ·
                          Reminders sent: {r.remindersSent?.length ? r.remindersSent.map((h) => `${h}h`).join(', ') : 'none'}
                        </p>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default EventRegistrations;
