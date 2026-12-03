const bcrypt = require('bcryptjs');
const Incident = require('../models/Incident');
const Resource = require('../models/Resource');
const Responder = require('../models/Responder');
const Hospital = require('../models/Hospital');
const TransferRequest = require('../models/TransferRequest');
const User = require('../models/User');
const AdminSettings = require('../models/AdminSettings');
const Notification = require('../models/Notification');
const AuditLog = require('../models/AuditLog');
const ResourceRequest = require('../models/ResourceRequest');
const FieldReport = require('../models/FieldReport');
const { logAudit, createNotification } = require('../utils/auditLogger');

// ==================== ANALYTICS ====================
exports.getAnalytics = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const dateFilter = {};
    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        dateFilter.createdAt.$lte = end;
      }
    }

    const incidents = await Incident.find(dateFilter).sort({ createdAt: 1 });
    const [respondersCount, availableRespondersCount, resourcesCount, hospitalsCount] =
      await Promise.all([
        Responder.countDocuments(),
        Responder.countDocuments({ availability: 'Available' }),
        Resource.countDocuments(),
        Hospital.countDocuments(),
      ]);

    const byType = {};
    const bySeverity = {};
    const byStatus = {};
    const byDateMap = {};
    let totalPeopleAffected = 0;
    let resolvedWithTimestamps = 0;
    let totalResolutionMinutes = 0;

    incidents.forEach((inc) => {
      const t = inc.type || 'Other';
      const s = inc.severity || 'Low';
      const st = inc.status || 'Reported';
      byType[t] = (byType[t] || 0) + 1;
      bySeverity[s] = (bySeverity[s] || 0) + 1;
      byStatus[st] = (byStatus[st] || 0) + 1;
      totalPeopleAffected += Number(inc.peopleAffected) || 0;

      if (inc.createdAt) {
        const day = new Date(inc.createdAt).toISOString().slice(0, 10);
        byDateMap[day] = (byDateMap[day] || 0) + 1;
      }

      if (inc.resolvedAt && inc.createdAt) {
        const diffMin = (new Date(inc.resolvedAt) - new Date(inc.createdAt)) / 60000;
        if (diffMin >= 0) {
          totalResolutionMinutes += diffMin;
          resolvedWithTimestamps += 1;
        }
      }
    });

    const resolvedCount = (byStatus.Resolved || 0) + (byStatus.Closed || 0);
    const resolutionRate =
      incidents.length > 0 ? Math.round((resolvedCount / incidents.length) * 100) : null;
    const avgResolutionMinutes =
      resolvedWithTimestamps > 0
        ? Math.round(totalResolutionMinutes / resolvedWithTimestamps)
        : null;

    const timeline = Object.entries(byDateMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({ date, count }));

    res.json({
      totalIncidents: incidents.length,
      resolvedCount,
      resolutionRate,
      avgResolutionMinutes,
      totalPeopleAffected,
      byType,
      bySeverity,
      byStatus,
      timeline,
      operationsSummary: {
        respondersCount,
        availableRespondersCount,
        resourcesCount,
        hospitalsCount,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// ==================== RESOURCES CRUD ====================
exports.getResources = async (req, res) => {
  try {
    const { search, category, status } = req.query;
    const query = {};
    if (category && category !== 'All') query.category = category;
    if (status && status !== 'All') query.status = status;

    let resources = await Resource.find(query).sort({ updatedAt: -1 });
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      resources = resources.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          (r.location || '').toLowerCase().includes(q) ||
          (r.category || '').toLowerCase().includes(q)
      );
    }
    res.json(resources);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.createResource = async (req, res) => {
  try {
    const { name, category, quantity, availableQuantity, unit, location, status, notes } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Resource name is required' });
    }
    const qty = Number(quantity);
    const avail = availableQuantity !== undefined ? Number(availableQuantity) : qty;
    if (Number.isNaN(qty) || qty < 0 || Number.isNaN(avail) || avail < 0) {
      return res.status(400).json({ message: 'Quantities must be non-negative numbers' });
    }
    if (avail > qty) {
      return res.status(400).json({ message: 'Available quantity cannot exceed total quantity' });
    }

    const resource = new Resource({
      name: name.trim(),
      category: category || 'Other',
      quantity: qty,
      availableQuantity: avail,
      unit: unit || 'units',
      location: location || '',
      status: status || (avail === 0 ? 'Deployed' : 'Available'),
      notes: notes || '',
    });
    await resource.save();
    res.status(201).json(resource);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateResource = async (req, res) => {
  try {
    const resource = await Resource.findById(req.params.id);
    if (!resource) return res.status(404).json({ message: 'Resource not found' });

    const { name, category, quantity, availableQuantity, unit, location, status, notes } = req.body;
    const nextQty = quantity !== undefined ? Number(quantity) : resource.quantity;
    const nextAvail =
      availableQuantity !== undefined ? Number(availableQuantity) : resource.availableQuantity;

    if (Number.isNaN(nextQty) || nextQty < 0 || Number.isNaN(nextAvail) || nextAvail < 0) {
      return res.status(400).json({ message: 'Quantities must be non-negative numbers' });
    }
    if (nextAvail > nextQty) {
      return res.status(400).json({ message: 'Available quantity cannot exceed total quantity' });
    }

    if (name !== undefined) {
      if (!name.trim()) return res.status(400).json({ message: 'Resource name cannot be empty' });
      resource.name = name.trim();
    }
    if (category !== undefined) resource.category = category;
    resource.quantity = nextQty;
    resource.availableQuantity = nextAvail;
    if (unit !== undefined) resource.unit = unit;
    if (location !== undefined) resource.location = location;
    if (status !== undefined) resource.status = status;
    if (notes !== undefined) resource.notes = notes;

    await resource.save();
    res.json(resource);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.deleteResource = async (req, res) => {
  try {
    const deleted = await Resource.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Resource not found' });
    res.json({ message: 'Resource deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// ==================== RESPONDERS CRUD ====================
exports.getResponders = async (req, res) => {
  try {
    const { search, availability, roleType } = req.query;
    const query = {};
    if (availability && availability !== 'All') query.availability = availability;
    if (roleType && roleType !== 'All') query.roleType = roleType;

    let responders = await Responder.find(query)
      .populate('assignedIncidents', 'type severity status locationName createdAt')
      .sort({ createdAt: -1 });

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      responders = responders.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          (r.unit || '').toLowerCase().includes(q) ||
          (r.location || '').toLowerCase().includes(q) ||
          (r.phone || '').toLowerCase().includes(q) ||
          (r.email || '').toLowerCase().includes(q)
      );
    }
    res.json(responders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.createResponder = async (req, res) => {
  try {
    const { name, email, phone, roleType, unit, location, coordinates, skills, availability, notes } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Responder name is required' });
    }
    const payload = {
      name: name.trim(),
      email: email || '',
      phone: phone || '',
      roleType: roleType || 'Search & Rescue',
      unit: unit || '',
      location: location || '',
      skills: Array.isArray(skills) ? skills : [],
      availability: availability || 'Available',
      notes: notes || '',
    };
    if (Array.isArray(coordinates) && coordinates.length === 2 && coordinates[0] !== '' && coordinates[1] !== '') {
      payload.coordinates = [Number(coordinates[0]), Number(coordinates[1])];
    }
    const responder = new Responder(payload);
    await responder.save();
    await logAudit({
      action: 'CREATE_RESPONDER',
      entityType: 'Responder',
      entityId: responder._id,
      summary: `Registered responder ${responder.name} (${responder.roleType})`,
    });
    res.status(201).json(responder);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateResponder = async (req, res) => {
  try {
    const responder = await Responder.findById(req.params.id);
    if (!responder) return res.status(404).json({ message: 'Responder not found' });

    const { name, email, phone, roleType, unit, location, coordinates, skills, availability, notes } = req.body;
    if (name !== undefined) {
      if (!name.trim()) return res.status(400).json({ message: 'Responder name cannot be empty' });
      responder.name = name.trim();
    }
    if (email !== undefined) responder.email = email;
    if (phone !== undefined) responder.phone = phone;
    if (roleType !== undefined) responder.roleType = roleType;
    if (unit !== undefined) responder.unit = unit;
    if (location !== undefined) responder.location = location;
    if (Array.isArray(skills)) responder.skills = skills;
    if (coordinates !== undefined) {
      if (Array.isArray(coordinates) && coordinates.length === 2 && coordinates[0] !== '' && coordinates[1] !== '') {
        responder.coordinates = [Number(coordinates[0]), Number(coordinates[1])];
      } else {
        responder.coordinates = undefined;
      }
    }
    if (availability !== undefined) responder.availability = availability;
    if (notes !== undefined) responder.notes = notes;

    await responder.save();
    await logAudit({
      action: 'UPDATE_RESPONDER',
      entityType: 'Responder',
      entityId: responder._id,
      summary: `Updated responder ${responder.name} (availability: ${responder.availability})`,
    });
    const populated = await Responder.findById(responder._id).populate(
      'assignedIncidents',
      'type severity status locationName createdAt'
    );
    res.json(populated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.deleteResponder = async (req, res) => {
  try {
    const responder = await Responder.findById(req.params.id);
    if (!responder) return res.status(404).json({ message: 'Responder not found' });

    // Remove responder reference from any incidents
    if (responder.assignedIncidents.length > 0) {
      await Incident.updateMany(
        { _id: { $in: responder.assignedIncidents } },
        { $pull: { assignedResponders: responder._id } }
      );
    }

    await Responder.findByIdAndDelete(responder._id);
    res.json({ message: 'Responder deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// ==================== HOSPITALS CRUD & TRANSFERS ====================
exports.getHospitals = async (req, res) => {
  try {
    const { search, availability } = req.query;
    let hospitals = await Hospital.find().sort({ createdAt: -1 });
    const transfers = await TransferRequest.find().sort({ createdAt: -1 });

    if (availability === 'available') {
      hospitals = hospitals.filter((h) => (h.capacity?.availableBeds || 0) > 0);
    } else if (availability === 'icu') {
      hospitals = hospitals.filter((h) => (h.capacity?.availableIcuBeds || 0) > 0);
    } else if (availability === 'full') {
      hospitals = hospitals.filter((h) => (h.capacity?.availableBeds || 0) === 0);
    }

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      hospitals = hospitals.filter(
        (h) =>
          (h.name || '').toLowerCase().includes(q) ||
          (h.address || '').toLowerCase().includes(q) ||
          (h.coordinatorName || '').toLowerCase().includes(q)
      );
    }

    const result = hospitals.map((h) => {
      const hTransfers = transfers.filter((t) => String(t.hospitalId) === String(h._id));
      const activeTransfers = hTransfers.filter((t) =>
        ['Requested', 'Accepted', 'In Transit'].includes(t.status)
      ).length;
      return {
        ...h.toObject(),
        transferStats: {
          total: hTransfers.length,
          active: activeTransfers,
        },
      };
    });

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.getHospitalById = async (req, res) => {
  try {
    const hospital = await Hospital.findById(req.params.id);
    if (!hospital) return res.status(404).json({ message: 'Hospital not found' });
    const transfers = await TransferRequest.find({ hospitalId: hospital._id })
      .populate('incidentId', 'type severity status')
      .sort({ createdAt: -1 });
    res.json({ hospital, transfers });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.createHospital = async (req, res) => {
  try {
    const {
      name,
      address,
      contactNumber,
      emergencyContact,
      coordinatorName,
      specialties,
      facilities,
      capacity,
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Hospital name is required' });
    }

    const cap = capacity || {};
    const totalBeds = Math.max(0, Number(cap.totalBeds) || 0);
    const availableBeds = Math.max(0, Number(cap.availableBeds) || 0);
    const icuBeds = Math.max(0, Number(cap.icuBeds) || 0);
    const availableIcuBeds = Math.max(0, Number(cap.availableIcuBeds) || 0);
    const edCapacity = Math.max(0, Number(cap.edCapacity) || 0);

    if (availableBeds > totalBeds) {
      return res.status(400).json({ message: 'Available beds cannot exceed total beds' });
    }
    if (availableIcuBeds > icuBeds) {
      return res.status(400).json({ message: 'Available ICU beds cannot exceed total ICU beds' });
    }

    const hospital = new Hospital({
      name: name.trim(),
      address: address || '',
      contactNumber: contactNumber || '',
      emergencyContact: emergencyContact || '',
      coordinatorName: coordinatorName || '',
      specialties: Array.isArray(specialties) ? specialties : [],
      facilities: Array.isArray(facilities) ? facilities : [],
      capacity: {
        totalBeds,
        availableBeds,
        occupiedBeds: totalBeds - availableBeds,
        icuBeds,
        availableIcuBeds,
        edCapacity,
      },
    });
    await hospital.save();
    res.status(201).json(hospital);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateHospital = async (req, res) => {
  try {
    const hospital = await Hospital.findById(req.params.id);
    if (!hospital) return res.status(404).json({ message: 'Hospital not found' });

    const {
      name,
      address,
      contactNumber,
      emergencyContact,
      coordinatorName,
      specialties,
      facilities,
      capacity,
    } = req.body;

    if (name !== undefined) {
      if (!name.trim()) return res.status(400).json({ message: 'Hospital name cannot be empty' });
      hospital.name = name.trim();
    }
    if (address !== undefined) hospital.address = address;
    if (contactNumber !== undefined) hospital.contactNumber = contactNumber;
    if (emergencyContact !== undefined) hospital.emergencyContact = emergencyContact;
    if (coordinatorName !== undefined) hospital.coordinatorName = coordinatorName;
    if (Array.isArray(specialties)) hospital.specialties = specialties;
    if (Array.isArray(facilities)) hospital.facilities = facilities;

    if (capacity) {
      const totalBeds =
        capacity.totalBeds !== undefined ? Number(capacity.totalBeds) : hospital.capacity.totalBeds;
      const availableBeds =
        capacity.availableBeds !== undefined
          ? Number(capacity.availableBeds)
          : hospital.capacity.availableBeds;
      const icuBeds =
        capacity.icuBeds !== undefined ? Number(capacity.icuBeds) : hospital.capacity.icuBeds;
      const availableIcuBeds =
        capacity.availableIcuBeds !== undefined
          ? Number(capacity.availableIcuBeds)
          : hospital.capacity.availableIcuBeds;
      const edCapacity =
        capacity.edCapacity !== undefined
          ? Number(capacity.edCapacity)
          : hospital.capacity.edCapacity;

      if (availableBeds > totalBeds || availableBeds < 0 || totalBeds < 0) {
        return res.status(400).json({ message: 'Invalid general bed capacity values' });
      }
      if (availableIcuBeds > icuBeds || availableIcuBeds < 0 || icuBeds < 0) {
        return res.status(400).json({ message: 'Invalid ICU bed capacity values' });
      }

      hospital.capacity = {
        totalBeds,
        availableBeds,
        occupiedBeds: totalBeds - availableBeds,
        icuBeds,
        availableIcuBeds,
        edCapacity,
      };
    }

    await hospital.save();
    res.json(hospital);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.deleteHospital = async (req, res) => {
  try {
    const deleted = await Hospital.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Hospital not found' });
    res.json({ message: 'Hospital deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// ==================== ADMIN SETTINGS ====================
const resolveAdminUser = async (req) => {
  if (req.user?.id) {
    return User.findById(req.user.id).select('-password');
  }
  return User.findOne({ role: 'ADMIN' }).select('-password');
};

exports.getSettings = async (req, res) => {
  try {
    const user = await resolveAdminUser(req);
    const settingsQuery = user ? { userId: user._id } : {};
    let settings = await AdminSettings.findOne(settingsQuery);
    if (!settings) {
      settings = await AdminSettings.create(user ? { userId: user._id } : {});
    }
    res.json({
      user: user || { name: 'Administrator', email: '', role: 'ADMIN', phone: '', department: '' },
      settings,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateProfileSettings = async (req, res) => {
  try {
    const { name, phone, department } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Name is required' });
    }
    const existingUser = await resolveAdminUser(req);
    if (!existingUser) {
      return res.json({
        user: { name: name.trim(), email: '', role: 'ADMIN', phone: phone || '', department: department || '' },
      });
    }
    const user = await User.findByIdAndUpdate(
      existingUser._id,
      { name: name.trim(), phone: phone || '', department: department || '' },
      { new: true }
    ).select('-password');
    res.json({ user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password are required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    }

    const existingUser = await resolveAdminUser(req);
    if (!existingUser) {
      return res.status(400).json({ message: 'Sign in with an admin account to change password' });
    }
    const user = await User.findById(existingUser._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const match = await bcrypt.compare(currentPassword, user.password);
    if (!match) {
      return res.status(401).json({ message: 'Current password is incorrect' });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    res.json({ message: 'Password updated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updatePreferencesSettings = async (req, res) => {
  try {
    const { notifications, systemConfig } = req.body;
    const user = await resolveAdminUser(req);
    const settingsQuery = user ? { userId: user._id } : {};
    let settings = await AdminSettings.findOne(settingsQuery);
    if (!settings) {
      settings = new AdminSettings(user ? { userId: user._id } : {});
    }
    if (notifications) {
      settings.notifications = { ...settings.notifications.toObject(), ...notifications };
    }
    if (systemConfig) {
      settings.systemConfig = { ...settings.systemConfig.toObject(), ...systemConfig };
    }
    await settings.save();
    await logAudit({
      action: 'UPDATE_SETTINGS',
      entityType: 'AdminSettings',
      entityId: settings._id,
      summary: 'Updated notification and system configuration preferences',
    });
    res.json({ settings });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// ==================== RESOURCE ALLOCATION ====================
exports.allocateResource = async (req, res) => {
  try {
    const { incidentId, quantity } = req.body;
    const qty = Number(quantity);
    if (!incidentId || Number.isNaN(qty) || qty < 1) {
      return res.status(400).json({ message: 'Valid incidentId and quantity (>= 1) are required' });
    }
    const [resource, incident] = await Promise.all([
      Resource.findById(req.params.id),
      Incident.findById(incidentId),
    ]);
    if (!resource) return res.status(404).json({ message: 'Resource not found' });
    if (!incident) return res.status(404).json({ message: 'Incident not found' });
    if (qty > resource.availableQuantity) {
      return res.status(400).json({ message: `Only ${resource.availableQuantity} ${resource.unit} available` });
    }

    resource.availableQuantity -= qty;
    if (resource.availableQuantity === 0) resource.status = 'Deployed';
    else if (resource.availableQuantity <= Math.ceil(resource.quantity * 0.2)) resource.status = 'Low Stock';
    resource.allocations.push({ incidentId: incident._id, quantity: qty, allocatedAt: new Date() });
    await resource.save();

    await logAudit({
      action: 'ALLOCATE_RESOURCE',
      entityType: 'Resource',
      entityId: resource._id,
      summary: `Allocated ${qty} ${resource.unit} of ${resource.name} to ${incident.type}`,
      changes: { incidentId, quantity: qty },
    });
    await createNotification({
      title: `Resource Allocated: ${resource.name}`,
      message: `${qty} ${resource.unit} allocated to ${incident.type} incident.`,
      type: 'resource',
      severity: 'info',
      entityType: 'Resource',
      entityId: resource._id,
    });

    res.json(resource);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.releaseResource = async (req, res) => {
  try {
    const { allocationId } = req.body;
    const resource = await Resource.findById(req.params.id);
    if (!resource) return res.status(404).json({ message: 'Resource not found' });

    const alloc = resource.allocations.id(allocationId);
    if (!alloc) return res.status(404).json({ message: 'Allocation not found' });

    resource.availableQuantity = Math.min(resource.quantity, resource.availableQuantity + alloc.quantity);
    if (resource.availableQuantity > 0 && resource.status === 'Deployed') {
      resource.status = 'Available';
    }
    alloc.deleteOne();
    await resource.save();

    await logAudit({
      action: 'RELEASE_RESOURCE',
      entityType: 'Resource',
      entityId: resource._id,
      summary: `Released allocated ${resource.name} back to inventory`,
    });
    res.json(resource);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// ==================== USER MANAGEMENT ====================
exports.getUsers = async (req, res) => {
  try {
    const { search, role, status } = req.query;
    const query = {};
    if (role && role !== 'All') query.role = role;
    if (status && status !== 'All') query.status = status;

    let users = await User.find(query).select('-password').sort({ createdAt: -1 });
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      users = users.filter(
        (u) =>
          (u.name || '').toLowerCase().includes(q) ||
          (u.email || '').toLowerCase().includes(q) ||
          (u.department || '').toLowerCase().includes(q)
      );
    }
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.createUser = async (req, res) => {
  try {
    const { name, email, password, role, status, phone, department } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }
    const existing = await User.findOne({ email: email.trim().toLowerCase() });
    if (existing) return res.status(409).json({ message: 'User with this email already exists' });

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password: hashed,
      role: role || 'CITIZEN',
      status: status || 'Active',
      phone: phone || '',
      department: department || '',
    });
    await logAudit({
      action: 'CREATE_USER',
      entityType: 'User',
      entityId: user._id,
      summary: `Created user ${user.email} with role ${user.role}`,
    });
    const safeUser = user.toObject();
    delete safeUser.password;
    res.status(201).json(safeUser);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.updateUser = async (req, res) => {
  try {
    const { name, role, status, phone, department } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (name !== undefined) {
      if (!name.trim()) return res.status(400).json({ message: 'Name cannot be empty' });
      user.name = name.trim();
    }
    if (role !== undefined) user.role = role;
    if (status !== undefined) user.status = status;
    if (phone !== undefined) user.phone = phone;
    if (department !== undefined) user.department = department;

    await user.save();
    await logAudit({
      action: 'UPDATE_USER',
      entityType: 'User',
      entityId: user._id,
      summary: `Updated user ${user.email} (role: ${user.role}, status: ${user.status})`,
    });
    const safeUser = user.toObject();
    delete safeUser.password;
    res.json(safeUser);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'User not found' });
    await logAudit({
      action: 'DELETE_USER',
      entityType: 'User',
      entityId: deleted._id,
      summary: `Deleted user ${deleted.email}`,
    });
    res.json({ message: 'User deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// ==================== NOTIFICATIONS ====================
exports.getNotifications = async (req, res) => {
  try {
    const { type, unreadOnly } = req.query;
    const query = {};
    if (type && type !== 'all') query.type = type;
    if (unreadOnly === 'true') query.isRead = false;

    const [items, unreadCount] = await Promise.all([
      Notification.find(query).sort({ createdAt: -1 }).limit(100),
      Notification.countDocuments({ isRead: false }),
    ]);
    res.json({ items, unreadCount });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.markNotificationRead = async (req, res) => {
  try {
    const item = await Notification.findByIdAndUpdate(
      req.params.id,
      { isRead: true },
      { new: true }
    );
    if (!item) return res.status(404).json({ message: 'Notification not found' });
    res.json(item);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.markAllNotificationsRead = async (req, res) => {
  try {
    await Notification.updateMany({ isRead: false }, { isRead: true });
    res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

exports.deleteNotification = async (req, res) => {
  try {
    const deleted = await Notification.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Notification not found' });
    res.json({ message: 'Notification deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// ==================== AUDIT LOGS ====================
exports.getAuditLogs = async (req, res) => {
  try {
    const { search, entityType, action } = req.query;
    const query = {};
    if (entityType && entityType !== 'All') query.entityType = entityType;
    if (action && action !== 'All') query.action = action;

    let logs = await AuditLog.find(query).sort({ createdAt: -1 }).limit(200);
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      logs = logs.filter(
        (l) =>
          (l.summary || '').toLowerCase().includes(q) ||
          (l.action || '').toLowerCase().includes(q) ||
          (l.entityType || '').toLowerCase().includes(q) ||
          (l.actorName || '').toLowerCase().includes(q)
      );
    }
    res.json(logs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// ==================== RESOURCE REQUESTS (Admin) ====================
exports.getAdminResourceRequests = async (req, res) => {
  try {
    const { status, priority, resourceType, search } = req.query;
    const query = {};
    if (status && status !== 'All') query.status = status;
    if (priority && priority !== 'All') query.priority = priority;
    if (resourceType && resourceType !== 'All') query.resourceType = resourceType;

    let requests = await ResourceRequest.find(query)
      .populate('responderId', 'name roleType unit phone')
      .populate('incidentId', 'type severity location status')
      .sort({ createdAt: -1 });

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      requests = requests.filter(
        (r) =>
          (r.resourceType || '').toLowerCase().includes(q) ||
          (r.reason || '').toLowerCase().includes(q) ||
          (r.responderId?.name || '').toLowerCase().includes(q) ||
          (r.incidentId?.type || '').toLowerCase().includes(q)
      );
    }

    res.json(requests);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

const RESOURCE_REQUEST_TRANSITIONS = {
  Requested: ['Under Review', 'Approved', 'Rejected'],
  'Under Review': ['Approved', 'Rejected'],
  Approved: ['Dispatched'],
  Rejected: [],
  Dispatched: [],
  Received: [],
};

exports.updateAdminResourceRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, note } = req.body;

    const rr = await ResourceRequest.findById(id);
    if (!rr) return res.status(404).json({ message: 'Resource request not found' });

    const allowedNext = RESOURCE_REQUEST_TRANSITIONS[rr.status] || [];
    if (!allowedNext.includes(status)) {
      return res.status(400).json({
        message: allowedNext.length
          ? `Invalid transition from ${rr.status} to ${status}. Allowed: ${allowedNext.join(', ')}`
          : `Request is already ${rr.status} and cannot be changed by admin`,
      });
    }

    rr.status = status;
    rr.statusHistory.push({ status, changedBy: 'ADMIN', note: note || '', changedAt: new Date() });
    await rr.save();

    // Create notification for the responder using valid Notification schema enums
    await createNotification({
      title: `Resource Request ${status}`,
      message: `Request for ${rr.quantity}x ${rr.resourceType} is now ${status}.${note ? ' Note: ' + note : ''}`,
      type: 'resource',
      severity:
        rr.priority === 'Critical'
          ? 'critical'
          : rr.priority === 'High' || status === 'Rejected'
          ? 'high'
          : 'medium',
      entityType: 'ResourceRequest',
      entityId: rr._id,
    });

    await logAudit({
      action: 'UPDATE',
      entityType: 'ResourceRequest',
      entityId: rr._id,
      actorName: 'Admin',
      actorRole: 'ADMIN',
      summary: `Resource request status updated to ${status}`,
      changes: { status },
    });

    const populated = await ResourceRequest.findById(id)
      .populate('responderId', 'name roleType unit phone')
      .populate('incidentId', 'type severity location status');

    res.json(populated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// ==================== FIELD REPORTS (Admin) ====================
exports.getAdminFieldReports = async (req, res) => {
  try {
    const { incidentId, reportType } = req.query;
    const query = {};
    if (incidentId) query.incidentId = incidentId;
    if (reportType && reportType !== 'All') query.reportType = reportType;

    const reports = await FieldReport.find(query)
      .populate('responderId', 'name roleType unit phone')
      .populate('incidentId', 'type severity status locationName')
      .sort({ createdAt: -1 });
    res.json(reports);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
