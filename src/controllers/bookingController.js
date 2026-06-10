const db = require('../config/database');

async function hitungHarga(service_id, slot_id, tanggal) {
  const [services] = await db.query('SELECT harga_dasar FROM services WHERE id = ?', [service_id]);
  let harga = parseFloat(services[0].harga_dasar);

  const [slots] = await db.query(`
    SELECT sl.jam_mulai, sc.hari
    FROM slots sl
    JOIN schedules sc ON sl.schedule_id = sc.id
    WHERE sl.id = ?
  `, [slot_id]);

  const jam = slots[0].jam_mulai.substring(0, 5);
  const hari = slots[0].hari;

  const [demand] = await db.query(
    'SELECT COUNT(*) as total FROM bookings WHERE slot_id = ? AND tanggal = ? AND status != ?',
    [slot_id, tanggal, 'cancelled']
  );
  const totalDemand = demand[0].total;

  const [rules] = await db.query(
    'SELECT * FROM pricing_rules WHERE service_id = ? AND aktif = 1',
    [service_id]
  );

  let multiplier = 1.0;

  for (const rule of rules) {
    if (rule.tipe === 'hari' && rule.kondisi === hari) {
      multiplier *= parseFloat(rule.multiplier);
    }
    if (rule.tipe === 'jam') {
      const [jamMulai, jamSelesai] = rule.kondisi.split('-');
      if (jam >= jamMulai && jam <= jamSelesai) {
        multiplier *= parseFloat(rule.multiplier);
      }
    }
    if (rule.tipe === 'demand') {
      if (totalDemand >= parseInt(rule.kondisi)) {
        multiplier *= parseFloat(rule.multiplier);
      }
    }
  }

  return Math.round(harga * multiplier);
}

async function getAll(req, res, next) {
  try {
    let query;
    let params = [];

    if (req.authUser.role === 'customer') {
      query = `
        SELECT b.*, s.nama as nama_layanan, sl.jam_mulai, sl.jam_selesai,
               p.nama_toko, u.name as nama_customer
        FROM bookings b
        JOIN slots sl ON b.slot_id = sl.id
        JOIN schedules sc ON sl.schedule_id = sc.id
        JOIN services s ON sc.service_id = s.id
        JOIN providers p ON s.provider_id = p.id
        JOIN users u ON b.customer_id = u.id
        WHERE b.customer_id = ?
        ORDER BY b.created_at DESC
      `;
      params = [req.authUser.id];
    } else if (req.authUser.role === 'provider') {
      query = `
        SELECT b.*, s.nama as nama_layanan, sl.jam_mulai, sl.jam_selesai,
               p.nama_toko, u.name as nama_customer
        FROM bookings b
        JOIN slots sl ON b.slot_id = sl.id
        JOIN schedules sc ON sl.schedule_id = sc.id
        JOIN services s ON sc.service_id = s.id
        JOIN providers p ON s.provider_id = p.id
        JOIN users u ON b.customer_id = u.id
        WHERE p.user_id = ?
        ORDER BY b.created_at DESC
      `;
      params = [req.authUser.id];
    } else {
      query = `
        SELECT b.*, s.nama as nama_layanan, sl.jam_mulai, sl.jam_selesai,
               p.nama_toko, u.name as nama_customer
        FROM bookings b
        JOIN slots sl ON b.slot_id = sl.id
        JOIN schedules sc ON sl.schedule_id = sc.id
        JOIN services s ON sc.service_id = s.id
        JOIN providers p ON s.provider_id = p.id
        JOIN users u ON b.customer_id = u.id
        ORDER BY b.created_at DESC
      `;
    }

    const [rows] = await db.query(query, params);
    res.json({ message: 'Daftar booking berhasil diambil.', data: rows });
  } catch (error) {
    next(error);
  }
}

