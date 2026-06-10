require('dotenv').config();

const express = require('express');
const db = require('./config/database');
const authRouter = require('./routes/auth');
const usersRouter = require('./routes/users');
const providerRoutes = require('./routes/providerRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const scheduleRoutes = require('./routes/scheduleRoutes');
const slotRoutes = require('./routes/slotRoutes');
const pricingRoutes = require('./routes/pricingRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const authenticateToken = require('./middlewares/auth');

const app = express();
const port = Number(process.env.PORT || 3000);

app.use(express.json());

app.get('/', (req, res) => {
  res.json({
    message: 'Booking System API berjalan.',
    endpoints: {
      auth: {
        register: 'POST /auth/register',
        login: 'POST /auth/login',
        profile: 'GET /auth/profile',
      },
      providers: {
        list: 'GET /providers',
        detail: 'GET /providers/:id',
        create: 'POST /providers',
        update: 'PUT /providers/:id',
        delete: 'DELETE /providers/:id',
      },
      services: {
        list: 'GET /services',
        detail: 'GET /services/:id',
        create: 'POST /services',
        update: 'PUT /services/:id',
        delete: 'DELETE /services/:id',
      },
      schedules: {
        list: 'GET /schedules',
        detail: 'GET /schedules/:id',
        create: 'POST /schedules',
        update: 'PUT /schedules/:id',
        delete: 'DELETE /schedules/:id',
      },
      slots: {
        list: 'GET /slots',
        detail: 'GET /slots/:id',
        create: 'POST /slots',
        update: 'PUT /slots/:id',
        delete: 'DELETE /slots/:id',
      },
      pricing: {
        list: 'GET /pricing',
        detail: 'GET /pricing/:id',
        create: 'POST /pricing',
        update: 'PUT /pricing/:id',
        delete: 'DELETE /pricing/:id',
      },
      bookings: {
        list: 'GET /bookings',
        detail: 'GET /bookings/:id',
        create: 'POST /bookings',
        cancel: 'PATCH /bookings/:id/cancel',
      },
      payments: {
        list: 'GET /payments',
        pay: 'PATCH /payments/:id/pay',
      },
      dashboard: {
        get: 'GET /dashboard',
      },
    },
  });
});

app.get('/health', async (req, res, next) => {
  try {
    await db.query('SELECT 1');
    res.json({ message: 'Koneksi aplikasi dan database normal.' });
  } catch (error) {
    next(error);
  }
});

app.use('/auth', authRouter);
app.use('/users', authenticateToken, usersRouter);
app.use('/providers', providerRoutes);
app.use('/services', serviceRoutes);
app.use('/schedules', scheduleRoutes);
app.use('/slots', slotRoutes);
app.use('/pricing', pricingRoutes);
app.use('/bookings', bookingRoutes);
app.use('/payments', paymentRoutes);
app.use('/dashboard', dashboardRoutes);

app.use((req, res) => {
  res.status(404).json({ message: 'Endpoint tidak ditemukan.' });
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({
    message: 'Terjadi kesalahan pada server.',
    error: error.message,
  });
});

app.listen(port, () => {
  console.log(`Server berjalan di http://localhost:${port}`);
});