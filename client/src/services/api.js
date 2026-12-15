import axios from 'axios';

export const TOKEN_KEY = 'kaamly_token';

const api = axios.create({
  baseURL: '/api',
  timeout: 20000,
});

// Attach the JWT to every request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// A 401 means the token is gone or expired: let the app sign the user out.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isLoginAttempt =
      url.includes('/auth/login') ||
      url.includes('/auth/register') ||
      url.includes('/auth/otp');

    if (status === 401 && !isLoginAttempt) {
      const sentAuth = error.config?.headers?.Authorization || error.config?.headers?.authorization;
      const currentToken = localStorage.getItem(TOKEN_KEY);
      const isCurrentSession = !sentAuth || (currentToken && sentAuth === `Bearer ${currentToken}`);

      if (isCurrentSession) {
        localStorage.removeItem(TOKEN_KEY);
        window.dispatchEvent(new Event('kaamly:unauthorized'));
      }
    }

    return Promise.reject(error);
  }
);

/** Human readable message from an API error. */
export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  return error?.response?.data?.message || error?.message || fallback;
}

/** Field-level validation errors keyed by field name. */
export function getFieldErrors(error) {
  return error?.response?.data?.errors || {};
}

const unwrap = (response) => response.data.data;

export const authApi = {
  register: (payload) => api.post('/auth/register', payload).then(unwrap),
  login: (payload) => api.post('/auth/login', payload).then(unwrap),
  otpStatus: () => api.get('/auth/otp/status').then(unwrap),
  sendOtp: (payload) => api.post('/auth/otp/send', payload).then(unwrap),
  verifyOtp: (payload) => api.post('/auth/otp/verify', payload).then(unwrap),
  me: () => api.get('/auth/me').then(unwrap),
  updateMe: (payload) => api.put('/auth/me', payload).then(unwrap),
  changePassword: (payload) => api.put('/auth/password', payload).then(unwrap),
  deleteAccount: (payload) => api.delete('/auth/me', { data: payload }).then(unwrap),
};

export const metaApi = {
  categories: () => api.get('/meta/categories').then(unwrap),
  skills: () => api.get('/meta/skills').then(unwrap),
  locations: () => api.get('/meta/locations').then(unwrap),
  stats: () => api.get('/meta/stats').then(unwrap),
  contact: (payload) => api.post('/meta/contact', payload).then(unwrap),
};

