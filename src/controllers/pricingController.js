const db = require('../config/database');

async function getAll(req, res, next) {
  try {
    const [rows] = await db.query(`
      SELECT pr.*, s.nama as nama_layanan
      FROM pricing_rules pr
      JOIN services s ON pr.service_id = s.id
      ORDER BY pr.id ASC
    `);
    res.json({ message: 'Daftar pricing rules berhasil diambil.', data: rows });
  } catch (error) {
    next(error);
  }
}

async function getById(req, res, next) {
  try {
    const { id } = req.params;
    const [rows] = await db.query(`
      SELECT pr.*, s.nama as nama_layanan
      FROM pricing_rules pr
      JOIN services s ON pr.service_id = s.id
      WHERE pr.id = ?
    `, [id]);

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Pricing rule tidak ditemukan.' });
    }

    res.json({ message: 'Pricing rule berhasil diambil.', data: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function create(req, res, next) {
  try {
    const body = req.body;
    const service_id = body.service_id;
    const tipe = body.tipe;
    const kondisi = body.kondisi;
    const multiplier = body.multiplier;

    if (!service_id || !tipe || !kondisi || !multiplier) {
      return res.status(400).json({ message: 'Field service_id, tipe, kondisi, dan multiplier wajib diisi.' });
    }

    const validTipe = ['jam', 'hari', 'demand'];
    if (!validTipe.includes(tipe)) {
      return res.status(400).json({ message: 'Tipe tidak valid. Gunakan: jam, hari, atau demand.' });
    }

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
      'INSERT INTO pricing_rules (service_id, tipe, kondisi, multiplier) VALUES (?, ?, ?, ?)',
      [service_id, tipe, kondisi, multiplier]
    );

    const [rows] = await db.query('SELECT * FROM pricing_rules WHERE id = ?', [result.insertId]);
    res.status(201).json({ message: 'Pricing rule berhasil ditambahkan.', data: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function update(req, res, next) {
  try {
    const { id } = req.params;
    const body = req.body;
    const tipe = body.tipe;
    const kondisi = body.kondisi;
    const multiplier = body.multiplier;
    const aktif = body.aktif;

    if (!tipe || !kondisi || !multiplier) {
      return res.status(400).json({ message: 'Field tipe, kondisi, dan multiplier wajib diisi.' });
    }

    const [existing] = await db.query(`
      SELECT pr.*, p.user_id
      FROM pricing_rules pr
      JOIN services s ON pr.service_id = s.id
      JOIN providers p ON s.provider_id = p.id
      WHERE pr.id = ?
    `, [id]);

    if (existing.length === 0) {
      return res.status(404).json({ message: 'Pricing rule tidak ditemukan.' });
    }

    if (req.authUser.role !== 'admin' && existing[0].user_id !== req.authUser.id) {
      return res.status(403).json({ message: 'Akses ditolak. Bukan milik Anda.' });
    }

    await db.query(
      'UPDATE pricing_rules SET tipe = ?, kondisi = ?, multiplier = ?, aktif = ? WHERE id = ?',
      [tipe, kondisi, multiplier, aktif !== undefined ? aktif : 1, id]
    );

    const [rows] = await db.query('SELECT * FROM pricing_rules WHERE id = ?', [id]);
    res.json({ message: 'Pricing rule berhasil diperbarui.', data: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function remove(req, res, next) {
  try {
    const { id } = req.params;

    const [existing] = await db.query(`
      SELECT pr.*, p.user_id
      FROM pricing_rules pr
      JOIN services s ON pr.service_id = s.id
      JOIN providers p ON s.provider_id = p.id
      WHERE pr.id = ?
    `, [id]);

    if (existing.length === 0) {
      return res.status(404).json({ message: 'Pricing rule tidak ditemukan.' });
    }

    if (req.authUser.role !== 'admin' && existing[0].user_id !== req.authUser.id) {
      return res.status(403).json({ message: 'Akses ditolak. Bukan milik Anda.' });
    }

    await db.query('DELETE FROM pricing_rules WHERE id = ?', [id]);
    res.json({ message: 'Pricing rule berhasil dihapus.' });
  } catch (error) {
    next(error);
  }
}

module.exports = { getAll, getById, create, update, remove };