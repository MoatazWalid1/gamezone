const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../../lib/prisma');
const { AppError } = require('../../middleware/errorHandler');

const SALT_ROUNDS = 10; // same cost as prisma/seed.js
const ACCESS_TOKEN_TTL = '15m';
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const ROLE_PRIORITY = ['ADMIN', 'STAFF', 'CUSTOMER']; // highest first

// Load each user's roles through the UserRole join table.
const includeRoles = { userRoles: { include: { role: true } } };

// Compared against when the email is unknown, so a wrong email takes as long as a wrong password.
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', SALT_ROUNDS);

// ---------- helpers ----------

function getRoleNames(user) {
  return user.userRoles.map((ur) => ur.role.name);
}

// A user can have several roles; the token carries the most powerful one.
// No role at all falls back to CUSTOMER, the least privileged role.
function getPrimaryRole(roleNames) {
  return ROLE_PRIORITY.find((role) => roleNames.includes(role)) || 'CUSTOMER';
}

// The only user shape ever sent to the client: no passwordHash.
function toSafeUser(user) {
  const roles = getRoleNames(user);
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone,
    isActive: user.isActive,
    role: getPrimaryRole(roles),
    roles,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function signAccessToken(user) {
  const secret = process.env.JWT_ACCESS_SECRET;
  if (!secret) throw new Error('JWT_ACCESS_SECRET is not configured');

  // "sub" (subject) = user id as a string, which authenticate.js turns back into a number.
  return jwt.sign({ role: getPrimaryRole(getRoleNames(user)) }, secret, {
    subject: String(user.id),
    expiresIn: ACCESS_TOKEN_TTL,
    algorithm: 'HS256',
  });
}

// Only the SHA-256 hash is stored, so a leaked database can't be used to log in.
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

// Creates a random refresh token, stores its hash, and returns the raw token (for the cookie).
// `db` is either prisma or a transaction client, so it can run inside $transaction.
async function createRefreshToken(db, userId) {
  const token = crypto.randomBytes(48).toString('hex');
  await db.refreshToken.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
    },
  });
  return token;
}

const invalidRefreshToken = () => new AppError(401, 'INVALID_REFRESH_TOKEN', 'Invalid refresh token');

// ---------- endpoints ----------

async function register({ email, password, fullName, phone }) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists');

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  // Create the user and its CUSTOMER role together: if one fails, neither is saved.
  const user = await prisma.$transaction(async (tx) => {
    const customerRole = await tx.role.findUnique({ where: { name: 'CUSTOMER' } });
    if (!customerRole) throw new Error('CUSTOMER role is missing: run the database seed');

    const created = await tx.user.create({ data: { email, passwordHash, fullName, phone } });
    await tx.userRole.create({ data: { userId: created.id, roleId: customerRole.id } });

    return tx.user.findUnique({ where: { id: created.id }, include: includeRoles });
  });

  return toSafeUser(user);
}

async function login({ email, password }) {
  const user = await prisma.user.findUnique({ where: { email }, include: includeRoles });

  // Always run bcrypt, even for an unknown email, then give one message for every failure.
  const passwordOk = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !user.isActive || !passwordOk) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const refreshToken = await createRefreshToken(prisma, user.id);
  return { accessToken: signAccessToken(user), refreshToken, user: toSafeUser(user) };
}

async function refresh(rawToken) {
  if (!rawToken) throw new AppError(401, 'UNAUTHORIZED', 'Refresh token missing');

  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash: hashToken(rawToken) },
    include: { user: { include: includeRoles } },
  });
  if (!stored) throw invalidRefreshToken();

  // Reuse detection: a revoked token was already rotated, so whoever sends it again may have stolen it.
  // Log the user out everywhere by revoking every token they still have.
  if (stored.revokedAt) {
    await prisma.refreshToken.updateMany({
      where: { userId: stored.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    throw new AppError(401, 'TOKEN_REUSE_DETECTED', 'Invalid refresh token');
  }

  if (stored.expiresAt <= new Date() || !stored.user.isActive) throw invalidRefreshToken();

  // Rotation: revoke the old token and issue a new one, both or neither.
  const newRefreshToken = await prisma.$transaction(async (tx) => {
    // "revokedAt: null" in the filter means only one of two simultaneous requests can win.
    const { count } = await tx.refreshToken.updateMany({
      where: { id: stored.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (count !== 1) throw invalidRefreshToken();

    return createRefreshToken(tx, stored.userId);
  });

  return {
    accessToken: signAccessToken(stored.user), // role re-read from the database, so role changes apply
    refreshToken: newRefreshToken,
    user: toSafeUser(stored.user),
  };
}

async function logout(rawToken) {
  if (!rawToken) return;
  await prisma.refreshToken.updateMany({
    where: { tokenHash: hashToken(rawToken), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

async function getMe(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId }, include: includeRoles });
  if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');
  return toSafeUser(user);
}

module.exports = {
  register,
  login,
  refresh,
  logout,
  getMe,
  REFRESH_TOKEN_TTL_MS,
  // Shared with the users module so there is one definition of the safe user shape.
  toSafeUser,
  includeRoles,
};
