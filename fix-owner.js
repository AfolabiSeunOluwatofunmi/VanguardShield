const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
async function main() {
  const email = "timmygilded222@gmail.com";
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) { console.log("USER NOT FOUND:", email); console.log("Register first at /register, then run this again"); return; }
  console.log("Found user:", user.email, "plan:", user.plan, "role:", user.role);
  const data = {};
  // Try all possible field names - Prisma will ignore unknown if we check
  if ("isVerified" in user) data.isVerified = true;
  if ("emailVerified" in user) data.emailVerified = true;
  if ("verified" in user) data.verified = true;
  data.plan = "PRO";
  data.role = "ADMIN";
  const updated = await prisma.user.update({ where: { email }, data });
  console.log("UPDATED:", updated.email, "plan:", updated.plan, "role:", updated.role, "isVerified:", updated.isVerified);
  console.log("SUCCESS - You are now PRO + Verified + ADMIN");
}
main().catch(e => { console.log("ERROR:", e.message); }).finally(() => prisma.$disconnect());
