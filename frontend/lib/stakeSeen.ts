/** Challenges whose "you missed a day" screen has been shown on this device, so a lost stake is not repeated at every visit. */
export const SEEN_MISSED_KEY = "learnit.stake-missed-seen";
export function readSeenMissed(): number[] {
  try { const v = JSON.parse(localStorage.getItem(SEEN_MISSED_KEY) ?? "[]"); return Array.isArray(v) ? v.filter((x) => Number.isInteger(x)) : []; } catch { return []; }
}
