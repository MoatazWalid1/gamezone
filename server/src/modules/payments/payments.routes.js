const express = require('express');
const authenticate = require('../../middleware/authenticate');
const controller = require('./payments.controller');

const router = express.Router();
// The webhook is public and authenticated by Paymob HMAC, not a user JWT.
router.post('/webhook', controller.webhook);
router.post('/:orderId/session', authenticate, controller.createSession);

module.exports = router;
