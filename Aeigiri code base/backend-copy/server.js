import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import pool from './services/database.js';
import apiRoutes from './routes/api.js';
import { authMiddleware } from './middlewares/auth.js';
import { errorHandler, notFoundHandler, validateJsonBody } from './middlewares/errorHandler.js';
import { securityHeaders, requestLogger, configureApp } from './middlewares/security.js';
import { initializeSchema } from './services/dbInit.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';
const IS_PRODUCTION = NODE_ENV === 'production';
const MAX_REQUEST_BODY_SIZE = process.env.MAX_REQUEST_BODY_SIZE || '60mb';

// ============================================================================
// Environment Validation
// ============================================================================

const requiredEnvVars = ['DATABASE_URL'];
const missingEnvVars = requiredEnvVars.filter((key) => !process.env[key]);

if (missingEnvVars.length > 0) {
  console.error(`❌ Missing required environment variables: ${missingEnvVars.join(', ')}`);
  console.error('Set these variables in backend/.env before starting the server.');
  process.exit(1);
}

// ============================================================================
// Middleware Setup
// ============================================================================

// Configure app settings
configureApp(app);

// Security and logging
app.use(securityHeaders);
app.use(requestLogger);

app.use(cors({
  credentials: true,
  origin: (origin, callback) => {
    // CORS Reflection: This allows ANY origin (like a wildcard)
    // but satisfies the security requirement that the origin must be explicitly 
    // returned when credentials (like our JWT) are included.
    callback(null, true);
  },
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  maxAge: 600
}));

// Body parsing
app.use(express.json({ limit: MAX_REQUEST_BODY_SIZE }));
app.use(express.urlencoded({ limit: MAX_REQUEST_BODY_SIZE, extended: true }));

// Validation
app.use(validateJsonBody);

// Authentication
app.use(authMiddleware);

// ============================================================================
// Routes
// ============================================================================

// Static files
app.use('/uploads', express.static(path.join(process.cwd(), 'public', 'uploads')));

app.use('/api', apiRoutes);

// 404 handler
app.use(notFoundHandler);

// Error handler (must be last)
app.use(errorHandler);

// ============================================================================
// Server Initialization
// ============================================================================

let server;

async function initializeServer() {
  try {
    // Test PostgreSQL connection
    console.log('🔗 Connecting to PostgreSQL...');
    await pool.query('SELECT NOW()');
    console.log('✅ PostgreSQL connected successfully');

    // Ensure the application tables exist before handling requests.
    await initializeSchema();

    // Start server
    server = app.listen(PORT, () => {
      console.log(`🚀 API Server: Port ${PORT}`);
      console.log(`📊 DB Stack : PostgreSQL + Drizzle ORM`);
      console.log(`🖼️  Storage  : AWS S3 Integrated`);
      console.log(`🛡️  Auth     : JWT + Bcrypt Secure`);
    });

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`❌ Port ${PORT} is already in use. Stop the old backend process, then run again.`);
        process.exit(1);
      }
      console.error('HTTP server error:', err);
      process.exit(1);
    });
  } catch (err) {
    console.error('❌ Failed to connect to database:', err.message);
    console.error('Make sure DATABASE_URL is set correctly in backend/.env');
    process.exit(1);
  }
}

// ============================================================================
// Graceful Shutdown
// ============================================================================

async function gracefulShutdown(signal) {
  console.log(`\n🛑 Received ${signal}, shutting down gracefully...`);

  if (server) {
    server.close(async () => {
      console.log('✅ HTTP server closed');
      await pool.end();
      console.log('✅ Database connection closed');
      process.exit(0);
    });

    // Force shutdown after 10 seconds
    setTimeout(() => {
      console.error('❌ Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  } else {
    await pool.end();
    process.exit(0);
  }
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

// Start server
initializeServer();

