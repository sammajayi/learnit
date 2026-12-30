import { beforeEach, describe, expect, it, vi } from "vitest";
import { encodeAbiParameters, encodeEventTopics, erc20Abi, getAddress, parseUnits } from "viem";

const GD = "0x62B8B11039FcfE5aB0C56E502b1C372A3d2a9c7A", SAFE = "0x32eE3537304f246B54Fe9921d4A24B509ee19831";
const ME = getAddress("0x1111111111111111111111111111111111111111"), OTHER = getAddress("0x2222222222222222222222222222222222222222");
const HASH = `0x${"ab".repeat(32)}` as const;

const person = { lives: 0, livesAt: new Date() as Date | null, streakFreezes: 0 };
let entries = new Map<string, Record<string, unknown>>();
let hard = new Set<string>();
let passedLesson = true;
vi.mock("@prisma/client", () => ({ Prisma: { PrismaClientKnownRequestError: class extends Error { code = "P2002"; } } }));
vi.mock("../src/db", async () => {
  const { Prisma } = await import("@prisma/client");
  const tx = {
    creditEntry: {
      findUnique: async ({ where }: { where: { ref: string } }) => entries.get(where.ref) ?? null,
      create: async ({ data }: { data: { ref: string } }) => {
        if (entries.has(data.ref)) throw new Prisma.PrismaClientKnownRequestError("dup", { code: "P2002", clientVersion: "t" });
        entries.set(data.ref, data);
      },
    },
    lessonAttempt: { findFirst: async () => (passedLesson ? { id: "a" } : null) },
    hardLesson: {
      findUnique: async ({ where }: { where: { userId_lessonId: { lessonId: string } } }) => (hard.has(where.userId_lessonId.lessonId) ? {} : null),
      create: async ({ data }: { data: { lessonId: string } }) => {
        if (hard.has(data.lessonId)) throw new Prisma.PrismaClientKnownRequestError("dup", { code: "P2002", clientVersion: "t" });
        hard.add(data.lessonId);
      },
    },
    stakeEvent: { findMany: async () => (chain.known ? [{ cohortId: 1 }] : []) },
    user: {
      update: async ({ data }: { data: object }) => { Object.assign(person, data); },
      updateMany: async ({ where }: { where: { streakFreezes: { lt: number } } }) => {
        if (person.streakFreezes >= where.streakFreezes.lt) return { count: 0 };
        person.streakFreezes++; return { count: 1 };
      },
    },
  };
  // Like the real thing: when anything in the transaction throws, nothing in it is kept, and two writes of one key wait for each other.
  let last: Promise<unknown> = Promise.resolve();
  const run = async (f: (t: typeof tx) => Promise<unknown>) => { const e = new Map(entries), h = new Set(hard), p = { ...person }; try { return await f(tx); } catch (x) { entries = e; hard = h; Object.assign(person, p); throw x; } };
  return { db: { ...tx, $transaction: (f: (t: typeof tx) => Promise<unknown>) => { const r = last.then(() => run(f)); last = r.catch(() => {}); return r; } } };
});
const chain = { receipt: null as unknown, stake: 0n, settled: false, voided: false, known: false };
vi.mock("../src/identity", () => ({ publicClient: {
  getTransactionReceipt: async () => { if (!chain.receipt) throw new Error("not found"); return chain.receipt; },
  multicall: async ({ contracts }: { contracts: unknown[] }) => contracts.map(() => chain.stake),
  readContract: async ({ functionName }: { functionName: string }) => functionName === "voided" ? chain.voided : [0n, 0n, 0n, 0n, 0n, 0n, 0n, chain.settled],
} }));
vi.mock("../src/chain", () => ({ ADDR: { gd: "0x62B8B11039FcfE5aB0C56E502b1C372A3d2a9c7A", streakVault: "0x3333333333333333333333333333333333333333" } }));
vi.mock("../src/cohorts", () => ({ listCohortIds: async () => [1] }));
vi.mock("../src/attempts", () => ({ streakFor: async () => ({ freezesRemaining: person.streakFreezes }) }));

