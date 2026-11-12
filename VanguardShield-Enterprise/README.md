# VanguardShield Enterprise

A local Node.js/Express video-processing demo with FFmpeg-burned visible watermarks, 60-second JWT stream URLs, an in-memory video catalogue, and an offline frontend.

## Requirements

- Node.js 18+
- Windows (the requested default font is `C:\Windows\Fonts\arial.ttf`) or a system with a compatible TrueType font
- FFmpeg binary supplied by `@ffmpeg-installer/ffmpeg`

## Run on Windows

```powershell
cd D:\vanguardshield
npm install
Copy-Item .env.example .env
npm start
```

Open http://localhost:4000. The processed output directory resolves to `D:\vanguardshield\uploads\processed` when the project is installed at that path.

The app creates `uploads` and `uploads/processed` automatically. The original upload is deleted after successful processing. Failed input/output files are cleaned up as well.

## Configuration

Set a strong, random `JWT_SECRET` in `.env` before use. The requested `vanguardshield_secret_2026` fallback is for local demonstration only and must not be used in production. `FONT_FILE` defaults to the Windows Arial path on Windows. If your Windows installation stores Arial elsewhere, set the correct path in `.env`. On Linux/macOS, set `FONT_FILE` to an installed `.ttf` font path.

## API

- `GET /api/videos` — catalogue; local files receive fresh signed stream URLs (60-second expiry).
- `GET /api/logs` — recent in-memory events.
- `GET /api/stream/:token` — verifies JWT and serves the processed MP4.
- `POST /api/upload` — multipart form fields `video` and `title`; transcodes and burns in two overlays.
- `POST /api/videos` — legacy external URL registration (`{ "title": "...", "url": "https://..." }`). External URLs are **not** downloaded, transcoded, or watermarked.

## Processing profile

- H.264 / `libx264`, CRF 28, preset `fast`
- 50% dimensions (rounded down to even dimensions)
- Top-left white `VANGUARD SECURED` + local time overlay
- Bottom-centre yellow `IP TRACKED - <title> - DO NOT SHARE` overlay
- Both overlays are burned into the encoded video frames.

## Important security limitations

This is **not full DRM**. A short-lived URL limits the access window but does not stop a viewer from saving bytes while authorized, sharing a URL during its lifetime, or capturing decoded playback. Browser-side right-click/keyboard restrictions and tab blur are deterrents only; websites cannot reliably detect or prevent operating-system screen recording. The in-memory catalogue and logs are lost when the server restarts, and the app is intended as a local prototype.

Before production use, add persistent storage, authentication/authorization, rate limiting, HTTPS, secure secret management, upload scanning and quotas, audit-log persistence, access revocation, range-request support, and a real DRM provider (Widevine/FairPlay/PlayReady) if commercial-grade content protection is required. Configure trusted proxy handling before relying on client IP addresses.
