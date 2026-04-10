const mongoose = require('mongoose');

const stockMovementSchema = new mongoose.Schema({
  product_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
    index: true
  },
  warehouse_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Warehouse'
  },
  type: {
    type: String,
    enum: ['sale', 'restock', 'return_in', 'return_out', 'adjustment_in', 'adjustment_out', 'opening_stock'],
    required: true,
    index: true
  },
  quantity: {
    type: Number,
    required: true,
    min: [1, 'Quantity must be at least 1']
  },
  stock_before: {
    type: Number,
    required: true
  },
  stock_after: {
    type: Number,
    required: true
  },
  sku: { type: String, required: true },
  productName: { type: String, required: true },
  unit_price: {
    type: Number,
    required: true
  },
  sellingPrice: { type: Number }, // alias
  total: { type: Number },        // alias
  total_value: {
    type: Number,
    required: true
  },
  reference_type: {
    type: String,
    enum: ['invoice', 'purchase_order', 'manual', 'return_receipt']
  },
  reference_id: String,
  performed_by: String,
  notes: String
}, {
  timestamps: { createdAt: true, updatedAt: false } // Only createdAt, append-only ledger
});

stockMovementSchema.index({ product_id: 1, createdAt: 1 });

module.exports = mongoose.model('StockMovement', stockMovementSchema);
