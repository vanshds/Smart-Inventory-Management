const mongoose = require('mongoose');

const purchaseOrderItemSchema = new mongoose.Schema({
  product_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  sku: { type: String, required: true },
  name: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  unit_price: { type: Number, required: true, min: 0 },
  total_price: { type: Number, required: true, min: 0 },
  received_qty: { type: Number, default: 0 }
}, { _id: false });

const purchaseOrderSchema = new mongoose.Schema({
  po_number: {
    type: String,
    unique: true
  },
  supplier_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Supplier',
    required: true,
    index: true
  },
  warehouse_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Warehouse'
  },
  status: {
    type: String,
    enum: ['draft', 'pending', 'sent', 'ordered', 'acknowledged', 'partial', 'received', 'cancelled', 'AUTO_GENERATED'],
    default: 'draft',
    index: true
  },
  sku: { type: String },
  productName: { type: String },
  quantity: { type: Number },
  unitPrice: { type: Number },
  totalPrice: { type: Number },
  trigger: {
    type: String,
    enum: ['auto_rop', 'manual'],
    default: 'manual'
  },
  items: [purchaseOrderItemSchema],
  subtotal: { type: Number, default: 0 },
  gst_amount: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
  expected_delivery: Date,
  created_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  notes: String
}, {
  timestamps: true
});

purchaseOrderSchema.pre('validate', function(next) {
  if (!this.po_number && this.isNew) {
    const today = new Date();
    const yy = String(today.getFullYear()).slice(-2);
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const random = Math.floor(1000 + Math.random() * 9000);
    this.po_number = `PO-${yy}${mm}-${random}`;
  }
  next();
});

purchaseOrderSchema.pre('save', function(next) {
  if (this.isModified('items')) {
    this.subtotal = this.items.reduce((acc, item) => {
      item.total_price = item.quantity * item.unit_price;
      return acc + item.total_price;
    }, 0);
    this.gst_amount = this.subtotal * 0.18; // Flat 18% for simplicity in Phase 1
    this.total = this.subtotal + this.gst_amount;
  }
  next();
});

module.exports = mongoose.model('PurchaseOrder', purchaseOrderSchema);
