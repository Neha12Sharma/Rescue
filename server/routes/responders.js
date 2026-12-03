const express = require('express');
const {
  getMe,
  updateMe,
  updateAvailability,
  getAssignments,
  getAssignmentById,
  respondToAssignment,
  updateAssignmentStatus,
  updateMissionProgress,
  getActiveMission,
  getMissionHistory,
  createFieldReport,
  getFieldReports,
  createResourceRequest,
  getResourceRequests,
  updateResourceRequest,
} = require('../controllers/responderController');

const router = express.Router();

router.get('/me', getMe);
router.patch('/me', updateMe);
router.patch('/me/availability', updateAvailability);

router.get('/assignments', getAssignments);
router.get('/assignments/:id', getAssignmentById);
router.patch('/assignments/:id/respond', respondToAssignment);
router.patch('/assignments/:id/status', updateAssignmentStatus);
router.patch('/assignments/:id/progress', updateMissionProgress);

router.get('/active-mission', getActiveMission);
router.get('/mission-history', getMissionHistory);

router.post('/field-reports', createFieldReport);
router.get('/field-reports', getFieldReports);

router.post('/resource-requests', createResourceRequest);
router.get('/resource-requests', getResourceRequests);
router.patch('/resource-requests/:id', updateResourceRequest);

module.exports = router;