vi.mock("../src/lives", () => ({ MAX_LIVES: 5, getLives: async () => ({ lives: person.lives, max: 5, nextAt: null }) }));
const { buyItem, shopFor } = await import("../src/shop");
const { blockedFor } = await import("../src/shopRules");
const user = { id: "u1", wallet: ME, whitelistedRoot: null } as never;
const pay = (g: string, { from = ME, to = SAFE, token = GD, status = "success" } = {}) => ({ status, logs: [{
  address: token, topics: encodeEventTopics({ abi: erc20Abi, eventName: "Transfer", args: { from, to } as never }), data: encodeAbiParameters([{ type: "uint256" }], [parseUnits(g, 18)]),
}] });

beforeEach(() => {
  entries = new Map(); hard = new Set(); passedLesson = true; Object.assign(person, { lives: 0, livesAt: new Date(), streakFreezes: 0 });
  Object.assign(chain, { receipt: pay("50"), stake: 0n, settled: false, voided: false, known: false });
});

describe("what is on sale", () => {
  const s = { lives: 2, freezes: 0, inChallenge: false };
  it("sells lives only when some are missing", () => {
    expect(blockedFor("lives", s)).toBeNull();
    expect(blockedFor("lives", { ...s, lives: 5 })).toBe("full");
  });
  it("sells freezes up to 2, and never during a stake challenge", () => {
    expect(blockedFor("freeze", { ...s, freezes: 1 })).toBeNull();
    expect(blockedFor("freeze", { ...s, freezes: 2 })).toBe("full");
    expect(blockedFor("freeze", { ...s, inChallenge: true })).toBe("challenge");
    expect(blockedFor("lives", { ...s, inChallenge: true })).toBeNull();
  });
});

describe("the shop page", () => {
  it("lists both items at their prices, paid to the Admin Safe", async () => {
    const s = await shopFor(user);
    expect(s.items).toEqual([{ id: "lives", priceG: "50", blocked: null }, { id: "freeze", priceG: "100", blocked: null }]);
    expect(s.treasury).toBe(SAFE);
  });
  it("holds freezes back for someone with a running stake", async () => {
    Object.assign(chain, { known: true, stake: 1n });
    expect((await shopFor(user)).items.map((i) => i.blocked)).toEqual([null, "challenge"]);
    chain.settled = true;
    expect((await shopFor(user)).items.map((i) => i.blocked)).toEqual([null, null]);
  });
});

