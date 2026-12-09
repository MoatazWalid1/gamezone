const { DigitalCodeStatus, FulfillmentType } = require('@prisma/client');
const { AppError } = require('../../middleware/errorHandler');

// Must run inside the same Prisma transaction as the verified payment transition.
// PostgreSQL SKIP LOCKED ensures concurrent checkouts reserve different code rows.
async function allocateDigitalCodes(tx, orderId) {
  const order = await tx.order.findUnique({
    where: { id: Number(orderId) },
    include: { items: { include: { variant: { include: { product: true } } } } },
  });
  if (!order) throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found');

  const allocations = [];
  for (const item of order.items) {
    if (!item.variant || item.variant.product.fulfillmentType !== FulfillmentType.CODE) continue;
    if (!item.variantId) throw new AppError(409, 'DIGITAL_VARIANT_MISSING', 'Digital order item has no variant');
    const rows = await tx.$queryRaw`
      SELECT "id" FROM "DigitalCode"
      WHERE "variantId" = ${item.variantId} AND "status" = 'AVAILABLE'
      ORDER BY "id" ASC
      FOR UPDATE SKIP LOCKED
      LIMIT ${item.quantity}
    `;
    if (rows.length < item.quantity) {
      const error = new AppError(409, 'INSUFFICIENT_DIGITAL_CODES', 'Not enough available digital codes to fulfill this order');
      error.code = 'INSUFFICIENT_DIGITAL_CODES';
      throw error;
    }
    allocations.push({ itemId: item.id, ids: rows.map((row) => row.id) });
  }

  const soldAt = new Date();
  for (const allocation of allocations) {
    await tx.digitalCode.updateMany({
      where: { id: { in: allocation.ids }, status: DigitalCodeStatus.AVAILABLE },
      data: { status: DigitalCodeStatus.SOLD, orderItemId: allocation.itemId, soldAt },
    });
  }
  return { allocated: allocations.reduce((sum, item) => sum + item.ids.length, 0) };
}

module.exports = { allocateDigitalCodes };
