"use client";
import { useQuery } from "@tanstack/react-query";
import { formatUnits, parseUnits } from "viem";
import { fmtGD } from "@learnit/backend/format";
import { useApi } from "@/lib/useApi";
import { useMe } from "@/lib/useMe";
import { BOUGHT, type Shop, type ShopItem } from "@/lib/useShop";
import { Heart3D, Ice3D, Star3D } from "./art/Objects";
import { Button, ButtonLink, Notice } from "./ui";
import { Sheet } from "./ui/Sheet";

/** How a purchase went: done, or what to do next. A payment that was sent is never lost, and this says so. */
export function ShopNotices({ shop }: { shop: Pick<Shop, "err" | "done" | "pending" | "step" | "retry"> }) {
  const { err, done, pending, step, retry } = shop;
  return (
    <div className="grid gap-3 empty:hidden" aria-live="polite">
      {done && !err && <Notice tone="success">{BOUGHT[done]}</Notice>}
      {err && <Notice tone={pending ? "info" : "danger"} title={pending ? "Your payment is safe" : undefined}
        action={pending && !step ? <Button size="sm" variant="outline" onClick={retry}>Check again</Button> : undefined}>{err}</Notice>}
    </div>
  );
}

/** Shown when a wallet cannot pay: how much is missing, and the quickest way to get it. */
export function ShortSheet({ open, onClose, item, gd }: { open: boolean; onClose: () => void; item: ShopItem; gd: bigint | undefined }) {
  const api = useApi();
  const { data: me } = useMe();
  const ubi = useQuery({ queryKey: ["ubi"], queryFn: () => api<{ canClaim: boolean }>("/api/ubi/status"), enabled: open && !!me?.verified });
  const have = gd ?? 0n, price = parseUnits(item.priceG, 18);
  // Rounded up, so having this much more is always enough.
  const missing = Math.ceil(Number(formatUnits(price > have ? price - have : 0n, 18)));
  const canClaim = !!ubi.data?.canClaim;
  return (
    <Sheet open={open} onClose={onClose} title={`You need ${missing} G$ more`}>
      <div className="text-center">
        {item.id === "lives" ? <Heart3D size={88} className="mx-auto" /> : item.id === "hard" ? <Star3D size={88} className="mx-auto" /> : <Ice3D size={88} className="mx-auto" />}
        <p className="mx-auto mt-4 max-w-[32ch] text-pretty text-base leading-relaxed text-ink-2">
          {item.id === "lives" ? "A refill" : item.id === "hard" ? "Hard mode" : "A freeze"} costs {item.priceG} G$ and you have {fmtGD(have, 0)} G$.{canClaim ? " Your free daily G$ is ready to claim." : ""}
        </p>
        <ButtonLink href="/earn" size="lg" block className="mt-6">{canClaim ? "Claim today's G$" : "See your rewards"}</ButtonLink>
      </div>
    </Sheet>
  );
}
