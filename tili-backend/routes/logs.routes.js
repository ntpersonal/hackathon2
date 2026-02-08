const express = require('express');
const router = express.Router();
const { getLogs, getStats } = require('../controllers/logController');
const { protect, authorize } = require('../middleware/auth');

// All routes are protected and for admins only
router.use(protect);
router.use(authorize('admin'));

router.get('/', getLogs);
router.get('/stats', getStats);

module.exports = router;
