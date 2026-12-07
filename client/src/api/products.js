import { localImages } from '../data/localImages.js';

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');

async function getJson(path) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`);
  } catch {
    throw new Error('Could not reach the server.');
  }
  if (!res.ok) throw new Error(`Request failed (${res.status}).`);
  return res.json();
}

// Turns one API product into the shape the pages use
function normalize(p) {
  const local = localImages[p.slug] || {};
  const primary = p.images?.find((i) => i.isPrimary) || p.images?.[0];
  const imageUrl = local.main || primary?.url || '';

  const variants = (p.variants || [])
    .filter((v) => v.isActive !== false)
    .map((v) => ({
      id: v.id,
      sku: v.sku,
      name: v.name,
      priceEgp: Number(v.priceEgp),
      compareAt: v.compareAt == null ? null : Number(v.compareAt),
      stock: Math.max(0, (v.inventory?.quantity ?? 0) - (v.inventory?.reservedQuantity ?? 0)),
      imageUrl: local.variants?.[v.name] || imageUrl,
    }));

  const prices = variants.map((v) => v.priceEgp);

  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    brand: p.brand,
    category: p.category?.name || 'Other',
    fulfillmentType: p.fulfillmentType,
    imageUrl,
    variants,
    minPrice: prices.length ? Math.min(...prices) : 0,
    maxPrice: prices.length ? Math.max(...prices) : 0,
    stock: variants.reduce((sum, v) => sum + v.stock, 0),
  };
}

let cache = null;

// Loads the first page, then every remaining page
async function fetchAll() {
  const first = await getJson('/api/v1/products?page=1');
  const all = [...first.items];
  const totalPages = first.pagination?.totalPages ?? 1;

  for (let page = 2; page <= totalPages; page += 1) {
    const data = await getJson(`/api/v1/products?page=${page}`);
    all.push(...data.items);
  }

  return all.map(normalize);
}

// Fetched once, then reused by every page
export function getAllProducts() {
  if (!cache) {
    cache = fetchAll().catch((err) => {
      cache = null;
      throw err;
    });
  }
  return cache;
}