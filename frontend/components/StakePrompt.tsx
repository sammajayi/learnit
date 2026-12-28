"use client";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ADDR } from "@learnit/backend/chain";
import { fmtGD } from "@learnit/backend/format";
import { joinOptions, stakeDays, type StakeCohort } from "@learnit/backend/stakeView";
import { useApi } from "@/lib/useApi";
import { useBalances } from "@/lib/useBalances";
import { useMe } from "@/lib/useMe";
import type { Today } from "@/lib/useToday";
import { Flame3D } from "./art/Objects";
import { FREEZE_PROMPT_KEY } from "./FreezePrompt";
import { ButtonLink } from "./ui";
import { Sheet } from "./ui/Sheet";

const KEY = "learnit.stake-prompt-until";
const DAY_MS = 86_400_000, WEEK_MS = 7 * DAY_MS;
/** A streak that shows the person can keep one going. Before that, a stake is mostly a way to lose G$. */
const MIN_STREAK = 3;

/** True while this prompt should stay away: it was shown in the last week, or the streak freeze prompt was shown in the last day. */
function resting() {
  try {
    const freezeShown = Number(localStorage.getItem(FREEZE_PROMPT_KEY) ?? 0) - WEEK_MS;
    return Number(localStorage.getItem(KEY) ?? 0) > Date.now() || freezeShown > Date.now() - DAY_MS;
  } catch { return false; }
}

/**
 * On Home, at most once a week, after today's lesson: offers a stake to someone verified with a streak and enough G$, who has no stake running, while
 * there is a challenge to join. It waits behind any other popup and opens the Stake page with the length and the minimum picked.
 */
export function StakePrompt({ today }: { today: Today }) {
  const api = useApi();
  const { data: me } = useMe();
  const { data: balances } = useBalances();
  const [rested, setRested] = useState(false); // false until we have looked
  useEffect(() => setRested(!resting()), []);
  const wanted = rested && Boolean(ADDR.streakVault) && !!me?.verified && me.onboarded && today.todayDone && today.streak >= MIN_STREAK;
  const [open, setOpen] = useState(false);
  const { data } = useQuery({ queryKey: ["cohorts"], queryFn: () => api<{ cohorts: StakeCohort[] }>("/api/cohorts/open"), enabled: wanted });
  const cohorts = data?.cohorts ?? [];
  const inOne = cohorts.some((c) => !!c.mine && BigInt(c.mine.stake) > 0n && !c.settled && !c.voided);
  const until = me?.verifiedUntil ? Date.parse(me.verifiedUntil) / 1000 : Infinity;
  const c = joinOptions(cohorts)[0];
  const eligible = wanted && !open && !inOne && !!c && until >= c.end && balances?.gd !== undefined && balances.gd >= BigInt(c.min);

  useEffect(() => {
    if (!eligible) return;
    const id = setInterval(() => {
      if (document.querySelector('[role="dialog"]') || resting()) return;
      try { localStorage.setItem(KEY, String(Date.now() + WEEK_MS)); } catch { /* it can show again next visit */ }
      setOpen(true);
    }, 4000);
    return () => clearInterval(id);
  }, [eligible]);

  if (!c) return null;
  const days = stakeDays(c);
  return (
    <Sheet open={open} onClose={() => { setRested(false); setOpen(false); }} title="Put G$ on your streak?">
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
