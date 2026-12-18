const mongoose = require('mongoose');

const prayerRequestSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, trim: true },
    request: { type: String, required: true, trim: true },
    status: { type: String, enum: ['New', 'Prayed'], default: 'New' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('PrayerRequest', prayerRequestSchema);