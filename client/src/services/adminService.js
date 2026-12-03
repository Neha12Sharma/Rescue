import axios from 'axios';

const authConfig = (token, params = {}) => ({
  headers: token ? { Authorization: `Bearer ${token}` } : {},
  params,
});

// Incident Operations
export const addIncidentNote = async (id, text, token) => {
  const res = await axios.post(`/api/incidents/${id}/notes`, { text }, authConfig(token));
  return res.data;
};

export const assignResponderToIncident = async (id, responderId, token) => {
  const res = await axios.post(
    `/api/incidents/${id}/assign-responder`,
    { responderId },
    authConfig(token)
  );
  return res.data;
};

export const removeResponderFromIncident = async (id, responderId, token) => {
  const res = await axios.delete(
    `/api/incidents/${id}/assign-responder/${responderId}`,
    authConfig(token)
  );
  return res.data;
};

// Analytics
export const getAdminAnalytics = async (params, token) => {
  const res = await axios.get('/api/admin/analytics', authConfig(token, params));
  return res.data;
};

// Resources
export const getResources = async (params, token) => {
  const res = await axios.get('/api/admin/resources', authConfig(token, params));
  return res.data;
};

export const createResource = async (payload, token) => {
  const res = await axios.post('/api/admin/resources', payload, authConfig(token));
  return res.data;
};

export const updateResource = async (id, payload, token) => {
  const res = await axios.patch(`/api/admin/resources/${id}`, payload, authConfig(token));
  return res.data;
};

export const deleteResource = async (id, token) => {
  const res = await axios.delete(`/api/admin/resources/${id}`, authConfig(token));
  return res.data;
};

// Responders
export const getResponders = async (params, token) => {
  const res = await axios.get('/api/admin/responders', authConfig(token, params));
  return res.data;
};

export const createResponder = async (payload, token) => {
  const res = await axios.post('/api/admin/responders', payload, authConfig(token));
  return res.data;
};

export const updateResponder = async (id, payload, token) => {
  const res = await axios.patch(`/api/admin/responders/${id}`, payload, authConfig(token));
  return res.data;
};

export const deleteResponder = async (id, token) => {
  const res = await axios.delete(`/api/admin/responders/${id}`, authConfig(token));
  return res.data;
};

// Hospitals
export const getAdminHospitals = async (params, token) => {
  const res = await axios.get('/api/admin/hospitals', authConfig(token, params));
  return res.data;
};

export const getAdminHospitalById = async (id, token) => {
  const res = await axios.get(`/api/admin/hospitals/${id}`, authConfig(token));
  return res.data;
};

export const createAdminHospital = async (payload, token) => {
  const res = await axios.post('/api/admin/hospitals', payload, authConfig(token));
  return res.data;
};

export const updateAdminHospital = async (id, payload, token) => {
  const res = await axios.patch(`/api/admin/hospitals/${id}`, payload, authConfig(token));
  return res.data;
};

export const deleteAdminHospital = async (id, token) => {
  const res = await axios.delete(`/api/admin/hospitals/${id}`, authConfig(token));
  return res.data;
};

// Settings
export const getAdminSettings = async (token) => {
  const res = await axios.get('/api/admin/settings', authConfig(token));
  return res.data;
};

export const updateAdminProfile = async (payload, token) => {
  const res = await axios.patch('/api/admin/settings/profile', payload, authConfig(token));
  return res.data;
};

export const changeAdminPassword = async (payload, token) => {
  const res = await axios.patch('/api/admin/settings/password', payload, authConfig(token));
  return res.data;
};

export const updateAdminPreferences = async (payload, token) => {
  const res = await axios.patch('/api/admin/settings/preferences', payload, authConfig(token));
  return res.data;
};

// Resource Allocation
export const allocateResource = async (id, payload, token) => {
  const res = await axios.post(`/api/admin/resources/${id}/allocate`, payload, authConfig(token));
  return res.data;
};

export const releaseResource = async (id, allocationId, token) => {
  const res = await axios.post(`/api/admin/resources/${id}/release`, { allocationId }, authConfig(token));
  return res.data;
};

// User Management
export const getAdminUsers = async (params, token) => {
  const res = await axios.get('/api/admin/users', authConfig(token, params));
  return res.data;
};

export const createAdminUser = async (payload, token) => {
  const res = await axios.post('/api/admin/users', payload, authConfig(token));
  return res.data;
};

export const updateAdminUser = async (id, payload, token) => {
  const res = await axios.patch(`/api/admin/users/${id}`, payload, authConfig(token));
  return res.data;
};

export const deleteAdminUser = async (id, token) => {
  const res = await axios.delete(`/api/admin/users/${id}`, authConfig(token));
  return res.data;
};

// Notifications
export const getAdminNotifications = async (params, token) => {
  const res = await axios.get('/api/admin/notifications', authConfig(token, params));
  return res.data;
};

export const markNotificationRead = async (id, token) => {
  const res = await axios.patch(`/api/admin/notifications/${id}/read`, {}, authConfig(token));
  return res.data;
};

export const markAllNotificationsRead = async (token) => {
  const res = await axios.patch('/api/admin/notifications/read-all', {}, authConfig(token));
  return res.data;
};

export const deleteAdminNotification = async (id, token) => {
  const res = await axios.delete(`/api/admin/notifications/${id}`, authConfig(token));
  return res.data;
};

// Audit Logs
export const getAuditLogs = async (params, token) => {
  const res = await axios.get('/api/admin/audit-logs', authConfig(token, params));
  return res.data;
};

// Resource Requests (admin)
export const getAdminResourceRequests = async (params, token) => {
  const res = await axios.get('/api/admin/resource-requests', authConfig(token, params));
  return res.data;
};

export const updateAdminResourceRequest = async (id, payload, token) => {
  const res = await axios.patch(`/api/admin/resource-requests/${id}`, payload, authConfig(token));
  return res.data;
};

export const getAdminFieldReports = async (params, token) => {
  const res = await axios.get('/api/admin/field-reports', authConfig(token, params));
  return res.data;
};
