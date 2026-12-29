/** Which staking screen a person sees. Kept free of the database and the browser so it is easy to test. */
export type StakeCohort = {
  id: number; start: number; end: number; min: string; max: string; pot: string; settled: boolean; voided: boolean; resultsFinal: boolean; bonusBps: number; voidableAt: number | null; joinable: boolean; members: number | null;
  mine: { stake: string; finished: boolean; withdrawn: boolean; payout: string } | null;
  progress: { required: string[]; done: boolean[]; frozen: boolean[]; completed: number } | null;
};

export type StakeView<C extends StakeCohort = StakeCohort> =
  | { kind: "run"; c: C }                                     // staked, and still in it
  | { kind: "check"; c: C; overdue: boolean }                 // over, and the results are not in (overdue: anyone may cancel it and take their stake back)
  | { kind: "pay"; c: C }                                     // G$ to withdraw
  | { kind: "missed"; c: C; day: string | null; over: boolean } // a day was missed (over: the challenge is settled and the stake is gone)
  | { kind: "join"; options: C[] }                            // one for each length, shortest first
  | { kind: "none" };

export const stakeDays = (c: Pick<StakeCohort, "start" | "end">) => Math.round((c.end - c.start) / 86400);
const isIn = (c: StakeCohort) => !!c.mine && BigInt(c.mine.stake) > 0n;
const isOwed = (c: StakeCohort) => !!c.mine && BigInt(c.mine.payout) > 0n;

/** The first day with no lesson and no freeze that is already over, on the learner's own calendar, or null. */
export function missedDay(c: StakeCohort, today: string): string | null {
  const p = c.progress;
  if (!p) return null;
  const i = p.required.findIndex((d, k) => d < today && !p.done[k]);
  return i < 0 ? null : p.required[i];
}

/**
 * One screen at a time: a stake that is still running first, then G$ to withdraw, then a stake just lost (shown once: `seenMissed` holds the ones already
 * shown), then joining. `owed` is every other challenge with G$ to withdraw, so a payout is never hidden behind a newer stake.
 */
export function stakeView<C extends StakeCohort>(cohorts: C[], nowSec: number, today: string, seenMissed: number[] = []): { view: StakeView<C>; owed: C[] } {
  const owedAll = cohorts.filter(isOwed);
  const live = cohorts.find((c) => isIn(c) && !c.settled && !c.voided);
  if (live) {
    const overdue = live.voidableAt !== null && nowSec >= live.voidableAt && !live.resultsFinal;
    const day = missedDay(live, today);
    const view: StakeView<C> = overdue ? { kind: "check", c: live, overdue } : day ? { kind: "missed", c: live, day, over: false } : nowSec >= live.end ? { kind: "check", c: live, overdue } : { kind: "run", c: live };
    return { view, owed: owedAll };
  }
  if (owedAll.length) return { view: { kind: "pay", c: owedAll[0] }, owed: owedAll.slice(1) };
  const lost = cohorts.find((c) => isIn(c) && c.settled && !c.mine!.finished && !seenMissed.includes(c.id));
  if (lost) return { view: { kind: "missed", c: lost, day: missedDay(lost, today), over: true }, owed: [] };
  const options = joinOptions(cohorts);
  return { view: options.length ? { kind: "join", options } : { kind: "none" }, owed: [] };
}

/** The challenges a person can join now, shortest first. */
export const joinOptions = <C extends StakeCohort>(cohorts: C[]) => cohorts.filter((c) => c.joinable && !isIn(c)).sort((a, b) => stakeDays(a) - stakeDays(b));

/**
 * The stake to offer in a popup, or null. `to` picks the audience, so nobody gets both popups: "new" is for people who have never staked (after a lesson),
 * "returning" for people who have (on Home). It is only offered to someone who could take it: nothing staked now, enough G$ for the smallest stake, and a
 * verification that outlasts it. When we cannot tell whether they have staked before, or do not know their balance yet, nothing is offered.
 */
export function stakeOffer<C extends StakeCohort>(o: { cohorts: C[]; everStaked: boolean | null | undefined; to: "new" | "returning"; gd: bigint | undefined; verifiedUntil: number }): C | null {
  if (typeof o.everStaked !== "boolean" || o.everStaked !== (o.to === "returning")) return null;
  if (o.cohorts.some((c) => isIn(c) && !c.settled && !c.voided)) return null;
  const c = joinOptions(o.cohorts)[0];
  return c && o.verifiedUntil >= c.end && o.gd !== undefined && o.gd >= BigInt(c.min) ? c : null;
}

/** The seven days to show: the week of the challenge that `today` falls in, so a 30 day challenge is never a wall of days. */
export function weekOf(c: StakeCohort, today: string) {
  const p = c.progress;
  if (!p) return { index: -1, days: [] as { date: string; done: boolean; frozen: boolean; today: boolean }[] };
  const index = p.required.indexOf(today);
  const from = Math.floor(Math.max(index, 0) / 7) * 7;
  return { index, days: p.required.slice(from, from + 7).map((date, k) => ({ date, done: p.done[from + k], frozen: p.frozen[from + k], today: date === today })) };
}
