const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const UPCOMING_GAMES = [
  {
    name: 'Persona 4 Revival',
    slug: 'persona-4-revival',
    brand: 'Atlus',
    image: '/upcoming/persona-4-revival.jpg',
    description: 'Pre-order (Release: Feb 18, 2027). Genres: RPG, Adventure. A full modern remake of Persona 4 rebuilt with updated visuals and combat.',
    editions: [
      { key: 'PS5', name: 'PlayStation 5 (Pre-order)', priceEgp: 3100 },
      { key: 'XBOX', name: 'Xbox Series X|S (Pre-order)', priceEgp: 3100 },
      { key: 'PC', name: 'PC (Pre-order)', priceEgp: 2200 },
    ],
  },
  {
    name: 'Persona 6',
    slug: 'persona-6',
    brand: 'Atlus',
    image: '/upcoming/persona-6.jpg',
    description: 'Pre-order (Release: 2027). Genres: RPG, Adventure. The next mainline entry in the Persona series featuring a brand-new cast and story.',
    editions: [
      { key: 'PS5', name: 'PlayStation 5 (Pre-order)', priceEgp: 3300 },
      { key: 'XBOX', name: 'Xbox Series X|S (Pre-order)', priceEgp: 3300 },
      { key: 'PC', name: 'PC (Pre-order)', priceEgp: 2400 },
    ],
  },
  {
    name: 'Judas',
    slug: 'judas',
    brand: 'Ghost Story Games',
    image: '/upcoming/judas.jpg',
    description: 'Pre-order (Release: 2027). Genres: Action, Shooter, RPG. A narrative first-person shooter set aboard a disintegrating starship.',
    editions: [
      { key: 'PS5', name: 'PlayStation 5 (Pre-order)', priceEgp: 3000 },
      { key: 'XBOX', name: 'Xbox Series X|S (Pre-order)', priceEgp: 3000 },
      { key: 'PC', name: 'PC (Pre-order)', priceEgp: 2100 },
    ],
  },
  {
    name: 'The Witcher 4',
    slug: 'the-witcher-4',
    brand: 'CD Projekt Red',
    image: '/upcoming/the-witcher-4.jpg',
    description: 'Pre-order (Release: 2028). Genres: Action, RPG. A new open-world Witcher saga starring Ciri across the Continent.',
    editions: [
      { key: 'PS5', name: 'PlayStation 5 (Pre-order)', priceEgp: 3400 },
      { key: 'XBOX', name: 'Xbox Series X|S (Pre-order)', priceEgp: 3400 },
      { key: 'PC', name: 'PC (Pre-order)', priceEgp: 2500 },
    ],
  },
];

async function main() {
  const gamesCategory = await prisma.category.findFirst({ where: { slug: 'games' } });
  if (!gamesCategory) throw new Error('Games category not found.');

  for (const g of UPCOMING_GAMES) {
    const exists = await prisma.product.findFirst({ where: { slug: g.slug }, select: { id: true } });
    if (exists) {
      console.log(`Already exists: ${g.name}`);
      continue;
    }

    await prisma.product.create({
      data: {
        name: g.name,
        slug: g.slug,
        description: g.description,
        brand: g.brand,
        fulfillmentType: 'STOCK',
        isActive: true,
        categoryId: gamesCategory.id,
        variants: {
          create: g.editions.map((ed) => ({
            sku: `PRE-${g.slug.toUpperCase()}-${ed.key}`,
            name: ed.name,
            priceEgp: ed.priceEgp,
            isActive: true,
            inventory: { create: { quantity: 25, reservedQuantity: 0 } },
          })),
        },
        images: {
          create: [{ url: g.image, altText: g.name, isPrimary: true, sortOrder: 0 }],
        },
      },
    });
    console.log(`Added pre-order: ${g.name}`);
  }
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());