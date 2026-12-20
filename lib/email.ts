import { Resend } from "resend";
async function send(to: string, subject: string, html: string) {
  if (!process.env.RESEND_API_KEY) { console.error("RESEND_API_KEY missing"); return; }
  const resend = new Resend(process.env.RESEND_API_KEY);
  const { error } = await resend.emails.send({ from: "Vanguard Shield <noreply@vanguardshield.com>", to, subject, html });
  if (error) console.error("Email failed", error);
}
export async function sendPasswordResetEmail(email: string, resetLink: string) {
  await send(email, "Reset your Vanguard Shield password", `<h2>Password Reset</h2><p>Click below. It expires in 1 hour and works only once.</p><p><a href="${resetLink}">Reset My Password</a></p><p>If you did not request this, ignore this email.</p>`);
}
export async function sendVerificationEmail(email: string, verifyLink: string) {
  await send(email, "Verify your Vanguard Shield email", `<h2>Verify Email</h2><p>Click below. It expires in 24 hours and works only once.</p><p><a href="${verifyLink}">Verify My Email</a></p><p>If you did not create this account, ignore this email.</p>`);
}
