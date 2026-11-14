"use client";
import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

export default function OldProductsRedirect() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  useEffect(() => {
    if (id) router.replace(`/product/${id}`);
  }, [id, router]);
  return <div className="min-h-screen bg-[#0a0a0a] text-white flex items-center justify-center">Redirecting...</div>;
}