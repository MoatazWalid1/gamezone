const crypto = require('crypto');
const { Prisma, PaymentMethod, PaymentStatus, OrderStatus, FulfillmentType, DigitalCodeStatus } = require('@prisma/client');
const prisma = require('../../lib/prisma');
const { AppError } = require('../../middleware/errorHandler');
const { allocateDigitalCodes } = require('./digitalCodes.service');

const PAYMOB_BASE_URL = 'https://accept.paymob.com';
const HMAC_FIELDS = [
  'amount_cents', 'created_at', 'currency', 'error_occured', 'has_parent_transaction',
  'id', 'integration_id', 'is_3d_secure', 'is_auth', 'is_capture',
  'is_standalone_payment', 'is_voided', 'order.id', 'owner', 'pending',
  'source_data.pan', 'source_data.sub_type', 'source_data.type', 'success',
];

function getPath(obj, path) {
  return path.split('.').reduce((value, key) => value == null ? undefined : value[key], obj);
}
function verifyPaymobHmac(transaction, suppliedHmac, secret = process.env.PAYMOB_HMAC_SECRET) {
  if (!secret || !transaction || typeof suppliedHmac !== 'string') return false;
  const message = HMAC_FIELDS.map((field) => String(getPath(transaction, field) ?? '')).join('');
  const expected = crypto.createHmac('sha512', secret).update(message).digest();
  let actual;
  try { actual = Buffer.from(suppliedHmac, 'hex'); } catch { return false; }
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}
function amountToCents(amount) {
  return new Prisma.Decimal(amount.toString()).mul(100).toDecimalPlaces(0).toNumber();
}
function requiredEnv(name) {
  const value = process.env[name];
  if (!value) throw new AppError(503, 'PAYMENT_GATEWAY_NOT_CONFIGURED', `${name} is not configured`);
  return value;
}

