const express = require('express');
const db = require('../config/database');
const { hashPassword } = require('../utils/auth');

const router = express.Router();

// GET semua users (admin only)
router.get('/', async (req, res, next) => {
  try {
    if (req.authUser.role !== 'admin') {
      return res.status(403).json({ message: 'Akses ditolak. Hanya admin.' });
    }

    const [rows] = await db.query(
      'SELECT id, name, email, role, created_at FROM users ORDER BY id ASC'
    );

    res.json({ message: 'Daftar users berhasil diambil.', data: rows });
  } catch (error) {
    next(error);
  }
});

// PUT update user
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, email, password } = req.body;

    if (!name || !email) {
      return res.status(400).json({ message: 'Field name dan email wajib diisi.' });
    }

    let result;
    if (password !== undefined) {
      if (password.length < 8) {
        return res.status(400).json({ message: 'Password minimal 8 karakter.' });
      }
      const passwordHash = await hashPassword(password);
      [result] = await db.query(
        'UPDATE users SET name = ?, email = ?, password_hash = ? WHERE id = ?',
        [name, email, passwordHash, id]
      );
    } else {
      [result] = await db.query(
        'UPDATE users SET name = ?, email = ? WHERE id = ?',
        [name, email, id]
      );
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan.' });
    }

    const [rows] = await db.query(
      'SELECT id, name, email, role FROM users WHERE id = ?',
      [id]
    );

    res.json({ message: 'User berhasil diperbarui.', data: rows[0] });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Email sudah digunakan.' });
    }
    next(error);
  }
});

// DELETE user
router.delete('/:id', async (req, res, next) => {
  try {
    if (req.authUser.role !== 'admin') {
      return res.status(403).json({ message: 'Akses ditolak. Hanya admin.' });
    }

    const { id } = req.params;
    const [result] = await db.query('DELETE FROM users WHERE id = ?', [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'User tidak ditemukan.' });
    }

    res.json({ message: 'User berhasil dihapus.' });
  } catch (error) {
    next(error);
  }
});

module.exports = router;