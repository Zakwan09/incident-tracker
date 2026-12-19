const { body, param } = require('express-validator');

const ENVIRONMENTS = ['production', 'staging', 'development'];

const idParam = [param('id').isMongoId().withMessage('Invalid service id')];

const create = [
  body('name').trim().notEmpty().withMessage('Service name is required').isLength({ max: 80 }),
  body('description').optional().trim().isLength({ max: 500 }),
  body('environment').optional().isIn(ENVIRONMENTS).withMessage(`Environment must be one of ${ENVIRONMENTS.join(', ')}`),
  body('owner').optional({ values: 'null' }).isMongoId().withMessage('Invalid owner id'),
];

const update = [
  ...idParam,
  body('name').optional().trim().notEmpty().withMessage('Service name cannot be empty').isLength({ max: 80 }),
  body('description').optional().trim().isLength({ max: 500 }),
  body('environment').optional().isIn(ENVIRONMENTS).withMessage(`Environment must be one of ${ENVIRONMENTS.join(', ')}`),
  body('owner').optional({ values: 'null' }).isMongoId().withMessage('Invalid owner id'),
];

module.exports = { idParam, create, update };