async function getById(req, res, next) {
  try {
    const { id } = req.params;
    const [rows] = await db.query(`
      SELECT b.*, s.nama as nama_layanan, sl.jam_mulai, sl.jam_selesai,
             p.nama_toko, u.name as nama_customer
      FROM bookings b
      JOIN slots sl ON b.slot_id = sl.id
      JOIN schedules sc ON sl.schedule_id = sc.id
      JOIN services s ON sc.service_id = s.id
      JOIN providers p ON s.provider_id = p.id
      JOIN users u ON b.customer_id = u.id
      WHERE b.id = ?
    `, [id]);

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Booking tidak ditemukan.' });
    }

    if (req.authUser.role === 'customer' && rows[0].customer_id !== req.authUser.id) {
      return res.status(403).json({ message: 'Akses ditolak.' });
    }

    res.json({ message: 'Booking berhasil diambil.', data: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function create(req, res, next) {
  try {
    const body = req.body;
    const slot_id = body.slot_id;
    const tanggal = body.tanggal;
    const catatan = body.catatan;
    const customer_id = req.authUser.id;

    if (!slot_id || !tanggal) {
      return res.status(400).json({ message: 'Field slot_id dan tanggal wajib diisi.' });
    }

    const [slots] = await db.query(`
      SELECT sl.*, sc.hari, sc.aktif as jadwal_aktif,
             s.id as service_id, s.aktif as service_aktif
      FROM slots sl
      JOIN schedules sc ON sl.schedule_id = sc.id
      JOIN services s ON sc.service_id = s.id
      WHERE sl.id = ?
    `, [slot_id]);

    if (slots.length === 0) {
      return res.status(404).json({ message: 'Slot tidak ditemukan.' });
    }

    if (!slots[0].aktif || !slots[0].jadwal_aktif || !slots[0].service_aktif) {
      return res.status(400).json({ message: 'Slot atau layanan tidak aktif.' });
    }

    const hariMap = { 0: 'Minggu', 1: 'Senin', 2: 'Selasa', 3: 'Rabu', 4: 'Kamis', 5: 'Jumat', 6: 'Sabtu' };
    const hariBooking = hariMap[new Date(tanggal).getDay()];

    if (hariBooking !== slots[0].hari) {
      return res.status(400).json({ message: `Slot ini hanya tersedia pada hari ${slots[0].hari}.` });
    }

    const [existing] = await db.query(
      'SELECT COUNT(*) as total FROM bookings WHERE slot_id = ? AND tanggal = ? AND status != ?',
      [slot_id, tanggal, 'cancelled']
    );

    if (existing[0].total >= slots[0].kuota) {
      return res.status(400).json({ message: 'Slot sudah penuh.' });
    }

    const harga_final = await hitungHarga(slots[0].service_id, slot_id, tanggal);

    const [result] = await db.query(
      'INSERT INTO bookings (customer_id, slot_id, tanggal, harga_final, catatan) VALUES (?, ?, ?, ?, ?)',
      [customer_id, slot_id, tanggal, harga_final, catatan || null]
    );

    await db.query(
      'INSERT INTO payments (booking_id, jumlah, status) VALUES (?, ?, ?)',
      [result.insertId, harga_final, 'pending']
    );

    const [rows] = await db.query('SELECT * FROM bookings WHERE id = ?', [result.insertId]);
    res.status(201).json({ message: 'Booking berhasil dibuat.', data: rows[0] });
  } catch (error) {
    next(error);
  }
}

async function cancel(req, res, next) {
  try {
    const { id } = req.params;

    const [existing] = await db.query('SELECT * FROM bookings WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Booking tidak ditemukan.' });
    }

    if (req.authUser.role === 'customer' && existing[0].customer_id !== req.authUser.id) {
      return res.status(403).json({ message: 'Akses ditolak. Bukan booking Anda.' });
    }

    if (existing[0].status === 'cancelled') {
      return res.status(400).json({ message: 'Booking sudah dibatalkan sebelumnya.' });
    }

    await db.query('UPDATE bookings SET status = ? WHERE id = ?', ['cancelled', id]);
    await db.query('UPDATE payments SET status = ? WHERE booking_id = ?', ['failed', id]);

    res.json({ message: 'Booking berhasil dibatalkan.' });
  } catch (error) {
    next(error);
  }
}

module.exports = { getAll, getById, create, cancel };