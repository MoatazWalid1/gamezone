const service = require('./payments.service');
const { AppError } = require('../../middleware/errorHandler');

async function createSession(req, res, next) {
  try {
    const result = await service.createGatewaySession({ orderId: req.params.orderId, userId: req.user.id });
    res.status(201).json({ data: result });
  } catch (error) { next(error); }
}

async function webhook(req, res, next) {
  try {
    let payload;
    if (Buffer.isBuffer(req.body)) payload = JSON.parse(req.body.toString('utf8'));
    else payload = req.body;
    const txData = payload?.obj;
    const signature = req.query.hmac || payload?.hmac;
    if (!service.verifyPaymobHmac(txData, signature)) {
      throw new AppError(401, 'INVALID_WEBHOOK_SIGNATURE', 'Invalid Paymob webhook signature');
    }
    const result = await service.processPaymobWebhook(payload);
    res.status(200).json({ received: true, duplicate: Boolean(result.duplicate) });
  } catch (error) { next(error); }
}

module.exports = { createSession, webhook };
