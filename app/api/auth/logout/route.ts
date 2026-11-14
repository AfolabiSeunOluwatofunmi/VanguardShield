import { NextResponse } from 'next/server';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export async function POST() {
  const res = NextResponse.json({ ok: true, message: 'Logged out' });
  res.cookies.set('token', '', { httpOnly: true, expires: new Date(0), path: '/' });
  return res;
}
export async function GET() {
  const res = NextResponse.redirect(new URL('/', 'http://localhost:3000'));
  res.cookies.set('token', '', { httpOnly: true, expires: new Date(0), path: '/' });
  return res;
}
