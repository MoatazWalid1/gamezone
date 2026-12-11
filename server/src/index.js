require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const { errorHandler, notFound } = require('./middleware/errorHandler');

const catalogRoutes = require('./modules/catalog/catalog.routes');
const uploadsRoutes = require('./modules/uploads/uploads.routes');
const authRoutes = require('./modules/auth/auth.routes');
const { usersRouter, addressesRouter } = require('./modules/users/users.routes');
const ordersRoutes = require('./modules/orders/orders.routes');
const paymentsRoutes = require('./modules/payments/payments.routes');

const app = express();
const PORT = process.env.PORT || 5000;

// Railway sits behind one proxy: trust it so req.ip is the real client IP (needed by the rate limiter).
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

app.use(helmet());
// CLIENT_URL can hold several addresses separated by commas
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(cors({ origin: allowedOrigins, credentials: true }));
// Preserve raw callback bytes for Paymob HMAC verification before the JSON parser.
app.use('/api/v1/payments/webhook', express.raw({ type: 'application/json' }));
app.use(express.json());
app.use(cookieParser());
app.use(morgan('dev'));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'gamezone-api' });
});

app.use('/api/v1', catalogRoutes);
app.use('/api/v1/uploads', uploadsRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', usersRouter);
app.use('/api/v1/addresses', addressesRouter);
app.use('/api/v1/orders', ordersRoutes);
app.use('/api/v1/payments', paymentsRoutes);

// 404 for unmatched routes, then the central error handler (keep these last)
app.use(notFound);
app.use(errorHandler);

if (require.main === module) {
  app.listen(PORT, () => console.log(`API running on port ${PORT}`));
}

module.exports = app;