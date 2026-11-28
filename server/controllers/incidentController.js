const Incident = require('../models/Incident');

// Create a new incident
exports.createIncident = async (req, res) => {
  try {
    const incident = new Incident({
      ...req.body,
      reportedBy: req.user?.id, // assume auth middleware sets req.user
    });
    await incident.save();
    res.status(201).json(incident);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get all incidents (basic list)
exports.getIncidents = async (req, res) => {
  try {
    const incidents = await Incident.find().populate('reportedBy', 'name email role');
    res.json(incidents);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get single incident by id
exports.getIncident = async (req, res) => {
  try {
    const incident = await Incident.findById(req.params.id).populate('reportedBy', 'name email role');
    if (!incident) return res.status(404).json({ message: 'Incident not found' });
    res.json(incident);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update incident (partial)
exports.updateIncident = async (req, res) => {
  try {
    const incident = await Incident.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!incident) return res.status(404).json({ message: 'Incident not found' });
    res.json(incident);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};
