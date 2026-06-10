const db = require('../config/database');

// GET semua providers
async function getAll(req, res, next) {
  try {
    const [rows] = await db.query(`
      SELECT p.*, u.name as user_name, u.email 
      FROM providers p
      JOIN users u ON p.user_id = u.id
      ORDER BY p.id ASC
    `);
    res.json({ message: 'Daftar provider berhasil diambil.', data: rows });
  } catch (error) {
    next(error);
  }
}

// GET provider by id
async function getById(req, res, next) {
  try {
    const { id } = req.params;
    const [rows] = await db.query(`
      SELECT p.*, u.name as user_name, u.email 
      FROM providers p
      JOIN users u ON p.user_id = u.id
      WHERE p.id = ?
    `, [id]);

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Provider tidak ditemukan.' });
    }

    res.json({ message: 'Provider berhasil diambil.', data: rows[0] });
  } catch (error) {
    next(error);
  }
}

// POST buat provider (provider bikin profil bisnis sendiri)
async function create(req, res, next) {
  try {
    const { nama_toko, alamat, no_hp, deskripsi } = req.body;
    const user_id = req.authUser.id;

    if (!nama_toko) {
      return res.status(400).json({ message: 'Field nama_toko wajib diisi.' });
    }

    // Cek apakah user sudah punya provider
    const [existing] = await db.query('SELECT id FROM providers WHERE user_id = ?', [user_id]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Anda sudah memiliki profil provider.' });
    }

    const [result] = await db.query(
      'INSERT INTO providers (user_id, nama_toko, alamat, no_hp, deskripsi) VALUES (?, ?, ?, ?, ?)',
      [user_id, nama_toko, alamat || null, no_hp || null, deskripsi || null]
    );

    const [rows] = await db.query('SELECT * FROM providers WHERE id = ?', [result.insertId]);
    res.status(201).json({ message: 'Profil provider berhasil dibuat.', data: rows[0] });
  } catch (error) {
    next(error);
  }
}

// PUT update provider
async function update(req, res, next) {
  try {
    const { id } = req.params;
    const { nama_toko, alamat, no_hp, deskripsi } = req.body;

    if (!nama_toko) {
      return res.status(400).json({ message: 'Field nama_toko wajib diisi.' });
    }

    // Cek kepemilikan (provider hanya bisa edit milik sendiri)
    const [existing] = await db.query('SELECT * FROM providers WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Provider tidak ditemukan.' });
    }

    if (req.authUser.role !== 'admin' && existing[0].user_id !== req.authUser.id) {
      return res.status(403).json({ message: 'Akses ditolak. Bukan milik Anda.' });
    }

    await db.query(
      'UPDATE providers SET nama_toko = ?, alamat = ?, no_hp = ?, deskripsi = ? WHERE id = ?',
      [nama_toko, alamat || null, no_hp || null, deskripsi || null, id]
    );

    const [rows] = await db.query('SELECT * FROM providers WHERE id = ?', [id]);
    res.json({ message: 'Provider berhasil diperbarui.', data: rows[0] });
  } catch (error) {
    next(error);
  }
}

// DELETE provider
async function remove(req, res, next) {
  try {
    const { id } = req.params;

    const [existing] = await db.query('SELECT * FROM providers WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Provider tidak ditemukan.' });
    }

    if (req.authUser.role !== 'admin' && existing[0].user_id !== req.authUser.id) {
      return res.status(403).json({ message: 'Akses ditolak. Bukan milik Anda.' });
    }

    await db.query('DELETE FROM providers WHERE id = ?', [id]);
    res.json({ message: 'Provider berhasil dihapus.' });
  } catch (error) {
    next(error);
  }
}

module.exports = { getAll, getById, create, update, remove };