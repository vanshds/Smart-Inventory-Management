const express = require('express');
const {
  getSuppliers,
  getSupplier,
  createSupplier,
  updateSupplier,
  deleteSupplier,
  getSupplierProducts
} = require('../controllers/supplier.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

const router = express.Router();

router.route('/:id/products').get(protect, getSupplierProducts);

router.route('/')
  .get(protect, getSuppliers)
  .post(protect, authorize('admin', 'manager'), createSupplier);

router.route('/:id')
  .get(protect, getSupplier)
  .put(protect, authorize('admin', 'manager'), updateSupplier)
  .delete(protect, authorize('admin'), deleteSupplier);

module.exports = router;
