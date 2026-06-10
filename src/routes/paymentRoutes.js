const express = require('express');
const { getAll, pay } = require('../controllers/paymentController');
const authenticateToken = require('../middlewares/auth');

const router = express.Router();

router.get('/', authenticateToken, getAll);
router.patch('/:id/pay', authenticateToken, pay);

module.exports = router;