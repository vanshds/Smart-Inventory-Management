const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const connectDB = require('./config/db');
const logger = require('./utils/logger');
const { initScheduler, updateAllROP } = require('./services/rop.service');
const { generateAutoPOs } = require('./services/po.service');
const { updateAllSupplierScores } = require('./services/supplier.service');

const PORT = process.env.PORT || 5000;

// Create HTTP server
const server = http.createServer(app);

// Initialize Socket.io
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

// Make io accessible globally via app
app.set('io', io);

io.on('connection', (socket) => {
  logger.info(`Socket connected: ${socket.id}`);
  socket.on('disconnect', () => {
    logger.info(`Socket disconnected: ${socket.id}`);
  });
});

// Connect to MongoDB
connectDB().then(async () => {
  try {
    // Start Intelligence Engines
    initScheduler();
    console.log('--- INTELLIGENCE ENGINE: CALIBRATING ON STARTUP ---');
    await updateAllROP();
    await generateAutoPOs();
    await updateAllSupplierScores();
  } catch (err) {
    console.error('--- INTELLIGENCE ENGINE: STARTUP CALIBRATION FAILED ---', err.message);
  }
}).catch(err => {
  logger.error(`Database Connection Failed: ${err.message}`);
});

server.listen(PORT, () => {
  logger.info(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  logger.error(`Error: ${err.message}`);
  // Close server & exit process
  server.close(() => process.exit(1));
});
