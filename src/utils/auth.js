const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const config = require('../config/env');

// hash a plain password
async function hashPassword(plainPassword) {
  const saltRounds = 12;
  let hashed = await bcrypt.hash(plainPassword, saltRounds);
  return hashed;
}

// compare plain password with stored hash
async function verifyPassword(plainPassword, storedHash) {
  let isMatch = await bcrypt.compare(plainPassword, storedHash);
  return isMatch;
}

// generate jwt token
function signAccessToken(payload) {
  let token = jwt.sign(payload, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
  return token;
}

// verify jwt token
function verifyAccessToken(token) {
  let decoded = jwt.verify(token, config.jwtSecret);
  return decoded;
}

module.exports = {
  hashPassword,
  verifyPassword,
  signAccessToken,
  verifyAccessToken
};
