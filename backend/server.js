const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const { createRateLimiter } = require('./middleware/rateLimit');

const REQUIRED_ENV_VARS = ['MONGO_URI', 'JWT_SECRET'];
const missingEnv = REQUIRED_ENV_VARS.filter((name) => !process.env[name]);
if (missingEnv.length > 0) {
  console.error(`Missing required environment variables: ${missingEnv.join(', ')}`);
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 5000;

let dbConnectPromise = null;

async function connectToDatabase() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!dbConnectPromise) {
    dbConnectPromise = mongoose
      .connect(process.env.MONGO_URI)
      .then((conn) => {
        console.log('MongoDB connected successfully');
        return conn;
      })
      .catch((err) => {
        dbConnectPromise = null;
        throw err;
      });
  }

  return dbConnectPromise;
}

async function ensureDbConnected(req, res, next) {
  try {
    await connectToDatabase();
    return next();
  } catch (err) {
    console.error('MongoDB connection error:', err.message);
    return res.status(503).json({ message: 'Database connection unavailable' });
  }
}

app.disable('x-powered-by');
app.set('trust proxy', 1);

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-XSS-Protection', '0');
  next();
});

// CORS configuration (restrict when ALLOWED_ORIGINS is configured)
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean)
  : null;

app.use(
  cors({
    origin: allowedOrigins
      ? (origin, callback) => {
          if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
          }
          return callback(new Error('Origin not allowed by CORS'));
        }
      : true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '100kb' }));

// Rate limiters
const apiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 120,
  message: 'Too many API requests, please slow down.',
});

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  message: 'Too many authentication attempts, please try again in 15 minutes.',
});

app.use('/api', apiLimiter);

// Health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    await connectToDatabase();
  } catch (err) {
    console.error('Health check DB error:', err.message);
  }

  const dbReady = mongoose.connection.readyState === 1;
  return res.status(dbReady ? 200 : 503).json({
    status: dbReady ? 'ok' : 'degraded',
    db: dbReady ? 'connected' : 'disconnected',
    uptime: Math.round(process.uptime()),
  });
});

app.use('/api/auth', authLimiter, ensureDbConnected, require('./routes/auth.routes'));
app.use('/api/crops', ensureDbConnected, require('./routes/crops.routes'));
app.use('/api/bids', ensureDbConnected, require('./routes/bids.routes'));
app.use('/api/ai', ensureDbConnected, require('./routes/ai.routes'));

// 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

// Centralized error handler (handles Multer, CORS, JSON syntax, and unexpected errors)
app.use((err, req, res, _next) => {
  if (err.name === 'MulterError') {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded image exceeds the 5 MB limit'
        : err.message;
    return res.status(400).json({ message });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON request body' });
  }

  if (err.message === 'Origin not allowed by CORS') {
    return res.status(403).json({ message: err.message });
  }

  if (err.statusCode) {
    return res.status(err.statusCode).json({ message: err.message });
  }

  console.error('Unhandled error:', err);
  return res.status(500).json({ message: 'Internal server error' });
});

let server;

async function startServer() {
  try {
    await connectToDatabase();
    server = app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (err) {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`Received ${signal}, shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await mongoose.connection.close();
      process.exit(0);
    });
  } else {
    await mongoose.connection.close();
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

if (require.main === module) {
  startServer();
}

module.exports = app;
