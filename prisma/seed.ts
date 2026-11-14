import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding VanguardShield test data...");
  await prisma.user.deleteMany({ where: { email: { in: ["creator@test.com", "buyer@test.com", "admin@test.com"] } } });

  const passwordHash = await bcrypt.hash("123456", 10);

  const creator = await prisma.user.create({
    data: { name: "Timmy Creator", email: "creator@test.com", passwordHash, role: "USER", plan: "PRO", emailVerified: new Date() } as any,
  });
  console.log("✅ Creator:", creator.email, "/ pass: 123456");

  const buyer = await prisma.user.create({
    data: { name: "Ada Buyer", email: "buyer@test.com", passwordHash, role: "USER", plan: "FREE", emailVerified: new Date() } as any,
  });
  console.log("✅ Buyer:", buyer.email, "/ pass: 123456");

  const admin = await prisma.user.create({
    data: { name: "Vanguard Admin", email: "admin@test.com", passwordHash, role: "ADMIN", plan: "PREMIUM", emailVerified: new Date() } as any,
  });
  console.log("✅ Admin:", admin.email, "/ pass: 123456");

  const p1 = await prisma.product.create({
    data: {
      title: "How to Make Money with Digital Products (Ebook)",
      description: "Complete guide: find idea, create, price, sell on VanguardShield. Includes templates.",
      category: "EBOOK",
      priceNGN: 5000,
      fileType: "PDF",
      fileSizeBytes: 2500000,
      status: "PUBLISHED",
      salesCount: 12,
      avgRating: 4.8,
      reviewCount: 5,
      maxDevices: 3,
      creatorId: creator.id,
    } as any,
  });

  const p2 = await prisma.product.create({
    data: {
      title: "Ultimate Instagram Template Pack",
      description: "100+ Canva templates for creators. Reels, posts, stories. Instant download.",
      category: "TEMPLATE",
      priceNGN: 8000,
      fileType: "ZIP",
      fileSizeBytes: 15000000,
      status: "PUBLISHED",
      salesCount: 8,
      avgRating: 4.9,
      reviewCount: 3,
      maxDevices: 2,
      creatorId: creator.id,
    } as any,
  });

  console.log("✅ Products:", p1.title, "|", p2.title);
  console.log("\n🎉 DONE! Login with:");
  console.log("Creator: creator@test.com / 123456");
  console.log("Buyer:   buyer@test.com / 123456");
}

main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());