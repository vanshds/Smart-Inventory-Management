const mongoose = require('mongoose');
const { ObjectId } = mongoose.Types;
const Product = require('../models/Product');
const PurchaseOrder = require('../models/PurchaseOrder');
const Supplier = require('../models/Supplier');

/**
 * PHASE 3: AUTONOMOUS PROCUREMENT ENGINE
 */

/**
 * PHASE 3: AUTONOMOUS PROCUREMENT ENGINE (REBUILT FOR TASK 1-3)
 */
exports.generateAutoPOs = async () => {
  console.log('--- AUTO-PROCUREMENT ENGINE: RUNNING ---');
  
  // 1. Find all active products below ROP
  const products = await Product.find({
    is_active: true,
    $expr: { $lte: ['$current_stock', '$reorder_point'] }
  });

  const ids = [];

  for (const product of products) {
    try {
      // 2. DUPLICATE PREVENTION (Requirement 3)
      const existingPO = await PurchaseOrder.findOne({
        sku: product.sku,
        status: 'pending'
      });

      if (existingPO) {
        console.log(`[PO ENGINE] Skipping SKU ${product.sku} - Active 'pending' order ${existingPO.po_number} already in flight.`);
        continue;
      }

      // 3. INTELLIGENCE-DRIVEN QUANTITY (Requirement 2)
      const ads = product.avg_daily_sales || 0;
      const leadTime = product.lead_time_days || product.leadTimeDays || 7;
      const safety = product.safety_stock || Math.ceil(ads * 2) || 2;
      
      // quantity = (daily_velocity × lead_time) + safety_stock
      const intelligenceQty = Math.ceil((ads * leadTime) + safety);
      
      const orderQty = Math.max(10, intelligenceQty); // At least 10 units
      
      const unitPrice = Number(product.cost_price) || 0;
      const totalPrice = orderQty * unitPrice;

      // Find Supplier
      let supplierId = product.primary_supplier_id;
      if (!supplierId) {
        const fallback = await Supplier.findOne({ is_active: true });
        supplierId = fallback?._id;
      }

      if (!supplierId) {
        console.error(`[PO ENGINE] Cannot create order for ${product.sku}: No supplier mapping.`);
        continue;
      }

      // 4. Create Order (Status: PENDING - Requirement 4)
      const po = await PurchaseOrder.create({
        supplier_id: supplierId,
        sku: product.sku,
        productName: product.name,
        quantity: orderQty,
        unitPrice: unitPrice,
        totalPrice: totalPrice,
        status: 'pending',
        trigger: 'auto_rop',
        items: [{
          product_id: product._id,
          sku: product.sku,
          name: product.name,
          quantity: orderQty,
          unit_price: unitPrice,
          total_price: totalPrice,
          received_qty: 0
        }]
      });

      // 5. Update Product reserved stock
      await Product.findByIdAndUpdate(product._id, {
        $inc: { reserved_stock: orderQty },
        $set: { rop_updated_at: new Date() }
      });

      ids.push(po._id);
      console.log(`PO ENGINE: Successfully generated AUTO-PO ${po.po_number} for SKU ${product.sku}`);

    } catch (err) {
      console.error(`PO ENGINE ERROR [SKU: ${product.sku}]:`, err.message);
    }
  }

  return ids;
};
