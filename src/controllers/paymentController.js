const db = require('../config/database');

async function getAll(req, res, next) {
  try {
    let query;
    let params = [];

    if (req.authUser.role === 'customer') {
      query = `
        SELECT pay.*, b.tanggal, b.status as status_booking,
               s.nama as nama_layanan, u.name as nama_customer
        FROM payments pay
        JOIN bookings b ON pay.booking_id = b.id
        JOIN slots sl ON b.slot_id = sl.id
        JOIN schedules sc ON sl.schedule_id = sc.id
        JOIN services s ON sc.service_id = s.id
        JOIN users u ON b.customer_id = u.id
        WHERE b.customer_id = ?
        ORDER BY pay.created_at DESC
      `;
      params = [req.authUser.id];
    } else if (req.authUser.role === 'provider') {
      query = `
        SELECT pay.*, b.tanggal, b.status as status_booking,
               s.nama as nama_layanan, u.name as nama_customer
        FROM payments pay
        JOIN bookings b ON pay.booking_id = b.id
        JOIN slots sl ON b.slot_id = sl.id
        JOIN schedules sc ON sl.schedule_id = sc.id
        JOIN services s ON sc.service_id = s.id
        JOIN providers p ON s.provider_id = p.id
        JOIN users u ON b.customer_id = u.id
        WHERE p.user_id = ?
        ORDER BY pay.created_at DESC
      `;
      params = [req.authUser.id];
    } else {
      query = `
        SELECT pay.*, b.tanggal, b.status as status_booking,
               s.nama as nama_layanan, u.name as nama_customer
        FROM payments pay
        JOIN bookings b ON pay.booking_id = b.id
        JOIN slots sl ON b.slot_id = sl.id
        JOIN schedules sc ON sl.schedule_id = sc.id
        JOIN services s ON sc.service_id = s.id
        JOIN users u ON b.customer_id = u.id
        ORDER BY pay.created_at DESC
      `;
    }

    const [rows] = await db.query(query, params);
    res.json({ message: 'Daftar pembayaran berhasil diambil.', data: rows });
  } catch (error) {
    next(error);
  }
}

async function pay(req, res, next) {
  try {
    const { id } = req.params;
    const body = req.body;
    const metode = body.metode;

    if (!metode) {
      return res.status(400).json({ message: 'Field metode wajib diisi.' });
    }

    const validMetode = ['transfer', 'cash', 'ewallet'];
    if (!validMetode.includes(metode)) {
      return res.status(400).json({ message: 'Metode tidak valid. Gunakan: transfer, cash, atau ewallet.' });
    }

    const [existing] = await db.query(`
      SELECT pay.*, b.customer_id, b.status as status_booking
      FROM payments pay
      JOIN bookings b ON pay.booking_id = b.id
      WHERE pay.id = ?
    `, [id]);

    if (existing.length === 0) {
      return res.status(404).json({ message: 'Payment tidak ditemukan.' });
    }

    if (req.authUser.role === 'customer' && existing[0].customer_id !== req.authUser.id) {
      return res.status(403).json({ message: 'Akses ditolak. Bukan payment Anda.' });
    }

    if (existing[0].status === 'paid') {
      return res.status(400).json({ message: 'Payment sudah dibayar sebelumnya.' });
    }

    if (existing[0].status_booking === 'cancelled') {
      return res.status(400).json({ message: 'Booking sudah dibatalkan.' });
    }

    await db.query(
      'UPDATE payments SET status = ?, metode = ? WHERE id = ?',
      ['paid', metode, id]
    );

    await db.query(
      'UPDATE bookings SET status = ? WHERE id = ?',
      ['confirmed', existing[0].booking_id]
    );

    const [rows] = await db.query('SELECT * FROM payments WHERE id = ?', [id]);
    res.json({ message: 'Pembayaran berhasil.', data: rows[0] });
  } catch (error) {
    next(error);
  }
}

module.exports = { getAll, pay };