import path from "path";
import fs from "fs";
import { transcodeToHLS } from "@/lib/transcode";

export async function processVideoToHLS(
  rawFilePath: string,
  assetId: string
): Promise<string> {
  const outputDir = path.join(
    process.cwd(),
    "public",
    "uploads",
    "processed",
    assetId
  );

  const playlistPath = await transcodeToHLS(rawFilePath, outputDir);

  if (!fs.existsSync(playlistPath)) {
    throw new Error(`HLS playlist was not created at ${playlistPath}`);
  }

  return `/uploads/processed/${assetId}/playlist.m3u8`;
}