"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAccount, usePublicClient } from "wagmi";
import { streakVaultAbi } from "@learnit/backend/abis";
import { ADDR } from "@learnit/backend/chain";
import { fmtGD } from "@learnit/backend/format";
import { stakeDays, stakeOffer, type StakeCohort } from "@learnit/backend/stakeView";
import { cn } from "@/lib/cn";
import { dateIn, minText, parseAmount } from "@/lib/stakeAmount";
import { friendlyError } from "@/lib/txErrors";
import { useApi } from "@/lib/useApi";
import { useBalances } from "@/lib/useBalances";
import { useMe } from "@/lib/useMe";
import { STAKE_STEP_LABEL, useStakeTx, type StakeStep } from "@/lib/useStakeTx";
import type { Today } from "@/lib/useToday";
import { Flame3D } from "./art/Objects";
import { FREEZE_PROMPT_KEY } from "./FreezePrompt";
import { Button, Notice, fieldClass } from "./ui";
import { Sheet } from "./ui/Sheet";

const HOME_KEY = "learnit.stake-prompt-until", LESSON_KEY = "learnit.stake-lesson-prompt-until";
const DAY_MS = 86_400_000, WEEK_MS = 7 * DAY_MS;
/** A streak that shows the person can keep one going. */
const MIN_STREAK = 3;

const stored = (key: string) => { try { return Number(localStorage.getItem(key) ?? 0); } catch { return 0; } };
/** The streak freeze prompt was shown in the last day, so Home does not ask for something else. */
const freezeShownToday = () => stored(FREEZE_PROMPT_KEY) - WEEK_MS > Date.now() - DAY_MS;

/**
 * The popup itself. It opens once `when` is true and there is a stake this person can take (stakeOffer), waits behind any other popup, and then rests for
 * `restMs`. The amount is typed and staked right here, with the same wallet steps as the Stake page.
 */
