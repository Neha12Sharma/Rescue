const bcrypt = require('bcryptjs');
const Incident = require('../models/Incident');
const Resource = require('../models/Resource');
const Responder = require('../models/Responder');
const Hospital = require('../models/Hospital');
const TransferRequest = require('../models/TransferRequest');
const User = require('../models/User');
const AdminSettings = require('../models/AdminSettings');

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
    const { name, email, phone, roleType, unit, location, availability, notes } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Responder name is required' });
    }
    const responder = new Responder({
      name: name.trim(),
      email: email || '',
      phone: phone || '',
      roleType: roleType || 'Search & Rescue',
      unit: unit || '',
      location: location || '',
      availability: availability || 'Available',
      notes: notes || '',
    });
    await responder.save();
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

    const { name, email, phone, roleType, unit, location, availability, notes } = req.body;
    if (name !== undefined) {
      if (!name.trim()) return res.status(400).json({ message: 'Responder name cannot be empty' });
      responder.name = name.trim();
    }
    if (email !== undefined) responder.email = email;
    if (phone !== undefined) responder.phone = phone;
    if (roleType !== undefined) responder.roleType = roleType;
    if (unit !== undefined) responder.unit = unit;
    if (location !== undefined) responder.location = location;
    if (availability !== undefined) responder.availability = availability;
    if (notes !== undefined) responder.notes = notes;

    await responder.save();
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
    res.json({ settings });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
