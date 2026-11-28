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
