'use client';

import { useState, useEffect } from 'react';

interface Product {
  id: string;
  title: string;
  description: string;
  category: string;
  priceNGN: number;
  coverImage: string | null;
  creator: {
    name: string;
  };
}

export default function MarketplacePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [buyingId, setBuyingId] = useState('');
  const [addedId, setAddedId] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const res = await fetch('/api/products');
      const data = await res.json();
      if (res.ok) {
        setProducts(data.products || []);
      } else {
        setError(data.error || 'Failed to load products');
      }
    } catch (err) {
      setError('Network error while loading marketplace.');
    } finally {
      setLoading(false);
    }
  };

  const handleBuyNow = async (productId: string) => {
    setError('');
    setBuyingId(productId);

    try {
      const res = await fetch('/api/checkout/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to initialize checkout');
      }

      window.location.href = data.authorizationUrl;
    } catch (err: any) {
      setError(err.message);
      setBuyingId('');
    }
  };

  const handleAddToCart = (product: Product) => {
    try {
      const raw = localStorage.getItem('vanguardshield_cart');
      const cart = raw ? JSON.parse(raw) : [];
      const items = Array.isArray(cart) ? cart : [];
      if (!items.some((item: any) => item.id === product.id)) {
        items.push({ id: product.id, title: product.title, priceNGN: product.priceNGN, category: product.category });
        localStorage.setItem('vanguardshield_cart', JSON.stringify(items));
      }
      setAddedId(product.id);
      setTimeout(() => setAddedId(''), 2000);
    } catch {
      setError('Could not add this item to your cart.');
    }
  };

  const filteredProducts = products.filter(
    (p) =>
      p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen py-14 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-10">
        {/* Header & Search Bar */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/[0.08] pb-8">
          <div className="space-y-2">
            <span className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-cyan-400">
              Verified Digital Catalog
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
              Enterprise Marketplace
            </h1>
            <p className="text-sm text-slate-400 max-w-xl">
              Instant cryptographic delivery. Every asset is protected by VanguardShield DRM and verified creator licensing.
            </p>
          </div>

          <div className="w-full md:w-80">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search assets, categories..."
              className="w-full px-4 py-3 rounded-2xl bg-[#0D1322] border border-white/10 text-sm text-white placeholder-slate-500 focus:border-cyan-400 focus:outline-none transition"
            />
          </div>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm max-w-xl mx-auto text-center">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center py-24 text-slate-400 font-mono text-sm">
            Decrypting marketplace catalog...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="glass-panel text-center py-20 rounded-3xl max-w-xl mx-auto p-8 space-y-4">
            <p className="text-slate-300 font-semibold">No matching digital assets found.</p>
            <p className="text-xs text-slate-500">Creators can publish new encrypted products from the Creator Vault.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="glass-panel glass-panel-hover rounded-3xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-video bg-[#080C16] relative overflow-hidden border-b border-white/[0.06]">
                    {product.coverImage ? (
                      <img src={product.coverImage} alt={product.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-cyan-500/20 via-blue-600/20 to-amber-500/20 text-cyan-300 font-mono font-black text-2xl">
                        VS // DRM
                      </div>
                    )}
                    <span className="absolute top-3 left-3 bg-[#060911]/85 backdrop-blur-md border border-white/10 text-cyan-300 text-[10px] font-mono font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                      {product.category}
                    </span>
                    <span className="absolute bottom-3 right-3 bg-emerald-500/20 backdrop-blur-md border border-emerald-500/30 text-emerald-300 text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-md">
                      DRM PROTECTED
                    </span>
                  </div>

                  <div className="p-6 space-y-2.5">
                    <h3 className="text-lg font-bold text-white leading-snug">{product.title}</h3>
                    <p className="text-xs font-mono text-slate-400">
                      Creator: <span className="text-slate-200">{product.creator?.name || 'Verified Publisher'}</span>
                    </p>
                    <p className="text-sm text-slate-400 line-clamp-2 pt-1">
                      {product.description || 'Enterprise digital asset with instant verified access.'}
                    </p>
                  </div>
                </div>

                <div className="p-6 pt-4 border-t border-white/[0.06] flex items-center justify-between bg-[#080C16]/40">
                  <div>
                    <span className="text-[10px] font-mono text-slate-500 block uppercase tracking-wider">
                      License Price
                    </span>
                    <span className="text-xl font-black text-white font-mono">
                      NGN {product.priceNGN.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleAddToCart(product)}
                      className="px-4 py-3 rounded-xl border border-cyan-400/40 text-cyan-300 text-xs uppercase tracking-wider hover:bg-cyan-400/10 transition"
                    >
                      {addedId === product.id ? 'Added' : 'Add to Cart'}
                    </button>
                    <button
                      onClick={() => handleBuyNow(product.id)}
                      disabled={buyingId === product.id}
                      className="px-5 py-3 rounded-xl btn-enterprise-primary text-xs uppercase tracking-wider disabled:opacity-50"
                    >
                      {buyingId === product.id ? 'Initializing...' : 'Buy Now'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}