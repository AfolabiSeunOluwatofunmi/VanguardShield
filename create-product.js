const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
async function main() {
  const email = "timmygilded222@gmail.com";
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) { console.log("USER NOT FOUND"); return; }
  const product = await prisma.product.create({
    data: {
      creatorId: user.id,
      title: "Test Video Course",
      description: "Learn how to sell digital products on VanguardShield. Full video course for beginners in Nigeria.",
      category: "Video Course",
      priceNGN: 5000,
      thumbnailUrl: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800",
      fileUrl: "https://example.com/test-video.mp4",
      fileType: "VIDEO",
      status: "PUBLISHED",
    }
  });
  console.log("PRODUCT CREATED:");
  console.log("ID:", product.id);
  console.log("Title:", product.title);
  console.log("Price:", product.priceNGN);
  console.log("Status:", product.status);
  console.log("URL: http://localhost:3000/product/" + product.id);
  console.log("Marketplace: http://localhost:3000/marketplace");
}
main().catch(e => console.log("ERROR:", e.message)).finally(() => prisma.$disconnect());
