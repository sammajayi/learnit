import { parseUnits } from "viem";

/** What someone typed, in wei, or null when it is not a number. */
export function parseAmount(v: string): bigint | null {
  if (!/^\d*\.?\d*$/.test(v.trim()) || !/\d/.test(v)) return null;
  try { return parseUnits(v.trim(), 18); } catch { return null; }
}
/** An amount of wei as a plain number of G$. The minimum rounds up, so the shown amount is always allowed. */
export const minText = (min: string) => String(Number((BigInt(min) + 10n ** 16n - 1n) / 10n ** 16n) / 100);
/** A moment as a date on the learner's own calendar, which is the one their days are counted on. */
export const dateIn = (sec: number, timeZone: string, month: "long" | "short" = "long") => new Date(sec * 1000).toLocaleDateString("en-GB", { day: "numeric", month, timeZone });
