const jwt = require('jsonwebtoken');
const Responder = require('../models/Responder');
const User = require('../models/User');
const Incident = require('../models/Incident');
const MissionAssignment = require('../models/MissionAssignment');
const FieldReport = require('../models/FieldReport');
const ResourceRequest = require('../models/ResourceRequest');
const Notification = require('../models/Notification');
const { logAudit, createNotification } = require('../utils/auditLogger');

const MISSION_TRANSITIONS = {
  Accepted: ['En Route'],
  'En Route': ['On Scene'],
  'On Scene': ['In Progress'],
  'In Progress': ['Completed'],
};

const ACTIVE_MISSION_STATUSES = ['Accepted', 'En Route', 'On Scene', 'In Progress'];

async function resolveResponder(req) {
  let userId = req.user?.id;
  if (!userId && req.headers?.authorization?.startsWith('Bearer ')) {
    try {
      const decoded = jwt.verify(req.headers.authorization.split(' ')[1], process.env.JWT_SECRET);
      if (decoded?.role === 'RESPONDER') userId = decoded.id;
    } catch {
      // Ignore invalid token when responder auth is disabled
    }
  }

  if (userId) {
    let responder = await Responder.findOne({ userId });
    if (!responder) {
      const user = await User.findById(userId).select('-password');
      if (user) {
        responder = await Responder.findOne({ email: user.email });
        if (responder) {
          responder.userId = user._id;
          await responder.save();
        } else {
          responder = await Responder.create({
            userId: user._id,
            name: user.name,
            email: user.email,
            phone: user.phone || '',
            availability: 'Available',
          });
        }
      }
    }
    if (responder) return responder;
  }

  const explicitId = req.query?.responderId || req.headers?.['x-responder-id'];
  if (explicitId) {
    const found = await Responder.findById(explicitId);
    if (found) return found;
  }

  // Fallback for unauthenticated Responder Portal access
  let responder =
    (await Responder.findOne({ assignedIncidents: { $exists: true, $not: { $size: 0 } } }).sort({
      updatedAt: -1,
    })) || (await Responder.findOne().sort({ createdAt: 1 }));

  if (!responder) {
    responder = await Responder.create({
      name: 'Field Responder Unit 1',
      roleType: 'Search & Rescue',
      unit: 'Unit 1',
      availability: 'Available',
    });
  }
  return responder;
}

