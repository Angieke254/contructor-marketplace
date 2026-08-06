// Seeds three demo users so you can log in immediately after migrate.
// Password for all: "password123"
import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);

  const client = await prisma.user.upsert({
    where: { email: "client@demo.com" },
    update: {},
    create: {
      name: "Demo Client",
      email: "client@demo.com",
      passwordHash,
      role: Role.CLIENT,
      phone: "+254700000001",
    },
  });

  const contractor = await prisma.user.upsert({
    where: { email: "contractor@demo.com" },
    update: {},
    create: {
      name: "Demo Contractor",
      email: "contractor@demo.com",
      passwordHash,
      role: Role.CONTRACTOR,
      phone: "+254700000002",
      contractorProfile: {
        create: {
          trade: "Electrician",
          bio: "Licensed electrician with 10 years of residential and commercial experience.",
          hourlyRate: 1500,
          location: "Nairobi",
          verified: true,
        },
      },
    },
  });

  const admin = await prisma.user.upsert({
    where: { email: "admin@demo.com" },
    update: {},
    create: {
      name: "Demo Admin",
      email: "admin@demo.com",
      passwordHash,
      role: Role.ADMIN,
    },
  });

  console.log("Seeded:", { client: client.email, contractor: contractor.email, admin: admin.email });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
