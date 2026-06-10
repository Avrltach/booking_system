const express = require('express');
const { getAll, getById, create, update, remove } = require('../controllers/providerController');
const authenticateToken = require('../middlewares/auth');
const authorizeRole = require('../middlewares/role');

const router = express.Router();

router.get('/', authenticateToken, getAll);
router.get('/:id', authenticateToken, getById);
router.post('/', authenticateToken, authorizeRole('admin', 'provider'), create);
router.put('/:id', authenticateToken, authorizeRole('admin', 'provider'), update);
router.delete('/:id', authenticateToken, authorizeRole('admin', 'provider'), remove);

module.exports = router;