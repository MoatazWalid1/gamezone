// Unit tests for the Person 4 Steps 1-3 Orders service.
// These tests mock Prisma so they do not modify the shared Neon database.
jest.mock('../src/lib/prisma', () => ({
  $transaction: jest.fn(),
  address: { findFirst: jest.fn() },
  productVariant: { findMany: jest.fn() },
  inventory: { updateMany: jest.fn() },
  order: {
    create: jest.fn(), findMany: jest.fn(), count: jest.fn(), findFirst: jest.fn(),
    findUnique: jest.fn(), update: jest.fn(), updateMany: jest.fn(),
  },
  payment: { update: jest.fn() },
  shipment: { upsert: jest.fn() },
}));

const prisma = require('../src/lib/prisma');
const { Prisma, PaymentMethod, PaymentStatus, OrderStatus, ShipmentStatus, FulfillmentType } = require('@prisma/client');
const service = require('../src/modules/orders/orders.service');

const customer = { id: 41, role: 'CUSTOMER' };
const admin = { id: 1, role: 'ADMIN' };
const address = { id: 8, userId: customer.id, street: 'Test Street', city: 'Cairo' };
const physicalVariant = {
  id: 12,
  name: 'Black',
  priceEgp: new Prisma.Decimal('500'),
  isActive: true,
  product: { id: 3, name: 'Test Controller', isActive: true, fulfillmentType: FulfillmentType.STOCK },
  inventory: { quantity: 10 },
};

function makeOrder(overrides = {}) {
  return {
    id: 100,
    orderNumber: 'GZ-TEST-100',
    userId: customer.id,
    addressId: address.id,
    status: OrderStatus.PENDING,
    subtotalEgp: new Prisma.Decimal('1000'),
    shippingEgp: new Prisma.Decimal('60'),
    totalEgp: new Prisma.Decimal('1060'),
    items: [],
    address,
    payments: [{ id: 501, method: PaymentMethod.CASH_ON_DELIVERY, status: PaymentStatus.PENDING }],
    shipment: null,
    ...overrides,
  };
}

function useTransaction() {
  prisma.$transaction.mockImplementation((arg) =>
    typeof arg === 'function' ? arg(prisma) : Promise.all(arg)
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  useTransaction();
});

