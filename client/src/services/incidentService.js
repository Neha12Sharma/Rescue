import axios from 'axios';

const authConfig = (token) =>
  token ? { headers: { Authorization: `Bearer ${token}` } } : {};

export const createIncident = async (payload) => {
  const response = await axios.post('/api/incidents', payload);
  return response.data;
};

export const getIncidents = async (token) => {
  const response = await axios.get('/api/incidents', authConfig(token));
  return response.data;
};

export const getIncidentById = async (id, token) => {
  const response = await axios.get(`/api/incidents/${id}`, authConfig(token));
  return response.data;
};

export const updateIncident = async (id, payload, token) => {
  const response = await axios.patch(`/api/incidents/${id}`, payload, authConfig(token));
  return response.data;
};