// GET /api/responders/me
exports.getMe = async (req, res) => {
  try {
    const responder = await resolveResponder(req);
    if (!responder) return res.status(404).json({ message: 'Responder profile not found' });

    const assignments = await MissionAssignment.find({ responderId: responder._id })
      .populate('incidentId', 'type severity status description location locationName peopleAffected createdAt')
      .sort({ updatedAt: -1 });

    const activeMission = assignments.find((a) => ACTIVE_MISSION_STATUSES.includes(a.status)) || null;
    const pendingAssignments = assignments.filter((a) => a.status === 'Assigned');
    const completedMissions = assignments.filter((a) => a.status === 'Completed');
    const priorityAssignments = assignments.filter(
      (a) =>
        ['Assigned', ...ACTIVE_MISSION_STATUSES].includes(a.status) &&
        ['Critical', 'High'].includes(a.incidentId?.severity)
    );

    const notifications = await Notification.find({
      type: { $in: ['dispatch', 'incident', 'resource', 'hospital'] },
    })
      .sort({ createdAt: -1 })
      .limit(10);

    res.json({
      responder,
      stats: {
        totalAssigned: assignments.length,
        pendingCount: pendingAssignments.length,
        activeCount: activeMission ? 1 : 0,
        completedCount: completedMissions.length,
        priorityCount: priorityAssignments.length,
      },
      activeMission,
      recentAssignments: assignments.slice(0, 5),
      notifications,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// PATCH /api/responders/me
exports.updateMe = async (req, res) => {
  try {
    const responder = await resolveResponder(req);
    if (!responder) return res.status(404).json({ message: 'Responder profile not found' });

    const { phone, unit, assignedArea, location, skills, certifications, equipmentAssigned } = req.body;
    if (phone !== undefined) responder.phone = phone;
    if (unit !== undefined) responder.unit = unit;
    if (assignedArea !== undefined) responder.assignedArea = assignedArea;
    if (location !== undefined) responder.location = location;
    if (Array.isArray(skills)) responder.skills = skills;
    if (Array.isArray(certifications)) responder.certifications = certifications;
    if (Array.isArray(equipmentAssigned)) responder.equipmentAssigned = equipmentAssigned;

    await responder.save();
    await logAudit({
      action: 'UPDATE_RESPONDER_PROFILE',
      entityType: 'Responder',
      entityId: responder._id,
      actorName: responder.name,
      actorRole: 'RESPONDER',
      summary: `Responder ${responder.name} updated profile details`,
    });
    res.json(responder);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// PATCH /api/responders/me/availability
exports.updateAvailability = async (req, res) => {
  try {
    const { availability } = req.body;
    const allowed = ['Available', 'Assigned', 'On Mission', 'Unavailable'];
    if (!allowed.includes(availability)) {
      return res.status(400).json({ message: 'Invalid availability status' });
    }

    const responder = await resolveResponder(req);
    if (!responder) return res.status(404).json({ message: 'Responder profile not found' });

    if (availability === 'Available') {
      const activeMission = await MissionAssignment.findOne({
        responderId: responder._id,
        status: { $in: ACTIVE_MISSION_STATUSES },
      });
      if (activeMission) {
        return res.status(400).json({
          message: 'Cannot mark yourself Available while an active mission is underway',
        });
      }
    }

    responder.availability = availability;
    await responder.save();
    await logAudit({
      action: 'RESPONDER_AVAILABILITY',
      entityType: 'Responder',
      entityId: responder._id,
      actorName: responder.name,
      actorRole: 'RESPONDER',
      summary: `${responder.name} changed availability to ${availability}`,
    });
    res.json(responder);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/responders/assignments
exports.getAssignments = async (req, res) => {
  try {
    const responder = await resolveResponder(req);
    if (!responder) return res.status(404).json({ message: 'Responder profile not found' });

    const { status, severity, search } = req.query;
    let list = await MissionAssignment.find({ responderId: responder._id })
      .populate('incidentId', 'type severity status description location locationName peopleAffected createdAt')
      .sort({ createdAt: -1 });

    if (status && status !== 'All') {
      list = list.filter((a) => a.status === status);
    }
    if (severity && severity !== 'All') {
      list = list.filter((a) => a.incidentId?.severity === severity);
    }
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (a) =>
          String(a.incidentId?._id || '').toLowerCase().includes(q) ||
          (a.incidentId?.type || '').toLowerCase().includes(q) ||
          (a.incidentId?.locationName || '').toLowerCase().includes(q) ||
          (a.incidentId?.description || '').toLowerCase().includes(q)
      );
    }

    res.json(list);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/responders/assignments/:id
exports.getAssignmentById = async (req, res) => {
  try {
    const responder = await resolveResponder(req);
    if (!responder) return res.status(404).json({ message: 'Responder profile not found' });

    const assignment = await MissionAssignment.findById(req.params.id)
      .populate('incidentId', 'type severity status description location locationName peopleAffected assignedHospital createdAt statusHistory notes');
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    if (String(assignment.responderId) !== String(responder._id)) {
      return res.status(403).json({ message: 'Forbidden: assignment belongs to another responder' });
    }
    res.json(assignment);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// PATCH /api/responders/assignments/:id/respond
exports.respondToAssignment = async (req, res) => {
  try {
    const { decision, reason } = req.body;
    if (!['Accept', 'Decline'].includes(decision)) {
      return res.status(400).json({ message: 'Decision must be Accept or Decline' });
    }
    if (decision === 'Decline' && (!reason || !reason.trim())) {
      return res.status(400).json({ message: 'A reason is required when declining an assignment' });
    }

    const responder = await resolveResponder(req);
    if (!responder) return res.status(404).json({ message: 'Responder profile not found' });

    const assignment = await MissionAssignment.findById(req.params.id).populate('incidentId');
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    if (String(assignment.responderId) !== String(responder._id)) {
      return res.status(403).json({ message: 'Forbidden: assignment belongs to another responder' });
    }
    if (assignment.status !== 'Assigned') {
      return res.status(400).json({ message: `Cannot respond when assignment is ${assignment.status}` });
    }

    const now = new Date();
    if (decision === 'Accept') {
      const existingActive = await MissionAssignment.findOne({
        responderId: responder._id,
        _id: { $ne: assignment._id },
        status: { $in: ACTIVE_MISSION_STATUSES },
      });
      if (existingActive) {
        return res.status(409).json({
          message: 'Complete or close your current active mission before accepting another',
        });
      }
      assignment.status = 'Accepted';
      assignment.acceptedAt = now;
      assignment.statusHistory.push({
        status: 'Accepted',
        changedBy: responder.name,
        note: 'Responder accepted assignment',
        changedAt: now,
      });
      responder.availability = 'Assigned';
      await responder.save();
    } else {
      assignment.status = 'Declined';
      assignment.declineReason = reason.trim();
      assignment.declinedAt = now;
      assignment.statusHistory.push({
        status: 'Declined',
        changedBy: responder.name,
        note: `Declined: ${reason.trim()}`,
        changedAt: now,
      });
      responder.assignedIncidents = responder.assignedIncidents.filter(
        (iid) => String(iid) !== String(assignment.incidentId?._id)
      );
      responder.availability = 'Available';
      await responder.save();

      if (assignment.incidentId) {
        await Incident.findByIdAndUpdate(assignment.incidentId._id, {
          $pull: { assignedResponders: responder._id },
          $push: {
            notes: {
              text: `${responder.name} declined assignment: ${reason.trim()}`,
              authorName: responder.name,
              authorRole: 'RESPONDER',
              createdAt: now,
            },
          },
        });
      }
    }

    await assignment.save();
    await logAudit({
      action: decision === 'Accept' ? 'ACCEPT_ASSIGNMENT' : 'DECLINE_ASSIGNMENT',
      entityType: 'Incident',
      entityId: assignment.incidentId?._id,
      actorName: responder.name,
      actorRole: 'RESPONDER',
      summary: `${responder.name} ${decision === 'Accept' ? 'accepted' : 'declined'} ${assignment.incidentId?.type || 'incident'}`,
    });
    await createNotification({
      title: `Assignment ${decision === 'Accept' ? 'Accepted' : 'Declined'}`,
      message: `${responder.name} ${decision === 'Accept' ? 'accepted' : `declined (${reason.trim()})`} ${assignment.incidentId?.type || 'incident'}.`,
      type: 'dispatch',
      severity: decision === 'Decline' ? 'high' : 'info',
      entityType: 'Incident',
      entityId: assignment.incidentId?._id,
    });

    res.json(assignment);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// PATCH /api/responders/assignments/:id/status
exports.updateAssignmentStatus = async (req, res) => {
  try {
    const { status, note, peopleRescued, finalReport } = req.body;
    const responder = await resolveResponder(req);
    if (!responder) return res.status(404).json({ message: 'Responder profile not found' });

    const assignment = await MissionAssignment.findById(req.params.id).populate('incidentId');
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    if (String(assignment.responderId) !== String(responder._id)) {
      return res.status(403).json({ message: 'Forbidden: assignment belongs to another responder' });
    }

    const allowedNext = MISSION_TRANSITIONS[assignment.status] || [];
    if (!allowedNext.includes(status)) {
      return res.status(400).json({
        message: `Invalid mission transition from ${assignment.status} to ${status}`,
      });
    }

    const now = new Date();
    assignment.status = status;
    if (status === 'En Route') assignment.enRouteAt = now;
    if (status === 'On Scene') assignment.onSceneAt = now;
    if (status === 'In Progress') assignment.inProgressAt = now;
    if (status === 'Completed') {
      assignment.completedAt = now;
      if (peopleRescued !== undefined) assignment.peopleRescued = Math.max(0, Number(peopleRescued) || 0);
      if (finalReport !== undefined) assignment.finalReport = finalReport;
    }

    assignment.statusHistory.push({
      status,
      changedBy: responder.name,
      note: note || `Mission moved to ${status}`,
      changedAt: now,
    });
    await assignment.save();

    // Update responder availability and active incident list
    if (status === 'Completed') {
      responder.availability = 'Available';
      if (assignment.incidentId?._id) {
        responder.assignedIncidents = responder.assignedIncidents.filter(
          (iid) => String(iid) !== String(assignment.incidentId._id)
        );
      }
      if (finalReport && finalReport.trim() && assignment.incidentId?._id) {
        await FieldReport.create({
          incidentId: assignment.incidentId._id,
          responderId: responder._id,
          reportType: 'Operation Completion',
          situation: finalReport.trim(),
          peopleRescued: Math.max(0, Number(peopleRescued) || 0),
          notes: note || '',
        });
      }
    } else {
      responder.availability = 'On Mission';
    }
    await responder.save();

    // Synchronize Incident status & history
    if (assignment.incidentId) {
      const incident = await Incident.findById(assignment.incidentId._id);
      if (incident) {
        if (['En Route', 'On Scene', 'In Progress'].includes(status) && incident.status !== 'InProgress' && incident.status !== 'Resolved' && incident.status !== 'Closed') {
          incident.status = 'InProgress';
          incident.statusHistory.push({
            status: 'InProgress',
            changedBy: 'RESPONDER',
            note: `${responder.name}: ${status}`,
            changedAt: now,
          });
        } else if (status === 'Completed' && incident.status !== 'Resolved' && incident.status !== 'Closed') {
          incident.status = 'Resolved';
          incident.resolvedAt = now;
          incident.statusHistory.push({
            status: 'Resolved',
            changedBy: 'RESPONDER',
            note: finalReport || `${responder.name} completed mission`,
            changedAt: now,
          });
        }
        if (note && note.trim()) {
          incident.notes.push({
            text: `[${status}] ${note.trim()}`,
            authorName: responder.name,
            authorRole: 'RESPONDER',
            createdAt: now,
          });
        }
        incident.updatedAt = now;
        await incident.save();
      }
    }

    await logAudit({
      action: 'MISSION_STATUS_UPDATE',
      entityType: 'Incident',
      entityId: assignment.incidentId?._id,
      actorName: responder.name,
      actorRole: 'RESPONDER',
      summary: `${responder.name} updated mission to ${status}`,
    });
    await createNotification({
      title: `Mission Update: ${status}`,
      message: `${responder.name} marked ${assignment.incidentId?.type || 'incident'} as ${status}.`,
      type: 'dispatch',
      severity: 'info',
      entityType: 'Incident',
      entityId: assignment.incidentId?._id,
    });

    res.json(assignment);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// PATCH /api/responders/assignments/:id/progress
exports.updateMissionProgress = async (req, res) => {
  try {
    const { peopleRescued, note, injuriesObserved } = req.body;
    if (!note || !note.trim()) {
      return res.status(400).json({ message: 'Progress update note is required' });
    }

    const responder = await resolveResponder(req);
    if (!responder) return res.status(404).json({ message: 'Responder profile not found' });

    const assignment = await MissionAssignment.findById(req.params.id).populate('incidentId');
    if (!assignment) return res.status(404).json({ message: 'Assignment not found' });
    if (String(assignment.responderId) !== String(responder._id)) {
      return res.status(403).json({ message: 'Forbidden: assignment belongs to another responder' });
    }
    if (!['On Scene', 'In Progress'].includes(assignment.status)) {
      return res.status(400).json({
        message: 'Rescue progress updates are only allowed when On Scene or In Progress',
      });
    }

    const now = new Date();
    const rescuedCount =
      peopleRescued !== undefined ? Math.max(0, Number(peopleRescued) || 0) : assignment.peopleRescued;
    assignment.peopleRescued = rescuedCount;
    assignment.statusHistory.push({
      status: assignment.status,
      changedBy: responder.name,
      note: `Rescue progress (${rescuedCount} rescued): ${note.trim()}`,
      changedAt: now,
    });
    await assignment.save();

    if (assignment.incidentId?._id) {
      await FieldReport.create({
        incidentId: assignment.incidentId._id,
        responderId: responder._id,
        reportType: 'Rescue Update',
        situation: note.trim(),
        peopleRescued: rescuedCount,
        injuriesObserved: injuriesObserved || '',
      });
      await Incident.findByIdAndUpdate(assignment.incidentId._id, {
        $push: {
          notes: {
            text: `[Rescue Update · ${rescuedCount} rescued] ${note.trim()}`,
            authorName: responder.name,
            authorRole: 'RESPONDER',
            createdAt: now,
          },
        },
        updatedAt: now,
      });
      await createNotification({
        title: `Rescue Progress Update`,
        message: `${responder.name} updated rescue progress on ${assignment.incidentId.type}: ${note.trim()}`,
        type: 'dispatch',
        severity: 'info',
        entityType: 'Incident',
        entityId: assignment.incidentId._id,
      });
    }

    await logAudit({
      action: 'RESCUE_PROGRESS_UPDATE',
      entityType: 'Incident',
      entityId: assignment.incidentId?._id,
      actorName: responder.name,
      actorRole: 'RESPONDER',
      summary: `${responder.name} logged rescue progress (${rescuedCount} rescued)`,
    });

    res.json(assignment);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/responders/active-mission
exports.getActiveMission = async (req, res) => {
  try {
    const responder = await resolveResponder(req);
    if (!responder) return res.status(404).json({ message: 'Responder profile not found' });

    const mission = await MissionAssignment.findOne({
      responderId: responder._id,
      status: { $in: ACTIVE_MISSION_STATUSES },
    }).populate('incidentId', 'type severity status description location locationName peopleAffected assignedHospital createdAt notes statusHistory');

    res.json(mission || null);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/responders/mission-history
exports.getMissionHistory = async (req, res) => {
  try {
    const responder = await resolveResponder(req);
    if (!responder) return res.status(404).json({ message: 'Responder profile not found' });

    const { search, outcome } = req.query;
    let history = await MissionAssignment.find({
      responderId: responder._id,
      status: { $in: ['Completed', 'Declined'] },
    })
      .populate('incidentId', 'type severity status description location locationName peopleAffected createdAt')
      .sort({ updatedAt: -1 });

    if (outcome && outcome !== 'All') {
      history = history.filter((h) => h.status === outcome);
    }
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      history = history.filter(
        (h) =>
          String(h.incidentId?._id || '').toLowerCase().includes(q) ||
          (h.incidentId?.type || '').toLowerCase().includes(q) ||
          (h.incidentId?.locationName || '').toLowerCase().includes(q) ||
          (h.finalReport || '').toLowerCase().includes(q)
      );
    }
    res.json(history);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/responders/field-reports
exports.createFieldReport = async (req, res) => {
  try {
    const responder = await resolveResponder(req);
    if (!responder) return res.status(404).json({ message: 'Responder profile not found' });

    const {
      incidentId,
      reportType,
      situation,
      peopleRescued,
      injuriesObserved,
      hazardsIdentified,
      assistanceRequired,
      equipmentRequired,
      notes,
      location,
    } = req.body;

    if (!incidentId || !reportType || !situation || !situation.trim()) {
      return res.status(400).json({ message: 'Incident, report type, and situation are required' });
    }

    const assigned = await MissionAssignment.findOne({
      responderId: responder._id,
      incidentId,
      status: { $ne: 'Declined' },
    });
    if (!assigned) {
      return res.status(403).json({ message: 'Forbidden: you are not assigned to this incident' });
    }

    const recentDup = await FieldReport.findOne({
      responderId: responder._id,
      incidentId,
      reportType,
      situation: situation.trim(),
      createdAt: { $gte: new Date(Date.now() - 5000) },
    });
    if (recentDup) {
      return res.status(409).json({ message: 'Duplicate field report submission detected' });
    }

    const report = await FieldReport.create({
      incidentId,
      responderId: responder._id,
      reportType,
      situation: situation.trim(),
      peopleRescued: Math.max(0, Number(peopleRescued) || 0),
      injuriesObserved: injuriesObserved || '',
      hazardsIdentified: hazardsIdentified || '',
      assistanceRequired: assistanceRequired || '',
      equipmentRequired: equipmentRequired || '',
      notes: notes || '',
      location: location || undefined,
    });

    await Incident.findByIdAndUpdate(incidentId, {
      $push: {
        notes: {
          text: `[${reportType}] ${situation.trim()}`,
          authorName: responder.name,
          authorRole: 'RESPONDER',
          createdAt: new Date(),
        },
      },
    });

    await logAudit({
      action: 'SUBMIT_FIELD_REPORT',
      entityType: 'Incident',
      entityId: incidentId,
      actorName: responder.name,
      actorRole: 'RESPONDER',
      summary: `${responder.name} submitted ${reportType}`,
    });
    await createNotification({
      title: `Field Report: ${reportType}`,
      message: `${responder.name}: ${situation.trim()}`,
      type: reportType === 'Safety Hazard' || reportType === 'Access Blockage' ? 'incident' : 'dispatch',
      severity: reportType === 'Safety Hazard' ? 'high' : 'info',
      entityType: 'Incident',
      entityId: incidentId,
    });

    const populated = await FieldReport.findById(report._id).populate('incidentId', 'type severity status');
    res.status(201).json(populated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/responders/field-reports
exports.getFieldReports = async (req, res) => {
  try {
    const responder = await resolveResponder(req);
    if (!responder) return res.status(404).json({ message: 'Responder profile not found' });

    const reports = await FieldReport.find({ responderId: responder._id })
      .populate('incidentId', 'type severity status locationName')
      .sort({ createdAt: -1 });
    res.json(reports);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// POST /api/responders/resource-requests
exports.createResourceRequest = async (req, res) => {
  try {
    const responder = await resolveResponder(req);
    if (!responder) return res.status(404).json({ message: 'Responder profile not found' });

    const { incidentId, resourceType, quantity, priority, reason, location } = req.body;
    const qty = Number(quantity);
    if (!incidentId || !resourceType || !reason || !reason.trim() || Number.isNaN(qty) || qty < 1) {
      return res.status(400).json({
        message: 'Incident, resource type, quantity (>= 1), and reason are required',
      });
    }

    const assigned = await MissionAssignment.findOne({
      responderId: responder._id,
      incidentId,
      status: { $ne: 'Declined' },
    });
    if (!assigned) {
      return res.status(403).json({ message: 'Forbidden: you are not assigned to this incident' });
    }

    const recentDup = await ResourceRequest.findOne({
      responderId: responder._id,
      incidentId,
      resourceType,
      quantity: qty,
      reason: reason.trim(),
      createdAt: { $gte: new Date(Date.now() - 5000) },
    });
    if (recentDup) {
      return res.status(409).json({ message: 'Duplicate resource request detected' });
    }

    const request = await ResourceRequest.create({
      responderId: responder._id,
      incidentId,
      resourceType,
      quantity: qty,
      priority: priority || 'Medium',
      reason: reason.trim(),
      location: location || '',
      status: 'Requested',
      statusHistory: [
        { status: 'Requested', changedBy: responder.name, note: reason.trim(), changedAt: new Date() },
      ],
    });

    await createNotification({
      title: `Resource Request: ${resourceType} (x${qty})`,
      message: `${responder.name} requested ${qty}x ${resourceType} (${priority || 'Medium'} priority).`,
      type: 'resource',
      severity: priority === 'Critical' ? 'critical' : 'medium',
      entityType: 'Incident',
      entityId: incidentId,
    });

    const populated = await ResourceRequest.findById(request._id).populate('incidentId', 'type severity status');
    res.status(201).json(populated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/responders/resource-requests
exports.getResourceRequests = async (req, res) => {
  try {
    const responder = await resolveResponder(req);
    if (!responder) return res.status(404).json({ message: 'Responder profile not found' });

    const requests = await ResourceRequest.find({ responderId: responder._id })
      .populate('incidentId', 'type severity status locationName')
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// PATCH /api/responders/resource-requests/:id
exports.updateResourceRequest = async (req, res) => {
  try {
    const responder = await resolveResponder(req);
    if (!responder) return res.status(404).json({ message: 'Responder profile not found' });

    const request = await ResourceRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Resource request not found' });
    if (String(request.responderId) !== String(responder._id)) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const { status } = req.body;
    if (status === 'Received' && request.status === 'Dispatched') {
      request.status = 'Received';
      request.statusHistory.push({
        status: 'Received',
        changedBy: responder.name,
        note: 'Confirmed received on scene',
        changedAt: new Date(),
      });
      await request.save();
      return res.json(request);
    }

    return res.status(400).json({ message: 'Invalid resource request status transition' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
