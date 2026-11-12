"use client";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

// ============================================================
// /watch/[token] — VanguardShield Enterprise Watch Page
// V3: No token on screen, masked email only, moving watermark,
// real Watch API, typed errors, anti-download hardening.
// ============================================================

type WatchData = {
  status: "success";
  asset: { id: string; title: string; status: string; durationSec: number | null; isWatermarked: boolean };
  streamUrl: string;
  buyerEmailMasked: string;
  maxDevices: number;
  activeDevices: number;
};
type WatchError = { status: "error"; error: string; code: string };

const CODE_UI: Record<string, { title: string; hint: string }> = {
  INVALID_TOKEN: { title: "Invalid Link", hint: "This link is invalid. Contact the creator for a new link." },
  REVOKED: { title: "Link Revoked", hint: "The creator revoked this link. Contact them if this was a mistake." },
  EXPIRED: { title: "Link Expired", hint: "This link has expired. Contact the creator to renew it." },
  DEVICE_LIMIT: { title: "Device Limit Reached", hint: "This link is already used on the maximum devices. Ask the creator to revoke an old device." },
  NOT_AVAILABLE: { title: "Video Not Available", hint: "This video is still processing. Try again in a few minutes." },
  SERVER_ERROR: { title: "Something Went Wrong", hint: "Failed to load video. Refresh and try again." },
};

// Watermark moves every 8s — screenshot = buyer identified, can't crop it out
const WATERMARK_POS = [
  "top-3 right-3",
  "bottom-14 left-3",
  "top-3 left-3",
  "bottom-14 right-3",
  "top-1/2 left-3 -translate-y-1/2",
  "top-1/2 right-3 -translate-y-1/2",
] as const;

export default function SecureWatchPage() {
  const params = useParams();
  const token = params.token as string;
  const [data, setData] = useState<WatchData | null>(null);
  const [error, setError] = useState<WatchError | null>(null);
  const [loading, setLoading] = useState(true);
  const [wmIndex, setWmIndex] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);

  // 1. Load via Watch API — registers device, validates license. Never hardcode token.
  useEffect(() => {
    if (!token) { setError({ status: "error", error: "Invalid link.", code: "INVALID_TOKEN" }); setLoading(false); return; }
    let cancelled = false;
    fetch(`/api/watch/${token}`, { cache: "no-store" })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (cancelled) return;
        if (!r.ok || j.status === "error") setError({ status: "error", error: j.error || "Failed to load video.", code: j.code || "SERVER_ERROR" });
        else setData(j as WatchData);
      })
      .catch(() => { if (!cancelled) setError({ status: "error", error: "Network error.", code: "SERVER_ERROR" }); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [token]);

  // 2. Moving watermark
  useEffect(() => {
    if (!data) return;
    const t = setInterval(() => setWmIndex((i) => (i + 1) % WATERMARK_POS.length), 8000);
    return () => clearInterval(t);
  }, [data]);

  // 3. Anti-download: block save / view-source / print / devtools shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && ["s", "u", "p"].includes(k)) e.preventDefault();
      if (e.key === "F12") e.preventDefault();
    };
    const onContext = (e: MouseEvent) => e.preventDefault();
    document.addEventListener("keydown", onKey);
    document.addEventListener("contextmenu", onContext);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("contextmenu", onContext); };
  }, []);

  if (loading) return <Shell><div className="w-full max-w-5xl aspect-video animate-pulse rounded-2xl bg-slate-900" /><p className="mt-4 text-sm text-slate-400 animate-pulse">Loading secure video…</p></Shell>;

  if (error) {
    const ui = CODE_UI[error.code] ?? CODE_UI.SERVER_ERROR;
    return (
      <Shell>
        <div className="w-full max-w-lg rounded-2xl border border-red-500/20 bg-red-500/5 p-8 text-center">
          <p className="text-lg font-bold text-white">{ui.title}</p>
          <p className="mt-2 text-sm text-slate-400">{error.error}</p>
          <p className="mt-1 text-xs text-slate-500">{ui.hint}</p>
          <p className="mt-4 font-mono text-[10px] text-slate-600">Code: {error.code}</p>
          <button onClick={() => window.location.reload()} className="mt-6 rounded-lg bg-amber-500 px-4 py-2 text-sm font-bold text-black hover:bg-amber-400">Retry</button>
        </div>
      </Shell>
    );
  }
  if (!data) return null;

  return (
    <main className="min-h-screen bg-[#070B14] text-slate-100 flex flex-col items-center p-4 sm:p-6 select-none" onContextMenu={(e) => e.preventDefault()}>
      <div className="w-full max-w-5xl flex flex-wrap justify-between gap-3 items-center mb-4">
        <div className="min-w-0">
          <h1 className="truncate text-sm font-bold text-white">{data.asset.title}</h1>
          <p className="text-xs text-slate-500">Licensed to <span className="font-mono text-amber-400">{data.buyerEmailMasked}</span> • {data.activeDevices}/{data.maxDevices} devices</p>
        </div>
        <span className="flex items-center gap-2 rounded-lg border border-amber-500/20 bg-slate-900 px-3 py-1 font-mono text-xs text-amber-400">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" /> VanguardShield Protected
        </span>
      </div>

      <div className="relative w-full max-w-5xl aspect-video overflow-hidden rounded-2xl border border-slate-800 bg-black shadow-2xl">
        <video
          ref={videoRef}
          className="absolute inset-0 h-full w-full object-contain"
          controls
          controlsList="nodownload noplaybackrate noremoteplayback"
          disablePictureInPicture
          disableRemotePlayback
          onContextMenu={(e) => e.preventDefault()}
          src={data.streamUrl}
          preload="metadata"
          playsInline
        />
        {/* Moving watermark — masked email only, never raw email, never token */}
        <div className={`pointer-events-none absolute ${WATERMARK_POS[wmIndex]} rounded bg-black/50 px-2 py-1 font-mono text-[10px] text-white/70 backdrop-blur-sm transition-all duration-500`}>
          {data.buyerEmailMasked} • VanguardShield
        </div>
      </div>
      <p className="mt-4 max-w-md text-center text-[11px] text-slate-500">Protected by VanguardShield. Do not share this link. Your device is registered to this license.</p>
    </main>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return <main className="flex min-h-screen select-none flex-col items-center justify-center bg-[#070B14] p-6 text-slate-100" onContextMenu={(e) => e.preventDefault()}>{children}</main>;
}