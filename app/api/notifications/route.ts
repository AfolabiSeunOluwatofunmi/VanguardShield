import { NextResponse } from 'next/server';

export async function GET() {
  // Returns notification items for the bell icon
  return NextResponse.json({
    notifications: [
      { id: 'notif_1', title: 'Welcome to VanguardShield', message: 'Your DRM vault is active and secure.', read: false, createdAt: new Date() }
    ]
  });
}