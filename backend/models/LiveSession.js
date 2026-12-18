const mongoose = require('mongoose');

const liveSessionSchema = new mongoose.Schema(
  {
    sessionKey: { type: String, required: true, unique: true },
    title: { type: String, required: true, trim: true },
    instructor: { type: String, default: 'Rev. Bhaskar Gershom Pandiri' },
    schedule: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['Live Now', 'Live Soon', 'Upcoming'],
      default: 'Upcoming'
    },
    joinUrl: { type: String, required: true, trim: true },
    platform: { type: String, default: 'Google Meet / Online' },
    notes: { type: String, required: true, trim: true }
  },
  {
    timestamps: true,
    collection: 'liveSessions' // Exact collection name in MongoDB Atlas
  }
);

module.exports = mongoose.model('LiveSession', liveSessionSchema, 'liveSessions');