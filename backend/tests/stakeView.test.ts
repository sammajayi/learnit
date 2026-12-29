import { describe, expect, it } from "vitest";
import { stakeOffer, stakeView, weekOf, type StakeCohort } from "../src/stakeView";

const DAY = 86400, start = Date.parse("2026-12-30T00:00:00Z") / 1000;
const dates = (n: number) => Array.from({ length: n }, (_, i) => new Date((start + i * DAY) * 1000).toISOString().slice(0, 10));
const cohort = (o: Partial<StakeCohort> = {}, len = 7): StakeCohort => ({ id: 1, start, end: start + len * DAY, min: "800", max: "3000", pot: "0", settled: false, voided: false, resultsFinal: false, bonusBps: 0, voidableAt: start + (len + 7) * DAY, joinable: false, members: 1, mine: null, progress: null, ...o });
const progress = (done: number, len = 7) => ({ required: dates(len), done: dates(len).map((_, i) => i < done), frozen: dates(len).map(() => false), completed: done });
const mine = (o = {}) => ({ stake: "800", finished: false, withdrawn: false, payout: "0", ...o });
const at = (d: string) => Date.parse(`${d}T12:00:00Z`) / 1000;
const see = (list: StakeCohort[], d: string, seen: number[] = []) => stakeView(list, at(d), d, seen);

describe("which staking screen shows", () => {
  it("offers the open challenges, shortest first, and says when there are none", () => {
    const v = see([cohort({ id: 2, joinable: true }, 30), cohort({ id: 3, joinable: true })], "2026-12-30").view;
    expect(v.kind === "join" && v.options.map((c) => c.id)).toEqual([3, 2]);
    expect(see([], "2026-12-30").view.kind).toBe("none");
  });
  it("keeps a stake running while today is still open, and before the first day", () => {
    const c = cohort({ mine: mine(), progress: progress(3) });
    expect(see([c], "2027-01-02").view.kind).toBe("run");
    expect(see([cohort({ mine: mine(), progress: progress(0) })], "2026-12-29").view.kind).toBe("run");
  });
  it("says which day was missed", () => {
    expect(see([cohort({ mine: mine(), progress: progress(2) })], "2027-01-03").view).toMatchObject({ kind: "missed", day: "2027-01-01", over: false });
  });
  it("counts a day covered by a freeze as done", () => {
    const p = progress(3); p.frozen[2] = true;
    expect(see([cohort({ mine: mine(), progress: p })], "2027-01-02").view.kind).toBe("run");
  });
  it("waits for results, then lets a person take the stake back once they are late", () => {
    const c = cohort({ mine: mine(), progress: progress(7) });
    expect(see([c], "2027-01-06").view).toMatchObject({ kind: "check", overdue: false });
    expect(see([c], "2027-01-14").view).toMatchObject({ kind: "check", overdue: true });
    expect(see([{ ...c, resultsFinal: true }], "2027-01-14").view).toMatchObject({ kind: "check", overdue: false });
    expect(see([{ ...c, progress: progress(2) }], "2027-01-14").view).toMatchObject({ kind: "check", overdue: true });
  });
  it("puts G$ to withdraw before joining, and never hides it behind a newer stake", () => {
    const won = cohort({ id: 9, settled: true, mine: mine({ finished: true, payout: "940" }) });
    expect(see([cohort({ id: 3, joinable: true }), won], "2027-01-08").view).toMatchObject({ kind: "pay", c: { id: 9 } });
    const r = see([cohort({ mine: mine(), progress: progress(3) }), won], "2027-01-02");
    expect([r.view.kind, r.owed.map((c) => c.id)]).toEqual(["run", [9]]);
    expect(see([cohort({ voided: true, mine: mine({ payout: "800" }) })], "2027-01-15").view.kind).toBe("pay");
  });
  it("shows a lost stake once, then lets the person join again", () => {
    const list = [cohort({ id: 3, joinable: true }), cohort({ id: 4, settled: true, mine: mine(), progress: progress(2) })];
    expect(see(list, "2027-01-08").view).toMatchObject({ kind: "missed", over: true, day: "2027-01-01" });
    expect(see(list, "2027-01-08", [4]).view.kind).toBe("join");
  });
});

it("shows one week of a 30 day challenge", () => {
  const c = cohort({ mine: mine(), progress: progress(9, 30) }, 30);
  const w = weekOf(c, "2027-01-08");
  expect([w.index, w.days.length, w.days[0].date, w.days.filter((d) => d.done).length]).toEqual([9, 7, "2027-01-06", 2]);
  expect(weekOf(c, "2027-01-28").days.length).toBe(2);
});

describe("who is offered a stake in a popup", () => {
  const open = [cohort({ id: 2, joinable: true }, 30), cohort({ id: 3, joinable: true })];
  const base = { cohorts: open, everStaked: false, to: "new" as const, gd: 800n, verifiedUntil: Infinity };
  it("offers the shortest stake after a lesson to someone who has never staked", () => expect(stakeOffer(base)?.id).toBe(3));
  it("gives each person one of the two popups, never both", () => {
    expect(stakeOffer({ ...base, to: "returning" })).toBeNull();
    expect(stakeOffer({ ...base, everStaked: true })).toBeNull();
    expect(stakeOffer({ ...base, everStaked: true, to: "returning" })?.id).toBe(3);
  });
  it("offers nothing when we cannot tell whether they have staked, or their balance is not known yet", () => {
    for (const everStaked of [null, undefined]) for (const to of ["new", "returning"] as const) expect(stakeOffer({ ...base, everStaked, to })).toBeNull();
    expect(stakeOffer({ ...base, gd: undefined })).toBeNull();
  });
  it("offers nothing to someone who could not take it", () => {
    expect(stakeOffer({ ...base, gd: 799n })).toBeNull();
    expect(stakeOffer({ ...base, cohorts: [] })).toBeNull();
    expect(stakeOffer({ ...base, verifiedUntil: start + 3 * DAY })).toBeNull();
    expect(stakeOffer({ ...base, everStaked: true, to: "returning", cohorts: [cohort({ id: 9, mine: mine() }), ...open] })).toBeNull();
  });
});
