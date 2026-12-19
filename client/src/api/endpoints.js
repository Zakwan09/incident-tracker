import api from './client';

const data = (res) => res.data.data;

export const authApi = {
  register: (body) => api.post('/auth/register', body).then(data),
  login: (body) => api.post('/auth/login', body).then(data),
  me: () => api.get('/auth/me').then(data),
};

export const usersApi = {
  list: () => api.get('/users').then(data),
};

export const servicesApi = {
  list: () => api.get('/services').then(data),
  create: (body) => api.post('/services', body).then(data),
  update: (id, body) => api.patch(`/services/${id}`, body).then(data),
  remove: (id) => api.delete(`/services/${id}`),
};

export const incidentsApi = {
  // Returns { data, pagination } because the list needs both.
  list: (params) => api.get('/incidents', { params }).then((res) => res.data),
  get: (id) => api.get(`/incidents/${id}`).then(data),
  create: (body) => api.post('/incidents', body).then(data),
  update: (id, body) => api.patch(`/incidents/${id}`, body).then(data),
  changeStatus: (id, body) => api.patch(`/incidents/${id}/status`, body).then(data),
  comment: (id, message) => api.post(`/incidents/${id}/comments`, { message }).then(data),
  remove: (id) => api.delete(`/incidents/${id}`),
};

export const statsApi = {
  // Sends the browser's time zone so "per day" buckets match the user's calendar.
  overview: () =>
    api.get('/stats/overview', { params: { tz: Intl.DateTimeFormat().resolvedOptions().timeZone } }).then(data),
};
