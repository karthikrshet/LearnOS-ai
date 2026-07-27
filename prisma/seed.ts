import { PrismaClient, Role } from "@prisma/client";

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const email = process.env.DEV_SUPER_ADMIN_EMAIL ?? "admin@learnos.local";

  await prisma.user.upsert({
    where: { email },
    update: { isActive: true, name: "LearnOS Development Admin", role: Role.SUPER_ADMIN },
    create: {
      email,
      name: "LearnOS Development Admin",
      role: Role.SUPER_ADMIN,
      emailVerified: true
    }
  });
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error: unknown) => {
    console.error("Database seed failed", error);
    await prisma.$disconnect();
    process.exitCode = 1;
  });
