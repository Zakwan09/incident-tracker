const { body } = require('express-validator');

const register = [
  body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 60 }),
  body('email').trim().isEmail().withMessage('A valid email is required').toLowerCase(),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
];

const login = [
  body('email').trim().isEmail().withMessage('A valid email is required').toLowerCase(),
  body('password').notEmpty().withMessage('Password is required'),
];

module.exports = { register, login };
