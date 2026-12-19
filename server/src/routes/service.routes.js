const router = require('express').Router();
const ctrl = require('../controllers/service.controller');
const rules = require('../validators/service.validators');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.route('/')
  .get(ctrl.listServices)
  .post(authorize('admin'), rules.create, validate, ctrl.createService);

router.route('/:id')
  .get(rules.idParam, validate, ctrl.getService)
  .patch(authorize('admin'), rules.update, validate, ctrl.updateService)
  .delete(authorize('admin'), rules.idParam, validate, ctrl.deleteService);

module.exports = router;
