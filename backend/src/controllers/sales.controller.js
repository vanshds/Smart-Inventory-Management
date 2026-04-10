const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const { computeROPForProduct } = require('../services/rop.service');
const { generateAutoPOs } = require('../services/po.service');
const logger = require('../utils/logger');

/**
 * @desc    Record a new sale (STRICT MANDATORY ORDER)
 * @route   POST /api/v1/sales
 * @access  Private
 */
exports.recordSale = async (req, res) => {
  const { sku, quantity } = req.body;
  let product;
  let oldStock;

  try {
    // 1. Validate product exists
    product = await Product.findOne({ sku });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // 2. Check stock availability (Strict)
    if (product.stock < quantity) {
      return res.status(400).json({ success: false, message: 'Insufficient stock' });
    }

    // 3. Atomicity: Save Old State for manual rollback
    oldStock = product.stock;
    const sellingPrice = product.sellingPrice || product.selling_price;

    // 4. Update Stock (Immediate)
    product.stock -= quantity;
    await product.save();

    let sale;
    try {
      // 5. Record the sale (Full Data - Task 1 & 2)
      sale = await StockMovement.create({
        product_id: product._id,
        sku: product.sku,
        productName: product.name,
        type: 'sale',
        quantity,
        unit_price: sellingPrice,
        sellingPrice: sellingPrice,
        total: sellingPrice * quantity,
        stock_before: oldStock,
        stock_after: product.stock,
        total_value: sellingPrice * quantity,
        reference_type: 'invoice',
        performed_by: req.user?.name || 'POS System'
      });
    } catch (saveError) {
      // ROLLBACK: If ledger fails, restore stock immediately
      console.error('CRITICAL: StockMovement failed. Rolling back stock change.', saveError);
      product.stock += quantity;
      await product.save();
      throw new Error('Transaction ledger failure. Stock rollbacked.');
    }

    // 6. Trigger Pipeline (Task 8: Post-Sale Analytics)
    const analytics = await computeROPForProduct(product._id);
    if (analytics) {
      await Product.findByIdAndUpdate(product._id, {
        avg_daily_sales: analytics.avg_daily_sales,
        reorder_point: analytics.reorder_point,
        days_to_stockout: analytics.days_to_stockout,
        rop_updated_at: new Date()
      });

      // 7. Auto-PO Decision (Task 7 & 8)
      if (product.stock <= analytics.reorder_point) {
        console.log(`--- TRIGGERING AUTONOMOUS PO: SKU ${product.sku} (Stock: ${product.stock} <= ROP: ${analytics.reorder_point}) ---`);
        const generatedIds = await generateAutoPOs();
        if (generatedIds.length > 0) {
          req.app.get('io')?.emit('poGenerated', { count: generatedIds.length, sku: product.sku });
        }
      }
    }

    // 8. Real-time Sync
    const io = req.app.get('io');
    const syncedProduct = await Product.findById(product._id);
    io.emit('inventoryUpdated', syncedProduct);
    io.emit('saleRecorded', sale);

    res.status(201).json({ success: true, data: sale });

  } catch (err) {
    logger.error(`Sale Process Error: ${err.message}`);
    res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
  }
};

/**
 * @desc    Get Sales History (Module 3)
 * @route   GET /api/v1/sales
 * @access  Private
 */
exports.getSalesHistory = async (req, res) => {
  try {
    const sales = await StockMovement.find({ type: 'sale' })
      .sort({ createdAt: -1 })
      .populate('product_id', 'name sku');

    const formattedSales = sales.map(s => ({
      _id: s._id,
      sku: s.sku || (s.product_id ? s.product_id.sku : 'N/A'),
      productName: s.productName || (s.product_id ? s.product_id.name : 'Unknown'),
      quantity: s.quantity,
      sellingPrice: s.sellingPrice || s.unit_price,
      total: s.total || s.total_value,
      date: s.createdAt
    }));

    res.status(200).json({ success: true, count: formattedSales.length, data: formattedSales });
  } catch (err) {
    logger.error(`Sales History Error: ${err.message}`);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

/**
 * @desc    Get analytics for a specific product (Module 10)
 * @route   GET /api/v1/sales/analytics/:sku
 * @access  Private
 */
exports.getProductAnalytics = async (req, res) => {
  const { sku } = req.params;
  try {
    const product = await Product.findOne({ sku });
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' });

    const since = new Date();
    since.setDate(since.getDate() - 30);

    const history = await StockMovement.aggregate([
      { $match: { product_id: product._id, type: 'sale', createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, sales: { $sum: '$quantity' } } },
      { $sort: { '_id': 1 } }
    ]);

    res.status(200).json({ success: true, data: history.map(h => ({ date: h._id, sales: h.sales })) });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};
