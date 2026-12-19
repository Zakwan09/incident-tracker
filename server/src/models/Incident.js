const mongoose = require('mongoose');

const SEVERITIES = ['P1', 'P2', 'P3', 'P4']; // P1 = critical outage, P4 = minor
const STATUSES = ['open', 'investigating', 'resolved'];

// Which status may follow which. A resolved incident can be reopened.
const ALLOWED_TRANSITIONS = {
  open: ['investigating', 'resolved'],
  investigating: ['open', 'resolved'],
  resolved: ['open'],
};

const timelineEntrySchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['created', 'comment', 'status_change', 'assignment'], required: true },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 150 },
    description: { type: String, trim: true, maxlength: 5000, default: '' },
    severity: { type: String, enum: SEVERITIES, required: [true, 'Severity is required'] },
    status: { type: String, enum: STATUSES, default: 'open' },
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: [true, 'Service is required'] },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    assignee: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    resolvedAt: { type: Date, default: null },
    timeline: [timelineEntrySchema],
  },
  { timestamps: true, versionKey: false }
);

incidentSchema.index({ status: 1, severity: 1 });
incidentSchema.index({ service: 1, createdAt: -1 });
incidentSchema.index({ title: 'text', description: 'text' });

incidentSchema.statics.canTransition = (from, to) => ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;

module.exports = mongoose.model('Incident', incidentSchema);
module.exports.SEVERITIES = SEVERITIES;
module.exports.STATUSES = STATUSES;
module.exports.ALLOWED_TRANSITIONS = ALLOWED_TRANSITIONS;
