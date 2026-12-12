const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Old seeded games to hide from the store
const NAMES_TO_HIDE = [
  'EA Sports FC 25',
  'Marvel Spider-Man 2',
  'Dragon Ball: Sparking! ZERO',
];

async function main() {
  const result = await prisma.product.updateMany({
    where: { name: { in: NAMES_TO_HIDE } },
    data: { isActive: false },
  });
  console.log(`Hidden ${result.count} products.`);
}

main()
  .catch((err) => {
    console.error(err.message);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());