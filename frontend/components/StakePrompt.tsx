"use client";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ADDR } from "@learnit/backend/chain";
import { fmtGD } from "@learnit/backend/format";
import { stakeDays, stakeOffer, type StakeCohort } from "@learnit/backend/stakeView";
import { useApi } from "@/lib/useApi";
import { useBalances } from "@/lib/useBalances";
import { useMe } from "@/lib/useMe";
import type { Today } from "@/lib/useToday";
import { Flame3D } from "./art/Objects";
import { FREEZE_PROMPT_KEY } from "./FreezePrompt";
import { ButtonLink } from "./ui";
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
 * `restMs`. The button opens the Stake page with the length picked.
 */
function StakeSheet({ to, title, when, storageKey, restMs, delayMs }: { to: "new" | "returning"; title: string; when: boolean; storageKey: string; restMs: number; delayMs: number }) {
  const api = useApi();
  const { data: me } = useMe();
  const { data: balances } = useBalances();
  const [rested, setRested] = useState(false); // false until we have looked
  useEffect(() => setRested(stored(storageKey) <= Date.now()), [storageKey]);
  const [open, setOpen] = useState(false);
  const able = rested && Boolean(ADDR.streakVault) && !!me?.verified && !!me.onboarded;
  const { data } = useQuery({ queryKey: ["cohorts"], queryFn: () => api<{ cohorts: StakeCohort[]; everStaked?: boolean | null }>("/api/cohorts/open"), enabled: able });
  const c = stakeOffer({ cohorts: data?.cohorts ?? [], everStaked: data?.everStaked, to, gd: balances?.gd, verifiedUntil: me?.verifiedUntil ? Date.parse(me.verifiedUntil) / 1000 : Infinity });
  const eligible = able && when && !open && !!c;

  useEffect(() => {
    if (!eligible) return;
    const id = setInterval(() => {
      if (document.querySelector('[role="dialog"]') || stored(storageKey) > Date.now()) return;
      try { localStorage.setItem(storageKey, String(Date.now() + restMs)); } catch { /* it can show again next visit */ }
      setOpen(true);
    }, delayMs);
    return () => clearInterval(id);
  }, [eligible, storageKey, restMs, delayMs]);

  if (!c) return null;
  const days = stakeDays(c);
  return (
    <Sheet open={open} onClose={() => { setRested(false); setOpen(false); }} title={title}>
      <div className="text-center">
        <Flame3D size={96} className="mx-auto" />
        <p className="mx-auto mt-4 max-w-[34ch] text-pretty text-base leading-relaxed text-ink-2">
          Stake from <span className="tabular whitespace-nowrap font-semibold text-ink">{fmtGD(c.min, 0)} G$</span> and learn for {days} days in a row to get it back. Miss a day with no streak freeze and you lose it.
        </p>
        {balances?.gd !== undefined && <p className="mt-5 text-sm text-muted">You have <span className="tabular font-semibold text-ink-2">{fmtGD(balances.gd, 0)} G$</span></p>}
        <ButtonLink href={`/stake?days=${days}`} size="lg" block className="mt-3">Choose an amount</ButtonLink>
      </div>
    </Sheet>
  );
}

/** On Home, at most once a week, after today's lesson: for someone with a streak who has staked before and has nothing staked now. */
export function StakePrompt({ today }: { today: Today }) {
  const [freezeShown, setFreezeShown] = useState(true); // until we have looked
  useEffect(() => setFreezeShown(freezeShownToday()), []);
  return <StakeSheet to="returning" title="Put G$ on your streak?" when={!freezeShown && today.todayDone && today.streak >= MIN_STREAK} storageKey={HOME_KEY} restMs={WEEK_MS} delayMs={4000} />;
}

/** After a passed lesson, at most once every 3 days, for someone who has never staked. `ready` is true once the score and any reward are on screen. */
export function StakeAfterLesson({ ready }: { ready: boolean }) {
  return <StakeSheet to="new" title="Stake to stay accountable" when={ready} storageKey={LESSON_KEY} restMs={3 * DAY_MS} delayMs={1500} />;
}
