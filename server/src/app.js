const express = require('express');
const cors = require('cors');
const { env } = require('./config/env');
const { SLOTS } = require('./constants/slots');
const { createAuthRoutes } = require('./routes/authRoutes');
const { createReadingRoutes } = require('./routes/readingRoutes');
const { createReportRoutes } = require('./routes/reportRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

function createApp(pool) {
  const app = express();

  const allowedOrigins = env.clientUrl
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin) || env.nodeEnv === 'development') {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );

  app.use(express.json());

  app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'ok', service: 'sweety-api' });
  });

  app.get('/api/slots', (req, res) => {
    res.status(200).json({ slots: SLOTS });
  });

  app.use('/api/auth', createAuthRoutes(pool));
  app.use('/api/readings', createReadingRoutes(pool));
  app.use('/api/reports', createReportRoutes(pool));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