// Called after the order and its pending Payment row have been committed.
// All monetary values and ownership are reloaded from the database, never accepted from the browser.
async function createGatewaySession({ orderId, userId }) {
  const order = await prisma.order.findFirst({
    where: { id: Number(orderId), userId },
    include: { user: true, items: true, payments: { orderBy: { createdAt: 'desc' }, take: 1 } },
  });
  if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
  const payment = order.payments[0];
  if (!payment) throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Payment record not found');
  if (payment.method === PaymentMethod.CASH_ON_DELIVERY) throw new AppError(400, 'COD_NO_GATEWAY', 'Cash on delivery does not use an online gateway');
  if (payment.status !== PaymentStatus.PENDING) throw new AppError(409, 'PAYMENT_NOT_PENDING', 'This payment is not pending');
  if (!['CARD', 'INSTAPAY', 'VODAFONE_CASH'].includes(payment.method)) throw new AppError(400, 'UNSUPPORTED_GATEWAY_METHOD', 'Unsupported online payment method');

  const secretKey = requiredEnv('PAYMOB_SECRET_KEY');
  const publicKey = requiredEnv('PAYMOB_PUBLIC_KEY');
  const integrationIds = requiredEnv('PAYMOB_INTEGRATION_IDS').split(',').map((v) => Number(v.trim())).filter(Number.isSafeInteger);
  if (!integrationIds.length || integrationIds.some((v) => v <= 0)) throw new AppError(503, 'PAYMOB_INTEGRATION_INVALID', 'PAYMOB_INTEGRATION_IDS must contain valid positive IDs');
  const notificationUrl = requiredEnv('PAYMOB_NOTIFICATION_URL');
  const redirectionUrl = process.env.PAYMOB_REDIRECTION_URL || undefined;

  const customerNames = String(order.user.fullName || 'GameZone Customer').trim().split(/\s+/);
  if (!order.user.phone) throw new AppError(400, 'BILLING_PHONE_REQUIRED', 'Add a phone number to your account before paying online');
  const payload = {
    amount: amountToCents(payment.amountEgp),
    currency: 'EGP',
    payment_methods: integrationIds,
    items: [
      ...order.items.map((item) => ({ name: item.productName.slice(0, 100), amount: amountToCents(item.unitPriceEgp) * item.quantity, description: item.variantName.slice(0, 200), quantity: item.quantity })),
      ...(new Prisma.Decimal(order.shippingEgp.toString()).gt(0) ? [{ name: 'Shipping', amount: amountToCents(order.shippingEgp), description: 'Delivery fee', quantity: 1 }] : []),
    ],
    billing_data: {
      apartment: 'NA', first_name: customerNames[0] || 'Customer', last_name: customerNames.slice(1).join(' ') || customerNames[0] || 'Customer', street: order.shippingStreet || 'NA',
      building: 'NA', phone_number: order.user.phone, city: order.shippingCity || 'Cairo', country: 'EG',
      email: order.user.email, floor: 'NA', state: order.shippingGovernorate || 'Cairo', postal_code: order.shippingPostalCode || 'NA',
    },
    special_reference: `GameZone-${order.id}-${payment.id}`,
    expiration: 3600,
    notification_url: notificationUrl,
    ...(redirectionUrl ? { redirection_url: redirectionUrl } : {}),
  };

  const response = await fetch(`${PAYMOB_BASE_URL}/v1/intention/`, {
    method: 'POST', headers: { Authorization: `Token ${secretKey}`, 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.client_secret) throw new AppError(502, 'PAYMOB_SESSION_FAILED', 'Could not create a Paymob checkout session');
  await prisma.payment.updateMany({ where: { id: payment.id, status: PaymentStatus.PENDING }, data: { transactionRef: `intention:${data.id}` } });
  const redirectUrl = `${PAYMOB_BASE_URL}/unifiedcheckout/?publicKey=${encodeURIComponent(publicKey)}&clientSecret=${encodeURIComponent(data.client_secret)}`;
  return { payment: { id: payment.id, status: payment.status, redirectUrl } };
}

async function processPaymobWebhook(payload) {
  const txData = payload?.obj;
  const transactionId = txData?.id;
  const reference = txData?.order?.merchant_order_id;
  const match = typeof reference === 'string' && reference.match(/^GameZone-(\d+)-(\d+)$/);
  if (!txData || !transactionId || !match) throw new AppError(400, 'INVALID_WEBHOOK_PAYLOAD', 'Webhook payload is missing required transaction references');
  const [, orderIdRaw, paymentIdRaw] = match;
  const orderId = Number(orderIdRaw);
  const paymentId = Number(paymentIdRaw);

  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findFirst({
      where: { id: paymentId, orderId },
      include: { order: { include: { items: { include: { variant: { include: { product: true } } } } } } },
    });
    if (!payment) throw new AppError(404, 'PAYMENT_NOT_FOUND', 'Payment record not found');
    if (payment.transactionRef === String(transactionId) && payment.status !== PaymentStatus.PENDING) return { received: true, duplicate: true };
    if (payment.status !== PaymentStatus.PENDING) return { received: true, duplicate: true };

    const expectedCents = amountToCents(payment.amountEgp);
    if (Number(txData.amount_cents) !== expectedCents || txData.currency !== 'EGP') throw new AppError(400, 'PAYMENT_AMOUNT_MISMATCH', 'Gateway amount or currency does not match the order');

    if (txData.success === true && txData.pending === false && txData.error_occured !== true) {
      const changed = await tx.payment.updateMany({ where: { id: payment.id, status: PaymentStatus.PENDING }, data: { status: PaymentStatus.PAID, paidAt: new Date(), transactionRef: String(transactionId) } });
      if (changed.count !== 1) return { received: true, duplicate: true };
      await tx.order.update({ where: { id: orderId }, data: { paymentStatus: PaymentStatus.PAID, status: OrderStatus.PAID } });
      // If digital stock is insufficient, payment remains paid; the team must manually resolve fulfillment.
      const hasDigitalItems = payment.order.items.some((item) => item.variant?.product.fulfillmentType === FulfillmentType.CODE);
      if (hasDigitalItems) {
        try { await allocateDigitalCodes(tx, orderId); }
        catch (error) {
          if (error.code !== 'INSUFFICIENT_DIGITAL_CODES') throw error;
          // Do not expose codes or roll back the verified payment. No manual-review enum exists in this schema.
        }
      }
      return { received: true, paid: true };
    }

    if (txData.success === false && txData.pending === false) {
      const changed = await tx.payment.updateMany({ where: { id: payment.id, status: PaymentStatus.PENDING }, data: { status: PaymentStatus.FAILED, transactionRef: String(transactionId) } });
      if (changed.count === 1) await tx.order.updateMany({ where: { id: orderId, paymentStatus: PaymentStatus.PENDING }, data: { paymentStatus: PaymentStatus.FAILED } });
      return { received: true, failed: true };
    }
    return { received: true, pending: true };
  });
}

// Person 5 should call this from a scheduled worker. Safe to run repeatedly.
async function expireUnpaidOrders({ timeoutMinutes = Number(process.env.UNPAID_ORDER_TIMEOUT_MINUTES || 30) } = {}) {
  if (!Number.isInteger(timeoutMinutes) || timeoutMinutes < 1) throw new Error('timeoutMinutes must be a positive integer');
  const cutoff = new Date(Date.now() - timeoutMinutes * 60_000);
  const candidates = await prisma.order.findMany({ where: { status: OrderStatus.PENDING, paymentStatus: PaymentStatus.PENDING, createdAt: { lt: cutoff }, payments: { some: { status: PaymentStatus.PENDING, method: { not: PaymentMethod.CASH_ON_DELIVERY } } } }, select: { id: true } });
  const { releaseOrderStock } = require('../orders/orders.service');
  let expired = 0;
  for (const { id } of candidates) {
    const didExpire = await prisma.$transaction(async (tx) => {
      const changed = await tx.order.updateMany({ where: { id, status: OrderStatus.PENDING, paymentStatus: PaymentStatus.PENDING }, data: { status: OrderStatus.CANCELLED, paymentStatus: PaymentStatus.FAILED } });
      if (changed.count !== 1) return false;
      await tx.payment.updateMany({ where: { orderId: id, status: PaymentStatus.PENDING }, data: { status: PaymentStatus.FAILED } });
      await releaseOrderStock(tx, id);
      return true;
    });
    if (didExpire) expired += 1;
  }
  return { expired };
}

module.exports = { createGatewaySession, processPaymobWebhook, verifyPaymobHmac, expireUnpaidOrders, HMAC_FIELDS };
