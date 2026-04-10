const mongoose = require('mongoose');
const cron = require('node-cron');
const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const { ObjectId } = mongoose.Types;

/**
 * PHASE 2 ENGINE: REORDER POINT & INTELLIGENCE
 * Computes ROP using demand volatility (Z * sigma * sqrt(L))
 */
exports.computeROPForProduct = async (productId) => {
  const windowDays = 30;
  const since = new Date();
  since.setDate(since.getDate() - windowDays);

  // 1. Get last 30 days sales (Module 5)
  const movements = await StockMovement.aggregate([
    { $match: { product_id: new ObjectId(productId), type: 'sale', createdAt: { $gte: since } } },
    { $group: { _id: null, totalSales: { $sum: '$quantity' } } }
  ]);

  // Task 3 & 5: Calculate Avg Daily Sales over 30 days
  const monthlySales = movements.length > 0 ? movements[0].totalSales : 0;
  
  const product = await Product.findById(productId);
  if (!product) return null;

  // Safeguard: If no sales data is present yet but product has an established baseline velocity (e.g., from initialization), use it.
  const computedVelocity = Number((monthlySales / 30).toFixed(2));
  const avgDailySales = monthlySales > 0 ? computedVelocity : (product.avg_daily_sales > 0 ? product.avg_daily_sales : 0);




  // Task 5 & 6: Unified Intelligence Formula
  const leadTime = product.lead_time_days || product.leadTimeDays || 7;
  const reorderPoint = Math.ceil(avgDailySales * leadTime) || 5;
  const safetyStock = Math.ceil(avgDailySales * 2) || 2; // 48h buffer
  
  const daysToStockout = avgDailySales > 0 ? Math.floor(product.current_stock / avgDailySales) : 999;

  return {
    monthlySales,
    avg_daily_sales: avgDailySales,
    reorder_point: reorderPoint,
    safety_stock: safetyStock,
    days_to_stockout: daysToStockout
  };
};

/**
 * Universal update function
 */
exports.updateAllROP = async () => {
  console.log('--- INTELLIGENCE ENGINE: Start Batch ROP Update ---');
  const products = await Product.find({ is_active: true });

  for (const product of products) {
    try {
      const result = await exports.computeROPForProduct(product._id);
      if (!result) continue;

      await Product.findByIdAndUpdate(product._id, {
        avg_daily_sales: result.avg_daily_sales,
        safety_stock: result.safety_stock,
        reorder_point: result.reorder_point,
        reorder_qty: result.reorder_qty,
        days_to_stockout: result.days_to_stockout,
        rop_updated_at: new Date()
      });
    } catch (err) {
      console.error(`Error updating ROP for SKU ${product.sku}:`, err.message);
    }
  }

  console.log('--- INTELLIGENCE ENGINE: Batch Update Complete ---');
};

/**
 * PHASE 2 AUTOMATION: The Scheduler
 * Runs at 2:00 AM every night to recalibrate inventory intelligence
 */
exports.initScheduler = () => {
  // Cron: 0 2 * * * (2 AM)
  cron.schedule('0 2 * * *', async () => {
    await exports.updateAllROP();
  });
  console.log('--- INTELLIGENCE ENGINE: Scheduler Initialized (2 AM CRON) ---');
};
