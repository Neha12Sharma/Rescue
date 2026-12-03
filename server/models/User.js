const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['CITIZEN','ADMIN','RESPONDER','HOSPITAL'], default: 'CITIZEN' },
  status: { type: String, enum: ['Active', 'Suspended'], default: 'Active' },
  phone: { type: String, default: '' },
  department: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('User', userSchema);
