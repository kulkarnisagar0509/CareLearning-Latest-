import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Loader2, CalendarDays, Users, Pencil, ExternalLink, Star, AlertTriangle, Trash2 } from 'lucide-react';
import { eventsAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatEventDate, formatEventTimes, hasEventEnded, isRegistrationOpen } from '../../utils/eventTime';

const StatusBadge = ({ event }) => {
  if (event.status !== 'published') return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700">Draft</span>;
  if (hasEventEnded(event)) return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-slate-200 text-slate-700">Ended</span>;
  if (!isRegistrationOpen(event)) return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-800">Registration closed</span>;
  return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">Live · registration open</span>;
};

const EventsList = () => {
  const { admin } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await eventsAPI.getAll();
      setEvents(res.data || []);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (event) => {
    if (!window.confirm(`Delete "${event.title}" and all ${event.registrationCount} registrations? This cannot be undone.`)) return;
    try {
      await eventsAPI.delete(event._id);
      setEvents((list) => list.filter((e) => e._id !== event._id));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6 px-3 sm:px-0 pb-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-primary">Events</h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">Event pages, homepage feature, registrations and reminder emails</p>
        </div>
        <Link to="/admin/events/new" className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 bg-secondary hover:bg-secondary-dark text-white rounded-lg text-sm sm:text-base">
          <Plus size={16} /> New Event
        </Link>
      </div>

      {error && (
        <div className="flex items-start gap-2 px-4 py-3 rounded-lg text-sm border bg-red-50 border-red-200 text-red-700">
          <AlertTriangle size={18} className="flex-shrink-0" /> {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-48"><Loader2 size={32} className="animate-spin text-primary" /></div>
      ) : events.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-10 text-center">
          <CalendarDays size={40} className="mx-auto text-gray-300 mb-3" />
          <p className="text-gray-600">No events yet.</p>
          <Link to="/admin/events/new" className="inline-flex items-center gap-2 mt-4 text-secondary font-medium"><Plus size={16} /> Create the first event</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {events.map((event) => {
            const t = formatEventTimes(event)[0];
            return (
              <div key={event._id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <StatusBadge event={event} />
                    {event.featuredOnHome && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-secondary/10 text-secondary"><Star size={12} /> On homepage</span>
                    )}
                    {!event.meetingLink && event.status === 'published' && !hasEventEnded(event) && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700"><AlertTriangle size={12} /> No Teams link</span>
                    )}
                  </div>
                  <h3 className="font-semibold text-gray-900 truncate">{event.title}</h3>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {formatEventDate(event, { weekday: 'short', month: 'short' })}{t ? ` · ${t.time} (${t.short})` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/admin/events/${event._id}/registrations`} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 text-sm text-gray-700 hover:bg-gray-50">
                    <Users size={15} /> {event.registrationCount} registered
                  </Link>
                  <a href={`/events/${event.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 text-sm text-gray-700 hover:bg-gray-50">
                    <ExternalLink size={15} /> {event.status === 'published' ? 'View' : 'Preview'}
                  </a>
                  <Link to={`/admin/events/${event._id}`} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-primary text-white text-sm hover:bg-primary-dark">
                    <Pencil size={15} /> Edit
                  </Link>
                  {admin?.role === 'super_admin' && (
                    <button onClick={() => handleDelete(event)} className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50" aria-label={`Delete ${event.title}`}>
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default EventsList;
