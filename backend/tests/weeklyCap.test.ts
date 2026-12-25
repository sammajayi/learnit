import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const findMany = vi.fn();
const readContract = vi.fn();
vi.mock("../src/db", () => ({ db: { voucher: { findMany: (...a: unknown[]) => findMany(...a) } } }));
vi.mock("../src/identity", () => ({ publicClient: { readContract: (...a: unknown[]) => readContract(...a) }, readVerificationCached: vi.fn() }));
vi.mock("../src/chain", () => ({ ADDR: { rewardsPool: "0x0000000000000000000000000000000000000001" }, CHAIN_ID: 42220 }));
import { weekStartUtc, weeklyCapG, earnedThisWeekUtc, claimedThisWeek, overWeeklyLimit } from "../src/vouchers";

const wei = (g: number) => BigInt(g) * 10n ** 18n;
const saved = process.env.WEEKLY_CAP_G;
beforeEach(() => { findMany.mockReset(); readContract.mockReset(); delete process.env.WEEKLY_CAP_G; vi.resetModules(); });
afterEach(() => { if (saved === undefined) delete process.env.WEEKLY_CAP_G; else process.env.WEEKLY_CAP_G = saved; });

describe("weekStartUtc", () => {
  // The pool counts weeks as days since 1 Jan 1970 divided by 7, so a week starts on a Thursday (UTC).
  it("starts the week on the Thursday at 00:00 UTC", () => {
    expect(weekStartUtc(new Date("2026-12-15T10:00:00Z")).toISOString()).toBe("2026-12-10T00:00:00.000Z"); // a Tuesday
    expect(weekStartUtc(new Date("2026-12-10T00:00:00Z")).toISOString()).toBe("2026-12-10T00:00:00.000Z");
  });
  it("rolls over at 00:00 UTC on the next Thursday, not before", () => {
    expect(weekStartUtc(new Date("2026-12-16T23:59:59Z")).toISOString()).toBe("2026-12-10T00:00:00.000Z");
    expect(weekStartUtc(new Date("2026-12-17T00:00:00Z")).toISOString()).toBe("2026-12-17T00:00:00.000Z");
  });
});

describe("earnedThisWeekUtc", () => {
  it("adds up what was issued to the identity since the week began", async () => {
    findMany.mockResolvedValue([{ amount: wei(25).toString() }, { amount: wei(100).toString() }]);
    expect(await earnedThisWeekUtc("0xroot")).toBe(wei(125));
    expect(findMany.mock.calls[0][0].where.createdAt.gte).toEqual(weekStartUtc());
  });
});

describe("weeklyCapG", () => {
  it("uses WEEKLY_CAP_G when it is set, without asking the pool", async () => {
    process.env.WEEKLY_CAP_G = "1400";
    expect(await weeklyCapG()).toBe(wei(1400));
    expect(readContract).not.toHaveBeenCalled();
  });
  it("returns null when the pool cannot be read, so rewards are not stopped by a network blip", async () => {
    readContract.mockRejectedValue(new Error("rpc down"));
    expect(await weeklyCapG()).toBeNull();
  });
});

describe("claimedThisWeek", () => {
  it("asks the pool about the same week the contract counts", async () => {
    readContract.mockResolvedValue(wei(1400));
    expect(await claimedThisWeek("0xroot")).toBe(wei(1400));
    const { functionName, args } = readContract.mock.calls[0][0];
    expect(functionName).toBe("claimedInWeek");
    expect(args).toEqual(["0xroot", BigInt(Math.floor(Math.floor(Date.now() / 86_400_000) / 7))]);
  });
  it("is null when the pool cannot be read", async () => {
    readContract.mockRejectedValue(new Error("network"));
    expect(await claimedThisWeek("0xroot")).toBeNull();
  });
});

describe("overWeeklyLimit", () => {
  const cap = wei(1400), amount = wei(25);
  it("lets the reward that lands exactly on the limit through, and stops the next one", () => {
    expect(overWeeklyLimit({ cap, amount, earned: wei(1375), claimed: 0n })).toBe(false);
    expect(overWeeklyLimit({ cap, amount, earned: wei(1400), claimed: 0n })).toBe(true);
  });
  it("counts older rewards collected this week, even when nothing was earned this week", () => {
    expect(overWeeklyLimit({ cap, amount, earned: 0n, claimed: wei(1400) })).toBe(true);
  });
  it("does not add earned and collected together, which would count the same reward twice", () => {
    expect(overWeeklyLimit({ cap, amount, earned: wei(800), claimed: wei(800) })).toBe(false);
  });
  it("never blocks when the limit or the collected total cannot be read", () => {
    expect(overWeeklyLimit({ cap: null, amount, earned: wei(5000), claimed: wei(5000) })).toBe(false);
    expect(overWeeklyLimit({ cap, amount, earned: 0n, claimed: null })).toBe(false);
  });
});
