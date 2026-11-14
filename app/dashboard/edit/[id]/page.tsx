"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
export default function EditProductPage() {
  const params = useParams();
  const id = params.id as string;
  const router = useRouter();
  const [form, setForm] = useState({ title: "", description: "", category: "Video Course", priceNGN: "", thumbnailUrl: "", fileUrl: "", status: "DRAFT" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    if (!id) return;
    fetch(`/api/products/${id}`).then(r => r.json()).then(d => { const p = d.product || d; if (p?.id) setForm({ title: p.title || "", description: p.description || "", category: p.category || "Video Course", priceNGN: String(p.priceNGN || ""), thumbnailUrl: p.thumbnailUrl || "", fileUrl: p.fileUrl || "", status: p.status || "DRAFT" }); setLoading(false); }).catch(() => setLoading(false));
  }, [id]);
  const save = async (e: any, publish = false) => {
    e.preventDefault(); setSaving(true); setMsg("");
    const payload = { title: form.title, description: form.description, category: form.category, priceNGN: Number(form.priceNGN), thumbnailUrl: form.thumbnailUrl, fileUrl: form.fileUrl, status: publish ? "PUBLISHED" : form.status };
    const res = await fetch(`/api/products/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
    const d = await res.json();
    if (!res.ok) { setMsg(d.error || "Save failed"); setSaving(false); return; }
    setMsg(publish ? "Published. Buyers can now see it in Marketplace." : "Saved."); setSaving(false);
    if (publish) setTimeout(() => router.push("/dashboard"), 1000);
  };
  if (loading) return <div className="mx-auto max-w-2xl px-4 py-16 text-center text-zinc-400">Loading product...</div>;
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-3xl font-black text-white">Edit Product</h1>
      <p className="mt-1 text-sm text-zinc-400">Update your product. Only you can edit it.</p>
      {msg && <p className="mt-4 rounded-xl bg-amber-400/10 p-3 text-sm font-bold text-amber-200">{msg}</p>}
      <form onSubmit={(e) => save(e, false)} className="mt-6 space-y-4">
        <div><label className="text-sm font-bold text-white">Title</label><input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} required className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white" /></div>
        <div><label className="text-sm font-bold text-white">Category</label><select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white"><option>Video Course</option><option>Ebook</option><option>Template</option><option>Music</option><option>Software</option><option>Photo Pack</option><option>Other</option></select></div>
        <div><label className="text-sm font-bold text-white">Price (NGN)</label><input type="number" value={form.priceNGN} onChange={e => setForm({ ...form, priceNGN: e.target.value })} required min={100} className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white" /></div>
        <div><label className="text-sm font-bold text-white">Description</label><textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} required rows={5} className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white" /></div>
        <div><label className="text-sm font-bold text-white">Cover Image URL (optional)</label><input value={form.thumbnailUrl} onChange={e => setForm({ ...form, thumbnailUrl: e.target.value })} placeholder="https://..." className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white" /></div>
        <div><label className="text-sm font-bold text-white">File URL (optional)</label><input value={form.fileUrl} onChange={e => setForm({ ...form, fileUrl: e.target.value })} placeholder="https://..." className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white" /></div>
        <div><label className="text-sm font-bold text-white">Status</label><select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} className="mt-1 w-full rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-white"><option value="DRAFT">DRAFT - Hidden</option><option value="PUBLISHED">PUBLISHED - Visible in Marketplace</option></select></div>
        <div className="flex gap-3">
          <button disabled={saving} className="flex-1 rounded-full border border-white/20 py-3 font-black text-white disabled:opacity-50">{saving ? "Saving..." : "Save Changes"}</button>
          <button type="button" onClick={(e) => save(e, true)} disabled={saving} className="flex-1 rounded-full bg-amber-400 py-3 font-black text-black disabled:opacity-50">Publish Now</button>
        </div>
      </form>
    </div>
  );
}