describe("buying", () => {
  it("refills lives for 50 G$ and records the sale outside chat credits", async () => {
    expect(await buyItem(user, "lives", HASH)).toEqual({ already: false });
    expect(person).toMatchObject({ lives: 5, livesAt: null });
    expect(entries.get(`tx:${HASH}`)).toMatchObject({ reason: "shop-lives", delta: 0, amount: parseUnits("50", 18).toString(), wallet: ME });
  });
  it("adds 1 freeze for 100 G$, once per payment however often it is sent", async () => {
    chain.receipt = pay("100");
    await buyItem(user, "freeze", HASH);
    expect(await buyItem(user, "freeze", HASH)).toEqual({ already: true });
    expect(await buyItem(user, "lives", HASH.toUpperCase().replace("0X", "0x") as `0x${string}`)).toEqual({ already: true });
    expect(person).toMatchObject({ streakFreezes: 1, lives: 0 });
  });
  it("gives one item when the same payment arrives twice at once", async () => {
    chain.receipt = pay("100");
    const r = await Promise.all([buyItem(user, "freeze", HASH), buyItem(user, "freeze", HASH)]);
    expect(r.map((x) => x.already).sort()).toEqual([false, true]);
    expect(person.streakFreezes).toBe(1);
  });
  it("does not take a payment that already bought chat credits", async () => {
    entries.set(`tx:${HASH}`, { reason: "purchase" });
    expect(await buyItem(user, "lives", HASH)).toEqual({ already: true });
    expect(person.lives).toBe(0);
  });
  it.each([
    ["too little", pay("49.99"), 400], ["someone else's payment", pay("50", { from: OTHER }), 400], ["paid to someone else", pay("50", { to: OTHER }), 400],
    ["another token", pay("50", { token: OTHER }), 400], ["a failed transaction", pay("50", { status: "reverted" }), 400], ["not on the network yet", null, 404],
  ])("refuses %s, and gives nothing", async (_n, receipt, status) => {
    chain.receipt = receipt;
    await expect(buyItem(user, "lives", HASH)).rejects.toMatchObject({ status });
    expect(person.lives).toBe(0); expect(entries.size).toBe(0);
  });
  it("keeps a freeze payment usable when 2 are already held", async () => {
    chain.receipt = pay("100"); person.streakFreezes = 2;
    await expect(buyItem(user, "freeze", HASH)).rejects.toMatchObject({ status: 409 });
    expect(entries.size).toBe(0);
    person.streakFreezes = 1;
    expect(await buyItem(user, "freeze", HASH)).toEqual({ already: false });
    expect(person.streakFreezes).toBe(2);
  });
  it("holds a freeze back during a stake challenge, and gives it once that is settled or cancelled", async () => {
    chain.receipt = pay("100"); chain.stake = 1n;
    await expect(buyItem(user, "freeze", HASH)).rejects.toMatchObject({ status: 409 });
    expect(person.streakFreezes).toBe(0);
    chain.settled = true;
    expect(await buyItem(user, "freeze", HASH)).toEqual({ already: false });
    chain.settled = false; chain.voided = true;
    expect(await buyItem(user, "freeze", `0x${"cd".repeat(32)}`)).toEqual({ already: false });
  });
});

describe("unlocking hard mode", () => {
  const L = "fr-a1-u1-l1", HASH2 = `0x${"cd".repeat(32)}` as const;
  beforeEach(() => { chain.receipt = pay("25"); });
  it("unlocks one lesson for 25 G$, once per payment, and touches nothing else", async () => {
    expect(await buyItem(user, "hard", HASH, L)).toEqual({ already: false });
    expect(await buyItem(user, "hard", HASH, L)).toEqual({ already: true });
    expect([...hard]).toEqual([L]);
    expect(entries.get(`tx:${HASH}`)).toMatchObject({ reason: "shop-hard", delta: 0, amount: parseUnits("25", 18).toString() });
    expect(person).toMatchObject({ lives: 0, streakFreezes: 0 });
  });
  it("does not unlock a second lesson with a payment already used", async () => {
    await buyItem(user, "hard", HASH, L);
    await buyItem(user, "hard", HASH, "fr-a1-u1-l2");
    expect([...hard]).toEqual([L]);
  });
  it("waits for the lesson to be passed, and keeps the payment usable until then", async () => {
    passedLesson = false;
    await expect(buyItem(user, "hard", HASH, L)).rejects.toMatchObject({ status: 409 });
    await expect(buyItem(user, "hard", HASH)).rejects.toMatchObject({ status: 409 });
    expect(entries.size).toBe(0);
    passedLesson = true;
    expect(await buyItem(user, "hard", HASH, L)).toEqual({ already: false });
  });
  it("says so when a second payment arrives for the same lesson, even at the same moment", async () => {
    const r = await Promise.allSettled([buyItem(user, "hard", HASH, L), buyItem(user, "hard", HASH2, L)]);
    expect(r.map((x) => x.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(entries.size).toBe(1);
    await expect(buyItem(user, "hard", HASH2, L)).rejects.toMatchObject({ status: 400 });
  });
  it("refuses less than the price", async () => {
    chain.receipt = pay("24.99");
    await expect(buyItem(user, "hard", HASH, L)).rejects.toMatchObject({ status: 400 });
    expect(hard.size).toBe(0);
  });
});
