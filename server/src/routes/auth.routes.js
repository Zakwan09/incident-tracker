const router = require('express').Router();
const ctrl = require('../controllers/auth.controller');
const rules = require('../validators/auth.validators');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');

router.post('/register', rules.register, validate, ctrl.register);
router.post('/login', rules.login, validate, ctrl.login);
router.get('/me', protect, ctrl.me);

module.exports = router;
