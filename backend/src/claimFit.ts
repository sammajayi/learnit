/** What one person can still collect right now: the smallest of what is left today, this week, in the pool's daily budget and in the pool itself. */
export function claimRoom(o: { dailyCap: bigint; claimedToday: bigint; weeklyCap: bigint; claimedWeek: bigint; dailyBudget: bigint; spentToday: bigint; balance: bigint }) {
  const left = (cap: bigint, used: bigint) => (cap > used ? cap - used : 0n);
  const day = left(o.dailyCap, o.claimedToday), week = left(o.weeklyCap, o.claimedWeek), budget = left(o.dailyBudget, o.spentToday);
  const min = (a: bigint, b: bigint) => (a < b ? a : b);
  return { person: min(day, week), all: min(min(day, week), min(budget, o.balance)) };
}

/** The rewards that fit in `room`, soonest to expire first. One that is too big is passed over, so a smaller one behind it still gets in. */
export function fitClaims<T extends { amount: string; expiry: number }>(ready: T[], room: bigint): T[] {
  let left = room;
  return [...ready].sort((a, b) => a.expiry - b.expiry).filter((v) => {
    const amount = BigInt(v.amount);
    if (amount > left) return false;
    left -= amount;
    return true;
  });
}
