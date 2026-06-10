const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'ganti_dengan_secret_yang_aman';
const JWT_EXPIRES_IN_SECONDS = Number(process.env.JWT_EXPIRES_IN_SECONDS || 3600);

async function hashPassword(password) {
  return await bcrypt.hash(password, 10);
}

async function verifyPassword(password, storedHash) {
  return await bcrypt.compare(password, storedHash);
}

function signJwt(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN_SECONDS });
}

function verifyJwt(token) {
  return jwt.verify(token, JWT_SECRET);
}

module.exports = {
  hashPassword,
  verifyPassword,
  signJwt,
  verifyJwt,
  JWT_EXPIRES_IN_SECONDS,
};