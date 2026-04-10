const Supplier = require('../models/Supplier');
const Product = require('../models/Product');
const { success, error, paginated } = require('../utils/apiResponse');

exports.getSuppliers = async (req, res, next) => {
  try {
    const suppliers = await Supplier.find({ is_active: true });
    success(res, suppliers);
  } catch (err) {
    next(err);
  }
};

exports.getSupplier = async (req, res, next) => {
  try {
    const isObjectId = req.params.id.match(/^[0-9a-fA-F]{24}$/);
    const filter = isObjectId ? { _id: req.params.id } : { code: req.params.id.toUpperCase() };

    const supplier = await Supplier.findOne(filter);

    if (!supplier) {
      return error(res, 'Supplier not found', 404);
    }

    success(res, supplier);
  } catch (err) {
    next(err);
  }
};

exports.createSupplier = async (req, res, next) => {
  try {
    const exists = await Supplier.findOne({ code: req.body.code.toUpperCase() });
    if (exists) {
      return error(res, 'Supplier with this code already exists', 409);
    }

    const supplier = await Supplier.create(req.body);
    success(res, supplier, 201);
  } catch (err) {
    next(err);
  }
};

exports.updateSupplier = async (req, res, next) => {
  try {
    const isObjectId = req.params.id.match(/^[0-9a-fA-F]{24}$/);
    const filter = isObjectId ? { _id: req.params.id } : { code: req.params.id.toUpperCase() };

    const supplier = await Supplier.findOneAndUpdate(filter, req.body, {
      new: true,
      runValidators: true
    });

    if (!supplier) {
      return error(res, 'Supplier not found', 404);
    }

    success(res, supplier);
  } catch (err) {
    next(err);
  }
};

exports.deleteSupplier = async (req, res, next) => {
  try {
    const isObjectId = req.params.id.match(/^[0-9a-fA-F]{24}$/);
    const filter = isObjectId ? { _id: req.params.id } : { code: req.params.id.toUpperCase() };

    const supplier = await Supplier.findOne(filter);
    if (!supplier) {
      return error(res, 'Supplier not found', 404);
    }

    supplier.is_active = false;
    await supplier.save();

    success(res, {}, 200, { message: 'Supplier soft deleted' });
  } catch (err) {
    next(err);
  }
};

exports.getSupplierProducts = async (req, res, next) => {
  try {
    const isObjectId = req.params.id.match(/^[0-9a-fA-F]{24}$/);
    const filter = isObjectId ? { _id: req.params.id } : { code: req.params.id.toUpperCase() };
    const supplier = await Supplier.findOne(filter);

    if (!supplier) {
      return error(res, 'Supplier not found', 404);
    }

    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const startIndex = (page - 1) * limit;

    const queryParams = { primary_supplier_id: supplier._id, is_active: true };

    const total = await Product.countDocuments(queryParams);
    const products = await Product.find(queryParams).skip(startIndex).limit(limit);

    paginated(res, products, page, limit, total);
  } catch (err) {
    next(err);
  }
};
