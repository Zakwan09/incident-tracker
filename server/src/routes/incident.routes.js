const router = require('express').Router();
const ctrl = require('../controllers/incident.controller');
const rules = require('../validators/incident.validators');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .get(rules.list, validate, ctrl.listIncidents)
  .post(rules.create, validate, ctrl.createIncident);

router.route('/:id')
  .get(rules.idParam, validate, ctrl.getIncident)
  .patch(rules.update, validate, ctrl.updateIncident)
  .delete(authorize('admin'), rules.idParam, validate, ctrl.deleteIncident);

router.patch('/:id/status', rules.changeStatus, validate, ctrl.changeStatus);
router.post('/:id/comments', rules.comment, validate, ctrl.addComment);

module.exports = router;
