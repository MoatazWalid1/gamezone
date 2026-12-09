const crypto = require('crypto');
const { z } = require('zod');
const {
  Prisma,
  PaymentMethod,
  PaymentStatus,
  OrderStatus,
  ShipmentStatus,
  FulfillmentType,
} = require('@prisma/client');
const prisma = require('../../lib/prisma');
const { AppError } = require('../../middleware/errorHandler');

// Keep this one shipping rule in sync with the frontend cart.
const FREE_SHIPPING_THRESHOLD_EGP = new Prisma.Decimal('2000');
const SHIPPING_FEE_EGP = new Prisma.Decimal('60');

const ORDER_INCLUDE = {
  items: true,
  address: true,
  payments: true,
  shipment: true,
};
const validMethods = Object.values(PaymentMethod);
const validStatuses = Object.values(OrderStatus);
const validShipmentStatuses = Object.values(ShipmentStatus);

const checkoutSchema = z.object({
  items: z.array(z.object({
    variantId: z.number().int().positive(),
    quantity: z.number().int().min(1),
  })).min(1).max(20).superRefine((items, ctx) => {
    const seen = new Set();
    items.forEach((item, index) => {
      if (seen.has(item.variantId)) {
        ctx.addIssue({ code: 'custom', path: [index, 'variantId'], message: 'Do not send the same variant more than once' });
      }
      seen.add(item.variantId);
    });
  }),
  addressId: z.number().int().positive(),
  paymentMethod: z.string().min(1),
});

const shipmentUpdateSchema = z.object({
  status: z.enum(validShipmentStatuses).optional(),
  trackingNumber: z.string().trim().max(200).nullable().optional(),
  carrier: z.string().trim().max(100).nullable().optional(),
}).refine((value) => Object.keys(value).length > 0, { message: 'Provide a shipment status, tracking number, or carrier' });

function parseId(value, label = 'id') {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new AppError(400, 'INVALID_ID', `${label} must be a positive integer`);
  }
  return id;
}

function validateCheckout(body) {
  const parsed = checkoutSchema.parse(body);
  // Keep the frontend's COD shorthand while persisting the schema's actual enum value.
  const method = parsed.paymentMethod === 'COD'
    ? PaymentMethod.CASH_ON_DELIVERY
    : parsed.paymentMethod;
  if (!validMethods.includes(method)) {
    throw new AppError(400, 'INVALID_PAYMENT_METHOD', 'Unsupported payment method');
  }
  return { ...parsed, method };
}

function paymentStatusOf(order) {
  // Current database schema stores status on Payment, not on Order.
  const statuses = (order.payments || []).map((payment) => payment.status);
  if (statuses.includes(PaymentStatus.PAID)) return PaymentStatus.PAID;
  if (statuses.includes(PaymentStatus.REFUNDED)) return PaymentStatus.REFUNDED;
  if (statuses.includes(PaymentStatus.FAILED)) return PaymentStatus.FAILED;
  return PaymentStatus.PENDING;
}

function serializeOrder(order) {
  const payment = order.payments?.[0] || null;
  const { payments, ...rest } = order;
  return {
    ...rest,
    subtotal: order.subtotalEgp,
    shippingFee: order.shippingEgp,
    total: order.totalEgp,
    paymentStatus: paymentStatusOf(order),
    payment,
  };
}

