require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const rateLimiter = require('./middleware/rateLimiter');
const paymentsRouter = require('./routes/payments');
const dimsNotificationsRouter = require('./routes/dims-notifications');
const { isConfigured: supabaseConfigured, checkSupabaseConnection } = require('./config/supabase');

const app = express();
// Render terminates TLS and forwards one trusted proxy hop.
// Trust only that hop so req.ip is accurate for express-rate-limit.
app.set('trust proxy', 1);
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
    if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: process.env.CORS_CREDENTIALS === 'true'
}));

// -----------------------------------------------------
// Rate limiting
// -----------------------------------------------------
app.use('/api', rateLimiter);

// -----------------------------------------------------
// Health and routes
// -----------------------------------------------------
app.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'MEI Drive Africa backend', time: new Date().toISOString() });
});

app.get('/health', (req, res) => {
  res.json({ status: 'healthy' });
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'MEI Drive Africa backend',
    supabaseConfigured,
    mpesaEnabled: process.env.ENABLE_MPESA === 'true' && process.env.ENABLE_STK_PUSH === 'true',
    minAmount: parseInt(process.env.MINIMUM_PAYMENT_AMOUNT, 10) || 49,
    maxAmount: parseInt(process.env.MAXIMUM_PAYMENT_AMOUNT, 10) || 500000,
    time: new Date().toISOString()
  });
});

// Performs a real, read-only request to the Supabase REST API.
// Never returns environment variable values or secret keys.
app.get('/api/supabase/health', async (req, res) => {
  const result = await checkSupabaseConnection();
  res.status(result.ok ? 200 : 503).json({
    service: 'supabase',
    status: result.ok ? 'connected' : 'unavailable',
    configured: result.configured,
    ...(result.status ? { httpStatus: result.status } : {}),
    ...(result.error ? { error: result.error } : {}),
    time: new Date().toISOString()
  });
});

app.use('/api/payments', paymentsRouter);
app.use('/api/internal/dims-compliance-notifications', dimsNotificationsRouter);

// -----------------------------------------------------
// 404 and error handlers
// -----------------------------------------------------
app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Not found' });
});

app.use((err, req, res, next) => {
  console.error('[Unhandled error]', err.message);
  res.status(500).json({ success: false, error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`MEI Drive Africa backend running on port ${PORT} (${process.env.NODE_ENV || 'development'})`);
  console.log(`Supabase configuration: ${supabaseConfigured ? 'present' : 'MISSING'}`);
  console.log(`Minimum Payment Amount: ${parseInt(process.env.MINIMUM_PAYMENT_AMOUNT, 10) || 49} KES`);
  console.log(`Maximum Payment Amount: ${parseInt(process.env.MAXIMUM_PAYMENT_AMOUNT, 10) || 500000} KES`);
  console.log(`CORS Origins: ${allowedOrigins.length > 0 ? allowedOrigins.join(', ') : 'All (no restriction)'}`);
});
