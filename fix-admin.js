const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
async function main() {
  const email = "timmygilded222@gmail.com";
  const updated = await prisma.user.update({ where: { email }, data: { role: "ADMIN", plan: "PRO", isVerified: true } });
  console.log("UPDATED:", updated.email, "| Plan:", updated.plan, "| Role:", updated.role, "| Verified:", updated.isVerified);
}
main().catch(e => console.log("ERROR:", e.message)).finally(() => prisma.$disconnect());
