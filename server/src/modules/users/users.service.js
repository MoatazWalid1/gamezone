const prisma = require('../../lib/prisma');
const { AppError } = require('../../middleware/errorHandler');
// One definition of the safe user shape (no passwordHash) and of how roles are loaded, shared with auth.
const { toSafeUser, includeRoles } = require('../auth/auth.service');

// The same 404 for "doesn't exist" and "belongs to someone else", so ids can't be probed.
const addressNotFound = () => new AppError(404, 'NOT_FOUND', 'Address not found');

// ---------- profile ----------

async function getProfile(userId) {
  const user = await prisma.user.findUnique({ where: { id: userId }, include: includeRoles });
  if (!user) throw new AppError(404, 'NOT_FOUND', 'User not found');
  return toSafeUser(user);
}

async function updateProfile(userId, data) {
  // data only contains fullName/phone: the Zod schema removed everything else.
  // A missing user makes Prisma throw P2025, which errorHandler turns into 404.
  const user = await prisma.user.update({ where: { id: userId }, data, include: includeRoles });
  return toSafeUser(user);
}

// ---------- addresses ----------

async function listAddresses(userId) {
  return prisma.address.findMany({
    where: { userId },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }], // default first, then newest
  });
}

async function createAddress(userId, data) {
  // Unsetting the old default and creating the new address happen together or not at all.
  return prisma.$transaction(async (tx) => {
    if (data.isDefault) {
      await tx.address.updateMany({ where: { userId, isDefault: true }, data: { isDefault: false } });
    }
    // userId comes from the token, never from the request body.
    return tx.address.create({ data: { ...data, userId } });
  });
}

async function updateAddress(userId, addressId, data) {
  return prisma.$transaction(async (tx) => {
    // Ownership check: look the address up by its id AND the current user's id.
    const address = await tx.address.findFirst({ where: { id: addressId, userId } });
    if (!address) throw addressNotFound();

    if (data.isDefault) {
      await tx.address.updateMany({
        where: { userId, isDefault: true, id: { not: addressId } },
        data: { isDefault: false },
      });
    }
    return tx.address.update({ where: { id: addressId }, data });
  });
}

async function deleteAddress(userId, addressId) {
  // deleteMany with both ids only deletes if the user owns it; count 0 means not found or not theirs.
  const { count } = await prisma.address.deleteMany({ where: { id: addressId, userId } });
  if (count === 0) throw addressNotFound();
}

// ---------- admin ----------

async function listUsers() {
  const users = await prisma.user.findMany({ include: includeRoles, orderBy: { id: 'asc' } });
  return users.map(toSafeUser);
}

async function updateUserRole(adminId, targetId, roleName) {
  // An admin removing their own ADMIN role could leave the store with no admin at all.
  if (targetId === adminId && roleName !== 'ADMIN') {
    throw new AppError(400, 'CANNOT_DEMOTE_SELF', 'You cannot remove your own admin role');
  }

  const target = await prisma.user.findUnique({ where: { id: targetId } });
  if (!target) throw new AppError(404, 'NOT_FOUND', 'User not found');

  const role = await prisma.role.findUnique({ where: { name: roleName } });
  if (!role) throw new Error(`${roleName} role is missing: run the database seed`);

  // Replace all of the user's roles with the new one, atomically.
  const updated = await prisma.$transaction(async (tx) => {
    await tx.userRole.deleteMany({ where: { userId: targetId } });
    await tx.userRole.create({ data: { userId: targetId, roleId: role.id } });
    return tx.user.findUnique({ where: { id: targetId }, include: includeRoles });
  });

  return toSafeUser(updated);
}

module.exports = {
  getProfile,
  updateProfile,
  listAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  listUsers,
  updateUserRole,
};
