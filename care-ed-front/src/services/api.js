import axios from 'axios';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,

  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor - add auth token + bust iOS Safari cache on GETs
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('adminToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // iOS Safari often serves GET responses from cache even when the server
    // sends Cache-Control: no-store. Adding a unique timestamp query param
    // changes the URL on every request so the browser can never reuse a
    // cached body — admin edits (new programs, etc.) always show up fresh.
    const method = (config.method || 'get').toLowerCase();
    if (method === 'get') {
      config.headers = config.headers || {};
      config.headers['Cache-Control'] = 'no-cache';
      config.headers['Pragma'] = 'no-cache';
      config.headers['Expires'] = '0';
      config.params = {
        ...(config.params || {}),
        _t: Date.now()
      };
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - handle errors
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response) {
      // Server responded with error
      const message = error.response.data?.error || error.response.data?.message || 'Server error';

      // Handle authentication errors
      if (error.response.status === 401) {
        localStorage.removeItem('adminToken');
        localStorage.removeItem('adminUser');
        // Only redirect if not already on login page
        if (window.location.pathname !== '/admin/login') {
          window.location.href = '/admin/login';
        }
      }

      return Promise.reject(new Error(message));
    } else if (error.request) {
      // Request made but no response
      return Promise.reject(new Error('Network error. Please check your connection.'));
    } else {
      // Something else happened
      return Promise.reject(new Error(error.message || 'An unexpected error occurred'));
    }
  }
);

// Auth API
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/password', data),
  logout: () => api.post('/auth/logout'),
  verifyToken: () => api.get('/auth/verify')
};

// Pages API
export const pagesAPI = {
  getPage: (pageId) => api.get(`/pages/${pageId}`),
  getAllPages: () => api.get('/pages'),
  getSection: (pageId, sectionId) => api.get(`/pages/${pageId}/sections/${sectionId}`),
  updateSection: (pageId, sectionId, data) => api.put(`/pages/${pageId}/sections/${sectionId}`, data),
  createPage: (data) => api.post('/pages', data),
  savePage: (pageId, data) => api.put(`/pages/${pageId}`, data),
  deletePage: (pageId) => api.delete(`/pages/${pageId}`),
  toggleSection: (pageId, sectionId) => api.patch(`/pages/${pageId}/sections/${sectionId}/toggle`),
  reorderSections: (pageId, sectionOrder) => api.put(`/pages/${pageId}/reorder`, { sectionOrder }),
  cleanupBlobUrls: () => api.post('/pages/cleanup-blobs'),

  // International Students API
  getChildPages: (parentCategory) => api.get(`/pages/children/${parentCategory}`),
  getPageBySlug: (slug) => api.get(`/pages/slug/${slug}`),
  createChildPage: (data) => api.post('/pages/child', data),
  updateChildPage: (pageId, data) => api.put(`/pages/child/${pageId}`, data),
  getAdminPages: (params) => api.get('/pages/admin/list', { params })
};

// Media API
export const mediaAPI = {
  uploadImage: (formData) => {
    // Don't set Content-Type - let browser set it with correct boundary for FormData
    const token = localStorage.getItem('adminToken');
    return axios.post(
      `${api.defaults.baseURL}/media/upload/image`,
      formData,
      {
        timeout: 60000,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      }
    ).then(res => res.data);
  },
  uploadIcon: (formData) => {
    const token = localStorage.getItem('adminToken');
    return axios.post(
      `${api.defaults.baseURL}/media/upload/icon`,
      formData,
      {
        timeout: 60000,
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      }
    ).then(res => res.data);
  },
  getMedia: (params) => api.get('/media', { params }),
  getMediaById: (id) => api.get(`/media/${id}`),
  updateMedia: (id, data) => api.put(`/media/${id}`, data),
  deleteMedia: (id) => api.delete(`/media/${id}`),
  getStats: () => api.get('/media/stats')
};

// Contact API
export const contactAPI = {
  submit: (data) => api.post('/contact', data),
  getAll: (params) => api.get('/contact', { params }),
  getById: (id) => api.get(`/contact/${id}`),
  updateStatus: (id, status) => api.put(`/contact/${id}/status`, { status }),
  addNote: (id, note) => api.post(`/contact/${id}/notes`, { note }),
  deleteContact: (id) => api.delete(`/contact/${id}`),
  getStats: () => api.get('/contact/stats')
};

export const applicationsAPI = {
  submit: (data) => api.post('/applications', data),
  // Full student application (multipart: fields + document files).
  // The instance default is application/json, which makes axios serialize a
  // FormData body to JSON (dropping the files). Declaring multipart keeps the
  // FormData intact; axios then lets the browser set the boundary itself.
  submitFull: (formData) => api.post('/applications/full', formData, {
    timeout: 120000,
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  revealSin: (id) => api.get(`/applications/${id}/sin`),
  getAll: (params) => api.get('/applications', { params }),
  getById: (id) => api.get(`/applications/${id}`),
  updateStatus: (id, status) => api.put(`/applications/${id}/status`, { status }),
  addNote: (id, note) => api.post(`/applications/${id}/notes`, { note }),
  delete: (id) => api.delete(`/applications/${id}`),
  getStats: () => api.get('/applications/stats')
};

// Settings API (SMTP / email notifications)
export const settingsAPI = {
  getEmail: () => api.get('/settings/email'),
  updateEmail: (data) => api.put('/settings/email', data),
  testEmail: (data) => api.post('/settings/email/test', data)
};

export default api;
// Events API (public event pages + admin management)
export const eventsAPI = {
  // Public
  getFeatured: () => api.get('/events/featured'),
  getBySlug: (slug) => api.get(`/events/slug/${slug}`),
  register: (slug, data) => api.post(`/events/slug/${slug}/register`, data),
  calendarUrl: (slug) => `${api.defaults.baseURL}/events/slug/${slug}/calendar.ics`,
  // Admin
  getAll: () => api.get('/events'),
  getById: (id) => api.get(`/events/${id}`),
  create: (data) => api.post('/events', data),
  update: (id, data) => api.put(`/events/${id}`, data),
  delete: (id) => api.delete(`/events/${id}`),
  getRegistrations: (id) => api.get(`/events/${id}/registrations`),
  updateRegistrationStatus: (regId, status) => api.put(`/events/registrations/${regId}/status`, { status }),
  deleteRegistration: (regId) => api.delete(`/events/registrations/${regId}`),
  sendTestEmail: (id, data) => api.post(`/events/${id}/test-email`, data)
};
