const db = require('../config/database');

async function getAll(req, res, next) {
  try {
    const [rows] = await db.query(`
      SELECT sc.*, s.nama as nama_layanan, p.nama_toko
      FROM schedules sc
      JOIN services s ON sc.service_id = s.id
      JOIN providers p ON s.provider_id = p.id
      ORDER BY sc.id ASC
    `);
    res.json({ message: 'Daftar jadwal berhasil diambil.', data: rows });
  } catch (error) {
    next(error);
  }
}

async function getById(req, res, next) {
  try {
    const { id } = req.params;
    const [rows] = await db.query(`
      SELECT sc.*, s.nama as nama_layanan, p.nama_toko
      FROM schedules sc
      JOIN services s ON sc.service_id = s.id
      JOIN providers p ON s.provider_id = p.id
      WHERE sc.id = ?
    `, [id]);

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Jadwal tidak ditemukan.' });
    }

    res.json({ message: 'Jadwal berhasil diambil.', data: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function create(req, res, next) {
  try {
    const { service_id, hari, jam_buka, jam_tutup } = req.body;

    if (!service_id || !hari || !jam_buka || !jam_tutup) {
      return res.status(400).json({ message: 'Field service_id, hari, jam_buka, dan jam_tutup wajib diisi.' });
    }

    const validHari = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
    if (!validHari.includes(hari)) {
      return res.status(400).json({ message: 'Hari tidak valid.' });
    }

    // Cek kepemilikan service
    const [service] = await db.query(`
      SELECT s.*, p.user_id 
      FROM services s
      JOIN providers p ON s.provider_id = p.id
      WHERE s.id = ?
    `, [service_id]);

    if (service.length === 0) {
      return res.status(404).json({ message: 'Layanan tidak ditemukan.' });
    }

    if (req.authUser.role !== 'admin' && service[0].user_id !== req.authUser.id) {
      return res.status(403).json({ message: 'Akses ditolak. Bukan milik Anda.' });
    }

    const [result] = await db.query(
      'INSERT INTO schedules (service_id, hari, jam_buka, jam_tutup) VALUES (?, ?, ?, ?)',
      [service_id, hari, jam_buka, jam_tutup]
    );

    const [rows] = await db.query('SELECT * FROM schedules WHERE id = ?', [result.insertId]);
    res.status(201).json({ message: 'Jadwal berhasil ditambahkan.', data: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function update(req, res, next) {
  try {
    const { id } = req.params;
    const { hari, jam_buka, jam_tutup, aktif } = req.body;

    if (!hari || !jam_buka || !jam_tutup) {
      return res.status(400).json({ message: 'Field hari, jam_buka, dan jam_tutup wajib diisi.' });
    }

    const validHari = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
    if (!validHari.includes(hari)) {
      return res.status(400).json({ message: 'Hari tidak valid.' });
    }

    const [existing] = await db.query(`
      SELECT sc.*, p.user_id 
      FROM schedules sc
      JOIN services s ON sc.service_id = s.id
      JOIN providers p ON s.provider_id = p.id
      WHERE sc.id = ?
    `, [id]);

    if (existing.length === 0) {
      return res.status(404).json({ message: 'Jadwal tidak ditemukan.' });
    }

    if (req.authUser.role !== 'admin' && existing[0].user_id !== req.authUser.id) {
      return res.status(403).json({ message: 'Akses ditolak. Bukan milik Anda.' });
    }

    await db.query(
      'UPDATE schedules SET hari = ?, jam_buka = ?, jam_tutup = ?, aktif = ? WHERE id = ?',
      [hari, jam_buka, jam_tutup, aktif ?? 1, id]
    );

    const [rows] = await db.query('SELECT * FROM schedules WHERE id = ?', [id]);
    res.json({ message: 'Jadwal berhasil diperbarui.', data: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function remove(req, res, next) {
  try {
    const { id } = req.params;

    const [existing] = await db.query(`
      SELECT sc.*, p.user_id 
      FROM schedules sc
      JOIN services s ON sc.service_id = s.id
      JOIN providers p ON s.provider_id = p.id
      WHERE sc.id = ?
    `, [id]);

    if (existing.length === 0) {
      return res.status(404).json({ message: 'Jadwal tidak ditemukan.' });
    }

    if (req.authUser.role !== 'admin' && existing[0].user_id !== req.authUser.id) {
      return res.status(403).json({ message: 'Akses ditolak. Bukan milik Anda.' });
    }

    await db.query('DELETE FROM schedules WHERE id = ?', [id]);
    res.json({ message: 'Jadwal berhasil dihapus.' });
  } catch (error) {
    next(error);
  }
}

module.exports = { getAll, getById, create, update, remove };