// Seed a role=null user for /onboarding smoke tests.
// Run with: node scripts/seed-role-null.js (from project root).
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

(async () => {
  const prisma = new PrismaClient();
  const email = 'roenull@demo.com';
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    await prisma.user.delete({ where: { email } });
    console.log('Deleted existing', email);
  }
  const hash = await bcrypt.hash('password123', 10);
  const u = await prisma.user.create({
    data: {
      name: 'Roe Null',
      email,
      passwordHash: hash,
      role: null,
    },
  });
  console.log('Seeded', u.email, 'role =', u.role);
  await prisma.$disconnect();
})();
