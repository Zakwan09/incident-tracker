const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { jwtSecret, jwtExpiresIn } = require('../config/env');

const signToken = (user) => jwt.sign({ sub: user.id, role: user.role }, jwtSecret, { expiresIn: jwtExpiresIn });

// POST /api/auth/register
// The first account created becomes the admin, so a fresh install can be set up without seeding.
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  if (await User.exists({ email })) throw ApiError.conflict('An account with this email already exists');

  const isFirstUser = (await User.estimatedDocumentCount()) === 0;
  const user = await User.create({ name, email, password, role: isFirstUser ? 'admin' : 'engineer' });

  res.status(201).json({ success: true, data: { user, token: signToken(user) } });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  // Same message for unknown email and wrong password, so emails cannot be probed.
  if (!user || !(await user.comparePassword(password))) throw ApiError.unauthorized('Invalid email or password');

  res.json({ success: true, data: { user, token: signToken(user) } });
});

// GET /api/auth/me
const me = (req, res) => res.json({ success: true, data: { user: req.user } });

module.exports = { register, login, me };
