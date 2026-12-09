const service = require('./orders.service');

async function createOrder(req, res, next) {
  try {
    const result = await service.createOrder(req.user, req.body);
    res.status(201).json({ data: result });
  } catch (error) { next(error); }
}
async function listOrders(req, res, next) {
  try {
    const result = await service.listOrders(req.user, req.query);
    res.json({ data: result });
  } catch (error) { next(error); }
}
async function getOrder(req, res, next) {
  try {
    const result = await service.getOrder(req.user, req.params.id);
    res.json({ data: result });
  } catch (error) { next(error); }
}
async function cancelOrder(req, res, next) {
  try {
    const result = await service.cancelOrder(req.user, req.params.id);
    res.json({ data: result });
  } catch (error) { next(error); }
}
async function updateOrderStatus(req, res, next) {
  try {
    const result = await service.updateOrderStatus(req.params.id, req.body?.status);
    res.json({ data: result });
  } catch (error) { next(error); }
}
async function updateShipment(req, res, next) {
  try {
    const result = await service.updateShipment(req.params.id, req.body);
    res.json({ data: result });
  } catch (error) { next(error); }
}
module.exports = { createOrder, listOrders, getOrder, cancelOrder, updateOrderStatus, updateShipment };
