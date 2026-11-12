'use strict';

const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const ffmpeg = require('fluent-ffmpeg');
const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;

const app = express();
const PORT = Number(process.env.PORT || 4000);
const ROOT = __dirname;
const UPLOAD_DIR = path.resolve(ROOT, process.env.UPLOAD_DIR || 'uploads');
const PROCESSED_DIR = path.join(UPLOAD_DIR, 'processed');
const PUBLIC_DIR = path.join(ROOT, 'public');
const JWT_SECRET = process.env.JWT_SECRET || 'vanguardshield_secret_2026'; // Development fallback only.
const TOKEN_TTL_SECONDS = 60;

for (const dir of [UPLOAD_DIR, PROCESSED_DIR, PUBLIC_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}
ffmpeg.setFfmpegPath(ffmpegPath);

const videos = [];
const logs = [];

function addLog(action, details = {}) {
  logs.unshift({
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    action,
    ip: details.ip || 'unknown',
    video: details.video || '',
    details: details.details || ''
  });
  if (logs.length > 500) logs.length = 500;
}

function clientIp(req) {
  // Do not trust X-Forwarded-For unless a trusted reverse proxy is configured.
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function escapeDrawtext(value) {
  // FFmpeg drawtext escaping for text values (backslash, colon, quote, percent, comma, brackets).
  return String(value)
    .replace(/\\/g, '\\\\\\\\')
    .replace(/:/g, '\\:')
    .replace(/'/g, "\\\\'")
    .replace(/%/g, '\\\\%')
    .replace(/,/g, '\\,')
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]')
    .replace(/\r?\n/g, ' ');
}

function configuredFont() {
  const fromEnv = process.env.FONT_FILE;
  if (fromEnv) return fromEnv;
  if (process.platform === 'win32') return 'C\\:/Windows/Fonts/arial.ttf';
  // Useful for local development on Linux/macOS; install a compatible font if absent.
  const candidates = [
    '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
    '/Library/Fonts/Arial.ttf'
  ];
  return candidates.find(p => fs.existsSync(p)) || '';
}

function drawtextFontOption(font) {
  if (!font) return '';
  // FFmpeg filter syntax needs the drive colon escaped on Windows.
  return `fontfile='${font.replace(/\\/g, '/').replace(/^([A-Za-z]):/, '$1\\\\:')}'`;
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.mp4';
    cb(null, `incoming_${Date.now()}_${crypto.randomBytes(5).toString('hex')}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('video/')) return cb(new Error('Only video files are accepted.'));
    cb(null, true);
  }
});

app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));
app.use(express.static(PUBLIC_DIR));

function signVideo(video) {
  const token = jwt.sign(
    { videoId: video.id, filename: video.filename },
    JWT_SECRET,
    { expiresIn: TOKEN_TTL_SECONDS, issuer: 'vanguardshield' }
  );
  return { ...video, signedUrl: `/api/stream/${encodeURIComponent(token)}`, expiresIn: TOKEN_TTL_SECONDS };
}

app.get('/api/videos', (_req, res) => {
  res.json(videos.map(v => v.externalUrl ? v : signVideo(v)));
});

app.get('/api/logs', (_req, res) => res.json(logs));

app.get('/api/stream/:token', (req, res) => {
  let payload;
  try {
    payload = jwt.verify(req.params.token, JWT_SECRET, { issuer: 'vanguardshield' });
  } catch (err) {
    addLog('STREAM_DENIED', { ip: clientIp(req), details: err.name === 'TokenExpiredError' ? 'Signed URL expired' : 'Invalid signed URL' });
    return res.status(403).json({ error: 'Signed URL is invalid or expired. Refresh the video list.' });
  }

  const filename = path.basename(String(payload.filename || ''));
  const video = videos.find(v => v.id === payload.videoId && v.filename === filename);
  if (!video) {
    addLog('STREAM_DENIED', { ip: clientIp(req), details: 'Video not found or no longer available' });
    return res.status(403).json({ error: 'Video access denied.' });
  }

  const filePath = path.join(PROCESSED_DIR, filename);
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'Processed video not found.' });

  addLog('STREAM_GRANTED', { ip: clientIp(req), video: video.title, details: 'Signed URL accepted' });
  res.setHeader('Cache-Control', 'no-store, private');
  res.setHeader('Content-Type', 'video/mp4');
  res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
  res.sendFile(filePath);
});

app.post('/api/upload', upload.single('video'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Choose a video file.' });
  const title = String(req.body.title || path.parse(req.file.originalname).name).trim().slice(0, 120);
  if (!title) {
    fs.rmSync(req.file.path, { force: true });
    return res.status(400).json({ error: 'A video title is required.' });
  }

  const timestamp = Date.now();
  const outputName = `secured_${timestamp}.mp4`;
  const outputPath = path.join(PROCESSED_DIR, outputName);
  const font = configuredFont();
  const fontOpt = drawtextFontOption(font);
  const fontPrefix = fontOpt ? `${fontOpt}:` : '';
  const safeTitle = escapeDrawtext(title);
  const top = `${fontPrefix}text='VANGUARD SECURED %{localtime}':fontcolor=white@0.8:fontsize=32:box=1:boxcolor=black@0.82:boxborderw=12:x=24:y=24`;
  const bottom = `${fontPrefix}text='IP TRACKED - ${safeTitle} - DO NOT SHARE':fontcolor=yellow@0.9:fontsize=26:box=1:boxcolor=black@0.88:boxborderw=12:x=(w-text_w)/2:y=h-text_h-28`;

  try {
    await new Promise((resolve, reject) => {
      ffmpeg(req.file.path)
        .videoCodec('libx264')
        .outputOptions(['-crf 28', '-preset fast', '-pix_fmt yuv420p', '-movflags +faststart'])
        .videoFilters([
          'scale=trunc(iw*0.5/2)*2:trunc(ih*0.5/2)*2',
          `drawtext=${top}`,
          `drawtext=${bottom}`
        ])
        .noAudio(false)
        .format('mp4')
        .on('end', resolve)
        .on('error', reject)
        .save(outputPath);
    });

    fs.rmSync(req.file.path, { force: true });
    const video = {
      id: crypto.randomUUID(),
      title,
      filename: outputName,
      originalName: req.file.originalname,
      size: fs.statSync(outputPath).size,
      createdAt: new Date().toISOString(),
      ip: clientIp(req)
    };
    videos.unshift(video);
    addLog('VIDEO_PROCESSED', { ip: clientIp(req), video: title, details: `Watermark burned into ${outputName}` });
    res.status(201).json({ message: 'Video secured successfully.', video: signVideo(video) });
  } catch (err) {
    fs.rmSync(outputPath, { force: true });
    fs.rmSync(req.file.path, { force: true });
    addLog('PROCESSING_FAILED', { ip: clientIp(req), video: title, details: err.message });
    res.status(500).json({ error: 'FFmpeg processing failed.', details: err.message });
  }
});

// Legacy URL-add method. Remote URLs are displayed as external sources and are not re-encoded.
app.post('/api/videos', (req, res) => {
  const title = String(req.body.title || '').trim().slice(0, 120);
  const url = String(req.body.url || '').trim();
  let parsed;
  try { parsed = new URL(url); } catch { return res.status(400).json({ error: 'Enter a valid video URL.' }); }
  if (!['http:', 'https:'].includes(parsed.protocol)) return res.status(400).json({ error: 'Only HTTP(S) URLs are accepted.' });
  if (!title) return res.status(400).json({ error: 'A title is required.' });
  const video = { id: crypto.randomUUID(), title, externalUrl: url, filename: null, createdAt: new Date().toISOString() };
  videos.unshift(video);
  addLog('EXTERNAL_URL_ADDED', { ip: clientIp(req), video: title, details: 'External URL registered; not locally watermarked' });
  res.status(201).json(video);
});

app.get('/api/health', (_req, res) => res.json({ status: 'ok', ffmpeg: ffmpegPath, processedDirectory: PROCESSED_DIR }));

app.use((err, _req, res, _next) => {
  const status = err instanceof multer.MulterError ? 400 : 400;
  res.status(status).json({ error: err.message || 'Request failed.' });
});

app.listen(PORT, () => {
  console.log(`VanguardShield Enterprise listening at http://localhost:${PORT}`);
  console.log(`Processed videos: ${PROCESSED_DIR}`);
});
