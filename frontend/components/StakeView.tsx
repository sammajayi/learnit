"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { formatUnits, parseUnits } from "viem";
import { fmtGD } from "@learnit/backend/format";
import { missedDay, stakeDays, weekOf, type StakeCohort, type StakeView as View } from "@learnit/backend/stakeView";
import { cn } from "@/lib/cn";
import { Check, Lock, Snowflake, X } from "@/components/icons";
import { Flame3D } from "./art/Objects";
import { StillInBoard } from "./StillInBoard";
import { Button, ButtonLink, Notice, fieldClass } from "./ui";
import { Sheet } from "./ui/Sheet";

export type StakeActions = {
  busy: boolean;
  /** What the wallet is being asked for right now, for the button. */
  stepLabel: string | null;
  stake: (c: StakeCohort, wei: bigint) => void;
  withdraw: (id: number) => void;
  refund: (id: number) => void;
};

const G = ({ wei }: { wei: string | bigint }) => <span className="tabular whitespace-nowrap font-semibold text-ink">{fmtGD(wei)} G$</span>;
const dayName = (d: string, weekday: "long" | "narrow" = "long") => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { weekday, timeZone: "UTC" });
/** A moment as a date on the learner's own calendar, which is the one their days are counted on. */
const dateIn = (sec: number, timeZone: string, month: "long" | "short" = "long") => new Date(sec * 1000).toLocaleDateString("en-GB", { day: "numeric", month, timeZone });

/** One big picture, a line on what happened, and one button. */
function Moment({ title, children, action, out = false }: { title: string; children: ReactNode; action: ReactNode; out?: boolean }) {
  return (
    <section className="pt-8 text-center sm:pt-12">
      <Flame3D size={112} className={cn("mx-auto", out && "grayscale opacity-60")} />
      <h2 className="mt-5 text-balance font-display text-[30px] font-semibold leading-tight tracking-[-0.02em] text-ink">{title}</h2>
      <div className="mx-auto mt-3 grid max-w-[34ch] gap-3 text-pretty text-base leading-relaxed text-ink-2">{children}</div>
      <div className="mx-auto mt-8 max-w-md">{action}</div>
    </section>
  );
}

/** Two or three choices side by side, one picked. */
function Choices<T extends string | number>({ label, value, options, onPick, disabled }: { label: string; value: T; options: { id: T; text: string }[]; onPick: (v: T) => void; disabled?: boolean }) {
  return (
    <div role="radiogroup" aria-label={label} className="mt-2.5 grid gap-2.5" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <button key={o.id} type="button" role="radio" aria-checked={on} disabled={disabled} onClick={() => onPick(o.id)}
            className={cn("tabular min-h-[52px] rounded-btn px-2 text-base font-semibold transition-[transform,box-shadow] duration-100 active:translate-y-[3px] motion-reduce:active:translate-y-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ink/15 disabled:opacity-60",
              on ? "bg-ink text-white shadow-[0_4px_0_#000]" : "bg-surface text-ink shadow-[inset_0_0_0_1.5px_var(--line-strong),0_4px_0_var(--line-strong)]")}>
            {o.text}
          </button>
        );
      })}
    </div>
  );
}

function parseAmount(v: string): bigint | null {
  if (!/^\d*\.?\d*$/.test(v.trim()) || !/\d/.test(v)) return null;
  try { return parseUnits(v.trim(), 18); } catch { return null; }
}
/** An amount of wei as a plain number of G$. The minimum rounds up, so the shown amount is always allowed. */
const minText = (min: string) => String(Number((BigInt(min) + 10n ** 16n - 1n) / 10n ** 16n) / 100);

