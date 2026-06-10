const db = require('../config/database');
const { hashPassword, verifyPassword, signJwt, JWT_EXPIRES_IN_SECONDS } = require('../utils/auth');

async function register(req, res, next) {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Field name, email, dan password wajib diisi.' });
    }

    if (password.length < 8) {
      return res.status(400).json({ message: 'Password minimal 8 karakter.' });
    }

    const allowedRoles = ['customer', 'provider'];
    const finalRole = allowedRoles.includes(role) ? role : 'customer';

    const passwordHash = await hashPassword(password);

    const [result] = await db.query(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)',
      [name, email, passwordHash, finalRole]
    );

    const [rows] = await db.query(
      'SELECT id, name, email, role, created_at FROM users WHERE id = ?',
      [result.insertId]
    );

    return res.status(201).json({
      message: 'Registrasi berhasil.',
      data: rows[0],
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Email sudah digunakan.' });
    }
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Field email dan password wajib diisi.' });
    }

    const [rows] = await db.query(
      'SELECT id, name, email, password_hash, role FROM users WHERE email = ? LIMIT 1',
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: 'Email atau password salah.' });
    }

    const user = rows[0];
    const isValid = await verifyPassword(password, user.password_hash);

    if (!isValid) {
      return res.status(401).json({ message: 'Email atau password salah.' });
    }

    const token = signJwt({
      sub: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    });

    return res.json({
      message: 'Login berhasil.',
      data: {
        token,
        token_type: 'Bearer',
        expires_in: JWT_EXPIRES_IN_SECONDS,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      },
    });
  } catch (error) {
    next(error);
  }
}

async function profile(req, res) {
  try {
    const [rows] = await db.query(
      'SELECT id, name, email, role, created_at FROM users WHERE id = ?',
      [req.authUser.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan.' });
    }

    return res.json({
      message: 'Profil berhasil diambil.',
      data: rows[0],
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { register, login, profile };