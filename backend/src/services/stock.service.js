const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');

exports.recordMovement = async ({ productId, warehouseId, type, quantity, unitPrice, referenceType, referenceId, performedBy, notes }) => {
  const product = await Product.findById(productId);
  if (!product) {
    throw new Error('Product not found');
  }
  if (!product.is_active) {
    throw new Error('Cannot move stock for inactive product');
  }

  // Define multipliers for stock direction
  const multipliers = {
    sale: -1,
    return_out: -1,
    adjustment_out: -1,
    restock: 1,
    return_in: 1,
    adjustment_in: 1,
    opening_stock: 1
  };

  const multiplier = multipliers[type];
  if (!multiplier) {
    throw new Error('Invalid movement type');
  }

  const stockBefore = product.current_stock;
  const stockAfter = stockBefore + (quantity * multiplier);

  if (stockAfter < 0) {
    throw new Error('Insufficient stock');
  }

  const value = (unitPrice || product.cost_price) * quantity;

  // 1. Create movement record
  const movement = await StockMovement.create({
    product_id: product._id,
    warehouse_id: warehouseId,
    type,
    quantity,
    stock_before: stockBefore,
    stock_after: stockAfter,
    unit_price: unitPrice || product.cost_price,
    total_value: value,
    reference_type: referenceType,
    reference_id: referenceId,
    performed_by: performedBy,
    notes
  });

  // 2. Update product stock atomically
  const updatedProduct = await Product.findByIdAndUpdate(
    product._id,
    { $inc: { current_stock: (quantity * multiplier) } },
    { new: true, runValidators: true }
  );

  return { movement, updatedProduct };
};

exports.getMovementHistory = async (productId, { page = 1, limit = 20, type, from, to }) => {
  const filter = { product_id: productId };
  if (type) filter.type = type;
  
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(from);
    if (to) filter.createdAt.$lte = new Date(to);
  }

  const skip = (page - 1) * limit;

  const [movements, total] = await Promise.all([
    StockMovement.find(filter).sort('-createdAt').skip(skip).limit(Number(limit)),
    StockMovement.countDocuments(filter)
  ]);

  return { movements, total, page: Number(page), limit: Number(limit) };
};

exports.getStockSummary = async () => {
  const [totalProducts, outOfStock, lowStock] = await Promise.all([
    Product.countDocuments({ is_active: true }),
    Product.countDocuments({ current_stock: { $lte: 0 }, is_active: true }),
    Product.countDocuments({ $expr: { $and: [ { $gt: ['$current_stock', 0] }, { $lte: ['$current_stock', '$reorder_point'] } ] }, is_active: true })
  ]);

  // Total value via aggregation
  const valueAgg = await Product.aggregate([
    { $match: { is_active: true, current_stock: { $gt: 0 } } },
    { $group: { _id: null, totalValue: { $sum: { $multiply: ['$current_stock', '$cost_price'] } } } }
  ]);

  const totalValue = valueAgg.length > 0 ? valueAgg[0].totalValue : 0;

  // Movements today
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const totalMovementsToday = await StockMovement.countDocuments({
    createdAt: { $gte: today }
  });

  return {
    totalSKUs: totalProducts,
    totalValue,
    lowStockCount: lowStock,
    outOfStockCount: outOfStock,
    totalMovementsToday
  };
};
