const request = require('supertest');
const app = require('../src/index');
const prisma = require('../src/lib/prisma');

jest.setTimeout(15000);

afterAll(async () => {
  await prisma.$disconnect();
});

describe('Catalog API (/api/v1)', () => {
  test('GET /api/v1/categories returns the 5 spec categories', async () => {
    const res = await request(app).get('/api/v1/categories');
    expect(res.statusCode).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    const names = res.body.data.map((c) => c.name);
    expect(names).toEqual(expect.arrayContaining(['Consoles', 'Controllers', 'Peripherals', 'Games', 'Digital']));
  });

  test('GET /api/v1/products?category=Consoles&page=1 returns filtered paginated data', async () => {
    const res = await request(app).get('/api/v1/products?category=Consoles&page=1&limit=5');
    expect(res.statusCode).toBe(200);
    expect(res.body.items.length).toBeGreaterThan(0);
    expect(res.body.items[0].category.name).toBe('Consoles');
    expect(res.body.pagination).toHaveProperty('total');
  });

  test('GET /api/v1/products?search=Razer&sort=price_asc returns Razer BlackShark', async () => {
    const res = await request(app).get('/api/v1/products?search=Razer&sort=price_asc');
    expect(res.statusCode).toBe(200);
    expect(res.body.items.length).toBeGreaterThan(0);
    expect(res.body.items[0].slug).toBe('razer-blackshark');
  });

  test('GET /api/v1/products/:slug returns product details or 404', async () => {
    const res = await request(app).get('/api/v1/products/ps5-slim');
    expect(res.statusCode).toBe(200);
    expect(res.body.data.slug).toBe('ps5-slim');

    const notFound = await request(app).get('/api/v1/products/non-existent-slug-999');
    expect(notFound.statusCode).toBe(404);
  });
});