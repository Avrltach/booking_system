const express = require('express');
const { getAll, getById, create, cancel } = require('../controllers/bookingController');
const authenticateToken = require('../middlewares/auth');
const authorizeRole = require('../middlewares/role');

const router = express.Router();

router.get('/', authenticateToken, getAll);
router.get('/:id', authenticateToken, getById);
router.post('/', authenticateToken, authorizeRole('customer'), create);
router.patch('/:id/cancel', authenticateToken, cancel);

module.exports = router;