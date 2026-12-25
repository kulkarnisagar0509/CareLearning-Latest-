import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Image,
  Users,
  Mail,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertCircle,
  ClipboardList,
  CalendarDays,
  ArrowRight,
  Plus
} from 'lucide-react';
import { pagesAPI, contactAPI, mediaAPI, applicationsAPI, eventsAPI } from '../services/api';
import { formatEventDate, hasEventEnded } from '../utils/eventTime';

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    pages: 0,
    contacts: 0,
    media: 0,
    newContacts: 0,
    applications: 0,
    newApplications: 0
  });
  const [nextEvent, setNextEvent] = useState(null);
  const [upcomingEvents, setUpcomingEvents] = useState(0);
  const [recentContacts, setRecentContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError(null);

    try {
      // Fetch data in parallel
      const [pagesRes, contactsRes, mediaRes, applicationsRes, eventsRes] = await Promise.allSettled([
        pagesAPI.getAllPages(),
        contactAPI.getStats(),
        mediaAPI.getStats(),
        applicationsAPI.getStats(),
        eventsAPI.getAll()
      ]);

      const newStats = { ...stats };

      if (pagesRes.status === 'fulfilled') {
        newStats.pages = pagesRes.value?.data?.length || 0;
      }

      if (contactsRes.status === 'fulfilled') {
        newStats.contacts = contactsRes.value?.data?.total || 0;
        newStats.newContacts = contactsRes.value?.data?.byStatus?.new || 0;
        setRecentContacts(contactsRes.value?.data?.recent || []);
      }

      if (mediaRes.status === 'fulfilled') {
        newStats.media = mediaRes.value?.data?.total || 0;
      }

      if (applicationsRes.status === 'fulfilled') {
        newStats.applications = applicationsRes.value?.data?.total || 0;
        newStats.newApplications = applicationsRes.value?.data?.byStatus?.new || 0;
      }

      if (eventsRes.status === 'fulfilled') {
        const upcoming = (eventsRes.value?.data || [])
          .filter((e) => !hasEventEnded(e))
          .sort((a, b) => new Date(a.startAt) - new Date(b.startAt));
        setUpcomingEvents(upcoming.length);
        setNextEvent(upcoming[0] || null);
      }

      setStats(newStats);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: 'Total Pages',
      value: stats.pages,
      icon: FileText,
      color: 'bg-primary-dark',
      link: '/admin/pages/home'
    },
    {
      title: 'Contact Submissions',
      value: stats.contacts,
      icon: Mail,
      color: 'bg-secondary',
      link: '/admin/contacts'
    },
    // {
    //   title: 'Media Files',
    //   value: stats.media,
    //   icon: Image,
    //   color: 'bg-blue-500',
    //   link: '/admin/media'
    // },
    {
      title: 'New Messages',
      value: stats.newContacts,
      icon: AlertCircle,
      color: 'bg-orange-500',
      link: '/admin/contacts'
    }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Error message */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Stats cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, index) => (
          <Link
            key={index}
            to={stat.link}
            className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 ${stat.color} rounded-lg flex items-center justify-center`}>
                <stat.icon size={24} className="text-white" />
              </div>
              <div>
                <p className="text-sm text-gray-500">{stat.title}</p>
                <p className="text-2xl font-bold text-primary">{stat.value}</p>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Quick actions */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-6">
        <h2 className="text-lg font-semibold text-primary mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              title: 'Contact Forms',
              description: 'Enquiries from the Contact and Careers pages',
              icon: Mail,
              link: '/admin/contacts',
              total: stats.contacts,
              totalLabel: 'total',
              badge: stats.newContacts,
              badgeLabel: 'new',
              cta: 'View messages'
            },
            {
              title: 'Applications',
              description: 'Program applications from the website',
              icon: ClipboardList,
              link: '/admin/applications',
              total: stats.applications,
              totalLabel: 'total',
              badge: stats.newApplications,
              badgeLabel: 'new',
              cta: 'Review applications'
            },
            {
              title: 'Manage Events',
              description: nextEvent
                ? `Next: ${nextEvent.title}`
                : 'Create event pages and track registrations',
              icon: CalendarDays,
              link: '/admin/events',
              total: upcomingEvents,
              totalLabel: 'upcoming',
              badge: nextEvent?.registrationCount || 0,
              badgeLabel: 'registered',
              badgeTone: 'green',
              cta: 'Open events'
            }
          ].map((action) => (
            <Link
              key={action.title}
              to={action.link}
              className="group relative flex flex-col p-5 rounded-xl border border-gray-200 bg-gradient-to-br from-white to-gray-50 hover:border-secondary hover:shadow-md transition-all"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="w-11 h-11 rounded-lg bg-primary text-white flex items-center justify-center">
                  <action.icon size={22} />
                </div>
                {action.badge > 0 && (
                  <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${action.badgeTone === 'green' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                    {action.badge} {action.badgeLabel}
                  </span>
                )}
              </div>
              <h3 className="mt-4 font-semibold text-gray-900">{action.title}</h3>
              <p className="text-sm text-gray-500 mt-1 line-clamp-2 min-h-[2.5rem]">{action.description}</p>
              {action.title === 'Manage Events' && nextEvent && (
                <p className="text-xs text-gray-500 mt-1">{formatEventDate(nextEvent, { weekday: 'short', month: 'short' })}</p>
              )}
              <div className="mt-4 flex items-center justify-between">
                <span className="text-sm text-gray-600">
                  <span className="text-xl font-bold text-primary mr-1">{action.total}</span>
                  {action.totalLabel}
                </span>
                <span className="inline-flex items-center gap-1 text-sm font-medium text-secondary group-hover:gap-2 transition-all">
                  {action.cta} <ArrowRight size={16} />
                </span>
              </div>
            </Link>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link to="/admin/events/new" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-secondary text-white text-sm hover:bg-secondary-dark">
            <Plus size={16} /> New Event
          </Link>
          <Link to="/admin/pages/home" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-200 text-sm text-gray-700 hover:bg-gray-50">
            <FileText size={16} /> Edit Home Page
          </Link>
        </div>
      </div>

      {/* Page editors overview */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-primary mb-4">Page Editors</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { name: 'Home', path: '/admin/pages/home', icon: FileText },
            { name: 'About', path: '/admin/pages/about', icon: FileText },

            { name: 'Care-Ed', path: '/admin/pages/care-ed', icon: FileText },
            { name: 'Contact', path: '/admin/pages/contact', icon: FileText }
          ].map((page, index) => (
            <Link
              key={index}
              to={page.path}
              className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <page.icon size={20} className="text-primary" />
              <div className="flex-1">
                <span className="font-medium">{page.name}</span>
                <p className="text-sm text-gray-500">Edit {page.name.toLowerCase()} page content</p>
              </div>
              <CheckCircle size={18} className="text-green-500" />
            </Link>
          ))}
        </div>
      </div>

      {/* Recent activity */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-primary mb-4">Recent Activity</h2>
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
            <Clock size={18} className="text-gray-400" />
            <div className="flex-1">
              <p className="font-medium">Welcome to the Admin Panel</p>
              <p className="text-sm text-gray-500">You can manage all your content from here</p>
            </div>
          </div>
          {stats.newApplications > 0 && (
            <div className="flex items-center gap-3 p-3 bg-orange-50 rounded-lg">
              <ClipboardList size={18} className="text-orange-500" />
              <div className="flex-1">
                <p className="font-medium">You have {stats.newApplications} new application(s)</p>
                <Link to="/admin/applications" className="text-sm text-secondary hover:underline">
                  Review applications
                </Link>
              </div>
            </div>
          )}
          {stats.newContacts > 0 && (
            <div className="flex items-center gap-3 p-3 bg-orange-50 rounded-lg">
              <AlertCircle size={18} className="text-orange-500" />
              <div className="flex-1">
                <p className="font-medium">You have {stats.newContacts} new message(s)</p>
                <Link to="/admin/contacts" className="text-sm text-secondary hover:underline">
                  View messages
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;