import { describe, it, expect } from "vitest";
import { claimRoom, fitClaims } from "../src/claimFit";

const wei = (g: number) => BigInt(g) * 10n ** 18n;
const v = (id: string, g: number, expiry: number) => ({ id, amount: wei(g).toString(), expiry });
const open = { dailyCap: wei(950), claimedToday: 0n, weeklyCap: wei(1400), claimedWeek: 0n, dailyBudget: wei(13000), spentToday: 0n, balance: wei(50000) };

describe("claimRoom", () => {
  it("is the daily limit when nothing has been collected", () => expect(claimRoom(open)).toEqual({ person: wei(950), all: wei(950) }));
  it("is what is left of the week when that is smaller", () => expect(claimRoom({ ...open, claimedWeek: wei(950) }).all).toBe(wei(450)));
  it("never goes below zero", () => expect(claimRoom({ ...open, claimedToday: wei(1000) }).all).toBe(0n));
  it("keeps the person's own room apart from a pool that is nearly empty or has spent today's budget", () => {
    expect(claimRoom({ ...open, balance: wei(100) })).toEqual({ person: wei(950), all: wei(100) });
    expect(claimRoom({ ...open, spentToday: wei(12900) }).all).toBe(wei(100));
  });
});

describe("fitClaims", () => {
  it("takes 950 of 1,700 G$ and never goes over", () => {
    const many = [...Array.from({ length: 40 }, (_, i) => v(`l${i}`, 25, 100 + i)), ...Array.from({ length: 7 }, (_, i) => v(`c${i}`, 100, 200 + i))];
    expect(many.reduce((s, x) => s + BigInt(x.amount), 0n)).toBe(wei(1700));
    expect(fitClaims(many, wei(950)).reduce((s, x) => s + BigInt(x.amount), 0n)).toBe(wei(950));
  });
  it("takes the soonest to expire first", () => expect(fitClaims([v("late", 25, 9), v("soon", 25, 1)], wei(25)).map((x) => x.id)).toEqual(["soon"]));
  it("passes over one that is too big and keeps going", () => expect(fitClaims([v("big", 100, 1), v("small", 25, 2)], wei(50)).map((x) => x.id)).toEqual(["small"]));
  it("takes everything when it all fits, and nothing when there is no room", () => {
    const two = [v("a", 25, 1), v("b", 25, 2)];
    expect(fitClaims(two, wei(950))).toHaveLength(2);
    expect(fitClaims(two, 0n)).toEqual([]);
  });
});
