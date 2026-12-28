"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { Bag3D, Book3D, Coin3D, Flame3D, Note3D, Star3D, Trophy3D } from "@/components/art/Objects";
import { useState } from "react";
import { CheckCircle2, ChevronRight, Clock, XCircle } from "@/components/icons";
import { fmtGD } from "@learnit/backend/format";
import { compactG } from "./compactG";
import { heroSize } from "./heroSize";
import { AppShell } from "@/components/AppShell";
import { nextClaimText } from "@/lib/countdown";
import { Sheet } from "@/components/ui/Sheet";
import { Sk } from "@/components/Skeletons";
import { Button, ButtonLink, Notice, PageHeader } from "@/components/ui";
import { cn } from "@/lib/cn";

export type V = { id: string; root: `0x${string}`; amount: string; nonce: string; expiry: number; signature: `0x${string}`; reason: string };
export type Data = { verified: boolean; vouchers: V[]; earnedToday: string; dailyCap: string; capRemaining: string;
  /** Set only when the person has collected the week's limit: when it resets. */
  weekResetsAt?: string | null };
export type Step = null | "checking" | "wallet" | "confirming";
export type VoucherState = "ready" | "expired" | "claimed";

export const STEP_LABEL: Record<Exclude<Step, null>, string> = { checking: "Checking…", wallet: "Confirm in your wallet", confirming: "Waiting for confirmation" };

/** A small 3D object for each kind of reward, so the list reads at a glance. */
const ART: Record<string, ReactNode> = { lesson: <Book3D size={44} />, checkpoint: <Trophy3D size={44} />, league: <Star3D size={44} />, welcome: <Coin3D size={44} /> };

const REASON: Record<string, string> = { lesson: "Lesson passed", checkpoint: "Checkpoint passed", league: "Leaderboard bonus", welcome: "Welcome G$" };

function expiresIn(expiry: number, now: number) {
  const s = expiry - now;
  if (s <= 0) return "Expired";
  const h = Math.floor(s / 3600), d = Math.floor(h / 24);
  return d >= 1 ? `Expires in ${d} day${d === 1 ? "" : "s"}` : h >= 1 ? `Expires in ${h} ${h === 1 ? "hour" : "hours"}` : "Expires soon";
}

export type Daily = { loading: boolean; canClaim: boolean; /** G$ wei */ claimable: string; /** Seconds until the next one. */ left: number | null; busy: boolean };

type Props = {
  data: Data;
  stateOf: (v: V) => VoucherState;
  now: number;
  live: boolean;
  isPaused: boolean;
  step: Step;
  done: string | null;
  err: string | null;
  resetAt: string;
  /** Claims these rewards, and today's free G$ too when `withDaily` is set. */
  onClaim: (batch: V[], withDaily: boolean) => void;
  /** The rewards that can be collected right now. Fewer than all of them when a limit is close. Left out, everything fits. */
  fits?: V[];
  /** Nothing fits: because of the person's own limit, or because the pool is short today. */
  blocked?: "person" | "pool" | null;
  /** Today's free GoodDollar, added to the one amount to claim. Left out for people who are not verified. */
  daily?: Daily;
};

const MORE = [
  { href: "/shop", art: <Bag3D size={44} />, title: "Shop", line: "Lives, streak freezes, chat credits" },
  { href: "/stake", art: <Flame3D size={44} />, title: "Stake", line: "Put G$ on your streak" },
  { href: "/cashout", art: <Note3D size={44} />, title: "Cash out", line: "Turn G$ into naira" },
];

/**
 * The Rewards page, drawn from props only, so the claim logic stays in the page and this can be previewed with sample data.
 * One amount and one button (today's free G$ and the lesson rewards together), then three ways to use G$. Everything else waits until
 * it matters: a limit shows once it is reached, and the single rewards are behind History.
 */
