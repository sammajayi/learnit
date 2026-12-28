"use client";
import { useState, type ReactNode } from "react";
import { fmtGD } from "@learnit/backend/format";
import { SHOP_STEP, type Shop, type ShopItem } from "@/lib/useShop";
import { AppShell } from "./AppShell";
import { Bubble3D, Heart3D, Ice3D } from "./art/Objects";
import { useProjectedLives } from "./Lives";
import { ShopNotices, ShortSheet } from "./ShopParts";
import { SubHeader } from "./SubHeader";
import { Sk } from "./Skeletons";
import { Button, ButtonLink, Notice } from "./ui";

function Row({ art, title, line, action }: { art: ReactNode; title: string; line: ReactNode; action: ReactNode }) {
  return (
    <li className="flex items-center gap-3.5">
      <span className="shrink-0">{art}</span>
      <div className="min-w-0 flex-1"><p className="text-[17px] font-semibold text-ink">{title}</p><p className="mt-0.5 text-pretty text-sm text-muted">{line}</p></div>
      <div className="w-[96px] shrink-0">{action}</div>
    </li>
  );
}

/** The Shop, from props only: a picture, one line and a price for each thing. The buying itself is in useShop. */
export function ShopView({ shop }: { shop: Omit<Shop, "refetch"> & { refetch: () => unknown } }) {
  const { data, gd, step, buying, pending } = shop;
  const [short, setShort] = useState<ShopItem | null>(null);
  const lives = useProjectedLives(data?.lives);
  const item = (id: ShopItem["id"]) => data?.items.find((i) => i.id === id);

  const price = (i: ShopItem, blocked: ShopItem["blocked"], what: string) => blocked
    ? <p className="text-center text-sm font-medium text-muted">{blocked === "full" ? "Full" : "Not now"}</p>
    : <Button block className="px-2" loading={buying === i.id && !!step} disabled={!!step || !!pending} aria-label={`${what} for ${i.priceG} G$`}
        onClick={() => { if (shop.cannotPay(i)) setShort(i); else void shop.buy(i); }}>{i.priceG} G$</Button>;

  const l = item("lives"), f = item("freeze");
  return (
    <AppShell width="narrow">
      <SubHeader title="Shop" action={gd !== undefined && <p className="tabular text-[15px] font-semibold text-ink"><span className="sr-only">You have </span>{fmtGD(gd, 0)} G$</p>} />
      <div className="mt-6 grid gap-6">
        <ShopNotices shop={shop} />
        {step && <p role="status" className="text-sm text-muted">{SHOP_STEP[step]}…</p>}
        {!data && (shop.isError
          ? <Notice tone="warning" title="We could not load the shop" action={<Button size="sm" variant="outline" onClick={() => void shop.refetch()}>Try again</Button>}>Check your connection, then try again.</Notice>
          : <div className="grid gap-8" role="status" aria-label="Loading the shop">{[0, 1, 2].map((i) => <div key={i} className="flex items-center gap-3.5"><Sk className="h-[60px] w-[60px] rounded-2xl" /><div className="flex-1"><Sk className="h-5 w-28 rounded" /><Sk className="mt-2 h-4 w-36 rounded" /></div><Sk className="h-11 w-[96px] rounded-btn" /></div>)}</div>)}
        {data && l && f && lives && (
          <ul className="grid gap-8">
            {/* Lives come back by themselves, so the button goes as soon as the bar is full, without a reload. */}
            <Row art={<Heart3D size={60} />} title="Refill lives" line={`You have ${lives.lives} of ${lives.max}`} action={price(l, lives.lives >= lives.max ? "full" : l.blocked, "Refill lives")} />
            <Row art={<Ice3D size={60} />} title="Streak freeze" line={f.blocked === "challenge" ? "Not on sale while you have G$ staked" : data.freezes > 0 ? `You have ${data.freezes} of ${data.freezeCap}` : "Covers a missed day"} action={price(f, f.blocked, "Buy a streak freeze")} />
            <Row art={<Bubble3D size={60} />} title="Chat credits" line="Practise with Joe" action={<ButtonLink href="/chat?buy=1" variant="outline" block className="px-2">Packs</ButtonLink>} />
          </ul>
        )}
      </div>
      {short && <ShortSheet open onClose={() => setShort(null)} item={short} gd={gd} />}
    </AppShell>
  );
}
