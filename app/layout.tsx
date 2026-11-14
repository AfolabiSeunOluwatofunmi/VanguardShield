import "./globals.css";
import Navbar from "@/components/Navbar";
export const metadata = {
  title: "VanguardShield - Premium Marketplace",
  description: "Buy and sell premium digital products in Nigeria. Videos, courses, ebooks, templates.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#0B0B12] font-sans text-zinc-100 antialiased" style={{ fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, sans-serif" }}>
        <Navbar />
        <main>{children}</main>
        <footer className="mt-16 border-t border-white/10 py-8 text-center text-sm text-zinc-500">
          <p className="font-bold text-white">VanguardShield - Premium Marketplace</p>
          <p className="mt-1">Made in Nigeria - Secure payments with Paystack</p>
          <p className="mt-2"><a href="/terms" className="underline">Terms</a> - <a href="/privacy" className="underline">Privacy</a> - <a href="/refund" className="underline">Refund Policy</a> - <a href="/support" className="underline">Support</a></p>
        </footer>
      </body>
    </html>
  );
}
