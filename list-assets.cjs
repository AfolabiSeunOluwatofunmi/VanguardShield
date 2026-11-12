const { PrismaClient } = require("@prisma/client");
(async () => {
  const p = new PrismaClient();
  const assets = await p.asset.findMany({ orderBy: { createdAt: "desc" }, take: 10, select: { id: true, title: true, status: true, fileSizeBytes: true, storageUrl: true } });
  assets.forEach(a => console.log(Number(a.fileSizeBytes) + " bytes | " + a.title + " | " + a.id + " | " + a.storageUrl));
  const licenses = await p.license.findMany({ orderBy: { createdAt: "desc" }, take: 5, select: { accessToken: true, assetId: true, status: true } });
  licenses.forEach(l => console.log("LICENSE " + l.accessToken + " -> asset " + l.assetId + " " + l.status));
  await p.$disconnect();
})();