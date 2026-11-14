import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json({ status: 'success', message: 'Notifications marked as read.' });
}