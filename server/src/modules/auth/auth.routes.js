const express = require('express');
const { rateLimit } = require('express-rate-limit');
const authController = require('./auth.controller');
const authenticate = require('../../middleware/authenticate');

const router = express.Router();

// Max 10 attempts per IP every 15 minutes on login and register (slows down password guessing).
// Skipped under Jest (NODE_ENV=test) so automated tests can log in many times.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8', // tells the client how long to wait (RateLimit headers)
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  handler: (req, res) => {
    res.status(429).json({
      error: { code: 'TOO_MANY_REQUESTS', message: 'Too many attempts, please try again later' },
    });
  },
});

router.post('/register', authLimiter, authController.register);
router.post('/login', authLimiter, authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);
router.get('/me', authenticate, authController.me);

module.exports = router;
