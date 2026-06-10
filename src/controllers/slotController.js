const db = require('../config/database');

async function getAll(req, res, next) {
  try {
    const [rows] = await db.query(`
      SELECT sl.*, sc.hari, s.nama as nama_layanan
      FROM slots sl
      JOIN schedules sc ON sl.schedule_id = sc.id
      JOIN services s ON sc.service_id = s.id
      ORDER BY sl.id ASC
    `);
    res.json({ message: 'Daftar slot berhasil diambil.', data: rows });
  } catch (error) {
    next(error);
  }
}

async function getById(req, res, next) {
  try {
    const { id } = req.params;
    const [rows] = await db.query(`
      SELECT sl.*, sc.hari, s.nama as nama_layanan
      FROM slots sl
      JOIN schedules sc ON sl.schedule_id = sc.id
      JOIN services s ON sc.service_id = s.id
      WHERE sl.id = ?
    `, [id]);

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Slot tidak ditemukan.' });
    }

    res.json({ message: 'Slot berhasil diambil.', data: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function create(req, res, next) {
  try {
    const { schedule_id, jam_mulai, jam_selesai, kuota } = req.body;

    if (!schedule_id || !jam_mulai || !jam_selesai || !kuota) {
      return res.status(400).json({ message: 'Field schedule_id, jam_mulai, jam_selesai, dan kuota wajib diisi.' });
    }

    // Cek kepemilikan schedule
    const [schedule] = await db.query(`
      SELECT sc.*, p.user_id
      FROM schedules sc
      JOIN services s ON sc.service_id = s.id
      JOIN providers p ON s.provider_id = p.id
      WHERE sc.id = ?
    `, [schedule_id]);

    if (schedule.length === 0) {
      return res.status(404).json({ message: 'Jadwal tidak ditemukan.' });
    }

    if (req.authUser.role !== 'admin' && schedule[0].user_id !== req.authUser.id) {
      return res.status(403).json({ message: 'Akses ditolak. Bukan milik Anda.' });
    }

    const [result] = await db.query(
      'INSERT INTO slots (schedule_id, jam_mulai, jam_selesai, kuota) VALUES (?, ?, ?, ?)',
      [schedule_id, jam_mulai, jam_selesai, kuota]
    );

    const [rows] = await db.query('SELECT * FROM slots WHERE id = ?', [result.insertId]);
    res.status(201).json({ message: 'Slot berhasil ditambahkan.', data: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function update(req, res, next) {
  try {
    const { id } = req.params;
    const { jam_mulai, jam_selesai, kuota, aktif } = req.body;

    if (!jam_mulai || !jam_selesai || !kuota) {
      return res.status(400).json({ message: 'Field jam_mulai, jam_selesai, dan kuota wajib diisi.' });
    }

    const [existing] = await db.query(`
      SELECT sl.*, p.user_id
      FROM slots sl
      JOIN schedules sc ON sl.schedule_id = sc.id
      JOIN services s ON sc.service_id = s.id
      JOIN providers p ON s.provider_id = p.id
      WHERE sl.id = ?
    `, [id]);

    if (existing.length === 0) {
      return res.status(404).json({ message: 'Slot tidak ditemukan.' });
    }

    if (req.authUser.role !== 'admin' && existing[0].user_id !== req.authUser.id) {
      return res.status(403).json({ message: 'Akses ditolak. Bukan milik Anda.' });
    }

    await db.query(
      'UPDATE slots SET jam_mulai = ?, jam_selesai = ?, kuota = ?, aktif = ? WHERE id = ?',
      [jam_mulai, jam_selesai, kuota, aktif ?? 1, id]
    );

    const [rows] = await db.query('SELECT * FROM slots WHERE id = ?', [id]);
    res.json({ message: 'Slot berhasil diperbarui.', data: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function remove(req, res, next) {
  try {
    const { id } = req.params;

    const [existing] = await db.query(`
      SELECT sl.*, p.user_id
      FROM slots sl
      JOIN schedules sc ON sl.schedule_id = sc.id
      JOIN services s ON sc.service_id = s.id
      JOIN providers p ON s.provider_id = p.id
      WHERE sl.id = ?
    `, [id]);

    if (existing.length === 0) {
      return res.status(404).json({ message: 'Slot tidak ditemukan.' });
    }

    if (req.authUser.role !== 'admin' && existing[0].user_id !== req.authUser.id) {
      return res.status(403).json({ message: 'Akses ditolak. Bukan milik Anda.' });
    }

    await db.query('DELETE FROM slots WHERE id = ?', [id]);
    res.json({ message: 'Slot berhasil dihapus.' });
  } catch (error) {
    next(error);
  }
}

module.exports = { getAll, getById, create, update, remove };