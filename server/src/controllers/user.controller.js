const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/users  (used for the assignee and owner dropdowns)
const listUsers = asyncHandler(async (req, res) => {
  const users = await User.find().select('name email role').sort('name');
  res.json({ success: true, data: users });
});

module.exports = { listUsers };
