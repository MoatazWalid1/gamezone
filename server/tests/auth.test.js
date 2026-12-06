// CI doesn't provide JWT_ACCESS_SECRET: use a test-only fallback, set before the app is loaded.
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'ci-test-access-secret-key';

const request = require('supertest');
const app = require('../src/index');
const prisma = require('../src/lib/prisma');

jest.setTimeout(30000);

// Unique per run, so reruns never collide and the seeded demo accounts are never used or changed.
const RUN_ID = Date.now();
const PASSWORD = 'TestPass123!';
const userA = { email: `test-a-${RUN_ID}@gamezone.eg`, password: PASSWORD, fullName: 'Test User A' };
const userB = { email: `test-b-${RUN_ID}@gamezone.eg`, password: PASSWORD, fullName: 'Test User B' };

const tokens = {}; // access tokens: { a, b }
const ids = {}; // user ids: { a, b }

// "refreshToken=<value>" from a response's Set-Cookie header, ready to send back as a Cookie header.
function refreshCookie(res) {
  const cookie = (res.headers['set-cookie'] || []).find((c) => c.startsWith('refreshToken='));
  return cookie ? cookie.split(';')[0] : undefined;
}

function login(user) {
  return request(app).post('/api/v1/auth/login').send({ email: user.email, password: user.password });
}

beforeAll(async () => {
  // Create two fresh accounts through the real register endpoint, then log both in.
  // role: 'ADMIN' is sent on purpose: the API must ignore it and create a CUSTOMER.
  for (const [key, user] of [['a', userA], ['b', userB]]) {
    const reg = await request(app).post('/api/v1/auth/register').send({ ...user, role: 'ADMIN' });
    expect(reg.statusCode).toBe(201);
    ids[key] = reg.body.data.id;

    const res = await login(user);
    expect(res.statusCode).toBe(200);
    tokens[key] = res.body.accessToken;
  }
});

afterAll(async () => {
  // Deletes only the two test users. Their roles, addresses and refresh tokens go with them (onDelete: Cascade).
  await prisma.user.deleteMany({ where: { email: { in: [userA.email, userB.email] } } });
  await prisma.$disconnect();
});

describe('Auth API (/api/v1/auth)', () => {
  test('register with an existing email returns 409 EMAIL_TAKEN without passwordHash', async () => {
    const res = await request(app).post('/api/v1/auth/register').send(userA);

    expect(res.statusCode).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
    expect(JSON.stringify(res.body)).not.toContain('passwordHash');
  });

  test('register ignores a role sent by the client and never returns passwordHash', async () => {
    const res = await request(app).get('/api/v1/auth/me').set('Authorization', `Bearer ${tokens.a}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.data.role).toBe('CUSTOMER');
    expect(res.body.data).not.toHaveProperty('passwordHash');
  });

  test('login with a wrong password returns 401 with a generic message', async () => {
    const res = await login({ ...userA, password: 'WrongPassword1!' });

    expect(res.statusCode).toBe(401);
    expect(res.body.error.message).toBe('Invalid email or password');
  });

  test('login with an unknown email returns the same 401 message', async () => {
    const res = await login({ email: `nobody-${RUN_ID}@gamezone.eg`, password: PASSWORD });

    expect(res.statusCode).toBe(401);
    expect(res.body.error.message).toBe('Invalid email or password');
  });

  test('protected routes without a token return 401', async () => {
    const me = await request(app).get('/api/v1/auth/me');
    const profile = await request(app).get('/api/v1/users/me');

    expect(me.statusCode).toBe(401);
    expect(profile.statusCode).toBe(401);
    expect(me.body.error.code).toBe('UNAUTHORIZED');
  });

  test('reusing a rotated refresh token returns 401 and revokes all of the user\'s tokens', async () => {
    const loginRes = await login(userA);
    const oldCookie = refreshCookie(loginRes);
    expect(oldCookie).toBeDefined();

    // 1. Normal refresh: rotates the cookie
    const rotated = await request(app).post('/api/v1/auth/refresh').set('Cookie', oldCookie);
    expect(rotated.statusCode).toBe(200);
    expect(rotated.body.accessToken).toBeDefined();
    const newCookie = refreshCookie(rotated);
    expect(newCookie).not.toBe(oldCookie);

    // 2. Replaying the old cookie is detected
    const replay = await request(app).post('/api/v1/auth/refresh').set('Cookie', oldCookie);
    expect(replay.statusCode).toBe(401);
    expect(replay.body.error.code).toBe('TOKEN_REUSE_DETECTED');

    // 3. ...and the new cookie was revoked as well, so the attacker can't use either
    const afterReplay = await request(app).post('/api/v1/auth/refresh').set('Cookie', newCookie);
    expect(afterReplay.statusCode).toBe(401);

    const activeTokens = await prisma.refreshToken.count({ where: { userId: ids.a, revokedAt: null } });
    expect(activeTokens).toBe(0);
  });
});

describe('Users API: admin routes', () => {
  test('a CUSTOMER calling admin-only routes gets 403 FORBIDDEN', async () => {
    const list = await request(app).get('/api/v1/users').set('Authorization', `Bearer ${tokens.a}`);
    const changeRole = await request(app)
      .patch(`/api/v1/users/${ids.b}/role`)
      .set('Authorization', `Bearer ${tokens.a}`)
      .send({ role: 'ADMIN' });

    expect(list.statusCode).toBe(403);
    expect(list.body.error.code).toBe('FORBIDDEN');
    expect(changeRole.statusCode).toBe(403);
  });
});

describe('Addresses API: ownership', () => {
  test('a user cannot update or delete another user\'s address', async () => {
    // User B creates an address
    const created = await request(app)
      .post('/api/v1/addresses')
      .set('Authorization', `Bearer ${tokens.b}`)
      .send({ street: '1 Test St', city: 'Cairo', governorate: 'Cairo' });
    expect(created.statusCode).toBe(201);
    const addressId = created.body.data.id;

    // User A tries to change and delete it: 404, as if it didn't exist
    const update = await request(app)
      .put(`/api/v1/addresses/${addressId}`)
      .set('Authorization', `Bearer ${tokens.a}`)
      .send({ city: 'Hacked' });
    const remove = await request(app)
      .delete(`/api/v1/addresses/${addressId}`)
      .set('Authorization', `Bearer ${tokens.a}`);

    expect(update.statusCode).toBe(404);
    expect(remove.statusCode).toBe(404);

    // User A's list doesn't include it, and the address is unchanged in the database
    const listA = await request(app).get('/api/v1/addresses').set('Authorization', `Bearer ${tokens.a}`);
    expect(listA.body.data.map((a) => a.id)).not.toContain(addressId);

    const stored = await prisma.address.findUnique({ where: { id: addressId } });
    expect(stored.city).toBe('Cairo');

    // The owner can delete it
    const ownerDelete = await request(app)
      .delete(`/api/v1/addresses/${addressId}`)
      .set('Authorization', `Bearer ${tokens.b}`);
    expect(ownerDelete.statusCode).toBe(200);
  });
});
