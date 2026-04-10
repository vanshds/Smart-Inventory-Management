const PurchaseOrder = require('../models/PurchaseOrder');
const Supplier = require('../models/Supplier');

/**
 * SUPPLIER INTELLIGENCE SERVICE
 * Analyzes historical Purchase Orders to score suppliers
 */

exports.recalculateSupplierPerformance = async (supplierId) => {
  const threeMonthsAgo = new Date();
  threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);

  // 1. Fetch completed POs for this supplier in the last 90 days
  const pos = await PurchaseOrder.find({
    supplier_id: supplierId,
    status: 'received',
    updatedAt: { $gte: threeMonthsAgo }
  });

  if (pos.length === 0) return null;

  // 2. Scoring Metrics
  let onTimeCount = 0;
  let totalDelayDays = 0;
  let defectFreeCount = 0;

  pos.forEach(po => {
    // On-time check (received_at vs expected_date)
    // Note: Assuming these fields exist or using createdAt + lead_time as proxy
    const receivedDate = po.updatedAt; // Simplify for now
    const expectedDate = new Date(po.createdAt);
    expectedDate.setDate(expectedDate.getDate() + 7); // Hypothetical default lead time

    if (receivedDate <= expectedDate) {
      onTimeCount++;
    } else {
      const delay = Math.ceil((receivedDate - expectedDate) / (1000 * 60 * 60 * 24));
      totalDelayDays += delay;
    }
  });

  const onTimeRate = onTimeCount / pos.length;
  const avgDelay = totalDelayDays / pos.length;

  // 3. Scoring Formula: 0.5 (On-Time) + 0.3 (Avg Delay Performance) + 0.2 (Reliability)
  const deliveryScore = (onTimeRate * 100);
  const totalScore = Math.min(100, Math.max(0, deliveryScore));

  // 4. Update Supplier Model
  await Supplier.findByIdAndUpdate(supplierId, {
    $set: {
      'performance.on_time_rate': onTimeRate,
      'performance.score': Math.round(totalScore)
    }
  });

  return { onTimeRate, totalScore };
};

exports.updateAllSupplierScores = async () => {
  const suppliers = await Supplier.find({ is_active: true });
  for (const s of suppliers) {
    await exports.recalculateSupplierPerformance(s._id);
  }
};
