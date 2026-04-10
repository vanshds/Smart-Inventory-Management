const Product = require('../models/Product');
const PurchaseOrder = require('../models/PurchaseOrder');
const { success, error, paginated } = require('../utils/apiResponse');

exports.getProducts = async (req, res, next) => {
  try {
    let query;

    const reqQuery = { ...req.query };
    const removeFields = ['page', 'limit', 'sort', 'search', 'status'];
    removeFields.forEach(param => delete reqQuery[param]);

    let queryStr = JSON.stringify(reqQuery);
    queryStr = queryStr.replace(/\b(gt|gte|lt|lte|in)\b/g, match => `$${match}`);
    let filter = JSON.parse(queryStr);

    // Search by text index
    if (req.query.search) {
      filter.$text = { $search: req.query.search };
    }

    // Status filter (virtuals can't be queried directly easily in Mongoose, 
    // so we approximate using current_stock and reorder_point if needed)
    if (req.query.status) {
      if (req.query.status === 'out_of_stock') filter.current_stock = { $lte: 0 };
      if (req.query.status === 'reorder_needed') filter.$expr = { $lte: ['$current_stock', '$reorder_point'] };
      // Note: Full exact virtual matching in DB requires aggregation or $expr
    }

    query = Product.find(filter).populate('primary_supplier_id', 'name');

    // Sort
    if (req.query.sort) {
      const sortBy = req.query.sort.split(',').join(' ');
      query = query.sort(sortBy);
    } else {
      query = query.sort('-created_at');
    }

    // Pagination
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const startIndex = (page - 1) * limit;
    const total = await Product.countDocuments(filter);

    query = query.skip(startIndex).limit(limit);

    const products = await query;
    
    // Convert to Object to include virtuals (which are enabled in schema options)
    paginated(res, products, page, limit, total);
  } catch (err) {
    next(err);
  }
};

exports.getProduct = async (req, res, next) => {
  try {
    const isObjectId = req.params.id.match(/^[0-9a-fA-F]{24}$/);
    const filter = isObjectId ? { _id: req.params.id } : { sku: req.params.id.toUpperCase() };

    const product = await Product.findOne(filter).populate('primary_supplier_id');

    if (!product) {
      return error(res, 'Product not found', 404);
    }

    success(res, product);
  } catch (err) {
    next(err);
  }
};

exports.createProduct = async (req, res, next) => {
  try {
    if (req.body.sku) {
      const exists = await Product.findOne({ sku: req.body.sku.toUpperCase() });
      if (exists) {
        return error(res, 'Product with this SKU already exists', 409);
      }
    }

    // Auto Initialization (Intelligent defaults for new products)
    const productData = { ...req.body };
    const avgDailySales = Number(productData.avg_daily_sales) || 0;
    const leadTime = Number(productData.lead_time_days) || 7;
    
    // If not provided, calculate dynamic ROP thresholds
    if (!productData.reorder_point) {
      const safetyStock = Math.ceil(avgDailySales * 2) || 2;
      productData.safety_stock = safetyStock;
      productData.reorder_point = Math.ceil(avgDailySales * leadTime) + safetyStock;
    }
    
    // Set days to stockout baseline
    const currentStock = Number(productData.current_stock) || 0;
    if (!productData.days_to_stockout) {
      productData.days_to_stockout = avgDailySales > 0 ? Math.floor(currentStock / avgDailySales) : 999;
    }

    const product = await Product.create(productData);
    success(res, product, 201);
  } catch (err) {
    next(err);
  }
};

exports.updateProduct = async (req, res, next) => {
  try {
    if (req.body.current_stock !== undefined) {
      return error(res, 'Use stock movement endpoint to modify stock levels', 400);
    }

    const isObjectId = req.params.id.match(/^[0-9a-fA-F]{24}$/);
    const filter = isObjectId ? { _id: req.params.id } : { sku: req.params.id.toUpperCase() };

    const product = await Product.findOneAndUpdate(filter, req.body, {
      new: true,
      runValidators: true
    });

    if (!product) {
      return error(res, 'Product not found', 404);
    }

    success(res, product);
  } catch (err) {
    next(err);
  }
};

exports.deleteProduct = async (req, res, next) => {
  try {
    const isObjectId = req.params.id.match(/^[0-9a-fA-F]{24}$/);
    const filter = isObjectId ? { _id: req.params.id } : { sku: req.params.id.toUpperCase() };
    const product = await Product.findOne(filter);

    if (!product) {
      return error(res, 'Product not found', 404);
    }

    // Check open POs
    const openPOs = await PurchaseOrder.findOne({
      status: { $nin: ['received', 'cancelled'] },
      'items.product_id': product._id
    });

    if (openPOs) {
      return error(res, 'Cannot delete product with open Purchase Orders', 400);
    }

    product.is_active = false;
    await product.save();

    success(res, {}, 200, { message: 'Product soft deleted' });
  } catch (err) {
    next(err);
  }
};

exports.getLowStockProducts = async (req, res, next) => {
  try {
    const products = await Product.find({
      $expr: { $lte: ['$current_stock', '$reorder_point'] },
      is_active: true
    }).sort({ days_to_stockout: 1 }).populate('primary_supplier_id', 'name');

    success(res, products);
  } catch (err) {
    next(err);
  }
};

exports.getStockAlerts = async (req, res, next) => {
  try {
    // using aggregation for complex status checking
    const stats = await Product.aggregate([
      { $match: { is_active: true } },
      {
        $project: {
          category: 1,
          name: 1,
          sku: 1,
          current_stock: 1,
          reorder_point: 1,
          status: {
            $switch: {
              branches: [
                { case: { $lte: ['$current_stock', 0] }, then: 'out_of_stock' },
                { case: { $lte: ['$current_stock', '$reorder_point'] }, then: 'reorder_needed' },
                { case: { $lte: ['$current_stock', { $multiply: ['$reorder_point', 1.5] }] }, then: 'low_stock' }
              ],
              default: 'in_stock'
            }
          }
        }
      },
      { $match: { status: { $ne: 'in_stock' } } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          items: { $push: '$$ROOT' }
        }
      },
      {
        // Get top 5 items per category
        $project: {
          count: 1,
          items: { $slice: ['$items', 5] }
        }
      }
    ]);

    const out_of_stock = await Product.countDocuments({ current_stock: { $lte: 0 }, is_active: true });
    const reorder_needed = await Product.countDocuments({ $expr: { $and: [ { $gt: ['$current_stock', 0] }, { $lte: ['$current_stock', '$reorder_point'] } ] }, is_active: true });
    
    success(res, {
      counts: { out_of_stock, reorder_needed, total_alerts: out_of_stock + reorder_needed },
      categories: stats
    });
  } catch (err) {
    next(err);
  }
};
