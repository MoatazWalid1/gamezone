const crypto = require('crypto');

jest.mock('../src/modules/payments/payments.service', () => ({
  verifyPaymobHmac: jest.fn(),
  processPaymobWebhook: jest.fn(),
}));

const service = require('../src/modules/payments/payments.service');
const app = require('../src/index');
const request = require('supertest');

describe('Payments webhook API', () => {
  beforeEach(() => jest.clearAllMocks());

  test('rejects a webhook with an invalid signature', async () => {
    service.verifyPaymobHmac.mockReturnValue(false);
    const response = await request(app).post('/api/v1/payments/webhook').send({ obj: { id: 123 } });
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_WEBHOOK_SIGNATURE');
    expect(service.processPaymobWebhook).not.toHaveBeenCalled();
  });

  test('accepts a verified successful payment callback', async () => {
    service.verifyPaymobHmac.mockReturnValue(true);
    service.processPaymobWebhook.mockResolvedValue({ received: true, paid: true });
    const response = await request(app).post('/api/v1/payments/webhook').send({ hmac: 'verified', obj: { id: 123, success: true } });
    expect(response.status).toBe(200);
    expect(response.body.received).toBe(true);
  });

  test('acknowledges a duplicate callback without reprocessing fulfillment', async () => {
    service.verifyPaymobHmac.mockReturnValue(true);
    service.processPaymobWebhook.mockResolvedValue({ received: true, duplicate: true });
    const response = await request(app).post('/api/v1/payments/webhook').send({ hmac: 'verified', obj: { id: 123 } });
    expect(response.status).toBe(200);
    expect(response.body.duplicate).toBe(true);
  });

  test('accepts a verified failed-payment callback', async () => {
    service.verifyPaymobHmac.mockReturnValue(true);
    service.processPaymobWebhook.mockResolvedValue({ received: true, failed: true });
    const response = await request(app).post('/api/v1/payments/webhook').send({ hmac: 'verified', obj: { id: 123, success: false } });
    expect(response.status).toBe(200);
    expect(service.processPaymobWebhook).toHaveBeenCalledTimes(1);
  });
});
