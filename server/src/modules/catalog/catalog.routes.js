const express = require('express');
const catalogController = require('./catalog.controller');

const router = express.Router();

// Public routes
router.get('/categories', catalogController.listCategories);
router.get('/products', catalogController.listProducts);
router.get('/products/:slug', catalogController.getProduct);

// Admin & Staff routes (plug in Person 3's authorize('ADMIN', 'STAFF') middleware once merged)
router.post('/products', catalogController.createProduct);
router.patch('/products/:id', catalogController.updateProduct);
router.delete('/products/:id', catalogController.deleteProduct);

router.post('/products/:id/variants', catalogController.createVariant);
router.patch('/variants/:variantId', catalogController.updateVariant);
router.delete('/variants/:variantId', catalogController.deleteVariant);
router.patch('/variants/:variantId/stock', catalogController.adjustStock);

module.exports = router;