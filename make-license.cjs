const { PrismaClient } = require("@prisma/client");
const { randomUUID } = require("crypto");
(async () => {
  const p = new PrismaClient();
  const assetId = "e199655d-8057-4755-afc5-368b47af6861";
  const token = randomUUID();
  try {
    const l = await p.license.create({ data: { assetId, accessToken: token, status: "ACTIVE", buyerEmail: "test@vanguard.local" } });
    console.log("NEW_LICENSE_TOKEN=" + l.accessToken);
  } catch (e) { console.log("CREATE_FAILED: " + e.message); }
  await p.$disconnect();
})();