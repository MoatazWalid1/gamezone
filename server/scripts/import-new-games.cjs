const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const API_KEY = process.env.RAWG_API_KEY;
const BASE_URL = 'https://api.rawg.io/api';
const DRY_RUN = process.argv.includes('--dry');

const NEW_GAMES_LIMIT = 70;
const MAX_PAGES = 5;

// Platform variants added for every game
const EDITIONS = [
  { key: 'PS5', name: 'PlayStation 5', priceEgp: 2900 },
  { key: 'XBOX', name: 'Xbox Series X|S', priceEgp: 2900 },
  { key: 'PC', name: 'PC', priceEgp: 1900 },
];

// Extra slugs to include alongside 2025+ releases
const EXTRA_SLUGS = [
  'persona-5-royal',
  'persona-3-reload',
  'persona-4-golden',
  'persona-5-strikers',
];
// Games to skip from import
const SKIP_NAMES = ['Pocket Waifu'];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function cropCover(url) {
  if (!url) return null;
  return url.replace('/media/games/', '/media/crop/600/400/games/');
}

function buildDescription(detail) {
  const genres = (detail.genres || []).map((g) => g.name).join(', ');
  const prefix = genres ? `Genres: ${genres}. ` : '';
  const raw = (detail.description_raw || '').replace(/\s+/g, ' ').trim();
  const maxBody = Math.max(0, 500 - prefix.length);
  const body = raw.length > maxBody ? `${raw.slice(0, maxBody - 3).trim()}...` : raw;
  return `${prefix}${body}`.trim() || 'Video game available on PlayStation, Xbox, and PC.';
}

async function fetchJson(endpoint) {
  const sep = endpoint.includes('?') ? '&' : '?';
  const res = await fetch(`${BASE_URL}${endpoint}${sep}key=${API_KEY}`);
  if (!res.ok) throw new Error(`RAWG request failed (${res.status}): ${endpoint}`);
  return res.json();
}

async function fetchRecentCandidates() {
  const results = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const data = await fetchJson(
      `/games?dates=2025-01-01,2026-12-31&ordering=-added&page_size=40&page=${page}`
    );
    const valid = (data.results || []).filter(
      (g) => Number((g.released || '').slice(0, 4)) >= 2025 && Boolean(g.background_image)
    );
    results.push(...valid);
    if (!data.next || results.length >= NEW_GAMES_LIMIT + 30) break;
    await sleep(300);
  }
  return results;
}

async function main() {
  if (!API_KEY) throw new Error('Missing RAWG_API_KEY in server/.env');

  const gamesCategory = await prisma.category.findFirst({ where: { slug: 'games' } });
  if (!gamesCategory) throw new Error('Games category not found in database.');

  const recentGames = await fetchRecentCandidates();
  const gamesToImport = [
    ...EXTRA_SLUGS.map((slug) => ({ slug, isExtra: true })),
    ...recentGames.map((g) => ({ id: g.id, name: g.name, isExtra: false })),
  ];

  let addedExtra = 0;
  let addedRecent = 0;

  for (const item of gamesToImport) {
    if (!item.isExtra && addedRecent >= NEW_GAMES_LIMIT) break;

    try {
      const detail = await fetchJson(`/games/${item.slug || item.id}`);
      // Skip invalid or redirected entries
      if (!detail.id || !detail.name || SKIP_NAMES.includes(detail.name)) continue;

      const exists = await prisma.product.findFirst({
        where: {
          OR: [
            { slug: detail.slug },
            { name: { equals: detail.name, mode: 'insensitive' } },
          ],
        },
        select: { id: true },
      });

      if (exists) {
        console.log(`Already exists: ${detail.name}`);
        continue;
      }

      const genres = (detail.genres || []).map((g) => g.name).join(', ') || 'General';
      if (DRY_RUN) {
        console.log(`[DRY RUN] ${detail.name} | ${detail.released || 'N/A'} | ${genres}`);
      } else {
        const brand = detail.publishers?.[0]?.name || detail.developers?.[0]?.name || 'Various';
        const coverUrl = cropCover(detail.background_image);

        await prisma.product.create({
          data: {
            name: detail.name,
            slug: detail.slug,
            description: buildDescription(detail),
            brand,
            fulfillmentType: 'STOCK',
            isActive: true,
            categoryId: gamesCategory.id,
            variants: {
              create: EDITIONS.map((ed) => ({
                sku: `RAWG-${detail.id}-${ed.key}`,
                name: ed.name,
                priceEgp: ed.priceEgp,
                isActive: true,
                inventory: { create: { quantity: 20, reservedQuantity: 0 } },
              })),
            },
            ...(coverUrl
              ? { images: { create: [{ url: coverUrl, altText: detail.name, isPrimary: true, sortOrder: 0 }] } }
              : {}),
          },
        });
        console.log(`Added: ${detail.name} (${genres})`);
      }

      if (item.isExtra) addedExtra += 1;
      else addedRecent += 1;
    } catch (err) {
      console.log(`Skipped (${item.slug || item.name}): ${err.message}`);
    }

    await sleep(300);
  }

  const total = addedExtra + addedRecent;
  console.log(`\nDone. Total ${DRY_RUN ? 'matched' : 'added'}: ${total} (Persona: ${addedExtra}, 2025+: ${addedRecent})`);
}

main()
  .catch((err) => {
    console.error('Import failed:', err.message);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });