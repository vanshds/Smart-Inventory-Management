const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  sku: {
    type: String,
    required: [true, 'SKU is required'],
    unique: true,
    uppercase: true,
    trim: true,
    index: true
  },
  name: {
    type: String,
    required: [true, 'Product name is required'],
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    index: true
  },
  cost_price: {
    type: Number,
    required: true,
    min: 0,
    alias: 'costPrice'
  },
  selling_price: {
    type: Number,
    required: true,
    min: 0,
    alias: 'sellingPrice'
  },
  current_stock: {
    type: Number,
    default: 0,
    min: 0,
    alias: 'stock'
  },
  lead_time_days: {
    type: Number,
    default: 0,
    alias: 'leadTimeDays'
  },
  // Intelligence Metrics maintained for Module 5 & 6
  reorder_point: {
    type: Number,
    default: 0
  },
  avg_daily_sales: {
    type: Number,
    default: 0
  },
  safety_stock: {
    type: Number,
    default: 0
  },
  primary_supplier_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Supplier',
    index: true
  },
  days_to_stockout: {
    type: Number,
    default: 0
  },
  is_active: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true, // This will use createdAt and updatedAt
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

productSchema.index({ name: 'text', sku: 'text' });

// Virtuals
productSchema.virtual('totalInventoryValue').get(function() {
  return this.stock * this.costPrice;
});

productSchema.virtual('stock_status').get(function() {
  if (this.stock <= 0) return 'out_of_stock';
  if (this.stock <= this.reorder_point) return 'reorder_needed';
  if (this.stock <= (this.reorder_point * 1.5)) return 'low_stock';
  return 'in_stock';
});

productSchema.virtual('rop').get(function() {
  return this.reorder_point;
});

productSchema.virtual('avgDailySales').get(function() {
  return this.avg_daily_sales;
});

productSchema.set('toJSON', { virtuals: true });
productSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Product', productSchema);
