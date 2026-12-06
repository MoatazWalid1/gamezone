const express = require('express');
const usersController = require('./users.controller');
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');

// Two routers, mounted at /api/v1/users and /api/v1/addresses in index.js.
// Each has its own path prefix, so router.use(authenticate) below can't affect other modules' routes.

// ---------- /api/v1/users ----------
const usersRouter = express.Router();
usersRouter.use(authenticate); // every /users route needs a logged-in user

usersRouter.get('/me', usersController.getMe);
usersRouter.put('/me', usersController.updateMe);

// Admin only
usersRouter.get('/', authorize('ADMIN'), usersController.listUsers);
usersRouter.patch('/:id/role', authorize('ADMIN'), usersController.updateUserRole);

// ---------- /api/v1/addresses ----------
const addressesRouter = express.Router();
addressesRouter.use(authenticate); // ownership is then checked in the service with req.user.id

addressesRouter.get('/', usersController.listAddresses);
addressesRouter.post('/', usersController.createAddress);
addressesRouter.put('/:id', usersController.updateAddress);
addressesRouter.delete('/:id', usersController.deleteAddress);

module.exports = { usersRouter, addressesRouter };
