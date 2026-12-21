"use client";
import { useEffect, useRef, useState } from "react";
import { Send, Bot, User } from "lucide-react";

type Msg = { role: "user" | "assistant"; content: string };
const QUICK = ["How do I upgrade to PRO?", "How do I upload a product?", "How do I get payout?", "How does refund work?", "How do I access my purchased file?"];

export default function SupportPage() {
  const [messages, setMessages] = useState<Msg[]>([{ role: "assistant", content: "Welcome to VanguardShield Support. Our Support AI is available 24/7. Please ask about plan upgrades, product uploads, payouts, refunds, or access to your purchased products." }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  async function send(text?: string) {
    const message = (text || input).trim();
    if (!message || loading) return;
    const next = [...messages, { role: "user" as const, content: message }];
    setMessages(next); setInput(""); setLoading(true);
    try {
      const r = await fetch("/api/support", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message, history: next.slice(-8) }) });
      const d = await r.json().catch(() => ({}));
      setMessages([...next, { role: "assistant", content: d.reply || "I am unable to provide an answer at the moment. Please try again, or ask about upgrades, uploads, payouts, or refunds." }]);
    } catch {
      setMessages([...next, { role: "assistant", content: "A network error occurred. Please check your connection and try again. For urgent matters, please submit a support ticket from your Dashboard." }]);
    } finally { setLoading(false); }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="text-center">
        <span className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">24/7 Support AI</span>
        <h1 className="mt-2 text-3xl font-black text-white">VanguardShield Support Center</h1>
        <p className="mt-2 text-sm text-zinc-400">Instant answers on DRM licensing, Paystack payment, creator payout and downloads.</p>
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {QUICK.map(q => <button key={q} onClick={() => send(q)} className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold text-zinc-200 hover:border-amber-400/40 hover:text-amber-300">{q}</button>)}
      </div>

      <div className="mt-6 overflow-hidden rounded-3xl border border-white/10 bg-[#12121C]">
        <div className="max-h-[520px] space-y-4 overflow-y-auto p-4 sm:p-6">
          {messages.map((m, i) => (
            <div key={i} className={m.role === "user" ? "flex justify-end gap-2" : "flex justify-start gap-2"}>
              {m.role === "assistant" && <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-400 text-black"><Bot size={16} /></span>}
              <div className={m.role === "user" ? "max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-amber-400 px-4 py-3 text-sm font-semibold text-black" : "max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-bl-md bg-white/5 px-4 py-3 text-sm leading-relaxed text-zinc-100"}>{m.content}</div>
              {m.role === "user" && <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white"><User size={16} /></span>}
            </div>
          ))}
          {loading && <p className="text-sm text-zinc-400">Support AI is typing...</p>}
          <div ref={bottomRef} />
        </div>
        <form onSubmit={e => { e.preventDefault(); send(); }} className="flex gap-2 border-t border-white/10 p-3 sm:p-4">
          <input value={input} onChange={e => setInput(e.target.value)} placeholder="Ask Support AI anything..." className="min-w-0 flex-1 rounded-full border border-white/10 bg-black/40 px-4 py-3 text-sm text-white outline-none placeholder:text-zinc-500 focus:border-amber-400/60" />
          <button disabled={loading || !input.trim()} className="flex shrink-0 items-center gap-2 rounded-full bg-gradient-to-r from-amber-400 to-yellow-500 px-5 py-3 text-sm font-black text-black disabled:opacity-50"><Send size={16} /> Send</button>
        </form>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
          <h3 className="font-bold text-white">How do I access my purchased file?</h3>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">After successful Paystack payment, go to My Orders / Library to access your secure product. Please keep your login credentials secure. Your licence is linked to your account.</p>
        </div>
        <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-6">
          <h3 className="font-bold text-white">When are creator payouts settled?</h3>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">Creators earn 90% of each sale. You may request a payout from your Dashboard once your balance reaches NGN 10,000. Payouts are processed to Nigerian bank accounts.</p>
        </div>
      </div>
    </div>
  );
}