function StakeSheet({ to, title, when, storageKey, restMs, delayMs, onShow }: { onShow?: () => void; to: "new" | "returning"; title: string; when: boolean; storageKey: string; restMs: number; delayMs: number }) {
  const api = useApi();
  const qc = useQueryClient();
  const pc = usePublicClient();
  const { address } = useAccount();
  const sendStake = useStakeTx();
  const { data: me } = useMe();
  const { data: balances } = useBalances();
  const [rested, setRested] = useState(false); // false until we have looked
  useEffect(() => setRested(stored(storageKey) <= Date.now()), [storageKey]);
  const [open, setOpen] = useState(false);
  const [c, setC] = useState<StakeCohort | null>(null); // the stake on offer, kept while the popup is open even after it is taken
  const [text, setText] = useState("");
  const [step, setStep] = useState<StakeStep | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [staked, setStaked] = useState<bigint | null>(null);

  // Only for the wallet they signed in with: a stake from another one would not show on their account.
  const able = rested && Boolean(ADDR.streakVault) && !!me?.verified && !!me.onboarded && !!address && address.toLowerCase() === me.wallet.toLowerCase();
  const { data } = useQuery({ queryKey: ["cohorts"], queryFn: () => api<{ cohorts: StakeCohort[]; everStaked?: boolean | null }>("/api/cohorts/open"), enabled: able });
  const paused = useQuery({ queryKey: ["paused", "vault"], enabled: able && !!pc, staleTime: 30_000,
    queryFn: () => pc!.readContract({ address: ADDR.streakVault, abi: streakVaultAbi, functionName: "paused" }) });
  const offer = stakeOffer({ cohorts: data?.cohorts ?? [], everStaked: data?.everStaked, to, gd: balances?.gd, verifiedUntil: me?.verifiedUntil ? Date.parse(me.verifiedUntil) / 1000 : Infinity });
  const eligible = able && when && !open && !!offer && paused.data === false;
  const latest = useRef(offer);
  latest.current = offer;
  const shown = useRef(onShow);
  shown.current = onShow;

  useEffect(() => {
    if (!eligible) return;
    const id = setInterval(() => {
      const o = latest.current;
      if (!o || document.querySelector('[role="dialog"]') || stored(storageKey) > Date.now()) return;
      try { localStorage.setItem(storageKey, String(Date.now() + restMs)); } catch { /* it can show again next visit */ }
      setC(o); setText(minText(o.min)); setOpen(true); shown.current?.();
    }, delayMs);
    return () => clearInterval(id);
  }, [eligible, storageKey, restMs, delayMs]);

  const busy = step !== null;
  // Stable while typing (the sheet moves focus when this changes), and it does nothing while the wallet is being asked.
  const close = useCallback(() => { if (!busy) { setRested(false); setOpen(false); } }, [busy]);
  if (!c) return null;

  const tz = me?.timezone || "UTC", days = stakeDays(c), gd = balances?.gd;
  const wei = parseAmount(text);
  const wrong = wei === null ? null : wei < BigInt(c.min) || wei > BigInt(c.max) ? `Stake between ${fmtGD(c.min)} and ${fmtGD(c.max)} G$.` : gd !== undefined && wei > gd ? `You have ${fmtGD(gd, 0)} G$.` : null;
  const ok = wei !== null && !wrong;

  async function submit() {
    if (!ok || busy || !c) return;
    setErr(null);
    try { await sendStake(c, wei!, setStep); setStaked(wei); }
    catch (e) { setErr(friendlyError(e)); }
    finally {
      setStep(null);
      for (const key of ["cohorts", "balances"]) void qc.invalidateQueries({ queryKey: [key] });
    }
  }

  return (
    <Sheet open={open} onClose={close} focusField={false} title={staked !== null ? `You staked ${fmtGD(staked)} G$` : title}>
      <Flame3D size={staked !== null ? 96 : 80} className="mx-auto" />
      {staked !== null ? (
        <div className="mt-4 text-center" role="status">
          <p className="mx-auto max-w-[34ch] text-pretty text-base leading-relaxed text-ink-2">Take a lesson every day from {dateIn(c.start, tz)} to {dateIn(c.start + (days - 1) * 86400, tz)} to get it back.</p>
          <Button size="lg" block className="mt-6" onClick={close}>Done</Button>
        </div>
      ) : (
        <form className="mt-3" noValidate onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <p className="mx-auto max-w-[36ch] text-pretty text-center text-base leading-relaxed text-ink-2">Learn for {days} days in a row to get it back. Miss a day with no streak freeze and you lose it.</p>
          <div className="mt-5 flex items-baseline justify-between gap-3">
            <label htmlFor="stake-amt" className="text-[15px] font-semibold text-ink">Amount in G$</label>
            {gd !== undefined && <span className="text-sm text-muted">You have <span className="tabular">{fmtGD(gd, 0)}</span></span>}
          </div>
          <input id="stake-amt" inputMode="decimal" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} disabled={busy} aria-invalid={!!wrong} aria-describedby={wrong ? "stake-amt-help" : undefined} className={cn(fieldClass, "tabular mt-2 h-[52px] text-lg font-semibold")} />
          {wrong && <p id="stake-amt-help" className="mt-2 text-sm font-medium text-danger">{wrong}</p>}
          {err && <Notice tone="danger" className="mt-4">{err}</Notice>}
          <Button type="submit" size="lg" block className="mt-5" loading={busy} disabled={!ok}>{step ? STAKE_STEP_LABEL[step] : ok ? `Stake ${fmtGD(wei!)} G$` : "Stake"}</Button>
        </form>
      )}
    </Sheet>
  );
}

/** On Home, at most once a week, after today's lesson: for someone with a streak who has staked before and has nothing staked now. */
export function StakePrompt({ today }: { today: Today }) {
  const [freezeShown, setFreezeShown] = useState(true); // until we have looked
  useEffect(() => setFreezeShown(freezeShownToday()), []);
  return <StakeSheet to="returning" title="Put G$ on your streak?" when={!freezeShown && today.todayDone && today.streak >= MIN_STREAK} storageKey={HOME_KEY} restMs={WEEK_MS} delayMs={4000} />;
}

/** After a passed lesson, at most once every 3 days, for someone who has never staked. `ready` is true once the score and any reward are on screen, and `onShow` runs when it opens. */
export function StakeAfterLesson({ ready, onShow }: { ready: boolean; onShow?: () => void }) {
  return <StakeSheet to="new" title="Stake to stay accountable" when={ready} storageKey={LESSON_KEY} restMs={3 * DAY_MS} delayMs={1500} onShow={onShow} />;
}
