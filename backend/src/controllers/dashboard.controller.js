const Product = require('../models/Product');
const PurchaseOrder = require('../models/PurchaseOrder');
const StockMovement = require('../models/StockMovement');
const { success } = require('../utils/apiResponse');

exports.getSummary = async (req, res, next) => {
  try {
    // Determine out of stock and low stock by direct comparison using $expr
    // But since current_stock and cost_price are fields, we can aggregate easily
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [
      totalProducts,
      inventoryValueAgg,
      outOfStockCount,
      lowStockCount,
      pendingPOs,
      todaysMovements,
      highRiskCount,
      sales30dAgg,
      autoPOCount
    ] = await Promise.all([
      Product.countDocuments({ is_active: true }),
      Product.aggregate([
        { $match: { is_active: true, current_stock: { $gt: 0 } } },
        { $group: { _id: null, totalValue: { $sum: { $multiply: ['$current_stock', '$cost_price'] } } } }
      ]),
      Product.countDocuments({ current_stock: { $lte: 0 }, is_active: true }),
      Product.countDocuments({ $expr: { $and: [ { $gt: ['$current_stock', 0] }, { $lte: ['$current_stock', '$reorder_point'] } ] }, is_active: true }),
      PurchaseOrder.countDocuments({ status: { $in: ['draft', 'sent', 'acknowledged', 'partial', 'AUTO_GENERATED'] } }),
      StockMovement.countDocuments({ createdAt: { $gte: today } }),
      Product.countDocuments({ is_active: true, days_to_stockout: { $lt: 2, $gt: 0 } }),
      StockMovement.aggregate([
        { $match: { type: 'sale', createdAt: { $gte: thirtyDaysAgo } } },
        { 
          $group: { 
            _id: null, 
            totalQty: { $sum: "$quantity" },
            totalValue: { $sum: "$total_value" }
          } 
        }
      ]),
      PurchaseOrder.countDocuments({ status: 'AUTO_GENERATED', createdAt: { $gte: thirtyDaysAgo } }),
      Product.aggregate([
        { $match: { is_active: true } },
        { $group: { _id: null, totalItems: { $sum: "$current_stock" } } }
      ])
    ]);

    const total_inventory_value = inventoryValueAgg.length > 0 ? inventoryValueAgg[0].totalValue : 0;
    const total_sales_30d = sales30dAgg.length > 0 ? sales30dAgg[0].totalQty : 0;
    const total_sales_value_30d = sales30dAgg.length > 0 ? sales30dAgg[0].totalValue : 0;
    const total_items_count = itemsAgg.length > 0 ? itemsAgg[0].totalItems : 0;

    success(res, {
      total_products: totalProducts,
      total_inventory_value,
      total_sales_30d,
      total_sales_value_30d,
      total_items_count,
      low_stock_count: lowStockCount,
      out_of_stock_count: outOfStockCount,
      pending_pos: pendingPOs,
      todays_movements: todaysMovements,
      high_risk_count: highRiskCount,
      auto_po_count: autoPOCount
    });
  } catch (err) {
    next(err);
  }
};

exports.getMovementChart = async (req, res, next) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const movements = await StockMovement.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { 
            date: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            type: "$type"
          },
          count: { $sum: "$quantity" }
        }
      },
      {
        $group: {
          _id: "$_id.date",
          movements: { $push: { type: "$_id.type", count: "$count" } }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Format array of { date, sales, restocks }
    const result = movements.map(m => {
      const sales = m.movements.filter(x => x.type === 'sale').reduce((a, b) => a + b.count, 0);
      const restocks = m.movements.filter(x => x.type === 'restock').reduce((a, b) => a + b.count, 0);
      return {
        date: m._id,
        sales,
        restocks
      };
    });

    success(res, result);
  } catch (err) {
    next(err);
  }
};

exports.getTopMovingProducts = async (req, res, next) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const topProducts = await StockMovement.aggregate([
      { $match: { type: 'sale', createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: "$product_id",
          total_qty_sold: { $sum: "$quantity" }
        }
      },
      { $sort: { total_qty_sold: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: 'products',
          localField: '_id',
          foreignField: '_id',
          as: 'product'
        }
      },
      { $unwind: "$product" },
      {
        $project: {
          _id: 1,
          total_qty_sold: 1,
          name: "$product.name",
          sku: "$product.sku"
        }
      }
    ]);

    success(res, topProducts);
  } catch (err) {
    next(err);
  }
};

exports.getCategoryValue = async (req, res, next) => {
  try {
    const categoryValue = await Product.aggregate([
      { $match: { is_active: true, current_stock: { $gt: 0 } } },
      {
        $group: {
          _id: "$category",
          totalValue: { $sum: { $multiply: ['$current_stock', '$cost_price'] } }
        }
      },
      { $sort: { totalValue: -1 } }
    ]);

    success(res, categoryValue);
  } catch (err) {
    next(err);
  }
};

exports.autoGeneratePOs = async (req, res, next) => {
  try {
    const { generateAutoPOs } = require('../services/po.service');
    const { updateAllSupplierScores } = require('../services/supplier.service');
    
    const generatedIds = await generateAutoPOs();
    await updateAllSupplierScores();
    
    success(res, { count: generatedIds.length, ids: generatedIds }, 201, { message: 'Autonomous PO Generation Complete.' });
  } catch (err) {
    next(err);
  }
};
