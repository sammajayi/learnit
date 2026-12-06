import { describe, it, expect } from "vitest";
import { MIN_SECONDS as MIN } from "../src/grading";
import { detectAnomaly, type RecentAttempt } from "../src/abuse";

const at = (durationS: number, score: number, minutesAgo: number): RecentAttempt => ({ durationS, score, createdAt: new Date(Date.now() - minutesAgo * 60_000) });

describe("detectAnomaly", () => {
  it("does nothing with fewer than 3 attempts", () => {
    expect(detectAnomaly([at(MIN, 1, 0)])).toBeNull();
  });
  it("does nothing for a normal human pace", () => {
    expect(detectAnomaly([at(MIN + 50, 0.9, 0), at(MIN + 70, 0.85, 30), at(MIN + 40, 1, 90)])).toBeNull();
  });
  it("flags three perfect scores all landing right at the time floor", () => {
    expect(detectAnomaly([at(MIN + 1, 1, 0), at(MIN, 1, 20), at(MIN + 2, 1, 40)])).toBe("boundary-timed-perfect-streak");
  });
  it("does not flag boundary timing alone if accuracy varies", () => {
    expect(detectAnomaly([at(MIN + 1, 0.8, 0), at(MIN, 0.85, 20), at(MIN + 2, 0.9, 40)])).toBeNull();
  });
  it("flags three passed lessons within a minute and a half", () => {
    expect(detectAnomaly([at(150, 0.9, 0), at(MIN + 70, 0.9, 0.5), at(170, 0.9, 1)])).toBe("high-velocity");
  });
  it("does not flag a fast learner who passes three lessons in about two minutes", () => {
    expect(detectAnomaly([at(90, 0.9, 0), at(100, 0.95, 1), at(80, 0.9, 2)])).toBeNull();
  });
  it("does not flag a fast learner who passes three lessons in about three minutes", () => {
    expect(detectAnomaly([at(90, 0.9, 0), at(100, 0.95, 1.5), at(80, 0.9, 3)])).toBeNull();
  });
  it("flags three lessons passed within a minute", () => {
    expect(detectAnomaly([at(60, 0.9, 0), at(70, 0.95, 0.4), at(65, 0.9, 0.9)])).toBe("high-velocity");
  });
  it("does not flag three lessons spread across the day", () => {
    expect(detectAnomaly([at(150, 0.9, 0), at(MIN + 70, 0.9, 60), at(170, 0.9, 200)])).toBeNull();
  });
});

import { detectOfflineAnomaly, offlineDuration } from "../src/abuse";
describe("offline lessons", () => {
  it("flags a perfect lesson finished faster than anyone can read it", () => {
    expect(detectOfflineAnomaly(10, 9, 1)).toBe("offline-too-fast");
  });
  it("accepts a quick but human lesson, and a slow one", () => {
    expect(detectOfflineAnomaly(40, 9, 1)).toBeNull();
    expect(detectOfflineAnomaly(300, 9, 1)).toBeNull();
  });
  it("does not flag a fast lesson with misses", () => {
    expect(detectOfflineAnomaly(10, 9, 0.6)).toBeNull();
  });
  it("counts the reported time, capped by the time since download and an hour", () => {
    expect(offlineDuration(90, 5000)).toBe(90);
    expect(offlineDuration(90, 30)).toBe(30);
    expect(offlineDuration(99999, 999999)).toBe(3600);
    expect(offlineDuration("fast", 100)).toBe(0);
    expect(offlineDuration(-5, 100)).toBe(0);
  });
});
