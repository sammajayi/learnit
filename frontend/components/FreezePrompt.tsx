"use client";
import { useEffect, useState } from "react";
import { fmtGD } from "@learnit/backend/format";
import { useMe } from "@/lib/useMe";
import { SHOP_STEP, useShop } from "@/lib/useShop";
import type { Today } from "@/lib/useToday";
import { Ice3D } from "./art/Objects";
import { ShopNotices } from "./ShopParts";
import { Button } from "./ui";
import { Sheet } from "./ui/Sheet";

export const FREEZE_PROMPT_KEY = "learnit.freeze-prompt-until";
const WEEK_MS = 7 * 86_400_000;
/** A streak worth protecting. Shorter ones are quick to win back, so they are left alone. */
const MIN_STREAK = 3;

/**
 * On Home, at most once a week: offers a streak freeze to someone with a streak and none left, who can buy one right now. It waits behind any
 * other popup. Someone without enough G$ is not asked, because there is nothing they could do about it here.
 */
export function FreezePrompt({ today }: { today: Today }) {
  const { data: me } = useMe();
  const [snoozed, setSnoozed] = useState(true); // until we have looked
  useEffect(() => { try { setSnoozed(Number(localStorage.getItem(FREEZE_PROMPT_KEY) ?? 0) > Date.now()); } catch { setSnoozed(false); } }, []);
  const wanted = !!me?.onboarded && !snoozed && today.streak >= MIN_STREAK && today.freezesRemaining === 0;
  const [open, setOpen] = useState(false);
  const shop = useShop(wanted || open);
  const item = shop.data?.items.find((i) => i.id === "freeze");
  const eligible = wanted && !open && !!item && !item.blocked && shop.gd !== undefined && !shop.cannotPay(item);

  useEffect(() => {
    if (!eligible) return;
    const id = setInterval(() => {
      if (document.querySelector('[role="dialog"]')) return;
      try { localStorage.setItem(FREEZE_PROMPT_KEY, String(Date.now() + WEEK_MS)); } catch { /* it can show again next visit */ }
      setOpen(true);
    }, 4000);
    return () => clearInterval(id);
  }, [eligible]);

  const close = () => { if (!shop.step) { setSnoozed(true); setOpen(false); } };
  if (!item) return null;
  const bought = shop.done === "freeze";
  return (
    <Sheet open={open} onClose={close} title={bought ? "Your streak is protected" : `Protect your ${today.streak} day streak`}>
      <div className="grid gap-4 text-center">
        <Ice3D size={96} className="mx-auto" />
        {!bought && <p className="mx-auto max-w-[32ch] text-pretty text-base leading-relaxed text-ink-2">You have no freezes left. One covers a day you miss, by itself.</p>}
        <ShopNotices shop={shop} />
        {bought ? <Button size="lg" block onClick={close}>Done</Button> : <>
          {shop.gd !== undefined && <p className="text-sm text-muted">You have <span className="tabular font-semibold text-ink-2">{fmtGD(shop.gd, 0)} G$</span></p>}
          <Button size="lg" block loading={!!shop.step} disabled={!!shop.pending} onClick={() => void shop.buy(item)}>{shop.step ? SHOP_STEP[shop.step] : `Buy a freeze for ${item.priceG} G$`}</Button>
        </>}
      </div>
    </Sheet>
  );
}