async function createOrder(user, body) {
  const input = validateCheckout(body);

  const order = await prisma.$transaction(async (tx) => {
    const address = await tx.address.findFirst({
      where: { id: input.addressId, userId: user.id },
    });
    if (!address) throw new AppError(404, 'ADDRESS_NOT_FOUND', 'Address not found');

    const variants = await tx.productVariant.findMany({
      where: {
        id: { in: input.items.map((item) => item.variantId) },
        isActive: true,
        product: { isActive: true },
      },
      include: { product: true, inventory: true },
    });
    if (variants.length !== input.items.length) {
      throw new AppError(400, 'INVALID_VARIANT', 'One or more variants do not exist or are inactive');
    }

    const byId = new Map(variants.map((variant) => [variant.id, variant]));
    for (const item of input.items) {
      const variant = byId.get(item.variantId);
      if (!variant) throw new AppError(400, 'INVALID_VARIANT', `Variant ${item.variantId} is unavailable`);
      if (variant.product.fulfillmentType === FulfillmentType.CODE && input.method === PaymentMethod.CASH_ON_DELIVERY) {
        throw new AppError(400, 'COD_NOT_ALLOWED_FOR_DIGITAL', 'Digital code items cannot be paid for with cash on delivery');
      }
      if (variant.product.fulfillmentType !== FulfillmentType.CODE && !variant.inventory) {
        throw new AppError(409, 'INSUFFICIENT_STOCK', `No inventory is configured for ${variant.product.name}`);
      }
    }

    // All prices are read from ProductVariant.priceEgp; client-supplied prices are ignored.
    let subtotal = new Prisma.Decimal('0');
    const itemRows = input.items.map((item) => {
      const variant = byId.get(item.variantId);
      const unitPrice = new Prisma.Decimal(variant.priceEgp.toString());
      const lineTotal = unitPrice.mul(item.quantity);
      subtotal = subtotal.plus(lineTotal);
      return { variant, quantity: item.quantity, unitPrice, lineTotal };
    });

    const shippingFee = subtotal.gt(FREE_SHIPPING_THRESHOLD_EGP)
      ? new Prisma.Decimal('0')
      : SHIPPING_FEE_EGP;
    const total = subtotal.plus(shippingFee);

    // Conditional stock updates prevent overselling. Any failure throws and rolls back all changes.
    for (const row of itemRows) {
      if (row.variant.product.fulfillmentType === FulfillmentType.CODE) continue;
      const changed = await tx.inventory.updateMany({
        where: { variantId: row.variant.id, quantity: { gte: row.quantity } },
        data: { quantity: { decrement: row.quantity } },
      });
      if (changed.count !== 1) {
        throw new AppError(409, 'INSUFFICIENT_STOCK', `Insufficient stock for ${row.variant.product.name}`);
      }
    }

    return tx.order.create({
      data: {
        orderNumber: `GZ-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
        userId: user.id,
        addressId: address.id,
        status: OrderStatus.PENDING,
        subtotalEgp: subtotal,
        shippingEgp: shippingFee,
        totalEgp: total,
        items: {
          create: itemRows.map((row) => ({
            variantId: row.variant.id,
            productName: row.variant.product.name,
            variantName: row.variant.name,
            unitPriceEgp: row.unitPrice,
            quantity: row.quantity,
            totalPriceEgp: row.lineTotal,
          })),
        },
        payments: {
          create: {
            method: input.method,
            status: PaymentStatus.PENDING,
            amountEgp: total,
          },
        },
      },
      include: ORDER_INCLUDE,
    });
  });

  return serializeOrder(order);
}

async function listOrders(user, query = {}) {
  const page = Math.max(1, Math.min(100000, Number.parseInt(query.page, 10) || 1));
  const limit = Math.max(1, Math.min(50, Number.parseInt(query.limit, 10) || 10));
  const where = user.role === 'ADMIN' || user.role === 'STAFF' ? {} : { userId: user.id };
  const [rows, total] = await prisma.$transaction([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: { items: true, payments: true, shipment: true },
    }),
    prisma.order.count({ where }),
  ]);
  return {
    items: rows.map(serializeOrder),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
}

async function getOrder(user, rawId) {
  const id = parseId(rawId);
  const privileged = user.role === 'ADMIN' || user.role === 'STAFF';
  const order = await prisma.order.findFirst({
    where: { id, ...(privileged ? {} : { userId: user.id }) },
    include: {
      ...ORDER_INCLUDE,
      items: { include: { digitalCodes: { select: { id: true, code: true, status: true } } } },
    },
  });
  if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');

  const result = serializeOrder(order);
  // Never return digital codes to staff/admin or before the owner's payment is confirmed.
  if (privileged || result.paymentStatus !== PaymentStatus.PAID) {
    result.items = result.items.map(({ digitalCodes, ...item }) => item);
  }
  return result;
}

// Must be called with the caller's transaction client; never opens its own transaction.
async function releaseOrderStock(tx, orderId) {
  const order = await tx.order.findUnique({
    where: { id: orderId },
    include: { items: { include: { variant: { include: { product: true } } } } },
  });
  if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
  for (const item of order.items) {
    if (!item.variant || item.variant.product.fulfillmentType === FulfillmentType.CODE) continue;
    await tx.inventory.updateMany({
      where: { variantId: item.variantId },
      data: { quantity: { increment: item.quantity } },
    });
  }
}

async function cancelOrder(user, rawId) {
  const id = parseId(rawId);
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({ where: { id, userId: user.id } });
    if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
    if (order.status !== OrderStatus.PENDING) {
      throw new AppError(400, 'ORDER_CANNOT_BE_CANCELLED', 'Only pending orders can be cancelled');
    }
    const changed = await tx.order.updateMany({
      where: { id, userId: user.id, status: OrderStatus.PENDING },
      data: { status: OrderStatus.CANCELLED },
    });
    if (changed.count !== 1) throw new AppError(409, 'ORDER_STATE_CHANGED', 'Order status changed; refresh and try again');
    await releaseOrderStock(tx, id);
    return tx.order.findUnique({ where: { id }, include: ORDER_INCLUDE });
  }).then(serializeOrder);
}

const transitions = {
  PENDING: [OrderStatus.PAID, OrderStatus.PROCESSING, OrderStatus.CANCELLED],
  PAID: [OrderStatus.PROCESSING, OrderStatus.CANCELLED, OrderStatus.REFUNDED],
  PROCESSING: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
  SHIPPED: [OrderStatus.DELIVERED],
  DELIVERED: [OrderStatus.REFUNDED],
  CANCELLED: [],
  REFUNDED: [],
};

async function ensureShipment(tx, orderId) {
  const order = await tx.order.findUnique({
    where: { id: orderId },
    include: { items: { include: { variant: { include: { product: true } } } } },
  });
  if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
  const hasPhysicalItems = order.items.some((item) =>
    item.variant && item.variant.product.fulfillmentType !== FulfillmentType.CODE
  );
  if (!hasPhysicalItems) return null;
  return tx.shipment.upsert({
    where: { orderId },
    create: { orderId, status: ShipmentStatus.PREPARING },
    update: {},
  });
}

async function updateOrderStatus(rawId, nextStatus) {
  const id = parseId(rawId);
  if (!validStatuses.includes(nextStatus)) throw new AppError(400, 'INVALID_ORDER_STATUS', 'Invalid order status');
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id }, include: { payments: true } });
    if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
    if (!(transitions[order.status] || []).includes(nextStatus)) {
      throw new AppError(400, 'INVALID_STATUS_TRANSITION', `Cannot change order status from ${order.status} to ${nextStatus}`);
    }

    await tx.order.update({ where: { id }, data: { status: nextStatus } });
    if ([OrderStatus.PAID, OrderStatus.PROCESSING].includes(nextStatus)) {
      await ensureShipment(tx, id);
    }
    if (nextStatus === OrderStatus.DELIVERED) {
      const codPayment = order.payments.find((payment) =>
        payment.method === PaymentMethod.CASH_ON_DELIVERY && payment.status === PaymentStatus.PENDING
      );
      if (codPayment) {
        await tx.payment.update({
          where: { id: codPayment.id },
          data: { status: PaymentStatus.PAID, paidAt: new Date() },
        });
      }
    }
    return tx.order.findUnique({ where: { id }, include: ORDER_INCLUDE });
  }).then(serializeOrder);
}

async function updateShipment(rawId, body) {
  const id = parseId(rawId);
  const input = shipmentUpdateSchema.parse(body);
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { id },
      include: { items: { include: { variant: { include: { product: true } } } } },
    });
    if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');
    const hasPhysicalItems = order.items.some((item) =>
      item.variant && item.variant.product.fulfillmentType !== FulfillmentType.CODE
    );
    if (!hasPhysicalItems) throw new AppError(400, 'SHIPMENT_NOT_REQUIRED', 'This order has no physical items');
    if (![OrderStatus.PAID, OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.DELIVERED].includes(order.status)) {
      throw new AppError(400, 'ORDER_NOT_CONFIRMED', 'Shipment can only be updated after the order is confirmed');
    }

    const data = {};
    if (input.status) data.status = input.status;
    if (input.trackingNumber !== undefined) data.trackingNumber = input.trackingNumber;
    if (input.carrier !== undefined) data.carrier = input.carrier;
    if (input.status === ShipmentStatus.SHIPPED) data.shippedAt = new Date();
    if (input.status === ShipmentStatus.DELIVERED) data.deliveredAt = new Date();
    return tx.shipment.upsert({
      where: { orderId: id },
      create: { orderId: id, ...data },
      update: data,
    });
  });
}

module.exports = {
  createOrder,
  listOrders,
  getOrder,
  cancelOrder,
  updateOrderStatus,
  updateShipment,
  releaseOrderStock,
  ensureShipment,
  FREE_SHIPPING_THRESHOLD_EGP,
  SHIPPING_FEE_EGP,
};
