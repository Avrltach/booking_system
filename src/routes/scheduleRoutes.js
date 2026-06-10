const express = require('express');
const { getAll, getById, create, update, remove } = require('../controllers/scheduleController');
const authenticateToken = require('../middlewares/auth');
const authorizeRole = require('../middlewares/role');

const router = express.Router();

router.get('/', getAll);
router.get('/:id', getById);
router.post('/', authenticateToken, authorizeRole('admin', 'provider'), create);
router.put('/:id', authenticateToken, authorizeRole('admin', 'provider'), update);
router.delete('/:id', authenticateToken, authorizeRole('admin', 'provider'), remove);

module.exports = router;