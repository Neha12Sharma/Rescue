import axios from 'axios';

const authConfig = (token) =>
  token ? { headers: { Authorization: `Bearer ${token}` } } : {};

export const getHospitalDashboard = async (token) => {
  const res = await axios.get('/api/hospitals/dashboard', authConfig(token));
  return res.data;
};

export const getHospitalProfile = async (token) => {
  const res = await axios.get('/api/hospitals/profile', authConfig(token));
  return res.data;
};

export const updateHospitalProfile = async (payload, token) => {
  const res = await axios.patch('/api/hospitals/profile', payload, authConfig(token));
  return res.data;
};

export const getHospitalCapacity = async (token) => {
  const res = await axios.get('/api/hospitals/capacity', authConfig(token));
  return res.data;
};

export const updateHospitalCapacity = async (payload, token) => {
  const res = await axios.patch('/api/hospitals/capacity', payload, authConfig(token));
  return res.data;
};

export const getHospitalTransfers = async (token, params = {}) => {
  const res = await axios.get('/api/hospitals/transfers', {
    ...authConfig(token),
    params,
  });
  return res.data;
};

export const getHospitalTransferById = async (id, token) => {
  const res = await axios.get(`/api/hospitals/transfers/${id}`, authConfig(token));
  return res.data;
};

export const respondToHospitalTransfer = async (id, payload, token) => {
  const res = await axios.patch(
    `/api/hospitals/transfers/${id}/respond`,
    payload,
    authConfig(token)
  );
  return res.data;
};

export const updateHospitalTransferStatus = async (id, payload, token) => {
  const res = await axios.patch(
    `/api/hospitals/transfers/${id}/status`,
    payload,
    authConfig(token)
  );
  return res.data;
};

export const getHospitalArrivalHistory = async (token) => {
  const res = await axios.get('/api/hospitals/arrival-history', authConfig(token));
  return res.data;
};
