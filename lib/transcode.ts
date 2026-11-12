import ffmpeg from "fluent-ffmpeg";
import fs from "fs";
import path from "path";

// DO NOT import ffmpeg-static directly - Next.js breaks it.
// Use the real file in node_modules.
const ffmpegPath = path.join(process.cwd(), "node_modules", "ffmpeg-static", "ffmpeg.exe");
ffmpeg.setFfmpegPath(ffmpegPath);

export function transcodeToHLS(inputPath: string, outputDir: string): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const playlistPath = path.join(outputDir, "playlist.m3u8");

    console.log(`[FFmpeg] Using: ${ffmpegPath}`);
    console.log(`[FFmpeg] Input: ${inputPath}`);
    console.log(`[FFmpeg] Output: ${playlistPath}`);

    ffmpeg(inputPath)
      .outputOptions([
        "-profile:v baseline",
        "-level 3.0",
        "-start_number 0",
        "-hls_time 10",
        "-hls_list_size 0",
        "-f hls",
      ])
      .videoCodec("libx264")
      .audioCodec("aac")
      .audioBitrate("128k")
      .audioChannels(2)
      .output(playlistPath)
      .on("start", (cmd) => console.log("[FFmpeg] Started:", cmd))
      .on("progress", (p) => {
        if (p.percent) console.log(`[FFmpeg] ${Math.round(p.percent)}%`);
      })
      .on("end", () => {
        console.log(`[FFmpeg] Success: ${playlistPath}`);
        resolve(playlistPath);
      })
      .on("error", (err, stdout, stderr) => {
        console.error("[FFmpeg] Error:", err.message);
        console.error("[FFmpeg] stderr:", stderr);
        reject(new Error(`ffmpeg failed: ${err.message}`));
      })
      .run();
  });
}