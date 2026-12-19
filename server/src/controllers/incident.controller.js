const Incident = require('../models/Incident');
const Service = require('../models/Service');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const POPULATE = [
  { path: 'service', select: 'name environment' },
  { path: 'reportedBy', select: 'name email' },
  { path: 'assignee', select: 'name email' },
];
// The detail view also needs the name of each timeline entry's author.
const DETAIL_POPULATE = [...POPULATE, { path: 'timeline.author', select: 'name' }];

async function assertServiceExists(id) {
  if (!(await Service.exists({ _id: id }))) throw ApiError.badRequest('Service does not exist');
}

async function findAssignee(id) {
  if (!id) return null;
  const user = await User.findById(id).select('name');
  if (!user) throw ApiError.badRequest('Assignee does not exist');
  return user;
}

async function findIncidentOr404(id) {
  const incident = await Incident.findById(id);
  if (!incident) throw ApiError.notFound('Incident not found');
  return incident;
}

// GET /api/incidents?status=open|investigating|resolved|active&severity=&service=&assignee=me|none|<id>&q=&page=&limit=
const listIncidents = asyncHandler(async (req, res) => {
  const { status, severity, service, assignee, q } = req.query;
  // Express 5 makes req.query read-only, so validator sanitizers like toInt() cannot change it: parse here.
  const page = Number.parseInt(req.query.page, 10) || 1;
  const limit = Number.parseInt(req.query.limit, 10) || 10;

  const filter = {};
  if (status === 'active') filter.status = { $ne: 'resolved' };
  else if (status) filter.status = status;
  if (severity) filter.severity = severity;
  if (service) filter.service = service;
  if (assignee === 'me') filter.assignee = req.user._id;
  else if (assignee === 'none') filter.assignee = null;
  else if (assignee) filter.assignee = assignee;
  if (q) filter.$text = { $search: q };

  const [items, total] = await Promise.all([
    Incident.find(filter)
      .select('-timeline')
      .populate(POPULATE)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Incident.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
  });
});

// GET /api/incidents/:id
const getIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id)
    .populate(DETAIL_POPULATE);
  if (!incident) throw ApiError.notFound('Incident not found');
  res.json({ success: true, data: incident });
});

// POST /api/incidents
const createIncident = asyncHandler(async (req, res) => {
  const { title, description, severity, service, assignee } = req.body;
  await assertServiceExists(service);
  await findAssignee(assignee);

  const incident = await Incident.create({
    title,
    description,
    severity,
    service,
    assignee: assignee || null,
    reportedBy: req.user._id,
    timeline: [{ type: 'created', message: `Incident reported with severity ${severity}`, author: req.user._id }],
  });

  await incident.populate(DETAIL_POPULATE);
  res.status(201).json({ success: true, data: incident });
});

// PATCH /api/incidents/:id  (title, description, severity, assignee; not status)
const updateIncident = asyncHandler(async (req, res) => {
  const incident = await findIncidentOr404(req.params.id);
  const { title, description, severity, assignee } = req.body;

  if (title !== undefined) incident.title = title;
  if (description !== undefined) incident.description = description;
  if (severity !== undefined && severity !== incident.severity) {
    incident.timeline.push({
      type: 'comment',
      message: `Severity changed from ${incident.severity} to ${severity}`,
      author: req.user._id,
    });
    incident.severity = severity;
  }
  if (assignee !== undefined && String(assignee) !== String(incident.assignee)) {
    const user = await findAssignee(assignee);
    incident.assignee = user ? user._id : null;
    incident.timeline.push({
      type: 'assignment',
      message: user ? `Assigned to ${user.name}` : 'Unassigned',
      author: req.user._id,
    });
  }

  await incident.save();
  await incident.populate(DETAIL_POPULATE);
  res.json({ success: true, data: incident });
});

// PATCH /api/incidents/:id/status  { status, note? }
const changeStatus = asyncHandler(async (req, res) => {
  const incident = await findIncidentOr404(req.params.id);
  const { status, note } = req.body;

  if (status === incident.status) throw ApiError.badRequest(`Incident is already ${status}`);
  if (!Incident.canTransition(incident.status, status)) {
    throw ApiError.badRequest(`Cannot move an incident from ${incident.status} to ${status}`);
  }

  const from = incident.status;
  incident.status = status;
  incident.resolvedAt = status === 'resolved' ? new Date() : null;
  incident.timeline.push({
    type: 'status_change',
    message: `Status changed from ${from} to ${status}${note ? `: ${note}` : ''}`,
    author: req.user._id,
  });

  await incident.save();
  await incident.populate(DETAIL_POPULATE);
  res.json({ success: true, data: incident });
});

// POST /api/incidents/:id/comments  { message }
const addComment = asyncHandler(async (req, res) => {
  const incident = await findIncidentOr404(req.params.id);
  incident.timeline.push({ type: 'comment', message: req.body.message, author: req.user._id });
  await incident.save();

  const entry = incident.timeline[incident.timeline.length - 1];
  await incident.populate({ path: 'timeline.author', select: 'name' });
  res.status(201).json({ success: true, data: incident.timeline.id(entry._id) });
});

// DELETE /api/incidents/:id  (admin)
const deleteIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findByIdAndDelete(req.params.id);
  if (!incident) throw ApiError.notFound('Incident not found');
  res.status(204).end();
});

module.exports = {
  listIncidents,
  getIncident,
  createIncident,
  updateIncident,
  changeStatus,
  addComment,
  deleteIncident,
};
