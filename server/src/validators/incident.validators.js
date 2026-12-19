const { body, param, query } = require('express-validator');
const { SEVERITIES, STATUSES } = require('../models/Incident');

const idParam = [param('id').isMongoId().withMessage('Invalid incident id')];

const list = [
  // 'active' is a list-only filter meaning any status except resolved.
  query('status').optional().isIn([...STATUSES, 'active']),
  query('severity').optional().isIn(SEVERITIES),
  query('service').optional().isMongoId(),
  query('assignee').optional().custom((v) => v === 'me' || v === 'none' || /^[a-f\d]{24}$/i.test(v)),
  query('q').optional().trim().isLength({ max: 100 }),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];

const create = [
  body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 150 }),
  body('description').optional().trim().isLength({ max: 5000 }),
  body('severity').isIn(SEVERITIES).withMessage(`Severity must be one of ${SEVERITIES.join(', ')}`),
  body('service').isMongoId().withMessage('A valid service is required'),
  body('assignee').optional({ values: 'null' }).isMongoId().withMessage('Invalid assignee id'),
];

const update = [
  ...idParam,
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty').isLength({ max: 150 }),
  body('description').optional().trim().isLength({ max: 5000 }),
  body('severity').optional().isIn(SEVERITIES).withMessage(`Severity must be one of ${SEVERITIES.join(', ')}`),
  body('assignee').optional({ values: 'null' }).isMongoId().withMessage('Invalid assignee id'),
  body('status').not().exists().withMessage('Use PATCH /incidents/:id/status to change status'),
];

const changeStatus = [
  ...idParam,
  body('status').isIn(STATUSES).withMessage(`Status must be one of ${STATUSES.join(', ')}`),
  body('note').optional().trim().isLength({ max: 2000 }),
];

const comment = [
  ...idParam,
  body('message').trim().notEmpty().withMessage('Comment cannot be empty').isLength({ max: 2000 }),
];

module.exports = { idParam, list, create, update, changeStatus, comment };
