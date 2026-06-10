const db = require('../config/database');

async function getAll(req, res, next) {
  try {
    const [rows] = await db.query(`
      SELECT s.*, p.nama_toko 
      FROM services s
      JOIN providers p ON s.provider_id = p.id
      ORDER BY s.id ASC
    `);
    res.json({ message: 'Daftar layanan berhasil diambil.', data: rows });
  } catch (error) {
    next(error);
  }
}

async function getById(req, res, next) {
  try {
    const { id } = req.params;
    const [rows] = await db.query(`
      SELECT s.*, p.nama_toko 
      FROM services s
      JOIN providers p ON s.provider_id = p.id
      WHERE s.id = ?
    `, [id]);

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Layanan tidak ditemukan.' });
    }

    res.json({ message: 'Layanan berhasil diambil.', data: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function create(req, res, next) {
  try {
    const { provider_id, nama, deskripsi, harga_dasar, kategori, durasi_menit } = req.body;

    if (!provider_id || !nama || !harga_dasar || !durasi_menit) {
      return res.status(400).json({ message: 'Field provider_id, nama, harga_dasar, dan durasi_menit wajib diisi.' });
    }

    // Cek kepemilikan provider
    const [provider] = await db.query('SELECT * FROM providers WHERE id = ?', [provider_id]);
    if (provider.length === 0) {
      return res.status(404).json({ message: 'Provider tidak ditemukan.' });
    }

    if (req.authUser.role !== 'admin' && provider[0].user_id !== req.authUser.id) {
      return res.status(403).json({ message: 'Akses ditolak. Bukan provider Anda.' });
    }

    const [result] = await db.query(
      'INSERT INTO services (provider_id, nama, deskripsi, harga_dasar, kategori, durasi_menit) VALUES (?, ?, ?, ?, ?, ?)',
      [provider_id, nama, deskripsi || null, harga_dasar, kategori || null, durasi_menit]
    );

    const [rows] = await db.query('SELECT * FROM services WHERE id = ?', [result.insertId]);
    res.status(201).json({ message: 'Layanan berhasil ditambahkan.', data: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function update(req, res, next) {
  try {
    const { id } = req.params;
    const { nama, deskripsi, harga_dasar, kategori, durasi_menit, aktif } = req.body;

    if (!nama || !harga_dasar || !durasi_menit) {
      return res.status(400).json({ message: 'Field nama, harga_dasar, dan durasi_menit wajib diisi.' });
    }

    const [existing] = await db.query(`
      SELECT s.*, p.user_id 
      FROM services s
      JOIN providers p ON s.provider_id = p.id
      WHERE s.id = ?
    `, [id]);

    if (existing.length === 0) {
      return res.status(404).json({ message: 'Layanan tidak ditemukan.' });
    }

    if (req.authUser.role !== 'admin' && existing[0].user_id !== req.authUser.id) {
      return res.status(403).json({ message: 'Akses ditolak. Bukan milik Anda.' });
    }

    await db.query(
      'UPDATE services SET nama = ?, deskripsi = ?, harga_dasar = ?, kategori = ?, durasi_menit = ?, aktif = ? WHERE id = ?',
      [nama, deskripsi || null, harga_dasar, kategori || null, durasi_menit, aktif ?? 1, id]
    );

    const [rows] = await db.query('SELECT * FROM services WHERE id = ?', [id]);
    res.json({ message: 'Layanan berhasil diperbarui.', data: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function remove(req, res, next) {
  try {
    const { id } = req.params;

    const [existing] = await db.query(`
      SELECT s.*, p.user_id 
      FROM services s
      JOIN providers p ON s.provider_id = p.id
      WHERE s.id = ?
    `, [id]);

    if (existing.length === 0) {
      return res.status(404).json({ message: 'Layanan tidak ditemukan.' });
    }

    if (req.authUser.role !== 'admin' && existing[0].user_id !== req.authUser.id) {
      return res.status(403).json({ message: 'Akses ditolak. Bukan milik Anda.' });
    }

    await db.query('DELETE FROM services WHERE id = ?', [id]);
    res.json({ message: 'Layanan berhasil dihapus.' });
  } catch (error) {
    next(error);
  }
}

module.exports = { getAll, getById, create, update, remove };