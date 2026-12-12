// Imports the hand-picked game list from RAWG into the store.
//   node scripts/import-games.js --dry   shows what would be added, changes nothing
//   node scripts/import-games.js         adds the games
// Only adds NEW products. Games already in the store are skipped, so it is safe to run twice.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const KEY = process.env.RAWG_API_KEY;
const DRY = process.argv.includes('--dry');

const STOCK = 20; // starting stock per edition

// Edition names shown in the store, with SAMPLE base prices in EGP (RAWG has no prices)
const EDITIONS = {
  PS5: { name: 'PS5', price: 2900 },
  XBOX: { name: 'Xbox Series X|S', price: 2900 },
  SWITCH: { name: 'Nintendo Switch', price: 2700 },
  PC: { name: 'PC', price: 1900 },
};

const ALL = ['PS5', 'XBOX', 'SWITCH', 'PC'];
const BIG3 = ['PS5', 'XBOX', 'PC'];
const PS_XBOX = ['PS5', 'XBOX'];

// search     = what to look up in RAWG
// rawgSlug   = (optional) skip the search and load this exact RAWG game.
//              It is the last part of the game's page address: rawg.io/games/<slug>
// name       = (optional) store name, if different from RAWG's
// existingSlug = a product already in the store, so it is skipped
const GAMES = [
  { search: 'Grand Theft Auto VI', platforms: PS_XBOX },
  { search: 'EA Sports FC 27', platforms: ALL },
  { search: 'Resident Evil Requiem', rawgSlug: 'resident-evil-requiem', platforms: ALL },
  { search: '007 First Light', platforms: BIG3 },
  { search: 'Pragmata', platforms: ALL },
  { search: 'LEGO Batman: Legacy of the Dark Knight', platforms: ALL },
  { search: 'Call of Duty: Modern Warfare 4', platforms: BIG3 },
  { search: 'Stellar Blade', platforms: ['PS5'] },
  { search: 'Microsoft Flight Simulator', platforms: ['XBOX'] },
  { search: "Marvel's Spider-Man 2", existingSlug: 'spider-man-2-ps5', platforms: ['PS5'] },
  { search: 'God of War Ragnarök', platforms: ['PS5'] },
  { search: 'Red Dead Redemption 2', platforms: BIG3 },
  { search: 'Grand Theft Auto V', platforms: BIG3 },
  { search: 'Elden Ring', platforms: BIG3 },
  { search: 'The Last of Us Part II Remastered', platforms: ['PS5'] },
  { search: 'Astro Bot', platforms: ['PS5'] },
  { search: 'Hogwarts Legacy', platforms: BIG3 },
  { search: 'Cyberpunk 2077', platforms: BIG3 },
  { search: 'Mortal Kombat 1', platforms: PS_XBOX },
  { search: 'Tekken 8', platforms: PS_XBOX },
  { search: 'Minecraft', platforms: ALL },
  { search: 'Forza Horizon 5', platforms: ['XBOX', 'PC'] },
  { search: 'Halo Infinite', platforms: ['XBOX'] },
  { search: 'Starfield', platforms: ['XBOX', 'PC'] },
  { search: 'Sea of Thieves', platforms: ['XBOX'] },
  { search: 'Pokémon Pokopia', platforms: ['SWITCH'] },
  { search: 'Mario Kart World', platforms: ['SWITCH'] },
  { search: 'Donkey Kong Bananza', platforms: ['SWITCH'] },
  { search: 'Mario Kart 8 Deluxe', platforms: ['SWITCH'] },
  { search: 'The Legend of Zelda: Tears of the Kingdom', platforms: ['SWITCH'] },
  { search: 'The Legend of Zelda: Breath of the Wild', platforms: ['SWITCH'] },
  { search: 'Super Mario Bros. Wonder', platforms: ['SWITCH'] },
  { search: 'Super Mario Odyssey', platforms: ['SWITCH'] },
  { search: 'Super Smash Bros. Ultimate', platforms: ['SWITCH'] },
  { search: 'Animal Crossing: New Horizons', platforms: ['SWITCH'] },
  { search: 'Pokémon Scarlet', name: 'Pokémon Scarlet / Violet', platforms: ['SWITCH'] },
  { search: 'Splatoon 3', platforms: ['SWITCH'] },
  { search: 'Kirby Air Riders', platforms: ['SWITCH'] },
  { search: 'Pikmin 4', platforms: ['SWITCH'] },
  { search: 'Stardew Valley', platforms: ['SWITCH', 'PC'] },
  { search: 'Crimson Desert', platforms: ['PC'] },
  { search: "Baldur's Gate 3", rawgSlug: 'baldurs-gate-3', platforms: ['PC'] },
  { search: 'The Witcher 3: Wild Hunt', platforms: ['PC'] },
  { search: 'Black Myth: Wukong', platforms: ['PC'] },
  { search: 'Helldivers 2', platforms: ['PC'] },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function rawg(pathAndQuery) {
  const sep = pathAndQuery.includes('?') ? '&' : '?';
  const res = await fetch(`https://api.rawg.io/api${pathAndQuery}${sep}key=${KEY}`);
  if (!res.ok) throw new Error(`RAWG request failed (${res.status})`);
  return res.json();
}

// "Pokémon: X!" -> "pokemonx" so names compare without accents or punctuation
const norm = (s) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

// Prefers an exact name match, then a title that contains the search text.
// Most popular wins a tie. (A shorter title never matches: "Baldur's Gate" is not "Baldur's Gate 3".)
function pickMatch(results, search) {
  const q = norm(search);
  const exact = results.filter((r) => norm(r.name) === q);
  const pool = exact.length ? exact : results.filter((r) => norm(r.name).includes(q));
  return pool.sort((a, b) => (b.added || 0) - (a.added || 0))[0] || null;
}

// Older games cost less. Round to the nearest 50 EGP.
function price(editionKey, released) {
  const years = released ? (Date.now() - new Date(released).getTime()) / 3.15576e10 : 0;
  const factor = years > 3 ? 0.65 : years > 1 ? 0.85 : 1;
  return Math.round((EDITIONS[editionKey].price * factor) / 50) * 50;
}

// RAWG can resize covers: a 600x400 image loads much faster than the original
function cover(url) {
  return url.includes('/media/games/') ? url.replace('/media/games/', '/media/crop/600/400/games/') : url;
}

function shorten(text, max = 500) {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max).trim()}...` : clean;
}

async function main() {
  if (!KEY) throw new Error('RAWG_API_KEY is missing in server/.env');

  const category = await prisma.category.findFirst({ where: { slug: 'games' } });
  if (!category) throw new Error('The "games" category was not found in the database');

  const seen = new Set();
  const notFound = [];
  let added = 0;

  for (const game of GAMES) {
    try {
      if (game.existingSlug) {
        const have = await prisma.product.findFirst({ where: { slug: game.existingSlug } });
        if (have) {
          console.log(`skip (already in store): ${game.search}`);
          continue;
        }
      }

      let g = null;
      if (game.rawgSlug) {
        g = await rawg(`/games/${game.rawgSlug}`);
      } else {
        const found = await rawg(`/games?search=${encodeURIComponent(game.search)}&page_size=10`);
        g = pickMatch(found.results || [], game.search);
      }
      if (!g) {
        console.log(`NOT FOUND in RAWG: ${game.search}`);
        notFound.push(game.search);
        continue;
      }
      if (seen.has(g.id)) continue;
      seen.add(g.id);

      const name = game.name || g.name;
      const exists = await prisma.product.findFirst({
        where: { OR: [{ slug: g.slug }, { name: { equals: name, mode: 'insensitive' } }] },
      });
      if (exists) {
        console.log(`skip (already in store): ${name}`);
        continue;
      }

      const detail = await rawg(`/games/${g.id}`);
      const brand = detail.publishers?.[0]?.name || detail.developers?.[0]?.name || 'Various';

      const data = {
        name,
        slug: g.slug,
        description: shorten(detail.description_raw),
        brand,
        fulfillmentType: 'STOCK',
        isActive: true,
        categoryId: category.id,
        variants: {
          create: game.platforms.map((key) => ({
            sku: `RAWG-${g.id}-${key}`,
            name: EDITIONS[key].name,
            priceEgp: price(key, g.released),
            isActive: true,
            inventory: { create: { quantity: STOCK, reservedQuantity: 0 } },
          })),
        },
      };
      if (g.background_image) {
        data.images = {
          create: [{ url: cover(g.background_image), altText: name, isPrimary: true, sortOrder: 0 }],
        };
      }

      const summary = game.platforms.map((k) => `${EDITIONS[k].name} ${price(k, g.released)}`).join(', ');
      const note = g.background_image ? '' : ' (no cover image)';
      if (DRY) {
        console.log(`would add: ${name} [matched "${g.name}", ${g.released || 'no date'}]${note} -> ${summary}`);
      } else {
        await prisma.product.create({ data });
        console.log(`added: ${name}${note} -> ${summary}`);
      }
      added += 1;
      await sleep(300); // be polite to the RAWG API
    } catch (err) {
      console.log(`FAILED: ${game.search} -> ${err.message}`);
    }
  }

  console.log(`\nDone. ${DRY ? 'Would add' : 'Added'} ${added} games.`);
  if (notFound.length) console.log(`Not found in RAWG (${notFound.length}): ${notFound.join(' | ')}`);
}

main()
  .catch((err) => {
    console.error('Import failed:', err.message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());