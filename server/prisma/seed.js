const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting GameZone database seed...');

  // 0. Remove replaced/old-slug products if they exist from previous seeds
  const oldSlugs = [
    'xbox-series-x',
    'nintendo-switch-oled',
    'dxracer-razer-edition',
    'game-seat-gy013',
    'itunes-gift-card-us',
  ];
  const oldProducts = await prisma.product.findMany({
    where: { slug: { in: oldSlugs } },
    select: { id: true },
  });
  const oldProductIds = oldProducts.map((p) => p.id);

  if (oldProductIds.length > 0) {
    const oldVariants = await prisma.productVariant.findMany({
      where: { productId: { in: oldProductIds } },
      select: { id: true },
    });
    const oldVariantIds = oldVariants.map((v) => v.id);

    if (oldVariantIds.length > 0) {
      await prisma.digitalCode.deleteMany({ where: { variantId: { in: oldVariantIds } } });
      await prisma.inventory.deleteMany({ where: { variantId: { in: oldVariantIds } } });
      await prisma.productVariant.deleteMany({ where: { id: { in: oldVariantIds } } });
    }
    await prisma.productImage.deleteMany({ where: { productId: { in: oldProductIds } } });
    await prisma.product.deleteMany({ where: { id: { in: oldProductIds } } });
  }

  // 1. Roles
  const roleNames = [
    { name: 'ADMIN', description: 'Full system access' },
    { name: 'STAFF', description: 'Manage orders, inventory, and catalog' },
    { name: 'CUSTOMER', description: 'Standard store customer' },
  ];

  const roles = {};
  for (const r of roleNames) {
    roles[r.name] = await prisma.role.upsert({
      where: { name: r.name },
      update: {},
      create: r,
    });
  }

  // 2. Test Users (Password for all: Password123!)
  const passwordHash = await bcrypt.hash('Password123!', 10);

  const usersData = [
    { email: 'admin@gamezone.eg', fullName: 'GameZone Admin', phone: '01000000001', role: 'ADMIN' },
    { email: 'staff@gamezone.eg', fullName: 'GameZone Staff', phone: '01000000002', role: 'STAFF' },
    { email: 'customer@gamezone.eg', fullName: 'Omar Customer', phone: '01000000003', role: 'CUSTOMER' },
  ];

  for (const u of usersData) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: { email: u.email, passwordHash, fullName: u.fullName, phone: u.phone },
    });

    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: user.id, roleId: roles[u.role].id } },
      update: {},
      create: { userId: user.id, roleId: roles[u.role].id },
    });
  }

  // 3. Categories
  const categoriesData = [
    { name: 'Consoles', slug: 'consoles', description: 'PlayStation, Xbox, and Nintendo consoles' },
    { name: 'Controllers', slug: 'controllers', description: 'Wireless and wired gaming controllers' },
    { name: 'Peripherals', slug: 'peripherals', description: 'Headsets, mice, keyboards, and gaming gear' },
    { name: 'Gaming Chairs', slug: 'gaming-chairs', description: 'Ergonomic gaming chairs and seats' },
    { name: 'Games', slug: 'games', description: 'Physical and digital video games' },
    { name: 'Digital', slug: 'digital', description: 'V-Bucks, Robux, PSN, Xbox, and iTunes cards' },
  ];

  const categories = {};
  for (const c of categoriesData) {
    categories[c.slug] = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, description: c.description },
      create: c,
    });
  }

  // 4. Products (matching Frontend slugs & real Cloudinary URLs)
  const productsData = [
    // Consoles
    {
      name: 'PlayStation 5 Slim',
      slug: 'ps5-slim',
      brand: 'Sony',
      description: 'PlayStation 5 Slim Console 1TB SSD with DualSense Wireless Controller.',
      fulfillmentType: 'STOCK',
      categorySlug: 'consoles',
      images: [
        'https://res.cloudinary.com/poylhf6e/image/upload/v1796650838/gamezone/products/ps5.jpg',
      ],
      variants: [
        { sku: 'PS5-SLIM-DISC', name: 'Disc Edition 1TB', priceEgp: 28500, compareAt: 30000, stock: 12 },
        { sku: 'PS5-SLIM-DIG', name: 'Digital Edition 1TB', priceEgp: 24500, compareAt: 26000, stock: 8 },
      ],
    },
    {
      name: 'Xbox Series S',
      slug: 'xbox-series-s',
      brand: 'Microsoft',
      description: 'Next-gen performance in the smallest Xbox ever. All-digital 512GB SSD.',
      fulfillmentType: 'STOCK',
      categorySlug: 'consoles',
      images: [
        'https://res.cloudinary.com/poylhf6e/image/upload/v1796650844/gamezone/products/xbox-series-s.jpg',
      ],
      variants: [
        { sku: 'XBOX-SS-512', name: '512GB Robot White', priceEgp: 16500, compareAt: 17500, stock: 14 },
        { sku: 'XBOX-SS-1TB', name: '1TB Carbon Black', priceEgp: 19500, compareAt: null, stock: 8 },
      ],
    },
    {
      name: 'Nintendo Switch',
      slug: 'nintendo-switch',
      brand: 'Nintendo',
      description: 'Play at home or on the go with the Nintendo Switch console and Joy-Con controllers.',
      fulfillmentType: 'STOCK',
      categorySlug: 'consoles',
      images: [
        'https://res.cloudinary.com/poylhf6e/image/upload/v1796650837/gamezone/products/nintendo-switch.jpg',
      ],
      variants: [
        { sku: 'NSW-V2-NEON', name: 'Neon Blue/Red 32GB', priceEgp: 14200, compareAt: 15000, stock: 12 },
        { sku: 'NSW-V2-GRAY', name: 'Gray 32GB', priceEgp: 14200, compareAt: null, stock: 10 },
      ],
    },

    // Controllers
    {
      name: 'DualSense Wireless Controller',
      slug: 'dualsense-controller',
      brand: 'Sony',
      description: 'Haptic feedback, adaptive triggers, and built-in microphone for PS5.',
      fulfillmentType: 'STOCK',
      categorySlug: 'controllers',
      images: [
        'https://res.cloudinary.com/poylhf6e/image/upload/v1796650829/gamezone/products/dualsense.jpg',
      ],
      variants: [
        { sku: 'DS5-WHITE', name: 'White', priceEgp: 3600, compareAt: 3900, stock: 25 },
        { sku: 'DS5-BLACK', name: 'Midnight Black', priceEgp: 3750, compareAt: null, stock: 20 },
      ],
    },
    {
      name: 'Xbox Wireless Controller',
      slug: 'xbox-wireless-controller',
      brand: 'Microsoft',
      description: 'Sculpted surfaces and refined geometry for enhanced comfort during gameplay.',
      fulfillmentType: 'STOCK',
      categorySlug: 'controllers',
      images: [
        'https://res.cloudinary.com/poylhf6e/image/upload/v1796650843/gamezone/products/xbox-controller.jpg',
      ],
      variants: [
        { sku: 'XBC-BLACK', name: 'Carbon Black', priceEgp: 3200, compareAt: 3500, stock: 22 },
      ],
    },

    // Peripherals
    {
      name: 'Razer BlackShark V2 X',
      slug: 'razer-blackshark',
      brand: 'Razer',
      description: 'Lightweight esports gaming headset with TriForce 50mm drivers and HyperClear cardioid mic.',
      fulfillmentType: 'STOCK',
      categorySlug: 'peripherals',
      images: [
        'https://res.cloudinary.com/poylhf6e/image/upload/v1796650825/gamezone/products/blackshark-black.jpg',
        'https://res.cloudinary.com/poylhf6e/image/upload/v1796650827/gamezone/products/blackshark-green.jpg',
      ],
      variants: [
        { sku: 'RZR-BS-BLK', name: 'Black', priceEgp: 3800, compareAt: 4100, stock: 18 },
        { sku: 'RZR-BS-GRN', name: 'Green', priceEgp: 3800, compareAt: 4100, stock: 14 },
      ],
    },
    {
      name: 'HyperX Cloud II Gaming Headset',
      slug: 'hyperx-cloud-ii',
      brand: 'HyperX',
      description: '7.1 Virtual Surround Sound with memory foam ear cushions and detachable mic.',
      fulfillmentType: 'STOCK',
      categorySlug: 'peripherals',
      images: [
        'https://res.cloudinary.com/demo/image/upload/v1/gamezone/hyperx-cloud2.jpg',
      ],
      variants: [
        { sku: 'HX-C2-RED', name: 'Red / Black', priceEgp: 4200, compareAt: 4600, stock: 15 },
      ],
    },
    {
      name: 'Logitech G Pro X Superlight',
      slug: 'logitech-g-pro-x-superlight',
      brand: 'Logitech',
      description: 'Ultra-lightweight wireless gaming mouse weighing less than 63 grams.',
      fulfillmentType: 'STOCK',
      categorySlug: 'peripherals',
      images: [
        'https://res.cloudinary.com/demo/image/upload/v1/gamezone/g-pro-superlight.jpg',
      ],
      variants: [
        { sku: 'LOGI-GPX-BLK', name: 'Black', priceEgp: 6500, compareAt: 7000, stock: 10 },
      ],
    },

    // Gaming Chairs
    {
      name: 'Cougar Armor One Gaming Chair',
      slug: 'cougar-armor-one',
      brand: 'Cougar',
      description: 'High-back body-embracing ergonomic gaming chair with 180-degree reclining.',
      fulfillmentType: 'STOCK',
      categorySlug: 'gaming-chairs',
      images: [
        'https://res.cloudinary.com/demo/image/upload/v1/gamezone/cougar-chair.jpg',
      ],
      variants: [
        { sku: 'CGR-ARMOR-BLK', name: 'Black / Orange', priceEgp: 11500, compareAt: 12500, stock: 6 },
      ],
    },
    {
      name: 'DXRacer Gaming Chair RAZER Special Edition',
      slug: 'dxracer-razer-special-edition',
      brand: 'DXRacer',
      description: 'Official Razer Special Edition ergonomic racing-style gaming chair with lumbar support.',
      fulfillmentType: 'STOCK',
      categorySlug: 'gaming-chairs',
      images: [
        'https://res.cloudinary.com/poylhf6e/image/upload/v1796650831/gamezone/products/dxracer-razer.jpg',
      ],
      variants: [
        { sku: 'DXR-RZR-BLKGRN', name: 'Black / Razer Green', priceEgp: 15500, compareAt: 16800, stock: 5 },
      ],
    },
    {
      name: 'Game Seat GY013',
      slug: 'game-seat-gy013-black',
      brand: 'Game Seat',
      description: 'Comfortable high-back gaming seat with adjustable armrests and tilt mechanism.',
      fulfillmentType: 'STOCK',
      categorySlug: 'gaming-chairs',
      images: [
        'https://res.cloudinary.com/poylhf6e/image/upload/v1796650835/gamezone/products/gy013-chair.jpg',
      ],
      variants: [
        { sku: 'GS-GY013-BLK', name: 'Black / Red', priceEgp: 7900, compareAt: 8500, stock: 10 },
      ],
    },

    // Games
    {
      name: 'EA Sports FC 25',
      slug: 'ea-sports-fc-25',
      brand: 'EA Sports',
      description: 'Experience the next level of football realism with 5v5 Rush and FC IQ.',
      fulfillmentType: 'STOCK',
      categorySlug: 'games',
      images: [
        'https://res.cloudinary.com/demo/image/upload/v1/gamezone/fc25.jpg',
      ],
      variants: [
        { sku: 'FC25-PS5', name: 'PS5 Standard Edition', priceEgp: 3200, compareAt: 3500, stock: 30 },
        { sku: 'FC25-XBOX', name: 'Xbox Series X Edition', priceEgp: 3100, compareAt: null, stock: 20 },
      ],
    },
    {
      name: 'Marvel Spider-Man 2',
      slug: 'spider-man-2-ps5',
      brand: 'Sony',
      description: 'Swing, jump, and utilize the new Web Wings to travel across Marvel New York.',
      fulfillmentType: 'STOCK',
      categorySlug: 'games',
      images: [
        'https://res.cloudinary.com/demo/image/upload/v1/gamezone/spiderman2.jpg',
      ],
      variants: [
        { sku: 'SM2-PS5-STD', name: 'PS5 Standard Edition', priceEgp: 2900, compareAt: 3400, stock: 18 },
      ],
    },
    {
      name: 'Dragon Ball: Sparking! ZERO',
      slug: 'dragon-ball-sparking-zero',
      brand: 'Bandai Namco',
      description: 'Shake the earth. Break the heavens. Make yours the destructive power of the strongest fighters.',
      fulfillmentType: 'STOCK',
      categorySlug: 'games',
      images: [
        'https://res.cloudinary.com/demo/image/upload/v1/gamezone/db-sparking-zero.jpg',
      ],
      variants: [
        { sku: 'DBSZ-PS5', name: 'PS5 Standard Edition', priceEgp: 3300, compareAt: null, stock: 14 },
      ],
    },

    // Digital
    {
      name: 'Fortnite V-Bucks Card',
      slug: 'fortnite-vbucks',
      brand: 'Epic Games',
      description: 'Instant digital delivery for Fortnite V-Bucks redeemable on all platforms.',
      fulfillmentType: 'CODE',
      categorySlug: 'digital',
      images: [
        'https://res.cloudinary.com/poylhf6e/image/upload/v1796650842/gamezone/products/vbucks.jpg',
      ],
      variants: [
        { sku: 'VBUCKS-1000', name: '1,000 V-Bucks', priceEgp: 450, compareAt: null, stock: 50, codes: ['VB1K-AAAA-1111', 'VB1K-BBBB-2222'] },
        { sku: 'VBUCKS-2800', name: '2,800 V-Bucks', priceEgp: 1150, compareAt: 1250, stock: 30, codes: ['VB28-CCCC-3333'] },
      ],
    },
    {
      name: 'PlayStation Store Gift Card (US)',
      slug: 'psn-gift-card-us',
      brand: 'PlayStation',
      description: 'Add funds to your US PlayStation Network wallet instantly.',
      fulfillmentType: 'CODE',
      categorySlug: 'digital',
      images: [
        'https://res.cloudinary.com/poylhf6e/image/upload/v1796650840/gamezone/products/psn.jpg',
      ],
      variants: [
        { sku: 'PSN-US-10', name: '$10 US Store', priceEgp: 540, compareAt: null, stock: 50, codes: ['PSN10-AAAA-1111', 'PSN10-BBBB-2222'] },
        { sku: 'PSN-US-25', name: '$25 US Store', priceEgp: 1300, compareAt: null, stock: 40, codes: ['PSN25-XXXX-1111', 'PSN25-YYYY-2222'] },
        { sku: 'PSN-US-50', name: '$50 US Store', priceEgp: 2550, compareAt: null, stock: 25, codes: ['PSN50-ZZZZ-3333'] },
        { sku: 'PSN-US-100', name: '$100 US Store', priceEgp: 5000, compareAt: 5200, stock: 15, codes: ['PSN100-CCCC-4444'] },
      ],
    },
    {
      name: 'iTunes Gift Card (US)',
      slug: 'itunes-gift-card-25',
      brand: 'Apple',
      description: 'Redeemable on the US App Store, iTunes Store, Apple Music, and iCloud.',
      fulfillmentType: 'CODE',
      categorySlug: 'digital',
      images: [
        'https://res.cloudinary.com/poylhf6e/image/upload/v1796650836/gamezone/products/itunes.jpg',
      ],
      variants: [
        { sku: 'ITUNES-US-25', name: '$25 US Card', priceEgp: 1320, compareAt: null, stock: 30, codes: ['ITN25-BBBB-2222'] },
        { sku: 'ITUNES-US-10', name: '$10 US Card', priceEgp: 550, compareAt: null, stock: 40, codes: ['ITN10-AAAA-1111'] },
        { sku: 'ITUNES-US-50', name: '$50 US Card', priceEgp: 2600, compareAt: null, stock: 20, codes: ['ITN50-CCCC-3333'] },
      ],
    },
    {
      name: 'Roblox Robux Gift Card',
      slug: 'roblox-robux-card',
      brand: 'Roblox',
      description: 'Digital Robux card to upgrade your avatar and unlock in-game items.',
      fulfillmentType: 'CODE',
      categorySlug: 'digital',
      images: [
        'https://res.cloudinary.com/poylhf6e/image/upload/v1796650841/gamezone/products/robux.jpg',
      ],
      variants: [
        { sku: 'ROBUX-800', name: '800 Robux ($10)', priceEgp: 520, compareAt: null, stock: 45, codes: ['RBX-1111-AAAA'] },
      ],
    },
    {
      name: 'Xbox Game Pass Ultimate',
      slug: 'xbox-game-pass-ultimate',
      brand: 'Microsoft',
      description: 'Play hundreds of high-quality games on console, PC, and cloud.',
      fulfillmentType: 'CODE',
      categorySlug: 'digital',
      images: [
        'https://res.cloudinary.com/poylhf6e/image/upload/v1796650833/gamezone/products/game-pass.jpg',
      ],
      variants: [
        { sku: 'XGP-ULT-1M', name: '1 Month Subscription', priceEgp: 650, compareAt: 750, stock: 35, codes: ['XGP1M-AAAA-9999'] },
      ],
    },
  ];

  for (const p of productsData) {
    const product = await prisma.product.upsert({
      where: { slug: p.slug },
      update: { categoryId: categories[p.categorySlug].id },
      create: {
        name: p.name,
        slug: p.slug,
        brand: p.brand,
        description: p.description,
        fulfillmentType: p.fulfillmentType,
        categoryId: categories[p.categorySlug].id,
      },
    });

    // Replace product images so real Cloudinary URLs overwrite any old demo URLs
    await prisma.productImage.deleteMany({ where: { productId: product.id } });
    await prisma.productImage.createMany({
      data: p.images.map((url, idx) => ({
        productId: product.id,
        url,
        altText: p.name,
        isPrimary: idx === 0,
        sortOrder: idx,
      })),
    });

    for (const v of p.variants) {
      const variant = await prisma.productVariant.upsert({
        where: { sku: v.sku },
        update: { priceEgp: v.priceEgp, compareAt: v.compareAt },
        create: {
          productId: product.id,
          sku: v.sku,
          name: v.name,
          priceEgp: v.priceEgp,
          compareAt: v.compareAt,
        },
      });

      await prisma.inventory.upsert({
        where: { variantId: variant.id },
        update: {},
        create: { variantId: variant.id, quantity: v.stock },
      });

      if (v.codes) {
        for (const codeStr of v.codes) {
          await prisma.digitalCode.upsert({
            where: { code: codeStr },
            update: {},
            create: { variantId: variant.id, code: codeStr, status: 'AVAILABLE' },
          });
        }
      }
    }
  }

  console.log('✅ Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });