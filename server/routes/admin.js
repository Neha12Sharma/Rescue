const express = require('express');
const {
  getAnalytics,
  getResources,
  createResource,
  updateResource,
  deleteResource,
  getResponders,
  createResponder,
  updateResponder,
  deleteResponder,
  getHospitals,
  getHospitalById,
  createHospital,
  updateHospital,
  deleteHospital,
  getSettings,
  updateProfileSettings,
  changePassword,
  updatePreferencesSettings,
} = require('../controllers/adminController');

const router = express.Router();

// Analytics
router.get('/analytics', getAnalytics);

// Resources CRUD
router.get('/resources', getResources);
router.post('/resources', createResource);
router.patch('/resources/:id', updateResource);
router.delete('/resources/:id', deleteResource);

// Responders CRUD
router.get('/responders', getResponders);
router.post('/responders', createResponder);
router.patch('/responders/:id', updateResponder);
router.delete('/responders/:id', deleteResponder);

// Hospitals CRUD & Details
router.get('/hospitals', getHospitals);
router.get('/hospitals/:id', getHospitalById);
router.post('/hospitals', createHospital);
router.patch('/hospitals/:id', updateHospital);
router.delete('/hospitals/:id', deleteHospital);

// Admin Settings
router.get('/settings', getSettings);
router.patch('/settings/profile', updateProfileSettings);
router.patch('/settings/password', changePassword);
router.patch('/settings/preferences', updatePreferencesSettings);

module.exports = router;
