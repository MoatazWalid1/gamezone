const catalogService = require('./catalog.service');

async function listCategories(req, res, next) {
  try {
    const categories = await catalogService.getCategories();
    res.json({ data: categories });
  } catch (err) {
    next(err);
  }
}

async function listProducts(req, res, next) {
  try {
    const result = await catalogService.getProducts(req.query);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

async function getProduct(req, res, next) {
  try {
    const product = await catalogService.getProductBySlug(req.params.slug);
    if (!product || !product.isActive) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ data: product });
  } catch (err) {
    next(err);
  }
}

async function createProduct(req, res, next) {
  try {
    const { name, slug, categoryId } = req.body;
    if (!name || !slug || !categoryId) {
      return res.status(400).json({ error: 'name, slug, and categoryId are required' });
    }
    const product = await catalogService.createProduct(req.body);
    res.status(201).json({ data: product });
  } catch (err) {
    if (err.code === 'P2002') return res.status(409).json({ error: 'Slug or SKU already exists' });
    next(err);
  }
}

async function updateProduct(req, res, next) {
  try {
    const product = await catalogService.updateProduct(req.params.id, req.body);
    res.json({ data: product });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Product not found' });
    next(err);
  }
}

async function deleteProduct(req, res, next) {
  try {
    await catalogService.deleteProduct(req.params.id);
    res.json({ message: 'Product deactivated successfully' });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Product not found' });
    next(err);
  }
}

async function createVariant(req, res, next) {
  try {
    const { sku, name, priceEgp } = req.body;
    if (!sku || !name || priceEgp === undefined) {
      return res.status(400).json({ error: 'sku, name, and priceEgp are required' });
    }
    const variant = await catalogService.createVariant(req.params.id, req.body);
    res.status(201).json({ data: variant });
  } catch (err) {
    if (err.code === 'P2002') return res.status(409).json({ error: 'Variant SKU already exists' });
    next(err);
  }
}

async function updateVariant(req, res, next) {
  try {
    const variant = await catalogService.updateVariant(req.params.variantId, req.body);
    res.json({ data: variant });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Variant not found' });
    next(err);
  }
}

async function deleteVariant(req, res, next) {
  try {
    await catalogService.deleteVariant(req.params.variantId);
    res.json({ message: 'Variant deactivated successfully' });
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Variant not found' });
    next(err);
  }
}

async function adjustStock(req, res, next) {
  try {
    const { quantity } = req.body;
    if (quantity === undefined || Number(quantity) < 0) {
      return res.status(400).json({ error: 'Valid non-negative quantity is required' });
    }
    const inventory = await catalogService.adjustStock(req.params.variantId, quantity);
    res.json({ data: inventory });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listCategories,
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  createVariant,
  updateVariant,
  deleteVariant,
  adjustStock,
};