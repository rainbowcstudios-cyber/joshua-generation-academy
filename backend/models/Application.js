const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true },
  phone: { type: String, required: true, trim: true },
  email: { type: String, trim: true },
  city: { type: String, required: true, trim: true },
  churchName: { type: String, required: true, trim: true },
  pastorName: { type: String, trim: true },
  mode: { type: String, enum: ['Online', 'Campus', 'Weekend'], default: 'Online' },
  motivation: { type: String, required: true },
  status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' }
}, { timestamps: true });

module.exports = mongoose.model('Application', applicationSchema);