const express = require('express');
const { getDashboard } = require('../controllers/dashboardController');
const authenticateToken = require('../middlewares/auth');
const authorizeRole = require('../middlewares/role');

const router = express.Router();

router.get('/', authenticateToken, authorizeRole('admin', 'provider'), getDashboard);

module.exports = router;