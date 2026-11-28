const express = require('express');
const { createIncident, getIncidents, getIncident, updateIncident } = require('../controllers/incidentController');
const auth = require('../middleware/auth');

const router = express.Router();

// Public endpoints for citizen reporting and incident feeds
router.post('/', createIncident);
router.get('/', getIncidents);
router.get('/:id', getIncident);

// Protected endpoints for status/triage updates
router.use(auth);
router.patch('/:id', updateIncident);

module.exports = router;