describe('Orders service — checkout', () => {
  test('creates an order using database prices and maps COD to CASH_ON_DELIVERY', async () => {
    prisma.address.findFirst.mockResolvedValue(address);
    prisma.productVariant.findMany.mockResolvedValue([physicalVariant]);
    prisma.inventory.updateMany.mockResolvedValue({ count: 1 });
    const created = makeOrder();
    prisma.order.create.mockResolvedValue(created);

    const result = await service.createOrder(customer, {
      addressId: address.id,
      paymentMethod: 'COD',
      items: [{ variantId: physicalVariant.id, quantity: 2, price: 1 }],
    });

    expect(prisma.inventory.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { variantId: physicalVariant.id, quantity: { gte: 2 } },
      data: { quantity: { decrement: 2 } },
    }));
    const createArgs = prisma.order.create.mock.calls[0][0];
    expect(createArgs.data.payments.create.method).toBe(PaymentMethod.CASH_ON_DELIVERY);
    expect(createArgs.data.items.create[0].unitPriceEgp.toString()).toBe('500');
    expect(createArgs.data.items.create[0].totalPriceEgp.toString()).toBe('1000');
    expect(result.paymentStatus).toBe(PaymentStatus.PENDING);
  });

  test('charges 60 EGP shipping when subtotal is 2,000 EGP or less', async () => {
    prisma.address.findFirst.mockResolvedValue(address);
    prisma.productVariant.findMany.mockResolvedValue([{ ...physicalVariant, priceEgp: new Prisma.Decimal('1000') }]);
    prisma.inventory.updateMany.mockResolvedValue({ count: 1 });
    prisma.order.create.mockImplementation(async ({ data }) => makeOrder({
      subtotalEgp: data.subtotalEgp, shippingEgp: data.shippingEgp, totalEgp: data.totalEgp,
    }));

    await service.createOrder(customer, {
      addressId: address.id, paymentMethod: 'CARD', items: [{ variantId: 12, quantity: 2 }],
    });

    const data = prisma.order.create.mock.calls[0][0].data;
    expect(data.subtotalEgp.toString()).toBe('2000');
    expect(data.shippingEgp.toString()).toBe('60');
    expect(data.totalEgp.toString()).toBe('2060');
  });

  test('makes shipping free when subtotal is greater than 2,000 EGP', async () => {
    prisma.address.findFirst.mockResolvedValue(address);
    prisma.productVariant.findMany.mockResolvedValue([physicalVariant]);
    prisma.inventory.updateMany.mockResolvedValue({ count: 1 });
    prisma.order.create.mockResolvedValue(makeOrder());

    await service.createOrder(customer, {
      addressId: address.id, paymentMethod: 'CARD', items: [{ variantId: 12, quantity: 5 }],
    });

    const data = prisma.order.create.mock.calls[0][0].data;
    expect(data.subtotalEgp.toString()).toBe('2500');
    expect(data.shippingEgp.toString()).toBe('0');
    expect(data.totalEgp.toString()).toBe('2500');
  });

  test('rejects invalid checkout input and duplicate variants before database writes', async () => {
    await expect(service.createOrder(customer, {
      addressId: -1, paymentMethod: 'COD', items: [{ variantId: 12, quantity: 0 }],
    })).rejects.toBeDefined();
    await expect(service.createOrder(customer, {
      addressId: 8, paymentMethod: 'COD',
      items: [{ variantId: 12, quantity: 1 }, { variantId: 12, quantity: 1 }],
    })).rejects.toBeDefined();
    expect(prisma.order.create).not.toHaveBeenCalled();
  });

  test('rejects an address that does not belong to the customer', async () => {
    prisma.address.findFirst.mockResolvedValue(null);
    await expect(service.createOrder(customer, {
      addressId: 8, paymentMethod: 'COD', items: [{ variantId: 12, quantity: 1 }],
    })).rejects.toThrow('Address not found');
    expect(prisma.productVariant.findMany).not.toHaveBeenCalled();
  });

  test('rejects unavailable variants and insufficient stock', async () => {
    prisma.address.findFirst.mockResolvedValue(address);
    prisma.productVariant.findMany.mockResolvedValue([]);
    await expect(service.createOrder(customer, {
      addressId: 8, paymentMethod: 'CARD', items: [{ variantId: 999, quantity: 1 }],
    })).rejects.toThrow('One or more variants do not exist or are inactive');

    prisma.productVariant.findMany.mockResolvedValue([physicalVariant]);
    prisma.inventory.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.createOrder(customer, {
      addressId: 8, paymentMethod: 'CARD', items: [{ variantId: 12, quantity: 99 }],
    })).rejects.toThrow('Insufficient stock');
    expect(prisma.order.create).not.toHaveBeenCalled();
  });

  test('does not allow COD for digital-code products', async () => {
    prisma.address.findFirst.mockResolvedValue(address);
    prisma.productVariant.findMany.mockResolvedValue([{
      ...physicalVariant,
      product: { ...physicalVariant.product, fulfillmentType: FulfillmentType.CODE },
    }]);

    await expect(service.createOrder(customer, {
      addressId: 8, paymentMethod: 'COD', items: [{ variantId: 12, quantity: 1 }],
    })).rejects.toThrow('Digital code items cannot be paid for with cash on delivery');
    expect(prisma.order.create).not.toHaveBeenCalled();
  });
});