export function RewardsView({ data, stateOf, now, live, isPaused, step, done, err, resetAt, onClaim, daily, fits, blocked = null }: Props) {
  const [showHistory, setShowHistory] = useState(false);
  const busy = step !== null || !!daily?.busy;
  const list = data.vouchers;
  const ready = list.filter((v) => stateOf(v) === "ready").sort((a, b) => a.expiry - b.expiry);
  const past = list.filter((v) => stateOf(v) !== "ready");
  const sum = (vs: V[]) => vs.reduce((s, v) => s + BigInt(v.amount), 0n);
  const free = daily?.canClaim ? BigInt(daily.claimable) : 0n;
  const batch = !live || isPaused ? [] : fits ?? ready;
  const total = sum(ready) + free, claimNow = sum(batch) + free;
  const partial = batch.length > 0 && batch.length < ready.length;
  const capReached = data.verified && BigInt(data.earnedToday) > 0n && BigInt(data.capRemaining) <= 0n;
  const soonest = ready[0];
  const urgent = soonest && soonest.expiry - now < 2 * 86_400 ? expiresIn(soonest.expiry, now) : null;

  const row = (v: V) => {
    const st = stateOf(v);
    const label = REASON[v.reason] ?? "Reward";
    const StateIcon = st === "claimed" ? CheckCircle2 : st === "expired" ? XCircle : Clock;
    return (
      <li key={v.id} className="flex items-center gap-3.5 py-2">
        <span className={cn("shrink-0", st !== "ready" && "opacity-50 grayscale")}>{ART[v.reason] ?? <Coin3D size={44} />}</span>
        <div className="min-w-0 flex-1">
          <p className={cn("text-base font-semibold", st === "ready" ? "text-ink" : "text-ink-2")}>{label}</p>
          <p className={cn("mt-0.5 flex items-center gap-1.5 text-sm", st === "ready" && v.expiry - now < 86_400 ? "font-medium text-coral-700" : "text-muted")}>
            <StateIcon size={14} aria-hidden className={st === "claimed" ? "text-sage-700" : undefined} />
            {st === "claimed" ? "Paid" : st === "expired" ? "Expired" : expiresIn(v.expiry, now)}
          </p>
        </div>
        <p className={cn("tabular shrink-0 font-mono text-base font-semibold", st === "ready" ? "text-ink" : "text-muted")}>{fmtGD(v.amount)} G$</p>
        {st === "ready" && batch.length > 0 && !blocked && <Button size="sm" variant="outline" disabled={busy} onClick={() => { setShowHistory(false); onClaim([v], false); }} aria-label={`Claim ${label.toLowerCase()}, ${fmtGD(v.amount)} G$`}>Claim</Button>}
      </li>
    );
  };

  const panel = "grain relative overflow-hidden rounded-card bg-ink px-6 py-6 text-white shadow-[0_6px_0_#050913] sm:px-8 sm:py-8 [&_:focus-visible]:outline-white";
  const title = "mt-1.5 text-balance font-display text-[28px] font-semibold leading-tight tracking-[-0.02em]";
  return (
    <AppShell width="narrow">
      <div className="flex items-center justify-between gap-4">
        <PageHeader title="Rewards" />
        {list.length > 0 && <button type="button" onClick={() => setShowHistory(true)} className="-mr-3 inline-flex h-11 items-center rounded-input px-3 text-sm font-semibold text-ink-2 transition-colors hover:bg-sunken hover:text-ink">History</button>}
      </div>

      <div className="mt-4 grid gap-5">
        {daily?.loading && !ready.length ? (
          <section className={panel} role="status" aria-label="Loading your rewards"><Sk dark className="h-4 w-24" /><Sk dark className="mt-3 h-11 w-44 rounded-lg" /><Sk dark className="mt-6 h-[52px] w-full rounded-btn" /></section>
        ) : total > 0n ? (
          <section aria-label="Ready to claim" className={panel}>
            <p className="text-sm font-medium text-white/70">Ready to claim</p>
            <p className="mt-2 flex items-baseline gap-2 whitespace-nowrap font-mono font-semibold leading-none tracking-[-0.04em] tabular-nums text-[length:var(--hero-m)] sm:text-[length:var(--hero-d)]" style={heroSize(compactG(total))} title={`${fmtGD(total)} G$`} aria-label={`${fmtGD(total)} G$`}>
              {compactG(total)}<span className="text-xl font-medium tracking-normal text-white/60 sm:text-2xl">G$</span>
            </p>
            {urgent && <p className="mt-3 text-[15px] font-medium text-coral-300">{ready.length > 1 ? "The first one" : "Your lesson reward"} {urgent.charAt(0).toLowerCase() + urgent.slice(1)}</p>}
            {claimNow > 0n && (
              <Button size="lg" block className="mt-6" onClick={() => onClaim(batch, free > 0n)} loading={busy}>
                {step ? STEP_LABEL[step] : daily?.busy ? "Claiming your daily G$" : claimNow < total ? `Claim ${fmtGD(claimNow)} G$` : "Claim"}
              </Button>
            )}
          </section>
        ) : !data.verified ? (
          <section className={panel}>
            <p className="text-sm font-medium text-white/70">A quick face check with GoodDollar</p>
            <p className={title}>Verify to earn G$</p>
            <ButtonLink href="/home" size="lg" block className="mt-6">Verify</ButtonLink>
          </section>
        ) : (
          <section className={panel}>
            <p className="text-sm font-medium text-white/70">All claimed</p>
            <p className={title}>{nextDaily(daily?.left ?? null)}</p>
            <ButtonLink href="/learn" size="lg" block className="mt-6">Take a lesson</ButtonLink>
          </section>
        )}

        <div className="grid gap-3 empty:hidden" aria-live="polite">
          {done && <Notice tone="success">{done}</Notice>}
          {err && <Notice tone="danger">{err}</Notice>}
          {ready.length > 0 && !data.verified && <Notice tone="warning" title="Verify to claim" action={<ButtonLink href="/home" variant="outline" size="md">Verify with GoodDollar</ButtonLink>}>Rewards need a quick GoodDollar face check.</Notice>}
          {!live && <Notice tone="info">Lesson rewards are not live yet.</Notice>}
          {isPaused && <Notice tone="paused" title="Lesson rewards are paused">Yours stay valid for 7 days after you earn them.</Notice>}
          {data.weekResetsAt && <Notice tone="info">Weekly limit reached. It resets {new Date(data.weekResetsAt).toLocaleString(undefined, { weekday: "long", hour: "numeric", minute: "2-digit" })}.</Notice>}
          {partial && <Notice tone="info">The rest is over your limit for now. It stays here until it expires.</Notice>}
          {blocked === "person" && !data.weekResetsAt && <Notice tone="info">You have claimed all you can from lessons today. More opens at {resetAt}.</Notice>}
          {blocked === "pool" && <Notice tone="info">The reward pool cannot pay your lesson rewards right now. Try again later.</Notice>}
          {capReached && !blocked && !partial && !data.weekResetsAt && <Notice tone="info">Daily limit reached. It resets at {resetAt}.</Notice>}
        </div>
      </div>

      <nav aria-label="Use your G$" className="mt-6">
        <ul className="grid gap-1">
          {MORE.map((m) => (
            <li key={m.href}>
              <Link href={m.href} className="-mx-3 flex min-h-[72px] items-center gap-3.5 rounded-input px-3 transition-colors hover:bg-sunken active:bg-sunken">
                {m.art}
                <span className="min-w-0 flex-1"><span className="block text-[17px] font-semibold text-ink">{m.title}</span><span className="mt-0.5 block text-sm text-muted">{m.line}</span></span>
                <ChevronRight size={18} aria-hidden className="shrink-0 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <Sheet open={showHistory} onClose={() => setShowHistory(false)} title="Your lesson rewards">
        {ready.length > 0 && <><h3 className="text-[13px] font-semibold text-muted">Waiting</h3><ul className="mt-1">{ready.map(row)}</ul></>}
        {past.length > 0 && <><h3 className={cn("text-[13px] font-semibold text-muted", ready.length > 0 && "mt-6")}>Past</h3><ul className="mt-1">{past.map(row)}</ul></>}
      </Sheet>
    </AppShell>
  );
}

/** "Daily G$ in 5h 12m" */
const nextDaily = (left: number | null) => left !== null && left > 0 ? nextClaimText(left).replace(/^next in/, "Daily G$ in") : "Daily G$ is on its way";
