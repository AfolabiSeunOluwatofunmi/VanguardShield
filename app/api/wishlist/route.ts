import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { productId } = await request.json();
    return NextResponse.json({ status: 'success', message: 'Product added to wishlist.', productId });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update wishlist.' }, { status: 500 });
  }
}