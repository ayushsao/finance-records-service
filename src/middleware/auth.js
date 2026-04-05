const { User } = require('../models/User');
const { verifyAccessToken } = require('../utils/auth');

// middleware to check if user is logged in
async function requireAuth(req, res, next) {
  try {
    let authHeader = req.headers.authorization;
    
    // check if header exists and has Bearer prefix
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Missing or invalid authorization header' });
    }

    // extract token (remove "Bearer " prefix)
    let token = authHeader.substring(7);
    let payload = verifyAccessToken(token);

    // find user in database
    let user = await User.findById(payload.sub).lean();
    if (!user) {
      return res.status(401).json({ message: 'Invalid token user' });
    }

    // check if user account is active
    if (!user.isActive) {
      return res.status(403).json({ message: 'Inactive user' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

// middleware to check user role
function requireRoles(...allowedRoles) {
  return function(req, res, next) {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    // check if user role is in allowed roles
    if (allowedRoles.indexOf(req.user.role) === -1) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }

    next();
  };
}

module.exports = { requireAuth, requireRoles };
