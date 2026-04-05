const express = require('express');
const { z } = require('zod');

const { User, ROLES } = require('../models/User');
const { requireAuth, requireRoles } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { hashPassword } = require('../utils/auth');

let router = express.Router();

// schema for creating user
let userCreateSchema = z.object({
  body: z.object({
    username: z.string().min(3).max(50),
    password: z.string().min(6).max(128),
    role: z.enum(ROLES).default('viewer'),
    isActive: z.boolean().default(true)
  }),
  params: z.object({}),
  query: z.object({})
});

// schema for updating user
let userUpdateSchema = z.object({
  body: z.object({
    role: z.enum(ROLES).optional(),
    isActive: z.boolean().optional(),
    password: z.string().min(6).max(128).optional()
  }).refine(function(val) {
    return Object.keys(val).length > 0;
  }, 'At least one field is required'),
  params: z.object({ id: z.string().min(1) }),
  query: z.object({})
});

// schema for listing users
let userListSchema = z.object({
  body: z.object({}).optional().default({}),
  params: z.object({}),
  query: z.object({
    skip: z.coerce.number().int().min(0).default(0),
    limit: z.coerce.number().int().min(1).max(100).default(20)
  })
});

// schema for id param
let idParamSchema = z.object({
  body: z.object({}).optional().default({}),
  params: z.object({ id: z.string().min(1) }),
  query: z.object({}).optional().default({})
});

// all routes require admin role
router.use(requireAuth, requireRoles('admin'));

// POST /users - create new user
router.post('/', validate(userCreateSchema), async function(req, res, next) {
  try {
    let { username, password, role, isActive } = req.body;

    // check if username already taken
    let existingUser = await User.findOne({ username: username }).lean();
    if (existingUser) {
      return res.status(409).json({ message: 'Username already exists' });
    }

    let hashedPwd = await hashPassword(password);
    let newUser = await User.create({
      username: username,
      passwordHash: hashedPwd,
      role: role,
      isActive: isActive
    });

    res.status(201).json({
      id: newUser._id,
      username: newUser.username,
      role: newUser.role,
      isActive: newUser.isActive,
      createdAt: newUser.createdAt
    });
  } catch (err) {
    next(err);
  }
});

// GET /users - list all users
router.get('/', validate(userListSchema), async function(req, res, next) {
  try {
    let skip = req.query.skip;
    let limit = req.query.limit;
    
    let users = await User.find({}, { passwordHash: 0 })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();
    
    let result = [];
    for (let i = 0; i < users.length; i++) {
      let u = users[i];
      result.push({
        id: u._id,
        username: u.username,
        role: u.role,
        isActive: u.isActive,
        createdAt: u.createdAt
      });
    }
    
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
});

// GET /users/:id - get single user
router.get('/:id', validate(idParamSchema), async function(req, res, next) {
  try {
    let user = await User.findById(req.params.id, { passwordHash: 0 }).lean();
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    res.status(200).json({
      id: user._id,
      username: user.username,
      role: user.role,
      isActive: user.isActive,
      createdAt: user.createdAt
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /users/:id - update user
router.patch('/:id', validate(userUpdateSchema), async function(req, res, next) {
  try {
    let userId = req.params.id;
    let updateData = Object.assign({}, req.body);

    // prevent admin from deactivating themselves
    if (String(req.user._id) === userId && updateData.isActive === false) {
      return res.status(400).json({ message: 'Admin cannot deactivate self' });
    }

    let targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    // hash password if provided
    if (updateData.password) {
      updateData.passwordHash = await hashPassword(updateData.password);
      delete updateData.password;
    }

    // apply updates
    Object.assign(targetUser, updateData);
    await targetUser.save();

    res.status(200).json({
      id: targetUser._id,
      username: targetUser.username,
      role: targetUser.role,
      isActive: targetUser.isActive,
      createdAt: targetUser.createdAt
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /users/:id - delete user
router.delete('/:id', validate(idParamSchema), async function(req, res, next) {
  try {
    let userId = req.params.id;

    // prevent admin from deleting themselves
    if (String(req.user._id) === userId) {
      return res.status(400).json({ message: 'Admin cannot delete self' });
    }

    let deletedUser = await User.findByIdAndDelete(userId);
    if (!deletedUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
