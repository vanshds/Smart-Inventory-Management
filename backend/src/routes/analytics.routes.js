const express = require('express');
const { getDashboardAnalytics, getProductMetrics, getProductGraph, getEfficiencyMetrics } = require('../controllers/analytics.controller');

const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

router.get('/dashboard', protect, getDashboardAnalytics);
router.get('/products', protect, getProductMetrics);
router.get('/product/:sku', protect, getProductGraph);
router.get('/efficiency', protect, getEfficiencyMetrics);


module.exports = router;
