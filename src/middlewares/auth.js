const { verifyJwt } = require('../utils/auth');

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization || '';

  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      message: 'Akses ditolak. Token JWT tidak ditemukan.',
    });
  }

  const token = authHeader.slice(7);

  try {
    const payload = verifyJwt(token);
    req.authUser = {
      id: Number(payload.sub),
      name: payload.name,
      email: payload.email,
      role: payload.role,
    };
    return next();
  } catch (error) {
    return res.status(401).json({
      message: 'Token JWT tidak valid atau kedaluwarsa.',
    });
  }
}

module.exports = authenticateToken;