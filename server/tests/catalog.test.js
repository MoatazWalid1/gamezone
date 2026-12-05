const request = require('supertest');
const app = require('../src/index');
const prisma = require('../src/lib/prisma');

afterAll(async () => {
  await prisma.$disconnect();
});

describe('Catalog API', () => {
  test('GET /api/catalog/categories returns seeded categories', async () => {
    const res = await request(app).get('/api/catalog/categories');
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(5);
  });

  test('GET /api/catalog/products returns paginated products', async () => {
    const res = await request(app).get('/api/catalog/products?limit=5&page=1');
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.items)).toBe(true);
    expect(res.body.items.length).toBeLessThanOrEqual(5);
    expect(res.body.pagination).toHaveProperty('total');
  });

  test('GET /api/catalog/products?search=PlayStation filters products', async () => {
    const res = await request(app).get('/api/catalog/products?search=PlayStation');
    expect(res.statusCode).toBe(200);
    expect(res.body.items.length).toBeGreaterThan(0);
    expect(res.body.items[0].name.toLowerCase()).toContain('playstation');
  });

  test('GET /api/catalog/products/:slug returns product details or 404', async () => {
    const res = await request(app).get('/api/catalog/products/ps5-slim');
    expect(res.statusCode).toBe(200);
    expect(res.body.data.slug).toBe('ps5-slim');

    const notFound = await request(app).get('/api/catalog/products/non-existent-slug-999');
    expect(notFound.statusCode).toBe(404);
  });
});