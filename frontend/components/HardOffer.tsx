"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { SHOP_STEP, useShop, type ShopItem } from "@/lib/useShop";
import { useHard } from "@/lib/useHard";
import { Star3D } from "./art/Objects";
import { ShopNotices, ShortSheet } from "./ShopParts";
import { Button } from "./ui";

/** After a passed lesson: play its words again with no options to pick from. One payment unlocks it for good. Nothing shows once the lesson is gold. */
export function HardOffer({ id, className }: { id: string; className?: string }) {
  const router = useRouter();
  const { data: hard } = useHard(id);
  const shop = useShop(!!hard && hard.open && !hard.unlocked);
  const [short, setShort] = useState(false);
  if (!hard || !hard.open || hard.gold) return null;
  const item: ShopItem = { id: "hard", priceG: hard.priceG, blocked: null };
  const play = () => router.push(`/learn/${id}/hard`);
  const unlock = async () => {
    if (shop.cannotPay(item)) { setShort(true); return; }
    if (await shop.buy(item, id)) play();
  };
  return (
    <section aria-labelledby="hard-title" className={className}>
      <div className="grid gap-4">
        <div className="flex items-center gap-3.5 text-left">
          <Star3D size={56} className="shrink-0" />
          <div className="min-w-0">
            <h2 id="hard-title" className="text-[17px] font-semibold text-ink">Try it in hard mode</h2>
            <p className="mt-0.5 text-pretty text-sm leading-relaxed text-ink-2">Type the words with no options to pick from. Pass to turn this lesson gold.</p>
          </div>
        </div>
        {!hard.unlocked && <ShopNotices shop={shop} />}
        {hard.unlocked
          ? <Button onClick={play} size="lg" block variant="outline">Play hard mode</Button>
          : <Button onClick={() => void unlock()} size="lg" block variant="outline" loading={!!shop.step} disabled={!shop.data || !!shop.pending}>{shop.step ? SHOP_STEP[shop.step] : `Unlock for ${hard.priceG} G$`}</Button>}
      </div>
      <ShortSheet open={short} onClose={() => setShort(false)} item={item} gd={shop.gd} />
    </section>
  );
}
