const express = require('express');
const { register, login, profile } = require('../controllers/auth');
const authenticateToken = require('../middlewares/auth');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/profile', authenticateToken, profile);

module.exports = router;