describe('Orders service — access and lifecycle', () => {
  test('lists only the customer’s orders and applies pagination', async () => {
    prisma.order.findMany.mockResolvedValue([makeOrder()]);
    prisma.order.count.mockResolvedValue(1);

    const result = await service.listOrders(customer, { page: '2', limit: '5' });

    expect(prisma.order.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId: customer.id }, skip: 5, take: 5,
    }));
    expect(result.pagination).toEqual({ page: 2, limit: 5, total: 1, pages: 1 });
  });

  test('allows admins to list all orders', async () => {
    prisma.order.findMany.mockResolvedValue([]);
    prisma.order.count.mockResolvedValue(0);
    await service.listOrders(admin);
    expect(prisma.order.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: {} }));
  });

  test('does not expose another customer’s order', async () => {
    prisma.order.findFirst.mockResolvedValue(null);
    await expect(service.getOrder(customer, '100')).rejects.toThrow('Order not found');
    expect(prisma.order.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 100, userId: customer.id },
    }));
  });

  test('rejects malformed order IDs', async () => {
    await expect(service.getOrder(customer, 'abc')).rejects.toBeDefined();
    expect(prisma.order.findFirst).not.toHaveBeenCalled();
  });

  test('cancels a pending order and restores physical inventory', async () => {
    prisma.order.findFirst.mockResolvedValue({ id: 100, userId: customer.id, status: OrderStatus.PENDING });
    prisma.order.updateMany.mockResolvedValue({ count: 1 });
    prisma.order.findUnique
      .mockResolvedValueOnce({ items: [{ variantId: 12, quantity: 2, variant: { product: { fulfillmentType: FulfillmentType.STOCK } } }] })
      .mockResolvedValueOnce(makeOrder({ status: OrderStatus.CANCELLED }));
    prisma.inventory.updateMany.mockResolvedValue({ count: 1 });

    const result = await service.cancelOrder(customer, '100');

    expect(prisma.inventory.updateMany).toHaveBeenCalledWith({
      where: { variantId: 12 }, data: { quantity: { increment: 2 } },
    });
    expect(result.status).toBe(OrderStatus.CANCELLED);
  });

  test('rejects cancellation after an order is no longer pending', async () => {
    prisma.order.findFirst.mockResolvedValue({ id: 100, userId: customer.id, status: OrderStatus.SHIPPED });
    await expect(service.cancelOrder(customer, '100')).rejects.toThrow('Only pending orders can be cancelled');
    expect(prisma.order.updateMany).not.toHaveBeenCalled();
  });

  test('rejects invalid order status transitions', async () => {
    prisma.order.findUnique.mockResolvedValue({ id: 100, status: OrderStatus.PENDING, payments: [] });
    await expect(service.updateOrderStatus('100', OrderStatus.DELIVERED))
      .rejects.toThrow('Cannot change order status from PENDING to DELIVERED');
    expect(prisma.order.update).not.toHaveBeenCalled();
  });

  test('creates a shipment when a physical order moves to PROCESSING', async () => {
    prisma.order.findUnique
      .mockResolvedValueOnce({ id: 100, status: OrderStatus.PAID, payments: [] })
      .mockResolvedValueOnce({ items: [{ variant: { product: { fulfillmentType: FulfillmentType.STOCK } } }] })
      .mockResolvedValueOnce(makeOrder({ status: OrderStatus.PROCESSING }));
    prisma.order.update.mockResolvedValue({});
    prisma.shipment.upsert.mockResolvedValue({ orderId: 100, status: ShipmentStatus.PREPARING });

    await service.updateOrderStatus('100', OrderStatus.PROCESSING);

    expect(prisma.shipment.upsert).toHaveBeenCalledWith({
      where: { orderId: 100 },
      create: { orderId: 100, status: ShipmentStatus.PREPARING },
      update: {},
    });
  });

  test('rejects shipment updates for digital-only orders', async () => {
    prisma.order.findUnique.mockResolvedValue({
      id: 100, status: OrderStatus.PROCESSING,
      items: [{ variant: { product: { fulfillmentType: FulfillmentType.CODE } } }],
    });
    await expect(service.updateShipment('100', { status: ShipmentStatus.SHIPPED }))
      .rejects.toThrow('This order has no physical items');
    expect(prisma.shipment.upsert).not.toHaveBeenCalled();
  });
});
