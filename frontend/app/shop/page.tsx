"use client";
import { ShopView } from "@/components/ShopView";
import { useAuthGate } from "@/components/useAuthGate";
import { useShop } from "@/lib/useShop";

export default function ShopPage() {
  const ok = useAuthGate();
  return <ShopView shop={useShop(ok)} />;
}
