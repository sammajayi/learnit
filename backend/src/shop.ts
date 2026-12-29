import { Prisma, type User } from "@prisma/client";
import { getAddress, parseUnits } from "viem";
import { streakVaultAbi } from "./abis";
import { streakFor } from "./attempts";
import { ADDR } from "./chain";
import { paidToTreasury, PurchaseError, treasury } from "./chatCredits";
import { listCohortIds } from "./cohorts";
import { db } from "./db";
import { publicClient } from "./identity";
import { getLives, MAX_LIVES } from "./lives";
import { hasPassed } from "./hard";
import { HARD_PRICE_G } from "./hardRules";
import { blockedFor, SHOP_IDS, SHOP_ITEMS, type ShopItemId } from "./shopRules";
import { FREEZE_CAP } from "./streak";

/**
 * True while this wallet has a stake in a challenge that is neither settled nor cancelled. Read from the vault, which is the source of truth.
 * `only` limits it to some challenges; left out, every challenge is checked, which takes a few seconds.
 */
export async function inChallenge(wallet: string, only?: number[]): Promise<boolean> {
  const address = ADDR.streakVault;
  if (!address) return false;
  const ids = only ?? await listCohortIds();
  if (!ids.length) return false;
  const stakes = await publicClient.multicall({ allowFailure: false, contracts: ids.map((id) => ({ address, abi: streakVaultAbi, functionName: "stakeOf" as const, args: [BigInt(id), wallet as `0x${string}`] as const })) });
  const mine = ids.filter((_, i) => stakes[i] > 0n);
  const open = await Promise.all(mine.map(async (id) => {
    const args = [BigInt(id)] as const;
    const [cohort, voided] = await Promise.all([
      publicClient.readContract({ address, abi: streakVaultAbi, functionName: "cohorts", args }),
      publicClient.readContract({ address, abi: streakVaultAbi, functionName: "voided", args }).catch(() => false),
    ]);
    return !cohort[7] && !voided;
  }));
  return open.some(Boolean);
}

/** The same, but only for the challenges our own stake records say this wallet joined, so the shop opens at once for everyone who never staked. */
async function inKnownChallenge(wallet: string) {
  const rows = await db.stakeEvent.findMany({ where: { wallet: getAddress(wallet) }, distinct: ["cohortId"], select: { cohortId: true } });
  return inChallenge(wallet, rows.map((r) => r.cohortId));
}

/** What the shop shows one person: prices, what they hold, and what they cannot buy right now. */
export async function shopFor(user: User) {
  const [lives, st, staked] = await Promise.all([
    getLives(user.id),
    streakFor(user),
    // The quick check: the records can be a few minutes behind, which is fine for the page. buyItem asks the chain itself.
    // If this cannot be read, freezes are held back rather than sold when they should not be.
    inKnownChallenge(user.wallet).catch((e) => { console.error("shop: stake check failed", e instanceof Error ? e.message.split("\n")[0] : e); return true; }),
  ]);
  const state = { lives: lives.lives, freezes: st.freezesRemaining, inChallenge: staked };
  return {
    items: SHOP_IDS.map((id) => ({ id, priceG: SHOP_ITEMS[id].priceG, blocked: blockedFor(id, state) })),
    lives, freezes: st.freezesRemaining, freezeCap: FREEZE_CAP, treasury: treasury(), token: ADDR.gd,
  };
}

/**
 * Hands over one item for a G$ payment, once per transaction. The payment record and the item are written together, so a payment is
 * never used up without the item arriving. The transaction hash shares its unique key with credit packs, so one payment buys one thing.
 * When the item cannot be given yet (2 freezes held, or a challenge running) nothing is recorded, and the same payment works later.
 */
export async function buyItem(user: User, id: ShopItemId | "hard", hash: `0x${string}`, lessonId?: string) {
  const wallet = getAddress(user.wallet);
  const ref = `tx:${hash.toLowerCase()}`;
  if (await db.creditEntry.findUnique({ where: { ref } })) return { already: true };
  const paid = await paidToTreasury(wallet, hash);
  if (paid < parseUnits(id === "hard" ? HARD_PRICE_G : SHOP_ITEMS[id].priceG, 18)) throw new PurchaseError("That payment is less than the price. Contact us and we will sort it out.", 400);
  if (id === "freeze" && (await inChallenge(wallet))) throw new PurchaseError("You have G$ staked. Your payment is kept, and the freeze can be added once your stake ends.", 409);
  if (id === "hard") {
    if (!lessonId || !(await hasPassed(user.id, lessonId))) throw new PurchaseError("Finish this lesson first. Your payment is kept, and hard mode can be unlocked once you have.", 409);
    if (await db.hardLesson.findUnique({ where: { userId_lessonId: { userId: user.id, lessonId } } })) throw new PurchaseError("Hard mode was already unlocked for this lesson. Contact us and we will sort out the extra payment.", 400);
  }
  try {
    await db.$transaction(async (tx) => {
      await tx.creditEntry.create({ data: { root: (user.whitelistedRoot ?? wallet).toLowerCase(), delta: 0, reason: `shop-${id}`, ref, amount: paid.toString(), wallet } });
      if (id === "lives") await tx.user.update({ where: { id: user.id }, data: { lives: MAX_LIVES, livesAt: null } });
      else if (id === "hard") await tx.hardLesson.create({ data: { userId: user.id, lessonId: lessonId! } });
      else {
        const r = await tx.user.updateMany({ where: { id: user.id, streakFreezes: { lt: FREEZE_CAP } }, data: { streakFreezes: { increment: 1 } } });
        if (!r.count) throw new PurchaseError(`You already hold ${FREEZE_CAP} freezes. Your payment is kept, and this one can be added once you have used one.`, 409);
      }
    });
    return { already: false };
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      // Usually the same payment sent twice. For hard mode it can also be a second payment for a lesson unlocked a moment ago, and that one was not used.
      if (id === "hard" && !(await db.creditEntry.findUnique({ where: { ref } }))) throw new PurchaseError("Hard mode was already unlocked for this lesson. Contact us and we will sort out the extra payment.", 400);
      return { already: true };
    }
    throw e;
  }
}
