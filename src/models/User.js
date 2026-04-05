const mongoose = require('mongoose');

// available roles in the system
const ROLES = ['viewer', 'analyst', 'admin'];

// user schema definition
let userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    minlength: 3,
    maxlength: 50
  },
  passwordHash: {
    type: String,
    required: true
  },
  role: {
    type: String,
    enum: ROLES,
    default: 'viewer',
    required: true
  },
  isActive: {
    type: Boolean,
    default: true,
    required: true
  }
}, { timestamps: true });

/*
 * Index for role-based queries (e.g., finding all admins)
 * The username index is already created by unique: true
 */
userSchema.index({ role: 1, isActive: 1 });

let User = mongoose.model('User', userSchema);

module.exports = { User, ROLES };
