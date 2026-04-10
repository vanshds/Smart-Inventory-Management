const express = require('express');
const { runROP } = require('../controllers/intelligence.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

// Only admin/manager can trigger high-compute intelligence tasks
router.get('/run-rop', protect, authorize('admin', 'manager', 'staff'), runROP);

module.exports = router;
