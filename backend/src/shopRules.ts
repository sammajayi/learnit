/** What the shop sells and when it will sell it, with no database, so the rules can be tested on their own. */
import { MAX_LIVES } from "./livesLogic";
import { FREEZE_CAP } from "./streak";

export const SHOP_ITEMS = {
  lives: { priceG: "50" },
  freeze: { priceG: "100" },
} as const;
export type ShopItemId = keyof typeof SHOP_ITEMS;
export const SHOP_IDS = Object.keys(SHOP_ITEMS) as [ShopItemId, ...ShopItemId[]];

export type ShopState = { lives: number; freezes: number; /** Has a stake in a challenge that is not settled yet. */ inChallenge: boolean };
export type Blocked = "full" | "challenge" | null;

/**
 * Why an item is not on sale to this person right now, or null when it is.
 * Freezes are not sold during a stake challenge: a freeze covers a missed day there too, so someone who missed a day could
 * otherwise buy back a stake they had lost, at the cost of the people who finished.
 */
export function blockedFor(id: ShopItemId, s: ShopState): Blocked {
  if (id === "lives") return s.lives >= MAX_LIVES ? "full" : null;
  if (s.inChallenge) return "challenge";
  return s.freezes >= FREEZE_CAP ? "full" : null;
}
