const router = require('express').Router();
const { query } = require('express-validator');
const { overview } = require('../controllers/stats.controller');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');

router.get('/overview', protect, query('tz').optional().isString().isLength({ max: 64 }), validate, overview);

module.exports = router;
