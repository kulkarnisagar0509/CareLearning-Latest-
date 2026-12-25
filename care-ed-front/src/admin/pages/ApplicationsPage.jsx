import { useState, useEffect } from 'react';
import {
  ClipboardList,
  Search,
  Eye,
  Trash2,
  RefreshCw,
  Clock,
  XCircle,
  FileText,
  ExternalLink
} from 'lucide-react';
import { applicationsAPI } from '../../services/api';

const DOC_LABELS = {
  hsDiploma: 'High School Diploma',
  nursingLicence: 'Nursing Licence',
  photo: 'Passport Photo'
};

const DetailGroup = ({ title, rows }) => {
  const visible = rows.filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '');
  if (!visible.length) return null;
  return (
    <div>
      <h3 className="text-sm font-semibold text-primary mb-2">{title}</h3>
      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 bg-gray-50 rounded-lg p-3 sm:p-4">
        {visible.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs text-gray-500">{label}</dt>
            <dd className="text-sm font-medium text-gray-900 break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
};

// Every field captured by the full student application form (/apply-now)
const FullApplicationDetails = ({ app, sin, onRevealSin }) => {
  const d = app.details || {};
  const sinValue = (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span className="font-mono">{sin.value || (d.sinLast3 ? `***-***-${d.sinLast3}` : '—')}</span>
      {!sin.value && d.sinLast3 && (
        <button
          type="button"
          onClick={onRevealSin}
          disabled={sin.loading}
          className="text-xs px-2 py-0.5 rounded bg-gray-200 hover:bg-gray-300 text-gray-700 disabled:opacity-50"
        >
          {sin.loading ? 'Loading…' : 'Reveal'}
        </button>
      )}
      {sin.error && <span className="text-xs text-red-600 font-normal">{sin.error}</span>}
    </span>
  );

  return (
    <div className="space-y-5 pt-2">
      <DetailGroup title="Applicant" rows={[
        ['Salutation', d.salutation],
        ['First Name', d.firstName],
        ['Last Name', d.lastName],
        ['Home Phone', d.homePhone],
        ['Mobile', d.mobilePhone],
        ['Gender', d.gender],
        ['Date of Birth', d.dateOfBirth],
        ['SIN', sinValue],
        ['Employer Directed to Apply', d.employerDirected],
        ['Holds Nursing Licence', d.hasNursingLicence],
        ['Licence Number', d.nursingLicenceNumber],
        ['Licence Province', d.nursingLicenceProvince]
      ]} />
      <DetailGroup title="Address" rows={[
        ['Address Line 1', d.address1],
        ['Address Line 2', d.address2],
        ['City', d.city],
        ['Province / State', d.province],
        ['Postal Code', d.postalCode],
        ['Country', d.country]
      ]} />
      <DetailGroup title="Program & Education" rows={[
        ['Desired Start', [d.startMonth, d.startYear].filter(Boolean).join(' ')],
        ['High School Grad Date', d.highSchoolGradDate],
        ['Highest Education', d.educationLevel],
        ['Consent to Contact', d.consent ? 'Yes' : 'No']
      ]} />
      <div>
        <h3 className="text-sm font-semibold text-primary mb-2">Documents</h3>
        {app.documents?.length ? (
          <ul className="space-y-2">
            {app.documents.map((doc) => (
              <li key={doc._id || doc.url}>
                <a
                  href={doc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg border border-gray-200 hover:border-secondary hover:bg-secondary/5 text-sm"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <FileText size={16} className="text-secondary shrink-0" />
                    <span className="font-medium">{DOC_LABELS[doc.docType] || doc.docType}</span>
                    <span className="text-gray-500 truncate">{doc.originalName}</span>
                  </span>
                  <ExternalLink size={14} className="text-gray-400 shrink-0" />
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-gray-500">No documents uploaded</p>
        )}
      </div>
    </div>
  );
};

const ApplicationsPage = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [sin, setSin] = useState({ value: null, loading: false, error: null });

  useEffect(() => {
    fetchApplications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, typeFilter, page]);

  // Reset the revealed SIN whenever a different application is opened
  useEffect(() => {
    setSin({ value: null, loading: false, error: null });
  }, [selected?._id]);

  const handleRevealSin = async () => {
    setSin({ value: null, loading: true, error: null });
    try {
      const res = await applicationsAPI.revealSin(selected._id);
      setSin({ value: res.data?.sin, loading: false, error: null });
    } catch (err) {
      setSin({ value: null, loading: false, error: err.message || 'Only super admins can view the SIN' });
    }
  };

  // Open the detail view; the GET also marks a "new" application as read
  const openDetails = async (app) => {
    setSelected(app);
    try {
      const res = await applicationsAPI.getById(app._id);
      if (res.success) {
        setSelected(res.data);
        if (app.status === 'new') {
          setApplications((list) => list.map((a) => (a._id === app._id ? { ...a, status: res.data.status } : a)));
        }
      }
    } catch (err) {
      console.error('Load application error:', err);
    }
  };

  const fetchApplications = async () => {
    setLoading(true);
    setError(null);

    try {
      const params = { page, limit: 10 };
      if (statusFilter) params.status = statusFilter;
      if (typeFilter) params.type = typeFilter;
      if (search) params.search = search;

      const response = await applicationsAPI.getAll(params);

      if (response.success) {
        setApplications(response.data);
        setTotalPages(response.pagination?.totalPages || 1);
      }
    } catch (err) {
      setError(err.message || 'Failed to load applications');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchApplications();
  };

  const handleStatusUpdate = async (id, status) => {
    try {
      await applicationsAPI.updateStatus(id, status);
      fetchApplications();
    } catch (err) {
      console.error('Status update error:', err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this application?')) {
      return;
    }

    try {
      await applicationsAPI.delete(id);
      fetchApplications();
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      new: 'bg-blue-100 text-blue-800',
      read: 'bg-yellow-100 text-yellow-800',
      responded: 'bg-green-100 text-green-800',
      closed: 'bg-gray-100 text-gray-800'
    };

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[status] || styles.new}`}>
        {status?.charAt(0).toUpperCase() + status?.slice(1)}
      </span>
    );
  };

  const getTypeBadge = (type) =>
    type === 'full' ? (
      <span className="px-2 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary">Full Application</span>
    ) : (
      <span className="px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600">Inquiry</span>
    );

  const formatDate = (date) =>
    new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

  return (
    <div className="space-y-4 sm:space-y-6 px-3 sm:px-0">

      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl sm:text-2xl font-bold text-primary">Program Applications</h1>
        <button
          onClick={fetchApplications}
          className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm sm:text-base"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-3 sm:p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
          <form onSubmit={handleSearch} className="flex-1">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, email, phone, or program..."
                className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary focus:border-secondary outline-none text-sm sm:text-base"
              />
            </div>
          </form>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-full sm:w-auto px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary focus:border-secondary outline-none text-sm sm:text-base"
          >
            <option value="">All Status</option>
            <option value="new">New</option>
            <option value="read">Read</option>
            <option value="responded">Responded</option>
            <option value="closed">Closed</option>
          </select>
          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="w-full sm:w-auto px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-secondary focus:border-secondary outline-none text-sm sm:text-base"
          >
            <option value="">All Types</option>
            <option value="full">Full Application</option>
            <option value="inquiry">Program Inquiry</option>
          </select>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* List */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <RefreshCw size={24} className="animate-spin text-primary" />
          </div>
        ) : applications.length === 0 ? (
          <div className="text-center py-12">
            <ClipboardList size={48} className="mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500 text-sm sm:text-base">No applications yet</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {applications.map((app) => (
              <div key={app._id} className="p-3 sm:p-4 hover:bg-gray-50">
                <div className="flex items-start justify-between gap-3">
                  {/* Left — applicant info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <h3 className="font-semibold text-gray-900 text-sm sm:text-base truncate">
                        {app.name}
                      </h3>
                      {getStatusBadge(app.status)}
                      {getTypeBadge(app.type)}
                    </div>

                    <p className="text-xs sm:text-sm text-gray-600 truncate">
                      {app.email}
                      {app.phone && ` • ${app.phone}`}
                    </p>

                    {/* Program */}
                    {app.programTitle && (
                      <p className="text-xs sm:text-sm font-medium text-primary truncate mt-1">
                        {app.programTitle}
                      </p>
                    )}

                    {/* Location */}
                    {app.city && (
                      <p className="text-xs text-gray-500 truncate mt-0.5">
                        {app.city}
                      </p>
                    )}

                    {/* Message preview */}
                    {app.message && (
                      <p className="text-xs sm:text-sm text-gray-500 line-clamp-1 sm:line-clamp-2 mt-1">
                        {app.message}
                      </p>
                    )}

                    {/* Timestamp */}
                    <div className="flex items-center gap-1.5 mt-2 text-xs text-gray-400">
                      <Clock size={11} />
                      {formatDate(app.createdAt)}
                    </div>
                  </div>

                  {/* Right — actions */}
                  <div className="flex flex-col sm:flex-row items-center gap-1 sm:gap-2 flex-shrink-0">
                    <button
                      onClick={() => openDetails(app)}
                      className="p-2 hover:bg-gray-100 rounded-lg"
                      title="View details"
                    >
                      <Eye size={17} className="text-gray-500" />
                    </button>
                    <button
                      onClick={() => handleDelete(app._id)}
                      className="p-2 hover:bg-red-50 rounded-lg"
                      title="Delete"
                    >
                      <Trash2 size={17} className="text-red-500" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-3 sm:px-4 py-3 border-t border-gray-200">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 sm:px-4 py-2 text-xs sm:text-sm bg-gray-100 hover:bg-gray-200 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="text-xs sm:text-sm text-gray-600">
              Page {page} of {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-3 sm:px-4 py-2 text-xs sm:text-sm bg-gray-100 hover:bg-gray-200 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Detail modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-3 sm:p-4">
          <div className={`bg-white w-full rounded-xl shadow-xl max-h-[90vh] overflow-y-auto ${selected.type === 'full' ? 'max-w-3xl' : 'max-w-md sm:max-w-lg'}`}>
            {/* Header */}
            <div className="sticky top-0 bg-white px-4 sm:px-6 py-4 border-b border-gray-200 flex items-center justify-between z-10">
              <div className="absolute top-2 left-1/2 -translate-x-1/2 w-10 h-1 bg-gray-300 rounded-full sm:hidden" />
              <h2 className="text-lg sm:text-xl font-semibold text-primary">Application Details</h2>
              <button
                onClick={() => setSelected(null)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <XCircle size={20} />
              </button>
            </div>

            {/* Body */}
            <div className="px-4 sm:px-6 py-4 sm:py-6 space-y-4">
              {selected.programTitle && (
                <div>
                  <label className="text-xs sm:text-sm text-gray-500">Program</label>
                  <p className="font-medium text-sm sm:text-base mt-0.5">{selected.programTitle}</p>
                </div>
              )}
              <div>
                <label className="text-xs sm:text-sm text-gray-500">Name</label>
                <p className="font-medium text-sm sm:text-base mt-0.5">{selected.name}</p>
              </div>
              <div>
                <label className="text-xs sm:text-sm text-gray-500">Email</label>
                <p className="font-medium text-sm sm:text-base mt-0.5 break-all">{selected.email}</p>
              </div>
              {selected.phone && (
                <div>
                  <label className="text-xs sm:text-sm text-gray-500">Phone</label>
                  <p className="font-medium text-sm sm:text-base mt-0.5">{selected.phone}</p>
                </div>
              )}
              {selected.city && (
                <div>
                  <label className="text-xs sm:text-sm text-gray-500">City / Location</label>
                  <p className="font-medium text-sm sm:text-base mt-0.5">{selected.city}</p>
                </div>
              )}
              {selected.message && (
                <div>
                  <label className="text-xs sm:text-sm text-gray-500">Message</label>
                  <p className="bg-gray-50 rounded-lg p-3 sm:p-4 mt-0.5 whitespace-pre-wrap text-sm sm:text-base">
                    {selected.message}
                  </p>
                </div>
              )}
              {selected.type === 'full' && (
                <FullApplicationDetails
                  app={selected}
                  sin={sin}
                  onRevealSin={handleRevealSin}
                />
              )}
              <div>
                <label className="text-xs sm:text-sm text-gray-500">Status</label>
                <div className="mt-1">{getStatusBadge(selected.status)}</div>
              </div>
              <div>
                <label className="text-xs sm:text-sm text-gray-500">Submitted</label>
                <p className="font-medium text-sm sm:text-base mt-0.5">{formatDate(selected.createdAt)}</p>
              </div>

              {/* Status update buttons */}
              <div className="pt-4 border-t border-gray-200">
                <p className="text-xs sm:text-sm text-gray-500 mb-2">Update Status</p>
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
                  {['new', 'read', 'responded', 'closed'].map((status) => (
                    <button
                      key={status}
                      onClick={() => {
                        handleStatusUpdate(selected._id, status);
                        setSelected({ ...selected, status });
                      }}
                      className={`px-3 py-2 sm:py-1 text-xs sm:text-sm rounded-lg text-center ${
                        selected.status === status
                          ? 'bg-secondary text-white'
                          : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                      }`}
                    >
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ApplicationsPage;