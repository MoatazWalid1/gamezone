const express = require('express');
const authenticate = require('../../middleware/authenticate');
const authorize = require('../../middleware/authorize');
const controller = require('./orders.controller');

const router = express.Router();
router.use(authenticate);
router.post('/', controller.createOrder);
router.get('/', controller.listOrders);
router.get('/:id', controller.getOrder);
router.post('/:id/cancel', controller.cancelOrder);
router.patch('/:id/status', authorize('ADMIN', 'STAFF'), controller.updateOrderStatus);
router.patch('/:id/shipment', authorize('ADMIN', 'STAFF'), controller.updateShipment);

module.exports = router;
