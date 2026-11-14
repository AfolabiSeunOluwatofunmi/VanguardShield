'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function CartPage() {
  // Demo cart state representing items queued for checkout
  const [cartItems, setCartItems] = useState([
    { id: 'prod_sample_1', title: 'Zero-Trust Architecture Playbook', priceNGN: 15000, category: 'Ebooks' }
  ]);

  const totalAmount = cartItems.reduce((acc, item) => acc + item.priceNGN, 0);

  const removeItem = (id: string) => {
    setCartItems(cartItems.filter(item => item.id !== id));
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-14 space-y-8">
      <div className="border-b border-white/[0.08] pb-6">
        <span className="text-xs font-mono font-bold uppercase tracking-[0.2em] text-cyan-400">Secure Checkout Queue</span>
        <h1 className="text-3xl font-extrabold text-white tracking-tight mt-1">Shopping Cart</h1>
      </div>

      {cartItems.length === 0 ? (
        <div className="glass-panel p-12 rounded-3xl text-center space-y-4">
          <p className="text-slate-400 text-sm">Your cart is currently empty.</p>
          <Link href="/marketplace" className="inline-block px-6 py-3 rounded-xl btn-enterprise-primary text-xs uppercase tracking-wider">
            Explore Marketplace Catalog
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-8 space-y-4">
            {cartItems.map((item) => (
              <div key={item.id} className="glass-panel p-6 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono text-cyan-400 uppercase">{item.category}</span>
                  <h3 className="font-bold text-white text-base">{item.title}</h3>
                  <p className="text-xs font-mono text-slate-400 mt-1">NGN {item.priceNGN.toLocaleString()}</p>
                </div>
                <button
                  onClick={() => removeItem(item.id)}
                  className="px-3 py-1.5 rounded-lg bg-rose-500/10 text-rose-300 text-xs hover:bg-rose-500/20 transition"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <div className="md:col-span-4">
            <div className="glass-panel p-6 rounded-3xl space-y-4">
              <h2 className="text-lg font-bold text-white">Order Summary</h2>
              <div className="flex justify-between text-sm font-mono pt-2 border-t border-white/[0.08]">
                <span className="text-slate-400">Total:</span>
                <span className="text-white font-bold">NGN {totalAmount.toLocaleString()}</span>
              </div>
              <Link
                href="/marketplace"
                className="block w-full py-3.5 rounded-xl btn-enterprise-primary text-xs uppercase tracking-wider text-center"
              >
                Proceed to Secure Paystack Checkout
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}