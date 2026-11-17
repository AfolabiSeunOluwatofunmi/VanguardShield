'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';

type OrderItem = {
  id: string;
  product: {
    title: string;
    fileUrl?: string | null;
  };
};

type OrderData = {
  reference: string;
  totalAmount: number;
  status: string;
  items?: OrderItem[];
};

function CheckoutVerifyContent() {
  const searchParams = useSearchParams();
  const reference = searchParams.get('reference');

  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState(false);
  const [orderData, setOrderData] = useState<OrderData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!reference) {
      setLoading(false);
      setError('No transaction reference found in callback URL.');
      return;
    }

    let cancelled = false;

    const verifyPayment = async (ref: string) => {
      try {
        const res = await fetch(`/api/checkout/verify?reference=${encodeURIComponent(ref)}`);
        const data = await res.json();

        if (cancelled) return;

        if (res.ok && data.status === 'success') {
          setVerified(true);
          setOrderData(data.order);
        } else {
          setError(data.error || 'Payment verification failed.');
        }
      } catch {
        if (!cancelled) setError('An error occurred while confirming transaction status.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    verifyPayment(reference);

    return () => {
      cancelled = true;
    };
  }, [reference]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4 font-sans">
      <div className="max-w-md w-full bg-white rounded-3xl border border-gray-100 shadow-xl p-8 text-center space-y-6">
        {loading ? (
          <div className="py-12 space-y-4">
            <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <h2 className="text-lg font-bold text-gray-900">Verifying Payment with Paystack...</h2>
            <p className="text-xs text-gray-500">Please wait while we confirm your transaction securely.</p>
          </div>
        ) : error ? (
          <div className="space-y-4 py-4">
            <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center text-2xl font-bold mx-auto">✕</div>
            <h2 className="text-xl font-black text-gray-900">Verification Failed</h2>
            <p className="text-sm text-red-600 bg-red-50 p-3 rounded-xl">{error}</p>
            <Link href="/marketplace" className="block w-full py-3 bg-gray-900 text-white font-bold rounded-xl text-sm transition">
              Return to Marketplace
            </Link>
          </div>
        ) : verified && orderData ? (
          <div className="space-y-6 py-2">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center text-2xl font-bold mx-auto">✓</div>
            <div>
              <h2 className="text-2xl font-black text-gray-900">Payment Successful!</h2>
              <p className="text-xs text-gray-500 mt-1">Your transaction has been securely verified.</p>
            </div>

            <div className="bg-gray-50 rounded-2xl p-4 text-left space-y-2 text-xs border border-gray-100 font-mono">
              <div className="flex justify-between"><span className="text-gray-500">Ref:</span> <span className="text-gray-900 font-bold">{orderData.reference}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Total Paid:</span> <span className="text-gray-900 font-bold">₦{orderData.totalAmount.toLocaleString()}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Status:</span> <span className="text-emerald-600 font-bold">{orderData.status}</span></div>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 text-left">Unlocked Items</h4>
              {orderData.items?.map((item) => (
                <div key={item.id} className="p-4 rounded-xl border border-amber-200 bg-amber-50/50 flex items-center justify-between">
                  <span className="text-sm font-bold text-gray-900">{item.product.title}</span>
                  {item.product.fileUrl ? (
                    <a
                      href={item.product.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-gray-950 font-bold rounded-lg text-xs uppercase tracking-wider transition shadow-sm"
                    >
                      Download File
                    </a>
                  ) : (
                    <span className="text-xs text-gray-500 italic">Access Granted</span>
                  )}
                </div>
              ))}
            </div>

            <Link href="/marketplace" className="block w-full py-3 bg-gray-900 hover:bg-black text-white font-bold rounded-xl text-xs uppercase tracking-wider transition">
              Continue Shopping
            </Link>
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function CheckoutVerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
          <div className="py-12 space-y-4 text-center">
            <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <h2 className="text-lg font-bold text-gray-900">Verifying Payment with Paystack...</h2>
          </div>
        </div>
      }
    >
      <CheckoutVerifyContent />
    </Suspense>
  );
}
