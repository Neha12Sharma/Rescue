const Incident = require('../models/Incident');
const Responder = require('../models/Responder');
const Hospital = require('../models/Hospital');
const MissionAssignment = require('../models/MissionAssignment');
const { logAudit, createNotification } = require('../utils/auditLogger');

const VALID_TRANSITIONS = {
  Reported: ['Verified', 'Assigned', 'InProgress', 'Closed'],
  Verified: ['Assigned', 'InProgress', 'Closed'],
  Assigned: ['InProgress', 'Resolved', 'Closed'],
  InProgress: ['Resolved', 'Closed'],
  Resolved: ['Closed', 'InProgress'],
  Closed: [],
};

const normalizeStatus = (status) => {
  if (status === 'In Progress') return 'InProgress';
  return status;
};

// Create a new incident
exports.createIncident = async (req, res) => {
  try {
    const initialStatus = 'Reported';
    const incident = new Incident({
      ...req.body,
      status: initialStatus,
      reportedBy: req.user?.id,
      statusHistory: [
        {
          status: initialStatus,
          changedBy: req.user?.role || 'CITIZEN',
          note: 'Incident reported',
          changedAt: new Date(),
        },
      ],
    });
    await incident.save();
    await createNotification({
      title: `New ${incident.type} Incident Reported`,
      message: `${incident.severity} severity incident reported${incident.locationName ? ` at ${incident.locationName}` : ''}.`,
      type: 'incident',
      severity: incident.severity === 'Critical' ? 'critical' : incident.severity === 'High' ? 'high' : 'info',
      entityType: 'Incident',
      entityId: incident._id,
    });
    res.status(201).json(incident);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get all incidents (sorted newest first, with optional filters)
exports.getIncidents = async (req, res) => {
  try {
    const { status, severity, type, search } = req.query;
    const query = {};
    if (status && status !== 'All') query.status = normalizeStatus(status);
    if (severity && severity !== 'All') query.severity = severity;
    if (type && type !== 'All') query.type = new RegExp(`^${type}$`, 'i');

    let incidents = await Incident.find(query)
      .populate('reportedBy', 'name email role')
      .populate('assignedResponders', 'name roleType unit availability phone')
      .populate('assignedHospital', 'name address contactNumber capacity')
      .sort({ createdAt: -1 });

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      incidents = incidents.filter(
        (inc) =>
          String(inc._id).toLowerCase().includes(q) ||
          (inc.type || '').toLowerCase().includes(q) ||
          (inc.description || '').toLowerCase().includes(q) ||
          (inc.locationName || '').toLowerCase().includes(q)
      );
    }

    res.json(incidents);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get single incident by id
exports.getIncident = async (req, res) => {
  try {
    const incident = await Incident.findById(req.params.id)
      .populate('reportedBy', 'name email role')
      .populate('assignedResponders', 'name roleType unit availability phone email')
      .populate('assignedHospital', 'name address contactNumber emergencyContact capacity');
    if (!incident) return res.status(404).json({ message: 'Incident not found' });
    res.json(incident);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update incident (triage, status lifecycle, hospital assignment, notes)
exports.updateIncident = async (req, res) => {
  try {
    const incident = await Incident.findById(req.params.id);
    if (!incident) return res.status(404).json({ message: 'Incident not found' });

    const { status, severity, assignedHospital, locationName, note } = req.body;

    if (status !== undefined) {
      const nextStatus = normalizeStatus(status);
      if (nextStatus !== incident.status) {
        const allowed = VALID_TRANSITIONS[incident.status] || [];
        if (!allowed.includes(nextStatus)) {
          return res.status(400).json({
            message: `Invalid status transition from ${incident.status} to ${nextStatus}`,
          });
        }
        incident.status = nextStatus;
        const now = new Date();
        if (nextStatus === 'Verified' && !incident.verifiedAt) incident.verifiedAt = now;
        if (nextStatus === 'Assigned' && !incident.assignedAt) incident.assignedAt = now;
        if (nextStatus === 'Resolved' && !incident.resolvedAt) incident.resolvedAt = now;
        if (nextStatus === 'Closed' && !incident.closedAt) incident.closedAt = now;

        incident.statusHistory.push({
          status: nextStatus,
          changedBy: req.user?.role || 'ADMIN',
          note: note || `Status updated to ${nextStatus}`,
          changedAt: now,
        });
      }
    }

    if (severity !== undefined) incident.severity = severity;
    if (locationName !== undefined) incident.locationName = locationName;

    if (assignedHospital !== undefined) {
      if (assignedHospital === '' || assignedHospital === null) {
        incident.assignedHospital = undefined;
      } else {
        const hosp = await Hospital.findById(assignedHospital);
        if (!hosp) return res.status(404).json({ message: 'Hospital not found' });
        incident.assignedHospital = hosp._id;
      }
    }

    if (note && note.trim()) {
      incident.notes.push({
        text: note.trim(),
        authorName: req.user?.role === 'RESPONDER' ? 'Responder' : 'Administrator',
        authorRole: req.user?.role || 'ADMIN',
        createdAt: new Date(),
      });
    }

    incident.updatedAt = new Date();
    await incident.save();

    const populated = await Incident.findById(incident._id)
      .populate('reportedBy', 'name email role')
      .populate('assignedResponders', 'name roleType unit availability phone email')
      .populate('assignedHospital', 'name address contactNumber emergencyContact capacity');

    await logAudit({
      action: 'UPDATE_INCIDENT',
      entityType: 'Incident',
      entityId: incident._id,
      summary: `Updated ${incident.type} incident (status: ${incident.status}, severity: ${incident.severity})`,
      changes: { status, severity, assignedHospital },
    });
    if (status !== undefined) {
      await createNotification({
        title: `Incident ${incident.status}: ${incident.type}`,
        message: `Incident updated to ${incident.status} (${incident.severity} severity).`,
        type: 'incident',
        severity: incident.severity === 'Critical' ? 'critical' : incident.severity === 'High' ? 'high' : 'info',
        entityType: 'Incident',
        entityId: incident._id,
      });
    } else if (severity !== undefined) {
      await createNotification({
        title: `Priority Update: ${incident.type}`,
        message: `Incident severity changed to ${incident.severity}.`,
        type: 'incident',
        severity: incident.severity === 'Critical' ? 'critical' : incident.severity === 'High' ? 'high' : 'medium',
        entityType: 'Incident',
        entityId: incident._id,
      });
    }
    if (assignedHospital !== undefined && assignedHospital) {
      await createNotification({
        title: `Hospital Coordinated: ${incident.type}`,
        message: `Receiving hospital ${populated.assignedHospital?.name || 'assigned'} for ${incident.type}.`,
        type: 'hospital',
        severity: 'info',
        entityType: 'Incident',
        entityId: incident._id,
      });
    }

    res.json(populated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Add operational note to incident
exports.addIncidentNote = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ message: 'Note text is required' });
    }
    const incident = await Incident.findById(req.params.id);
    if (!incident) return res.status(404).json({ message: 'Incident not found' });

    incident.notes.push({
      text: text.trim(),
      authorName: req.user?.role === 'RESPONDER' ? 'Responder' : 'Administrator',
      authorRole: req.user?.role || 'ADMIN',
      createdAt: new Date(),
    });
    incident.updatedAt = new Date();
    await incident.save();

    const populated = await Incident.findById(incident._id)
      .populate('reportedBy', 'name email role')
      .populate('assignedResponders', 'name roleType unit availability phone email')
      .populate('assignedHospital', 'name address contactNumber emergencyContact capacity');

    await logAudit({
      action: 'ADD_INCIDENT_NOTE',
      entityType: 'Incident',
      entityId: incident._id,
      summary: `Added operational note to ${incident.type}`,
    });

    res.json(populated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Assign responder to incident (prevents duplicate/unavailable assignment)
exports.assignResponder = async (req, res) => {
  try {
    const { responderId } = req.body;
    if (!responderId) return res.status(400).json({ message: 'responderId is required' });

    const incident = await Incident.findById(req.params.id);
    if (!incident) return res.status(404).json({ message: 'Incident not found' });
    if (incident.status === 'Closed' || incident.status === 'Resolved') {
      return res.status(400).json({ message: 'Cannot assign responders to a resolved or closed incident' });
    }

    const responder = await Responder.findById(responderId);
    if (!responder) return res.status(404).json({ message: 'Responder not found' });
    if (responder.availability === 'Off Duty' || responder.availability === 'Unavailable') {
      return res.status(400).json({ message: `Responder is currently ${responder.availability}` });
    }

    const alreadyAssigned = incident.assignedResponders.some(
      (id) => String(id) === String(responder._id)
    );
    if (alreadyAssigned) {
      return res.status(409).json({ message: 'Responder is already assigned to this incident' });
    }

    incident.assignedResponders.push(responder._id);
    if (incident.status === 'Reported' || incident.status === 'Verified') {
      incident.status = 'Assigned';
      if (!incident.assignedAt) incident.assignedAt = new Date();
      incident.statusHistory.push({
        status: 'Assigned',
        changedBy: req.user?.role || 'ADMIN',
        note: `Assigned responder ${responder.name}`,
        changedAt: new Date(),
      });
    } else {
      incident.notes.push({
        text: `Assigned responder ${responder.name} (${responder.roleType})`,
        authorName: 'Administrator',
        authorRole: req.user?.role || 'ADMIN',
        createdAt: new Date(),
      });
    }
    incident.updatedAt = new Date();
    await incident.save();

    if (!responder.assignedIncidents.some((id) => String(id) === String(incident._id))) {
      responder.assignedIncidents.push(incident._id);
    }
    responder.availability = 'Assigned';
    await responder.save();

    const existingMission = await MissionAssignment.findOne({
      incidentId: incident._id,
      responderId: responder._id,
      status: { $nin: ['Declined', 'Completed'] },
    });
    if (!existingMission) {
      await MissionAssignment.create({
        incidentId: incident._id,
        responderId: responder._id,
        status: 'Assigned',
        instructions: req.body.instructions || '',
        requiredEquipment: Array.isArray(req.body.requiredEquipment) ? req.body.requiredEquipment : [],
        statusHistory: [
          {
            status: 'Assigned',
            changedBy: req.user?.role || 'ADMIN',
            note: 'Assigned by Command Center',
            changedAt: new Date(),
          },
        ],
      });
    }

    const populated = await Incident.findById(incident._id)
      .populate('reportedBy', 'name email role')
      .populate('assignedResponders', 'name roleType unit availability phone email')
      .populate('assignedHospital', 'name address contactNumber emergencyContact capacity');

    await logAudit({
      action: 'ASSIGN_RESPONDER',
      entityType: 'Incident',
      entityId: incident._id,
      summary: `Assigned ${responder.name} (${responder.roleType}) to ${incident.type}`,
      changes: { responderId: responder._id },
    });
    await createNotification({
      title: `Responder Dispatched: ${responder.name}`,
      message: `${responder.name} assigned to ${incident.type} (${incident.severity}).`,
      type: 'dispatch',
      severity: 'info',
      entityType: 'Incident',
      entityId: incident._id,
    });

    res.json(populated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Remove responder from incident
exports.removeResponder = async (req, res) => {
  try {
    const { id, responderId } = req.params;
    const incident = await Incident.findById(id);
    if (!incident) return res.status(404).json({ message: 'Incident not found' });

    incident.assignedResponders = incident.assignedResponders.filter(
      (rid) => String(rid) !== String(responderId)
    );
    incident.updatedAt = new Date();

    const responder = await Responder.findById(responderId);
    if (responder) {
      responder.assignedIncidents = responder.assignedIncidents.filter(
        (iid) => String(iid) !== String(id)
      );
      if (responder.assignedIncidents.length === 0 && ['Busy', 'Assigned'].includes(responder.availability)) {
        responder.availability = 'Available';
      }
      await responder.save();
      incident.notes.push({
        text: `Removed responder ${responder.name} from incident`,
        authorName: 'Administrator',
        authorRole: req.user?.role || 'ADMIN',
        createdAt: new Date(),
      });
    }

    await MissionAssignment.deleteMany({
      incidentId: id,
      responderId,
      status: 'Assigned',
    });

    await incident.save();
    const populated = await Incident.findById(incident._id)
      .populate('reportedBy', 'name email role')
      .populate('assignedResponders', 'name roleType unit availability phone email')
      .populate('assignedHospital', 'name address contactNumber emergencyContact capacity');

    await logAudit({
      action: 'REMOVE_RESPONDER',
      entityType: 'Incident',
      entityId: incident._id,
      summary: `Removed ${responder ? responder.name : responderId} from ${incident.type}`,
      changes: { responderId },
    });
    await createNotification({
      title: `Assignment Updated: ${incident.type}`,
      message: `${responder ? responder.name : 'Responder'} was unassigned from ${incident.type}.`,
      type: 'dispatch',
      severity: 'info',
      entityType: 'Incident',
      entityId: incident._id,
    });

    res.json(populated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
