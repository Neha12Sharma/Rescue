const express = require('express');
const {
  getAnalytics,
  getResources,
  createResource,
  updateResource,
  deleteResource,
  allocateResource,
  releaseResource,
  getResponders,
  createResponder,
  updateResponder,
  deleteResponder,
  getHospitals,
  getHospitalById,
  createHospital,
  updateHospital,
  deleteHospital,
  getUsers,
  createUser,
  updateUser,
  deleteUser,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  getAuditLogs,
  getSettings,
  updateProfileSettings,
  changePassword,
  updatePreferencesSettings,
  getAdminResourceRequests,
  updateAdminResourceRequest,
  getAdminFieldReports,
} = require('../controllers/adminController');

const router = express.Router();

// Analytics
router.get('/analytics', getAnalytics);

// Resources CRUD & Allocation
router.get('/resources', getResources);
router.post('/resources', createResource);
router.patch('/resources/:id', updateResource);
router.delete('/resources/:id', deleteResource);
router.post('/resources/:id/allocate', allocateResource);
router.post('/resources/:id/release', releaseResource);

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

// User Management
router.get('/users', getUsers);
router.post('/users', createUser);
router.patch('/users/:id', updateUser);
router.delete('/users/:id', deleteUser);

// Notifications
router.get('/notifications', getNotifications);
router.patch('/notifications/read-all', markAllNotificationsRead);
router.patch('/notifications/:id/read', markNotificationRead);
router.delete('/notifications/:id', deleteNotification);

// Audit Logs
router.get('/audit-logs', getAuditLogs);

// Resource Requests & Field Reports (from Responders – admin view)
router.get('/resource-requests', getAdminResourceRequests);
router.patch('/resource-requests/:id', updateAdminResourceRequest);
router.get('/field-reports', getAdminFieldReports);

// Admin Settings
router.get('/settings', getSettings);
router.patch('/settings/profile', updateProfileSettings);
router.patch('/settings/password', changePassword);
router.patch('/settings/preferences', updatePreferencesSettings);

module.exports = router;
