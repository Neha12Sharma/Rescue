const express = require('express');
const {
  createIncident,
  getIncidents,
  getIncident,
  updateIncident,
  addIncidentNote,
  assignResponder,
  removeResponder,
} = require('../controllers/incidentController');

const router = express.Router();

router.post('/', createIncident);
router.get('/', getIncidents);
router.get('/:id', getIncident);
router.patch('/:id', updateIncident);
router.post('/:id/notes', addIncidentNote);
router.post('/:id/assign-responder', assignResponder);
router.delete('/:id/assign-responder/:responderId', removeResponder);

module.exports = router;
