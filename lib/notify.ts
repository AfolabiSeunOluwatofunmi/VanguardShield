// VanguardShield Notifications — call this from anywhere: login, buy, view, etc.
// It saves to DB if Notification model exists, otherwise logs (never crashes)

export async function notify(userId: string, type: string, title: string, message: string) {
  try {
    const { prisma } = await import("@/lib/prisma");
    await (prisma as any).notification?.create?.({ data: { userId, type, title, message } });
  } catch { console.log(`[NOTIFY ${type}] To ${userId}: ${title} — ${message}`); }
}

// Use these helpers in your existing APIs:
export const Notify = {
  welcome: (userId: string, name: string) => notify(userId, "WELCOME", `Welcome to VanguardShield, ${name}! 🎉`, "Your Free 5GB account is ready. Browse Marketplace, or upgrade to Pro to start selling."),
  loginSuccess: (userId: string) => notify(userId, "LOGIN", "Login successful ✅", `New login to your account. If this wasn't you, reset your password immediately.`),
  loginFailed: (userId: string) => notify(userId, "LOGIN_FAILED", "Failed login attempt ⚠️", "Someone tried to login with wrong password. If this wasn't you, secure your account."),
  productViewed: (creatorId: string, productTitle: string) => notify(creatorId, "VIEW", "Someone viewed your product 👀", `"${productTitle}" was viewed but not bought yet. Consider sharing it or running an Ad.`),
  productBought: (creatorId: string, buyerName: string, productTitle: string, amount: number) => notify(creatorId, "SALE", `New sale! 🛒 ${buyerName} bought ${productTitle}`, `You earned ₦${amount.toLocaleString()} (after commission). Check Dashboard → Payouts.`),
  orderPlaced: (buyerId: string, productTitle: string) => notify(buyerId, "ORDER", `Order confirmed — ${productTitle} ✅`, "Payment successful. Download it now in Dashboard → Orders / Library."),
  notReceived: (buyerId: string, productTitle: string) => notify(buyerId, "DELIVERY", `Still no file for ${productTitle}?`, "Go to Support → 'I bought but didn't receive' — AI will help instantly and create a ticket if needed."),
  seasonal: (userId: string, greeting: string) => notify(userId, "GREETING", greeting, "From all of us at VanguardShield — thank you for being part of our community."),
  payoutSent: (userId: string, amount: number) => notify(userId, "PAYOUT", `Payout sent: ₦${amount.toLocaleString()} 💰`, "Your payout is on its way to your bank. Arrives in 2-5 working days."),
};