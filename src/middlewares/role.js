function authorizeRole(...roles) {
  return (req, res, next) => {
    if (!req.authUser) {
      return res.status(401).json({ message: 'Akses ditolak. Token tidak ditemukan.' });
    }

    if (!roles.includes(req.authUser.role)) {
      return res.status(403).json({ message: `Akses ditolak. Hanya ${roles.join(' atau ')} yang diizinkan.` });
    }

    return next();
  };
}

module.exports = authorizeRole;