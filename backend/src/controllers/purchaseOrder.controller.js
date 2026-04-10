const PurchaseOrder = require('../models/PurchaseOrder');
const Product = require('../models/Product');
const StockMovement = require('../models/StockMovement');
const stockService = require('../services/stock.service');
const { success, error, paginated } = require('../utils/apiResponse');

exports.getPurchaseOrders = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.supplier) filter.supplier_id = req.query.supplier;

    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const startIndex = (page - 1) * limit;

    const total = await PurchaseOrder.countDocuments(filter);
    const pos = await PurchaseOrder.find(filter)
      .populate('supplier_id', 'name code')
      .populate('created_by', 'name')
      .sort('-createdAt')
      .skip(startIndex)
      .limit(limit);

    paginated(res, pos, page, limit, total);
  } catch (err) {
    next(err);
  }
};

exports.getPurchaseOrder = async (req, res, next) => {
  try {
    const isObjectId = req.params.id.match(/^[0-9a-fA-F]{24}$/);
    const filter = isObjectId ? { _id: req.params.id } : { po_number: req.params.id.toUpperCase() };

    const po = await PurchaseOrder.findOne(filter)
      .populate('supplier_id')
      .populate('created_by', 'name email');

    if (!po) return error(res, 'Purchase Order not found', 404);

    success(res, po);
  } catch (err) {
    next(err);
  }
};

exports.createPurchaseOrder = async (req, res, next) => {
  try {
    const { supplier_id, trigger, items, expected_delivery, notes } = req.body;
    
    // Validate items exist
    const updatedItems = [];
    for (const item of items) {
      const product = await Product.findById(item.product_id);
      if (!product) {
        return error(res, `Product ${item.product_id} not found`, 404);
      }
      updatedItems.push({
        product_id: product._id,
        sku: product.sku,
        name: product.name,
        quantity: item.quantity,
        unit_price: item.unit_price || product.cost_price,
        total_price: item.quantity * (item.unit_price || product.cost_price),
        received_qty: 0
      });

      // Reserve stock
      product.reserved_stock += item.quantity;
      await product.save();
    }

    const po = await PurchaseOrder.create({
      supplier_id,
      status: 'draft',
      trigger: trigger || 'manual',
      items: updatedItems,
      expected_delivery,
      created_by: req.user.id,
      notes
    });

    success(res, po, 201);
  } catch (err) {
    next(err);
  }
};

exports.updatePOStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const po = await PurchaseOrder.findById(req.params.id);
    if (!po) return error(res, 'PO not found', 404);

    const validTransitions = {
      draft: ['sent', 'cancelled'],
      sent: ['acknowledged', 'cancelled'],
      acknowledged: ['partial', 'received', 'cancelled'],
      partial: ['received', 'cancelled'],
      received: [],
      cancelled: []
    };

    if (!validTransitions[po.status] || (!validTransitions[po.status].includes(status) && po.status !== status)) {
        // Fallback for custom statuses
        if (po.status === 'pending' || po.status === 'ordered') {
            // allow transition
        } else {
            return error(res, `Cannot transition from ${po.status} to ${status}`, 400);
        }
    }

    // If cancelled, release reserved stock
    if (status === 'cancelled') {
        for (const item of po.items) {
          await Product.updateOne(
              { _id: item.product_id },
              { $inc: { reserved_stock: -(item.quantity - item.received_qty) } }
          );
        }
    }

    po.status = status;
    await po.save();

    success(res, po);
  } catch (err) {
    next(err);
  }
};

exports.getActiveOrders = async (req, res, next) => {
  try {
    const pos = await PurchaseOrder.find({ 
      status: { $in: ['pending', 'ordered', 'sent', 'acknowledged', 'partial'] } 
    })
      .populate('supplier_id', 'name')
      .sort('-createdAt');
    success(res, pos);
  } catch (err) {
    next(err);
  }
};

/**
 * @desc    Receive Stock (Task 5 & 13)
 * @route   POST /api/v1/po/receive
 * @access  Private (Staff/Admin/Manager)
 */
exports.receiveStock = async (req, res, next) => {
  const { poId, receivedQty } = req.body;

  try {
    // 1. Find PO
    const po = await PurchaseOrder.findById(poId);
    if (!po) return error(res, 'Purchase Order not found', 404);

    if (po.status === 'received') {
      return error(res, 'This order has already been fulfilled', 400);
    }

    // 2. Identify Target SKU (handle both flat structure and items array)
    const targetSku = po.sku || (po.items && po.items.length > 0 ? po.items[0].sku : null);
    if (!targetSku) return error(res, 'No SKU found for target fulfillment', 400);

    // 3. Find Product
    const product = await Product.findOne({ sku: targetSku });
    if (!product) return error(res, 'Target product not found in catalog', 404);

    const oldStock = product.current_stock;
    const qtyToReceive = Number(receivedQty) || po.quantity || (po.items && po.items.length > 0 ? po.items[0].quantity : 0);

    if (qtyToReceive <= 0) return error(res, 'Invalid quantity to receive', 400);

    // 4. Update Stock
    product.current_stock += qtyToReceive;
    
    // Release reserved stock (Safety Check)
    const reservedToRelease = Math.min(product.reserved_stock || 0, qtyToReceive);
    product.reserved_stock = (product.reserved_stock || 0) - reservedToRelease;

    await product.save();

    // 5. Update PO Status
    po.status = 'received';
    // If we have items array, update that too for consistency
    if (po.items && po.items.length > 0) {
      po.items[0].received_qty = qtyToReceive;
    }
    await po.save();

    // 6. Save Stock Log (ledger)
    const movement = await StockMovement.create({
      product_id: product._id,
      sku: product.sku,
      productName: product.name,
      type: 'restock',
      quantity: qtyToReceive,
      unit_price: po.unitPrice || po.unit_price || (po.items && po.items.length > 0 ? po.items[0].unit_price : product.cost_price),
      stock_before: oldStock,
      stock_after: oldStock + qtyToReceive,
      total_value: qtyToReceive * (po.unitPrice || po.unit_price || (po.items && po.items.length > 0 ? po.items[0].unit_price : product.cost_price)),
      reference_type: 'purchase_order',
      reference_id: po.po_number,
      performed_by: req.user?.name || 'Authorized Staff',
      notes: `Counter Fulfillment: Incoming stock confirmed via POS/Dashboard for PO ${po.po_number}`
    });

    // 7. Sync UI
    const io = req.app.get('io');
    if (io) {
      io.emit('inventoryUpdated', product);
      io.emit('poUpdated', po);
    }

    success(res, { po, movement }, 200, { message: 'Stock successfully received and inventory updated.' });

  } catch (err) {
    console.error('[RECEIVE ERROR]', err);
    next(err);
  }
};

exports.runManualProcurement = async (req, res, next) => {
  try {
    const { generateAutoPOs } = require('../services/po.service');
    const poIds = await generateAutoPOs();
    
    // Emit event for real-time dashboard update
    const io = req.app.get('io');
    if (io) {
      io.emit('inventoryUpdated', { action: 'AUTO_PO_GENERATION', count: poIds.length });
      io.emit('poGenerated', { count: poIds.length });
    }

    success(res, { count: poIds.length, ids: poIds }, 201, { message: 'Autonomous PO Generation Complete.' });
  } catch (err) {
    next(err);
  }
};
