const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const FIXES = [
  ['microsoft flight simulator', 'Microsoft Flight Simulator'],
  ["Baldur's Gate III", "Baldur's Gate 3"],
  ['Lego Batman: Legacy of the Dark Knight', 'LEGO Batman: Legacy of the Dark Knight'],
];

async function main() {
  for (const [from, to] of FIXES) {
    const res = await prisma.product.updateMany({
      where: { name: { equals: from, mode: 'insensitive' } },
      data: { name: to },
    });
    console.log(`${from} -> ${to}: ${res.count} updated`);
  }
}

main().finally(() => prisma.$disconnect());