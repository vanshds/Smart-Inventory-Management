const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const logger = require('../utils/logger');
const { success, error } = require('../utils/apiResponse');

/**
 * @desc    Add stock (Module 4)
 * @route   POST /api/v1/stock/add
 * @access  Private
 */
exports.addStock = async (req, res, next) => {
  const { sku, quantity, costPrice } = req.body;

  try {
    const product = await Product.findOne({ sku });
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    const oldStock = product.stock;
    product.stock += quantity;
    if (costPrice) product.costPrice = costPrice;
    await product.save();

    const movement = await StockMovement.create({
      product_id: product._id,
      type: 'restock',
      sku,
      productName: product.name,
      quantity,
      costPrice: costPrice || product.costPrice,
      stock_before: oldStock,
      stock_after: product.stock,
      unit_price: costPrice || product.costPrice,
      total_value: quantity * (costPrice || product.costPrice),
      reference_type: 'manual',
      performed_by: req.user ? req.user.name : 'System'
    });

    const io = req.app.get('io');
    io.emit('inventoryUpdated', product);

    res.status(201).json({ success: true, data: { product, movement } });
  } catch (err) {
    next(err);
  }
};

exports.recordMovement = async (req, res, next) => {
// ... existing code, but I'll update it later if needed ...
  try {
    const { productId, warehouseId, type, quantity, unitPrice, referenceType, referenceId, notes } = req.body;
    const performedBy = req.user.id;

    const { movement, updatedProduct } = await stockService.recordMovement({
      productId, warehouseId, type, quantity, unitPrice, referenceType, referenceId, performedBy, notes
    });

    success(res, { movement, updatedProduct }, 201);
  } catch (err) {
    if (err.message === 'Insufficient stock' || err.message === 'Product not found' || err.message === 'Invalid movement type') {
      return error(res, err.message, 400);
    }
    next(err);
  }
};

exports.getMovementHistory = async (req, res, next) => {
  try {
    const productId = req.params.productId;
    const { page, limit, type, from, to } = req.query;

    const result = await stockService.getMovementHistory(productId, { page, limit, type, from, to });
    res.json({ success: true, ...result });
  } catch (err) {
    next(err);
  }
};

exports.getSummary = async (req, res, next) => {
  try {
    const summary = await stockService.getStockSummary();
    success(res, summary);
  } catch (err) {
    next(err);
  }
};
