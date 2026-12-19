import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const client = axios.create({ baseURL: API_URL });

// Attach access token to every request
client.interceptors.request.use((config) => {
  const token = localStorage.getItem('tokenx_access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// On 401, attempt a silent refresh once, then retry the original request
client.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refreshToken = localStorage.getItem('tokenx_refresh_token');
        const { data } = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
        localStorage.setItem('tokenx_access_token', data.data.accessToken);
        original.headers.Authorization = `Bearer ${data.data.accessToken}`;
        return client(original);
      } catch (refreshError) {
        localStorage.removeItem('tokenx_access_token');
        localStorage.removeItem('tokenx_refresh_token');
        localStorage.removeItem('tokenx_user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ---------------- Auth ----------------
export const authApi = {
  register: (payload) => client.post('/auth/register', payload),
  login: (payload) => client.post('/auth/login', payload),
  getMe: () => client.get('/auth/me'),
  updateMe: (payload) => client.put('/auth/me', payload),
};

// ---------------- Branches ----------------
export const branchApi = {
  list: () => client.get('/branches'),
  get: (id) => client.get(`/branches/${id}`),
  create: (payload) => client.post('/branches', payload),
  update: (id, payload) => client.put(`/branches/${id}`, payload),
  remove: (id) => client.delete(`/branches/${id}`),
};

// ---------------- Counters ----------------
export const counterApi = {
  list: (branchId) => client.get('/counters', { params: branchId ? { branch: branchId } : {} }),
  queue: (counterId) => client.get(`/counters/${counterId}/queue`),
  create: (payload) => client.post('/counters', payload),
  update: (id, payload) => client.put(`/counters/${id}`, payload),
  remove: (id) => client.delete(`/counters/${id}`),
};

// ---------------- Tokens ----------------
export const tokenApi = {
  book: (payload) => client.post('/tokens', payload),
  mine: (status) => client.get('/tokens/mine', { params: status ? { status } : {} }),
  get: (id) => client.get(`/tokens/${id}`),
  cancel: (id) => client.put(`/tokens/${id}/cancel`),
  reschedule: (id) => client.put(`/tokens/${id}/reschedule`),
  checkIn: (id) => client.put(`/tokens/${id}/checkin`),
  // staff
  todayForCounter: (counterId) => client.get(`/tokens/counter/${counterId}/today`),
  callNext: (counterId) => client.post(`/tokens/counter/${counterId}/call-next`),
  startServing: (id) => client.put(`/tokens/${id}/start-serving`),
  skip: (id) => client.put(`/tokens/${id}/skip`),
  requeue: (id) => client.put(`/tokens/${id}/requeue`),
  complete: (id) => client.put(`/tokens/${id}/complete`),
};

// ---------------- Appointments ----------------
export const appointmentApi = {
  book: (payload) => client.post('/appointments', payload),
  mine: () => client.get('/appointments/mine'),
  cancel: (id) => client.put(`/appointments/${id}/cancel`),
  reschedule: (id, payload) => client.put(`/appointments/${id}/reschedule`, payload),
  checkIn: (id) => client.put(`/appointments/${id}/checkin`),
};

// ---------------- Notifications ----------------
export const notificationApi = {
  list: () => client.get('/notifications'),
  markRead: (id) => client.put(`/notifications/${id}/read`),
  markAllRead: () => client.put('/notifications/read-all'),
};

// ---------------- Feedback ----------------
export const feedbackApi = {
  submit: (payload) => client.post('/feedback', payload),
  forBranch: (branchId) => client.get(`/feedback/branch/${branchId}`),
};

// ---------------- Admin ----------------
export const adminApi = {
  createStaff: (payload) => client.post('/admin/staff', payload),
  listStaff: (branchId) => client.get('/admin/staff', { params: branchId ? { branch: branchId } : {} }),
  setStaffStatus: (id, isActive) => client.put(`/admin/staff/${id}/status`, { isActive }),
  assignStaff: (id, payload) => client.put(`/admin/staff/${id}/assign`, payload),
  todayAnalytics: (branchId) => client.get(`/admin/analytics/${branchId}/today`),
  report: (branchId, from, to) => client.get(`/admin/reports/${branchId}`, { params: { from, to } }),
};

export default client;
