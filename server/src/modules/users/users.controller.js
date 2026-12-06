const usersService = require('./users.service');
const {
  idParamSchema,
  updateProfileSchema,
  createAddressSchema,
  updateAddressSchema,
  updateRoleSchema,
} = require('./users.schemas');

// Every handler: validate input with Zod (ZodError -> 400), call the service, send JSON.
// req.user.id always comes from the verified access token, never from the request.

async function getMe(req, res, next) {
  try {
    res.json({ data: await usersService.getProfile(req.user.id) });
  } catch (err) {
    next(err);
  }
}

async function updateMe(req, res, next) {
  try {
    const data = updateProfileSchema.parse(req.body);
    res.json({ data: await usersService.updateProfile(req.user.id, data) });
  } catch (err) {
    next(err);
  }
}

async function listAddresses(req, res, next) {
  try {
    res.json({ data: await usersService.listAddresses(req.user.id) });
  } catch (err) {
    next(err);
  }
}

async function createAddress(req, res, next) {
  try {
    const data = createAddressSchema.parse(req.body);
    res.status(201).json({ data: await usersService.createAddress(req.user.id, data) });
  } catch (err) {
    next(err);
  }
}

async function updateAddress(req, res, next) {
  try {
    const { id } = idParamSchema.parse(req.params);
    const data = updateAddressSchema.parse(req.body);
    res.json({ data: await usersService.updateAddress(req.user.id, id, data) });
  } catch (err) {
    next(err);
  }
}

async function deleteAddress(req, res, next) {
  try {
    const { id } = idParamSchema.parse(req.params);
    await usersService.deleteAddress(req.user.id, id);
    res.json({ message: 'Address deleted successfully' });
  } catch (err) {
    next(err);
  }
}

async function listUsers(req, res, next) {
  try {
    res.json({ data: await usersService.listUsers() });
  } catch (err) {
    next(err);
  }
}

async function updateUserRole(req, res, next) {
  try {
    const { id } = idParamSchema.parse(req.params);
    const { role } = updateRoleSchema.parse(req.body);
    res.json({ data: await usersService.updateUserRole(req.user.id, id, role) });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getMe,
  updateMe,
  listAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  listUsers,
  updateUserRole,
};
