const express = require('express');
const {
  getSummary,
  getMovementChart,
  getTopMovingProducts,
  getCategoryValue
} = require('../controllers/dashboard.controller');
const { protect } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(protect);

router.get('/summary', getSummary);
router.get('/movement-chart', getMovementChart);
router.get('/top-products', getTopMovingProducts);
router.get('/category-value', getCategoryValue);
router.post('/auto-generate-po', require('../middleware/auth.middleware').authorize('admin', 'manager'), require('../controllers/dashboard.controller').autoGeneratePOs);

module.exports = router;
