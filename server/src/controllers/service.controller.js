const Service = require('../models/Service');
const Incident = require('../models/Incident');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const pick = (obj, keys) => Object.fromEntries(keys.filter((k) => obj[k] !== undefined).map((k) => [k, obj[k]]));
const EDITABLE = ['name', 'description', 'environment', 'owner'];

// GET /api/services
const listServices = asyncHandler(async (req, res) => {
  const services = await Service.find().populate('owner', 'name email').sort('name');
  res.json({ success: true, data: services });
});

// GET /api/services/:id
const getService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id).populate('owner', 'name email');
  if (!service) throw ApiError.notFound('Service not found');
  res.json({ success: true, data: service });
});

// POST /api/services  (admin)
const createService = asyncHandler(async (req, res) => {
  const service = await Service.create(pick(req.body, EDITABLE));
  res.status(201).json({ success: true, data: service });
});

// PATCH /api/services/:id  (admin)
const updateService = asyncHandler(async (req, res) => {
  const service = await Service.findByIdAndUpdate(req.params.id, pick(req.body, EDITABLE), {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!service) throw ApiError.notFound('Service not found');
  res.json({ success: true, data: service });
});

// DELETE /api/services/:id  (admin)
// Refuses while incidents still reference the service, so no incident is left orphaned.
const deleteService = asyncHandler(async (req, res) => {
  const incidentCount = await Incident.countDocuments({ service: req.params.id });
  if (incidentCount > 0) {
    throw ApiError.conflict(`Cannot delete: ${incidentCount} incident(s) still belong to this service`);
  }
  const service = await Service.findByIdAndDelete(req.params.id);
  if (!service) throw ApiError.notFound('Service not found');
  res.status(204).end();
});

module.exports = { listServices, getService, createService, updateService, deleteService };
