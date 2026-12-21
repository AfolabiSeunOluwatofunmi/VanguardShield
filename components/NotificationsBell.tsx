"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";

export default function NotificationsBell() {
  const [notifs, setNotifs] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/notifications")
      .then(r => r.json())
      .then(d => setNotifs(d.notifications || []))
      .catch(() => setNotifs([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-sm font-black text-white hover:bg-white/10"
        aria-label="Notifications"
      >
        <Bell size={18} />
        {notifs.length > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-black text-white">
            {notifs.length}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-50 w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-3xl border border-white/10 bg-[#12121C] p-0 shadow-2xl shadow-black/60">
          <div className="border-b border-white/10 px-5 py-4">
            <p className="font-black text-white">Notifications</p>
            <p className="text-xs text-zinc-400">{loading ? "Loading..." : notifs.length === 0 ? "No new notifications" : `${notifs.length} new`}</p>
          </div>
          <div className="max-h-[320px] overflow-y-auto p-2">
            {notifs.length === 0 ? (
              <div className="p-4 text-center">
                <p className="text-sm text-zinc-300">No notifications yet.</p>
                <p className="mt-1 text-xs leading-relaxed text-zinc-500">Buy, sell, or login - they will appear here.</p>
              </div>
            ) : (
              notifs.map((n: any) => (
                <div key={n.id} className="rounded-2xl p-3 hover:bg-white/5">
                  <p className="text-sm font-bold text-white">{n.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-zinc-400">{n.message}</p>
                </div>
              ))
            )}
          </div>
          <div className="border-t border-white/10 p-3">
            <Link href="/support" onClick={() => setOpen(false)} className="block rounded-full bg-white/5 py-2.5 text-center text-xs font-black text-amber-300 hover:bg-white/10">
              Need help? Open Support AI
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
