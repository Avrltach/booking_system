const db = require('../config/database');

async function getDashboard(req, res, next) {
  try {
    let data = {};

    if (req.authUser.role === 'admin') {
      const [totalPendapatan] = await db.query(`
        SELECT SUM(pay.jumlah) as total_pendapatan
        FROM payments pay
        WHERE pay.status = 'paid'
      `);

      const [totalBooking] = await db.query(`
        SELECT status, COUNT(*) as total
        FROM bookings
        GROUP BY status
      `);

      const [pendapatanPerProvider] = await db.query(`
        SELECT p.nama_toko, SUM(pay.jumlah) as total_pendapatan, COUNT(b.id) as total_booking
        FROM payments pay
        JOIN bookings b ON pay.booking_id = b.id
        JOIN slots sl ON b.slot_id = sl.id
        JOIN schedules sc ON sl.schedule_id = sc.id
        JOIN services s ON sc.service_id = s.id
        JOIN providers p ON s.provider_id = p.id
        WHERE pay.status = 'paid'
        GROUP BY p.id, p.nama_toko
        ORDER BY total_pendapatan DESC
      `);

      const [layananPopuler] = await db.query(`
        SELECT s.nama, COUNT(b.id) as total_booking, SUM(pay.jumlah) as total_pendapatan
        FROM bookings b
        JOIN slots sl ON b.slot_id = sl.id
        JOIN schedules sc ON sl.schedule_id = sc.id
        JOIN services s ON sc.service_id = s.id
        JOIN payments pay ON pay.booking_id = b.id
        WHERE pay.status = 'paid'
        GROUP BY s.id, s.nama
        ORDER BY total_booking DESC
        LIMIT 5
      `);

      data = {
        total_pendapatan: totalPendapatan[0].total_pendapatan || 0,
        booking_per_status: totalBooking,
        pendapatan_per_provider: pendapatanPerProvider,
        layanan_terpopuler: layananPopuler,
      };

    } else if (req.authUser.role === 'provider') {
      const [provider] = await db.query('SELECT * FROM providers WHERE user_id = ?', [req.authUser.id]);
      if (provider.length === 0) {
        return res.status(404).json({ message: 'Profil provider tidak ditemukan.' });
      }

      const [totalPendapatan] = await db.query(`
        SELECT SUM(pay.jumlah) as total_pendapatan
        FROM payments pay
        JOIN bookings b ON pay.booking_id = b.id
        JOIN slots sl ON b.slot_id = sl.id
        JOIN schedules sc ON sl.schedule_id = sc.id
        JOIN services s ON sc.service_id = s.id
        JOIN providers p ON s.provider_id = p.id
        WHERE pay.status = 'paid' AND p.user_id = ?
      `, [req.authUser.id]);

      const [totalBooking] = await db.query(`
        SELECT b.status, COUNT(*) as total
        FROM bookings b
        JOIN slots sl ON b.slot_id = sl.id
        JOIN schedules sc ON sl.schedule_id = sc.id
        JOIN services s ON sc.service_id = s.id
        JOIN providers p ON s.provider_id = p.id
        WHERE p.user_id = ?
        GROUP BY b.status
      `, [req.authUser.id]);

      const [layananPopuler] = await db.query(`
        SELECT s.nama, COUNT(b.id) as total_booking, SUM(pay.jumlah) as total_pendapatan
        FROM bookings b
        JOIN slots sl ON b.slot_id = sl.id
        JOIN schedules sc ON sl.schedule_id = sc.id
        JOIN services s ON sc.service_id = s.id
        JOIN providers p ON s.provider_id = p.id
        JOIN payments pay ON pay.booking_id = b.id
        WHERE pay.status = 'paid' AND p.user_id = ?
        GROUP BY s.id, s.nama
        ORDER BY total_booking DESC
        LIMIT 5
      `, [req.authUser.id]);

      data = {
        nama_toko: provider[0].nama_toko,
        total_pendapatan: totalPendapatan[0].total_pendapatan || 0,
        booking_per_status: totalBooking,
        layanan_terpopuler: layananPopuler,
      };
    }

    res.json({ message: 'Dashboard berhasil diambil.', data });
  } catch (error) {
    next(error);
  }
}

module.exports = { getDashboard };