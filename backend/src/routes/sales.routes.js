const express = require('express');
const { recordSale, getProductAnalytics, getSalesHistory } = require('../controllers/sales.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(protect);

router.post('/', authorize('admin', 'manager', 'staff'), recordSale);
router.get('/', authorize('admin', 'manager', 'staff'), getSalesHistory);
router.get('/analytics/:sku', getProductAnalytics);

module.exports = router;
