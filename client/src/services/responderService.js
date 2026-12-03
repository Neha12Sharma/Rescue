import axios from 'axios';

const authConfig = (token, params = {}) => ({
  headers: token ? { Authorization: `Bearer ${token}` } : {},
  params,
});

export const getResponderMe = async (token) => {
  const res = await axios.get('/api/responders/me', authConfig(token));
  return res.data;
};

export const updateResponderProfile = async (payload, token) => {
  const res = await axios.patch('/api/responders/me', payload, authConfig(token));
  return res.data;
};

export const updateResponderAvailability = async (availability, token) => {
  const res = await axios.patch(
    '/api/responders/me/availability',
    { availability },
    authConfig(token)
  );
  return res.data;
};

export const getResponderAssignments = async (params, token) => {
  const res = await axios.get('/api/responders/assignments', authConfig(token, params));
  return res.data;
};

export const getResponderAssignmentById = async (id, token) => {
  const res = await axios.get(`/api/responders/assignments/${id}`, authConfig(token));
  return res.data;
};

export const respondToAssignment = async (id, payload, token) => {
  const res = await axios.patch(
    `/api/responders/assignments/${id}/respond`,
    payload,
    authConfig(token)
  );
  return res.data;
};

export const updateAssignmentStatus = async (id, payload, token) => {
  const res = await axios.patch(
    `/api/responders/assignments/${id}/status`,
    payload,
    authConfig(token)
  );
  return res.data;
};

export const updateMissionProgress = async (id, payload, token) => {
  const res = await axios.patch(
    `/api/responders/assignments/${id}/progress`,
    payload,
    authConfig(token)
  );
  return res.data;
};

export const getActiveMission = async (token) => {
  const res = await axios.get('/api/responders/active-mission', authConfig(token));
  return res.data;
};

export const getMissionHistory = async (params, token) => {
  const res = await axios.get('/api/responders/mission-history', authConfig(token, params));
  return res.data;
};

export const createFieldReport = async (payload, token) => {
  const res = await axios.post('/api/responders/field-reports', payload, authConfig(token));
  return res.data;
};

export const getFieldReports = async (token) => {
  const res = await axios.get('/api/responders/field-reports', authConfig(token));
  return res.data;
};

export const createResourceRequest = async (payload, token) => {
  const res = await axios.post('/api/responders/resource-requests', payload, authConfig(token));
  return res.data;
};

export const getResourceRequests = async (token) => {
  const res = await axios.get('/api/responders/resource-requests', authConfig(token));
  return res.data;
};

export const updateResourceRequest = async (id, payload, token) => {
  const res = await axios.patch(
    `/api/responders/resource-requests/${id}`,
    payload,
    authConfig(token)
  );
  return res.data;
};

// Hospital coordination helpers (reuse existing Hospital endpoints)
export const getHospitalDirectory = async () => {
  const res = await axios.get('/api/hospitals/directory');
  return res.data;
};

export const dispatchHospitalTransfer = async (payload, token) => {
  const res = await axios.post('/api/hospitals/transfers', payload, authConfig(token));
  return res.data;
};
