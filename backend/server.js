require('dotenv').config();
require('express-async-errors');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const http = require('http');
const { Server } = require('socket.io');

const productsRouter = require('./routes/products');
const analyticsRouter = require('./routes/analytics');
const abTestingRouter = require('./routes/ab-testing');

const app = express();
const server = http.createServer(app);

// WebSocket Server
const io = new Server(server, {
  cors: {
    origin: "*", // In production, restrict this to your frontend URL
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Attach io to requests for use in routes
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Routes
app.use('/api/products', productsRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/ab-tests', abTestingRouter);

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'price-optimization-backend' });
});

// WebSocket connection handling
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  // Send initial connection acknowledgment
  socket.emit('connected', {
    message: 'Connected to Price Optimization Engine',
    timestamp: new Date().toISOString()
  });

  // Handle subscription to product updates
  socket.on('subscribe:product', (productId) => {
    socket.join(`product:${productId}`);
    console.log(`Socket ${socket.id} subscribed to product ${productId}`);
    socket.emit('subscribed', { productId, status: 'success' });
  });

  // Handle subscription to analytics updates
  socket.on('subscribe:analytics', () => {
    socket.join('analytics');
    console.log(`Socket ${socket.id} subscribed to analytics`);
    socket.emit('subscribed', { channel: 'analytics', status: 'success' });
  });

  // Handle subscription to competitor price updates
  socket.on('subscribe:competitors', () => {
    socket.join('competitors');
    console.log(`Socket ${socket.id} subscribed to competitors`);
    socket.emit('subscribed', { channel: 'competitors', status: 'success' });
  });

  // Handle price update events from clients
  socket.on('price:update', (data) => {
    // Broadcast to all subscribers of this product
    io.to(`product:${data.productId}`).emit('price:updated', {
      productId: data.productId,
      oldPrice: data.oldPrice,
      newPrice: data.newPrice,
      timestamp: new Date().toISOString()
    });
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// Periodic broadcast of simulated real-time data
setInterval(async () => {
  // Simulate competitor price changes
  const mockCompetitorUpdate = {
    competitor: ['Amazon', 'Walmart', 'Best Buy'][Math.floor(Math.random() * 3)],
    productId: `PROD-${Math.floor(Math.random() * 1000)}`,
    oldPrice: 99.99,
    newPrice: 89.99 + Math.random() * 20,
    timestamp: new Date().toISOString()
  };

  io.to('competitors').emit('competitor:price_changed', mockCompetitorUpdate);

  // Simulate analytics updates (every 30 seconds)
  if (Date.now() % 30000 < 11000) {
    const analyticsUpdate = {
      timestamp: new Date().toISOString(),
      metrics: {
        totalRevenue: { value: `$${(42000 + Math.random() * 5000).toFixed(2)}`, change: (Math.random() * 10 - 2).toFixed(1) },
        activeOptimizations: Math.floor(Math.random() * 20) + 50
      }
    };

    io.to('analytics').emit('analytics:updated', analyticsUpdate);
  }
}, 10000); // Every 10 seconds

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: {
      message: err.message || 'Internal Server Error',
      status: err.status || 500
    }
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`WebSocket server ready for connections`);
});

// Export io for use in other modules
module.exports = { io };
