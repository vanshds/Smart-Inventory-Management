const mongoose = require('mongoose');

const supplierSchema = new mongoose.Schema({
  code: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    uppercase: true
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  contact: {
    name: String,
    email: String,
    phone: String
  },
  address: {
    street: String,
    city: String,
    state: String,
    pincode: String
  },
  lead_time_days: {
    type: Number,
    default: 7
  },
  payment_terms: {
    type: String,
    enum: ['Net15', 'Net30', 'Net45', 'COD'],
    default: 'Net30'
  },
  performance: {
    on_time_rate: { type: Number, default: 100 },
    fill_rate: { type: Number, default: 100 },
    defect_rate: { type: Number, default: 0 },
    score: { type: Number, default: 100 }
  },
  is_active: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Supplier', supplierSchema);
