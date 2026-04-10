const express = require('express');
const {
  getPurchaseOrders,
  getPurchaseOrder,
  createPurchaseOrder,
  updatePOStatus,
  getActiveOrders,
  receiveStock,
  runManualProcurement
} = require('../controllers/purchaseOrder.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

router.post('/auto-generate', protect, authorize('admin', 'manager'), runManualProcurement);

router.get('/active', protect, getActiveOrders);
router.post('/receive', protect, authorize('admin', 'manager', 'staff'), receiveStock);

router.route('/')
  .get(protect, getPurchaseOrders)
  .post(protect, authorize('admin', 'manager'), createPurchaseOrder);

router.route('/:id')
  .get(protect, getPurchaseOrder)
  .put(protect, authorize('admin', 'manager'), updatePOStatus);

module.exports = router;