export function StakeJoin({ options, gd, tz, blocker, a, initialDays, initialAmount }: {
  options: StakeCohort[]; gd: bigint | undefined; tz: string; a: StakeActions; initialDays?: number; initialAmount?: string;
  /** Why this person cannot stake in this challenge, or null. */
  blocker: (c: StakeCohort) => { text: string; href?: string; label?: string } | null;
}) {
  const [days, setDays] = useState(initialDays ?? 7);
  const c = options.find((o) => stakeDays(o) === days) ?? options[0];
  const len = stakeDays(c);
  const min = minText(c.min);
  // The minimum, and half as much again rounded to 50 G$ when that is allowed.
  const mid = Math.ceil((Number(min) * 1.5) / 50) * 50;
  const quick = [min, ...(parseUnits(String(mid), 18) <= BigInt(c.max) ? [String(mid)] : [])];
  const [other, setOther] = useState(!!initialAmount && !quick.includes(initialAmount));
  const [typed, setTyped] = useState(initialAmount ?? "");
  const [pick, setPick] = useState(initialAmount && quick.includes(initialAmount) ? quick.indexOf(initialAmount) : 0);
  const text = other ? typed : quick[Math.min(pick, quick.length - 1)];
  const wei = parseAmount(text);
  const outOfBounds = wei !== null && (wei < BigInt(c.min) || wei > BigInt(c.max));
  const ok = wei !== null && !outOfBounds;
  const why = blocker(c);
  const short = ok && gd !== undefined && gd < wei ? wei - gd : 0n;
  const amount = ok ? `${fmtGD(wei)} G$` : "your G$";
  const bonus = ok && c.bonusBps > 0 ? (wei * BigInt(c.bonusBps)) / 10_000n : 0n;
  const line = "flex gap-3 text-[15px] leading-normal text-ink-2";

  return (
    <form className="mt-6 grid max-w-xl gap-7" noValidate onSubmit={(e) => { e.preventDefault(); if (!a.busy && ok && !why && !short) a.stake(c, wei); }}>
      <div>
        <div className="flex items-baseline justify-between gap-3"><h2 className="text-base font-semibold text-ink">How long?</h2><p className="text-sm text-muted">{dateIn(c.start, tz, "short")} to {dateIn(c.start + (len - 1) * 86400, tz, "short")}</p></div>
        <Choices label="How long" value={len} disabled={a.busy} options={options.map((o) => ({ id: stakeDays(o), text: `${stakeDays(o)} days` }))} onPick={setDays} />
      </div>
      <div>
        <div className="flex items-baseline justify-between gap-3"><h2 className="text-base font-semibold text-ink">How much G$?</h2>{gd !== undefined && <p className="text-sm text-muted">You have <span className="tabular">{fmtGD(gd, 0)}</span></p>}</div>
        <Choices label="How much G$" value={other ? "other" : String(Math.min(pick, quick.length - 1))} disabled={a.busy}
          options={[...quick.map((q, i) => ({ id: String(i), text: Number(q).toLocaleString("en") })), { id: "other", text: "Other" }]}
          onPick={(v) => { setOther(v === "other"); if (v !== "other") setPick(Number(v)); }} />
        {other && (
          <div className="mt-4">
            <label htmlFor="amt" className="text-sm font-medium text-ink">Amount in G$</label>
            <input id="amt" inputMode="decimal" autoComplete="off" autoFocus value={typed} onChange={(e) => setTyped(e.target.value)} disabled={a.busy} aria-invalid={outOfBounds} aria-describedby="amt-help" className={cn(fieldClass, "tabular mt-1.5 h-[52px] text-lg font-semibold")} />
            <p id="amt-help" className={cn("mt-2 text-sm", outOfBounds ? "font-medium text-danger" : "text-muted")}>Between {fmtGD(c.min)} and {fmtGD(c.max)} G$. Any transfer fee comes off your stake.</p>
          </div>
        )}
      </div>
      <ul className="grid gap-3">
        <li className={line}><Check size={20} strokeWidth={2.8} className="mt-0.5 shrink-0 text-action" aria-hidden /><span>Learn all {len} days: <span className="tabular font-semibold text-ink">{amount}</span> back{bonus > 0n && <>, a <G wei={bonus} /> bonus</>}{bonus > 0n ? " and" : ", plus"} a share of any stakes others lose.</span></li>
        <li className={line}><X size={20} strokeWidth={2.8} className="mt-0.5 shrink-0 text-danger" aria-hidden /><span>Miss a day with no streak freeze: you lose it.</span></li>
        <li className={line}><Lock size={20} className="mt-0.5 shrink-0" aria-hidden /><span>You cannot take it out before {dateIn(c.end, tz)}.</span></li>
      </ul>
      {why ? <Notice tone="warning" action={why.href ? <ButtonLink href={why.href} variant="outline" size="sm">{why.label}</ButtonLink> : undefined}>{why.text}</Notice>
        : short > 0n ? <Notice tone="info" title={`You need ${Math.ceil(Number(formatUnits(short, 18))).toLocaleString("en")} G$ more`} action={<ButtonLink href="/earn" variant="outline" size="sm">See your rewards</ButtonLink>}>Lessons and your daily claim both pay G$.</Notice>
        : <Button type="submit" size="lg" block loading={a.busy} disabled={!ok}>{a.stepLabel ?? (ok ? `Stake ${amount}` : "Stake G$")}</Button>}
    </form>
  );
}

