const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const dotenv = require('dotenv');

// Load env vars
dotenv.config();

// Route files
const authRoutes = require('./routes/auth.routes');
const productRoutes = require('./routes/product.routes');
const stockRoutes = require('./routes/stock.routes');
const supplierRoutes = require('./routes/supplier.routes');
const purchaseOrderRoutes = require('./routes/purchaseOrder.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const intelligenceRoutes = require('./routes/intelligence.routes');
const salesRoutes = require('./routes/sales.routes');
const analyticsRoutes = require('./routes/analytics.routes');

// Middleware
const { errorHandler, notFound } = require('./middleware/errorHandler');

const app = express();

// Body parser
app.use(express.json());

// Enable CORS
app.use(cors());

// Dev logging middleware
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Mount routers
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/stock', stockRoutes);
app.use('/api/v1/suppliers', supplierRoutes);
app.use('/api/v1/purchase-orders', purchaseOrderRoutes);
app.use('/api/v1/po', purchaseOrderRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/intelligence', intelligenceRoutes);
app.use('/api/v1/sales', salesRoutes);
app.use('/api/v1/analytics', analyticsRoutes);

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

module.exports = app;
