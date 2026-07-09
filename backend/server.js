require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const rateLimiter = require('./middleware/rateLimiter');
const paymentsRouter = require('./routes/payments');

const app = express();
const PORT = process.env.PORT || 3000;

// -----------------------------------------------------
// Security & parsing middleware
// -----------------------------------------------------
app.use(helmet());
app.use(morgan(process.env.LOG_LEVEL === 'debug' ? 'dev' : 'combined'));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// -----------------------------------------------------
// CORS - restrict to configured origins
// -----------------------------------------------------
const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(cors({
  origin: function (origin, callback) {
    // allow server-to-server / same-origin requests with no Origin header
    // (this also covers Safaricom's callback requests)
    if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: process.env.CORS_CREDENTIALS === 'true'
}));

// -----------------------------------------------------
// Rate limiting (applies to all /api routes)
// -----------------------------------------------------
app.use('/api', rateLimiter);

// -----------------------------------------------------
// Routes
// -----------------------------------------------------
app.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'MEI Drive Africa backend', time: new Date().toISOString() });
});

app.get('/health', (req, res) => {
  res.json({ status: 'healthy' });
});

// supabase.js's testMpesaConnection() calls this exact path on load
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'MEI Drive Africa backend',
    mpesaEnabled: process.env.ENABLE_MPESA === 'true' && process.env.ENABLE_STK_PUSH === 'true',
    minAmount: parseInt(process.env.MINIMUM_PAYMENT_AMOUNT) || 49,
    maxAmount: parseInt(process.env.MAXIMUM_PAYMENT_AMOUNT) || 500000,
    time: new Date().toISOString()
  });
});

app.use('/api/payments', paymentsRouter);

// -----------------------------------------------------
// 404 handler
// -----------------------------------------------------
app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Not found' });
});

// -----------------------------------------------------
// Global error handler
// -----------------------------------------------------
app.use((err, req, res, next) => {
  console.error('[Unhandled error]', err);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`MEI Drive Africa backend running on port ${PORT} (${process.env.NODE_ENV || 'development'})`);
  console.log(`💰 Minimum Payment Amount: ${parseInt(process.env.MINIMUM_PAYMENT_AMOUNT) || 49} KES`);
  console.log(`💰 Maximum Payment Amount: ${parseInt(process.env.MAXIMUM_PAYMENT_AMOUNT) || 500000} KES`);
  console.log(`🔗 CORS Origins: ${allowedOrigins.length > 0 ? allowedOrigins.join(', ') : 'All (no restriction)'}`);
});
