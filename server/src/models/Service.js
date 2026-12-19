const mongoose = require('mongoose');

/** A system the team runs, e.g. "Payments API". Incidents belong to a service. */
const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Service name is required'],
      unique: true,
      trim: true,
      maxlength: 80,
    },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    environment: { type: String, enum: ['production', 'staging', 'development'], default: 'production' },
  },
  { timestamps: true, versionKey: false }
);

module.exports = mongoose.model('Service', serviceSchema);
