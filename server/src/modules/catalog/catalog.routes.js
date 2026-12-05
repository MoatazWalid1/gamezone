const express = require('express');
const catalogController = require('./catalog.controller');

const router = express.Router();

// Public routes
router.get('/categories', catalogController.listCategories);
router.get('/products', catalogController.listProducts);
router.get('/products/:slug', catalogController.getProduct);

// Admin / Staff routes (TODO: plug in requireAuth & requireRole('ADMIN', 'STAFF') once auth module is merged)
router.post('/products', catalogController.createProduct);
router.patch('/products/:id', catalogController.updateProduct);
router.delete('/products/:id', catalogController.deleteProduct);

module.exports = router;