function Running({ c, today, tz, freezes, lessonHref }: { c: StakeCohort; today: string; tz: string; freezes: number | undefined; lessonHref: string }) {
  const [board, setBoard] = useState(false);
  const len = stakeDays(c);
  const { index, days } = weekOf(c, today);
  const doneToday = index >= 0 && !!c.progress?.done[index];
  const before = index < 0 && !!c.progress && today < c.progress.required[0];
  const last = c.progress?.required[len - 1];
  const title = index >= 0 ? `Day ${index + 1} of ${len}` : before ? `Starts ${dateIn(c.start, tz)}` : `All ${len} days done`;
  const line = before ? "Take a lesson every day from then." : doneToday ? (index === len - 1 ? "That was the last day. Well done." : "Today is done. Come back tomorrow.") : index >= 0 ? "Take a lesson today to stay in." : "Results come next.";
  const covered = c.progress?.frozen.filter(Boolean).length ?? 0;
  const row = "flex items-baseline justify-between gap-4";
  return (
    <>
      <section aria-labelledby="run-title" className="mt-5 rounded-[28px] bg-action p-5 text-white shadow-[0_6px_0_var(--action-edge)] sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div><h2 id="run-title" className="font-display text-[30px] font-semibold leading-tight">{title}</h2><p className="mt-1.5 text-base text-white">{line}</p></div>
          <Flame3D size={64} className="shrink-0" />
        </div>
        <ol className="mt-5 grid max-w-md grid-cols-7 gap-1" aria-label="This week">
          {days.map((d) => (
            <li key={d.date} className="flex flex-col items-center gap-1.5">
              <span className={cn("grid h-9 w-9 place-items-center rounded-full", d.done ? "bg-white text-action" : d.today ? "shadow-[inset_0_0_0_3px_#fff]" : "shadow-[inset_0_0_0_1.5px_rgb(255_255_255/0.75)]")}>
                {d.frozen ? <Snowflake size={18} strokeWidth={2.6} aria-hidden /> : d.done ? <Check size={18} strokeWidth={3} aria-hidden /> : d.today ? <span className="h-3 w-3 rounded-full bg-white" aria-hidden /> : null}
              </span>
              <span aria-hidden className={cn("text-[13px]", d.today ? "font-bold" : "font-medium")}>{dayName(d.date, "narrow")}</span>
              <span className="sr-only">{dayName(d.date)}: {d.frozen ? "covered by a streak freeze" : d.done ? "done" : d.today ? "today" : "still to come"}</span>
            </li>
          ))}
        </ol>
        {index >= 0 && !doneToday && <Link href={lessonHref} className="mt-6 inline-flex h-[52px] w-full items-center justify-center rounded-btn bg-white px-6 text-base font-bold text-[#1f6e39] shadow-[0_4px_0_#b8d9c2] transition-[transform,box-shadow] duration-100 active:translate-y-[3px] active:shadow-[0_1px_0_#b8d9c2] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/60 motion-reduce:active:translate-y-0">Start today&apos;s lesson</Link>}
      </section>
      <dl className="mt-8 grid gap-4 text-base">
        <div className={row}><dt className="text-muted">Your stake</dt><dd><G wei={c.mine!.stake} /></dd></div>
        {last && <div className={row}><dt className="text-muted">Last day</dt><dd className="font-semibold text-ink">{new Date(`${last}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" })}</dd></div>}
        {freezes !== undefined && <div className={row}><dt className="text-muted">Streak freezes</dt><dd className="text-right font-semibold text-ink">{freezes === 0 ? "None left" : freezes === 1 ? "1, covers a missed day" : `${freezes}, each covers a missed day`}</dd></div>}
        {covered > 0 && <div className={row}><dt className="text-muted">Covered so far</dt><dd className="font-semibold text-ink">{covered} {covered === 1 ? "day" : "days"}</dd></div>}
      </dl>
      {/* The board only means something with other people in it. */}
      {(c.members ?? 0) > 1 && <>
        <Button variant="outline" block className="mt-8" onClick={() => setBoard(true)}>See who is still in</Button>
        <Sheet open={board} onClose={() => setBoard(false)} title={`${c.members} people staked`}><StillInBoard cohortId={c.id} /></Sheet>
      </>}
    </>
  );
}

/** The staking page for someone's current situation, from props only. The wallet steps are in the page. */
export function StakeBody({ view, today, tz, gd, freezes, lessonHref, a, blocker, initialDays, initialAmount }: {
  view: View; today: string; tz: string; gd: bigint | undefined; freezes: number | undefined; lessonHref: string; a: StakeActions;
  blocker: Parameters<typeof StakeJoin>[0]["blocker"]; initialDays?: number; initialAmount?: string;
}) {
  const lesson = (variant?: "outline") => <ButtonLink href={lessonHref} size="lg" block variant={variant}>Take a lesson</ButtonLink>;
  if (view.kind === "none") return <Moment title="Staking is closed right now" action={lesson()}><p>When it opens again, you can put G$ on your streak here and get it back by learning every day.</p></Moment>;
  if (view.kind === "join") return <StakeJoin options={view.options} gd={gd} tz={tz} a={a} blocker={blocker} initialDays={initialDays} initialAmount={initialAmount} />;
  const c = view.c, len = stakeDays(c), stake = c.mine!.stake;
  if (view.kind === "run") return <Running c={c} today={today} tz={tz} freezes={freezes} lessonHref={lessonHref} />;
  if (view.kind === "missed") return (
    <Moment out title={view.day ? `You missed ${dayName(view.day)}` : "You missed a day"} action={lesson()}>
      {view.over ? <p>No streak freeze covered it, so your <G wei={stake} /> stake is lost. You can start again with a new one later.</p>
        : <p>No streak freeze covered it, so you will lose your <G wei={stake} /> stake when the results are confirmed.</p>}
    </Moment>
  );
  if (view.kind === "check") return view.overdue ? (
    <Moment title="The results are late" action={<Button size="lg" block loading={a.busy} onClick={() => a.refund(c.id)}>{a.stepLabel ?? `Take back ${fmtGD(stake)} G$`}</Button>}>
      <p>You can cancel it now. Everyone who staked with you gets their stake back.</p>
      <p className="text-[15px] text-muted">Your wallet asks twice: cancel, then withdraw.</p>
    </Moment>
  ) : (
    <Moment title={missedDay(c, today) ? "Your stake has ended" : `All ${len} days done`} action={lesson("outline")}>
      {c.resultsFinal ? <p>The results are in. You can withdraw your <G wei={stake} /> here soon.</p> : <p>We are confirming the results. Then you can withdraw your <G wei={stake} /> here.</p>}
      {!c.resultsFinal && c.voidableAt !== null && <p className="text-[15px] text-muted">If they are not confirmed by {dateIn(c.voidableAt, tz)}, you can take your stake back.</p>}
    </Moment>
  );
  const extra = BigInt(c.mine!.payout) - BigInt(stake);
  return (
    <Moment title={c.voided ? "This one was cancelled" : `You did all ${len} days`} action={<Button size="lg" block loading={a.busy} onClick={() => a.withdraw(c.id)}>{a.stepLabel ?? `Withdraw ${fmtGD(c.mine!.payout)} G$`}</Button>}>
      {c.voided ? <p>The results were not confirmed in time, so your <G wei={c.mine!.payout} /> stake is yours to take back.</p>
        : extra > 0n ? <p><G wei={c.mine!.payout} /> is yours: your {fmtGD(stake)} back, plus {fmtGD(extra)} extra.</p>
        : <p>Your <G wei={c.mine!.payout} /> stake is yours to take back.</p>}
    </Moment>
  );
}
