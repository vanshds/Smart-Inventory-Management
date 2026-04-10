const express = require('express');
const { recordMovement, getMovementHistory, getSummary, addStock } = require('../controllers/stock.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

router.post('/add', protect, authorize('admin', 'manager'), addStock);

router.route('/summary')
  .get(protect, getSummary);

router.route('/history/:productId')
  .get(protect, getMovementHistory);

module.exports = router;