export const workerApi = {
  profile: () => api.get('/workers/me').then(unwrap),
  updateProfile: (payload) => api.put('/workers/me', payload).then(unwrap),
  updateSkills: (skillIds) => api.put('/workers/me/skills', { skillIds }).then(unwrap),
  dashboard: () => api.get('/workers/me/dashboard').then(unwrap),
  recommended: (limit = 6) => api.get('/workers/me/recommended', { params: { limit } }).then(unwrap),
  publicProfile: (userId) => api.get(`/workers/${userId}`).then(unwrap),
  list: (params) => api.get('/workers', { params }).then(unwrap),
  uploadAvatar: (file) => {
    const form = new FormData();
    form.append('image', file);
    return api
      .post('/workers/me/avatar', form, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then(unwrap);
  },
};

export const employerApi = {
  profile: () => api.get('/employers/me').then(unwrap),
  updateProfile: (payload) => api.put('/employers/me', payload).then(unwrap),
  requestVerification: () => api.post('/employers/me/verification').then(unwrap),
  dashboard: () => api.get('/employers/me/dashboard').then(unwrap),
  publicProfile: (userId) => api.get(`/employers/${userId}`).then(unwrap),
  uploadLogo: (file) => {
    const form = new FormData();
    form.append('image', file);
    return api
      .post('/employers/me/logo', form, { headers: { 'Content-Type': 'multipart/form-data' } })
      .then(unwrap);
  },
};

export const jobsApi = {
  search: (params) => api.get('/jobs', { params }).then(unwrap),
  get: (id) => api.get(`/jobs/${id}`).then(unwrap),
  mine: (params) => api.get('/jobs/mine', { params }).then(unwrap),
  create: (payload) => api.post('/jobs', payload).then(unwrap),
  update: (id, payload) => api.put(`/jobs/${id}`, payload).then(unwrap),
  remove: (id) => api.delete(`/jobs/${id}`).then(unwrap),
  setStatus: (id, status) => api.patch(`/jobs/${id}/status`, { status }).then(unwrap),
  applicants: (id) => api.get(`/jobs/${id}/applicants`).then(unwrap),
};

export const applicationsApi = {
  apply: (payload) => api.post('/applications', payload).then(unwrap),
  mine: (params) => api.get('/applications/mine', { params }).then(unwrap),
  get: (id) => api.get(`/applications/${id}`).then(unwrap),
  withdraw: (id) => api.patch(`/applications/${id}/withdraw`).then(unwrap),
  setStatus: (id, status) => api.patch(`/applications/${id}/status`, { status }).then(unwrap),
};

export const savedJobsApi = {
  list: () => api.get('/saved-jobs').then(unwrap),
  save: (jobId) => api.post('/saved-jobs', { jobId }).then(unwrap),
  remove: (jobId) => api.delete(`/saved-jobs/${jobId}`).then(unwrap),
};

export const notificationsApi = {
  list: (params) => api.get('/notifications', { params }).then(unwrap),
  unreadCount: () => api.get('/notifications/unread-count').then(unwrap),
  markRead: (id) => api.patch(`/notifications/${id}/read`).then(unwrap),
  markAllRead: () => api.patch('/notifications/read-all').then(unwrap),
  clearRead: () => api.delete('/notifications/read').then(unwrap),
};

export const messagesApi = {
  conversations: () => api.get('/messages/conversations').then(unwrap),
  open: (jobId, workerId) => api.post('/messages/conversations', { jobId, workerId }).then(unwrap),
  thread: (id) => api.get(`/messages/conversations/${id}`).then(unwrap),
  send: (id, body) => api.post(`/messages/conversations/${id}/messages`, { body }).then(unwrap),
  markRead: (id) => api.patch(`/messages/conversations/${id}/read`).then(unwrap),
};

export const reviewsApi = {
  create: (payload) => api.post('/reviews', payload).then(unwrap),
  mine: () => api.get('/reviews/me').then(unwrap),
  forUser: (userId) => api.get(`/reviews/user/${userId}`).then(unwrap),
  reviewable: () => api.get('/reviews/reviewable').then(unwrap),
};

export const reportsApi = {
  create: (payload) => api.post('/reports', payload).then(unwrap),
  mine: () => api.get('/reports/mine').then(unwrap),
};

export const adminApi = {
  stats: () => api.get('/admin/stats').then(unwrap),
  users: (params) => api.get('/admin/users', { params }).then(unwrap),
  setUserStatus: (id, status) => api.patch(`/admin/users/${id}/status`, { status }).then(unwrap),
  jobs: (params) => api.get('/admin/jobs', { params }).then(unwrap),
  removeJob: (id) => api.delete(`/admin/jobs/${id}`).then(unwrap),
  applications: (params) => api.get('/admin/applications', { params }).then(unwrap),
  reports: (params) => api.get('/admin/reports', { params }).then(unwrap),
  resolveReport: (id, payload) => api.patch(`/admin/reports/${id}`, payload).then(unwrap),
  setVerification: (userId, payload) =>
    api.patch(`/admin/employers/${userId}/verification`, payload).then(unwrap),
  activities: (limit = 20) => api.get('/admin/activities', { params: { limit } }).then(unwrap),
  contactMessages: (params) => api.get('/admin/contact-messages', { params }).then(unwrap),
  markContactRead: (id) => api.patch(`/admin/contact-messages/${id}/read`).then(unwrap),
};

export default api;
