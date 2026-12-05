const prisma = require('../../lib/prisma');

async function getCategories() {
  return prisma.category.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { products: true } } },
  });
}

async function getProducts({
  category,
  search,
  brand,
  minPrice,
  maxPrice,
  sort = 'newest',
  page = 1,
  limit = 12,
}) {
  const skip = (Number(page) - 1) * Number(limit);
  const take = Number(limit);

  const where = {
    isActive: true,
    ...(category && {
      category: {
        OR: [
          { slug: { equals: category, mode: 'insensitive' } },
          { name: { equals: category, mode: 'insensitive' } },
        ],
      },
    }),
    ...(brand && { brand: { equals: brand, mode: 'insensitive' } }),
    ...(search && {
      OR: [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { brand: { contains: search, mode: 'insensitive' } },
      ],
    }),
    ...((minPrice || maxPrice) && {
      variants: {
        some: {
          priceEgp: {
            ...(minPrice && { gte: Number(minPrice) }),
            ...(maxPrice && { lte: Number(maxPrice) }),
          },
        },
      },
    }),
  };

  let orderBy = { createdAt: 'desc' };
  if (sort === 'name_asc') orderBy = { name: 'asc' };
  if (sort === 'name_desc') orderBy = { name: 'desc' };
  if (sort === 'oldest') orderBy = { createdAt: 'asc' };

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take,
      orderBy,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: 'asc' } },
        variants: {
          where: { isActive: true },
          include: { inventory: true },
        },
      },
    }),
    prisma.product.count({ where }),
  ]);

  // Price sorting on variant min price
  if (sort === 'price_asc' || sort === 'price_desc') {
    items.sort((a, b) => {
      const priceA = Math.min(...a.variants.map((v) => Number(v.priceEgp)), Infinity);
      const priceB = Math.min(...b.variants.map((v) => Number(v.priceEgp)), Infinity);
      return sort === 'price_asc' ? priceA - priceB : priceB - priceA;
    });
  }

  return {
    items,
    pagination: {
      total,
      page: Number(page),
      limit: take,
      totalPages: Math.ceil(total / take),
    },
  };
}

async function getProductBySlug(slug) {
  return prisma.product.findUnique({
    where: { slug },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      images: { orderBy: { sortOrder: 'asc' } },
      variants: {
        where: { isActive: true },
        include: { inventory: true },
      },
      reviews: {
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { id: true, fullName: true } } },
      },
    },
  });
}

async function createProduct(data) {
  const { name, slug, description, brand, fulfillmentType, categoryId, variants = [], images = [] } = data;
  return prisma.product.create({
    data: {
      name,
      slug,
      description,
      brand,
      fulfillmentType: fulfillmentType || 'STOCK',
      categoryId: Number(categoryId),
      images: images.length ? { create: images } : undefined,
      variants: variants.length
        ? {
            create: variants.map((v) => ({
              sku: v.sku,
              name: v.name,
              priceEgp: v.priceEgp,
              compareAt: v.compareAt || null,
              inventory: { create: { quantity: v.stock || 0 } },
            })),
          }
        : undefined,
    },
    include: { category: true, variants: { include: { inventory: true } }, images: true },
  });
}

async function updateProduct(id, data) {
  const { name, description, brand, isActive, categoryId } = data;
  return prisma.product.update({
    where: { id: Number(id) },
    data: {
      ...(name !== undefined && { name }),
      ...(description !== undefined && { description }),
      ...(brand !== undefined && { brand }),
      ...(isActive !== undefined && { isActive }),
      ...(categoryId !== undefined && { categoryId: Number(categoryId) }),
    },
    include: { category: true, variants: true, images: true },
  });
}

async function deleteProduct(id) {
  return prisma.product.update({
    where: { id: Number(id) },
    data: { isActive: false },
  });
}

// Variants & Stock
async function createVariant(productId, data) {
  const { sku, name, priceEgp, compareAt, stock = 0 } = data;
  return prisma.productVariant.create({
    data: {
      productId: Number(productId),
      sku,
      name,
      priceEgp,
      compareAt: compareAt || null,
      inventory: { create: { quantity: Number(stock) } },
    },
    include: { inventory: true },
  });
}

async function updateVariant(variantId, data) {
  const { name, priceEgp, compareAt, isActive } = data;
  return prisma.productVariant.update({
    where: { id: Number(variantId) },
    data: {
      ...(name !== undefined && { name }),
      ...(priceEgp !== undefined && { priceEgp }),
      ...(compareAt !== undefined && { compareAt }),
      ...(isActive !== undefined && { isActive }),
    },
    include: { inventory: true },
  });
}

async function deleteVariant(variantId) {
  return prisma.productVariant.update({
    where: { id: Number(variantId) },
    data: { isActive: false },
  });
}

async function adjustStock(variantId, quantity) {
  return prisma.inventory.upsert({
    where: { variantId: Number(variantId) },
    update: { quantity: Number(quantity) },
    create: { variantId: Number(variantId), quantity: Number(quantity) },
  });
}

module.exports = {
  getCategories,
  getProducts,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  createVariant,
  updateVariant,
  deleteVariant,
  adjustStock,
};