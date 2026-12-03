const Hospital = require('../models/Hospital');
const TransferRequest = require('../models/TransferRequest');
const Incident = require('../models/Incident');
const User = require('../models/User');
const { createNotification } = require('../utils/auditLogger');

const VALID_TRANSITIONS = {
  Accepted: ['In Transit'],
  'In Transit': ['Arrived'],
  Arrived: ['Completed'],
};

async function getOrCreateHospitalForUser(userId) {
  let hospital = userId ? await Hospital.findOne({ userId }) : await Hospital.findOne();
  if (!hospital) {
    const user = userId ? await User.findById(userId).select('name email') : null;
    hospital = new Hospital({
      ...(userId ? { userId } : {}),
      name: user?.name || '',
      coordinatorName: user?.name || '',
    });
    await hospital.save();
  }
  return hospital;
}

exports.getProfile = async (req, res) => {
  try {
    const hospital = await getOrCreateHospitalForUser(req.user?.id);
    res.json(hospital);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const hospital = await getOrCreateHospitalForUser(req.user?.id);
    const allowed = [
      'name',
      'address',
      'contactNumber',
      'emergencyContact',
      'coordinatorName',
      'specialties',
      'facilities',
    ];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        hospital[key] = req.body[key];
      }
    }
    await hospital.save();
    res.json(hospital);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getCapacity = async (req, res) => {
  try {
    const hospital = await getOrCreateHospitalForUser(req.user?.id);
    res.json(hospital.capacity);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateCapacity = async (req, res) => {
  try {
    const {
      totalBeds,
      availableBeds,
      occupiedBeds,
      icuBeds,
      availableIcuBeds,
      edCapacity,
    } = req.body;

    const values = {
      totalBeds: Number(totalBeds),
      availableBeds: Number(availableBeds),
      occupiedBeds: Number(occupiedBeds),
      icuBeds: Number(icuBeds),
      availableIcuBeds: Number(availableIcuBeds),
      edCapacity: Number(edCapacity),
    };

    for (const [field, val] of Object.entries(values)) {
      if (!Number.isFinite(val) || val < 0) {
        return res.status(400).json({ message: `${field} must be a non-negative number` });
      }
    }

    if (values.availableBeds > values.totalBeds) {
      return res.status(400).json({ message: 'Available beds cannot exceed total beds' });
    }
    if (values.occupiedBeds > values.totalBeds) {
      return res.status(400).json({ message: 'Occupied beds cannot exceed total beds' });
    }
    if (values.availableIcuBeds > values.icuBeds) {
      return res.status(400).json({ message: 'Available ICU beds cannot exceed total ICU beds' });
    }

    const hospital = await getOrCreateHospitalForUser(req.user?.id);
    hospital.capacity = values;
    await hospital.save();
    res.json(hospital.capacity);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getDashboard = async (req, res) => {
  try {
    const hospital = await getOrCreateHospitalForUser(req.user?.id);
    const activeStatuses = ['Requested', 'Accepted', 'In Transit'];

    const inboundTransfers = await TransferRequest.find({
      hospitalId: hospital._id,
      status: { $in: activeStatuses },
    })
      .sort({ createdAt: -1 })
      .populate('incidentId', 'type severity location peopleAffected status createdAt')
      .populate('requestedBy', 'name email role');

    const activeAlerts = inboundTransfers.length;
    const expectedPatients = inboundTransfers.reduce(
      (sum, t) => sum + (Number(t.patientCount) || 0),
      0
    );

    res.json({
      hospital: {
        id: hospital._id,
        name: hospital.name,
        coordinatorName: hospital.coordinatorName,
      },
      stats: {
        activeAlerts,
        expectedPatients,
        availableBeds: hospital.capacity.availableBeds,
        availableIcuBeds: hospital.capacity.availableIcuBeds,
      },
      inboundFeed: inboundTransfers,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.listHospitalsDirectory = async (req, res) => {
  try {
    const hospitals = await Hospital.find().select('name address capacity specialties facilities');
    res.json(hospitals);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.createTransferRequest = async (req, res) => {
  try {
    const {
      incidentId,
      hospitalId,
      patientCount,
      injuredCount,
      patientCondition,
      requiredFacilities,
      requiredAssistance,
      estimatedArrivalTime,
    } = req.body;

    if (!incidentId || !hospitalId || !patientCount || Number(patientCount) < 1) {
      return res.status(400).json({
        message: 'incidentId, hospitalId, and patientCount (>= 1) are required',
      });
    }

    const [incident, hospital, sender] = await Promise.all([
      Incident.findById(incidentId),
      Hospital.findById(hospitalId),
      req.user?.id ? User.findById(req.user.id).select('name role') : null,
    ]);

    if (!incident) return res.status(404).json({ message: 'Incident not found' });
    if (!hospital) return res.status(404).json({ message: 'Hospital not found' });

    const transfer = new TransferRequest({
      incidentId,
      hospitalId,
      ...(req.user?.id ? { requestedBy: req.user.id } : {}),
      sendingAuthority: sender ? `${sender.name} (${sender.role})` : req.user?.role || 'Dispatch',
      patientCount: Number(patientCount),
      injuredCount: Number(injuredCount) || 0,
      patientCondition: patientCondition || '',
      requiredFacilities: Array.isArray(requiredFacilities) ? requiredFacilities : [],
      requiredAssistance: requiredAssistance || '',
      estimatedArrivalTime: estimatedArrivalTime || '',
      status: 'Requested',
      statusHistory: [
        {
          status: 'Requested',
          ...(req.user?.id ? { updatedBy: req.user.id } : {}),
          updatedByName: sender?.name || req.user?.role || 'Dispatch',
          note: 'Transfer request created',
        },
      ],
    });

    await transfer.save();
    res.status(201).json(transfer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getTransfers = async (req, res) => {
  try {
    const hospital = await getOrCreateHospitalForUser(req.user?.id);
    const { status, severity } = req.query;

    const query = { hospitalId: hospital._id };
    if (status && status !== 'All') {
      query.status = status;
    }

    let transfers = await TransferRequest.find(query)
      .sort({ createdAt: -1 })
      .populate('incidentId', 'type severity location peopleAffected description status createdAt')
      .populate('requestedBy', 'name email role');

    if (severity && severity !== 'All') {
      transfers = transfers.filter((t) => t.incidentId?.severity === severity);
    }

    res.json(transfers);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getTransferById = async (req, res) => {
  try {
    const hospital = await getOrCreateHospitalForUser(req.user?.id);
    const transfer = await TransferRequest.findOne({
      _id: req.params.id,
      hospitalId: hospital._id,
    })
      .populate('incidentId')
      .populate('requestedBy', 'name email role')
      .populate('hospitalId', 'name address');

    if (!transfer) return res.status(404).json({ message: 'Transfer request not found' });
    res.json(transfer);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.respondToTransfer = async (req, res) => {
  try {
    const { decision, reason, estimatedArrivalTime } = req.body;
    if (!['Accepted', 'Declined'].includes(decision)) {
      return res.status(400).json({ message: 'decision must be Accepted or Declined' });
    }
    if (decision === 'Declined' && (!reason || !reason.trim())) {
      return res.status(400).json({ message: 'Decline reason is required' });
    }

    const hospital = await getOrCreateHospitalForUser(req.user?.id);
    const transfer = await TransferRequest.findOne({
      _id: req.params.id,
      hospitalId: hospital._id,
    });

    if (!transfer) return res.status(404).json({ message: 'Transfer request not found' });
    if (transfer.status !== 'Requested') {
      return res.status(400).json({
        message: `Cannot respond to transfer with status "${transfer.status}"`,
      });
    }

    const user = req.user?.id ? await User.findById(req.user.id).select('name') : null;
    transfer.status = decision;
    if (decision === 'Declined') {
      transfer.declineReason = reason.trim();
    }
    if (estimatedArrivalTime !== undefined) {
      transfer.estimatedArrivalTime = estimatedArrivalTime;
    }
    transfer.statusHistory.push({
      status: decision,
      ...(req.user?.id ? { updatedBy: req.user.id } : {}),
      updatedByName: user?.name || 'Hospital Coordinator',
      note: decision === 'Declined' ? reason.trim() : 'Transfer accepted by hospital',
    });

    await transfer.save();
    await createNotification({
      title: `Hospital Transfer ${decision}`,
      message: `${hospital.name || 'Hospital'} ${decision.toLowerCase()} patient transfer (${transfer.patientCount} patient(s))${decision === 'Declined' ? `: ${reason.trim()}` : ''}.`,
      type: 'hospital',
      severity: decision === 'Declined' ? 'high' : 'info',
      entityType: 'Incident',
      entityId: transfer.incidentId,
    });
    const populated = await TransferRequest.findById(transfer._id)
      .populate('incidentId', 'type severity location peopleAffected description status createdAt')
      .populate('requestedBy', 'name email role');
    res.json(populated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateTransferStatus = async (req, res) => {
  try {
    const { status, estimatedArrivalTime, note } = req.body;
    const hospital = await getOrCreateHospitalForUser(req.user?.id);
    const transfer = await TransferRequest.findOne({
      _id: req.params.id,
      hospitalId: hospital._id,
    });

    if (!transfer) return res.status(404).json({ message: 'Transfer request not found' });

    if (estimatedArrivalTime !== undefined && !status) {
      transfer.estimatedArrivalTime = estimatedArrivalTime;
      await transfer.save();
      const populated = await TransferRequest.findById(transfer._id)
        .populate('incidentId', 'type severity location peopleAffected description status createdAt')
        .populate('requestedBy', 'name email role');
      return res.json(populated);
    }

    const allowedNext = VALID_TRANSITIONS[transfer.status] || [];
    if (!allowedNext.includes(status)) {
      return res.status(400).json({
        message: `Invalid status transition from "${transfer.status}" to "${status}"`,
      });
    }

    const user = req.user?.id ? await User.findById(req.user.id).select('name') : null;
    transfer.status = status;
    if (estimatedArrivalTime !== undefined) {
      transfer.estimatedArrivalTime = estimatedArrivalTime;
    }

    if (status === 'Arrived') {
      transfer.arrivedAt = new Date();
      const count = Number(transfer.patientCount) || 0;
      if (count > 0 && hospital.capacity.availableBeds >= count) {
        hospital.capacity.availableBeds -= count;
        hospital.capacity.occupiedBeds = Math.min(
          hospital.capacity.totalBeds,
          hospital.capacity.occupiedBeds + count
        );
        await hospital.save();
      }
    }

    if (status === 'Completed') {
      transfer.completedAt = new Date();
    }

    transfer.statusHistory.push({
      status,
      ...(req.user?.id ? { updatedBy: req.user.id } : {}),
      updatedByName: user?.name || 'Hospital Coordinator',
      note: note || `Status updated to ${status}`,
    });

    await transfer.save();
    await createNotification({
      title: `Hospital Transfer: ${status}`,
      message: `${hospital.name || 'Hospital'} updated transfer status to ${status}.`,
      type: 'hospital',
      severity: 'info',
      entityType: 'Incident',
      entityId: transfer.incidentId,
    });
    const populated = await TransferRequest.findById(transfer._id)
      .populate('incidentId', 'type severity location peopleAffected description status createdAt')
      .populate('requestedBy', 'name email role');
    res.json(populated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getArrivalHistory = async (req, res) => {
  try {
    const hospital = await getOrCreateHospitalForUser(req.user?.id);
    const history = await TransferRequest.find({
      hospitalId: hospital._id,
      status: { $in: ['Arrived', 'Completed', 'Declined'] },
    })
      .sort({ updatedAt: -1 })
      .populate('incidentId', 'type severity location peopleAffected')
      .populate('hospitalId', 'name')
      .populate('requestedBy', 'name role');

    res.json(history);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
