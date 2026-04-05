const express = require('express');
const { z } = require('zod');

const { User } = require('../models/User');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { signAccessToken, verifyPassword } = require('../utils/auth');

let router = express.Router();

// login validation schema
let loginSchema = z.object({
  body: z.object({
    username: z.string().min(3).max(50),
    password: z.string().min(6).max(128)
  }),
  params: z.object({}),
  query: z.object({})
});

// POST /auth/login - authenticate user
router.post('/login', validate(loginSchema), async function(req, res, next) {
  try {
    let { username, password } = req.body;
    
    // find user by username
    let user = await User.findOne({ username: username });
    if (!user) {
      return res.status(401).json({ message: 'Incorrect username or password' });
    }

    // check password
    let passwordValid = await verifyPassword(password, user.passwordHash);
    if (!passwordValid) {
      return res.status(401).json({ message: 'Incorrect username or password' });
    }

    // check if account is active
    if (!user.isActive) {
      return res.status(403).json({ message: 'User account is inactive' });
    }

    // generate token
    let tokenPayload = { sub: user._id.toString(), role: user.role };
    let accessToken = signAccessToken(tokenPayload);
    
    res.status(200).json({ accessToken: accessToken, tokenType: 'Bearer' });
  } catch (err) {
    next(err);
  }
});

// GET /auth/me - get current user info
router.get('/me', requireAuth, function(req, res) {
  res.status(200).json({
    id: req.user._id,
    username: req.user.username,
    role: req.user.role,
    isActive: req.user.isActive,
    createdAt: req.user.createdAt
  });
});

module.exports = router;
