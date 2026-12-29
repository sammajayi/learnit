import { z } from "zod";
import { requireUser, authFail } from "../auth";
import { PurchaseError } from "../chatCredits";
import { buyItem, shopFor } from "../shop";
import { SHOP_IDS } from "../shopRules";

const noStore = { "cache-control": "no-store" };

/** Prices, what the person holds, and where to pay. */
export async function GET(req: Request) {
  try {
    return Response.json(await shopFor(await requireUser(req)), { headers: noStore });
  } catch (e) { return authFail(e); }
}

const Body = z.object({ item: z.enum([...SHOP_IDS, "hard"]), txHash: z.string().regex(/^0x[0-9a-fA-F]{64}$/), /** Which lesson, for hard mode. */ lessonId: z.string().max(60).optional() });

/** Hands over an item once its G$ payment is on-chain. */
export async function POST(req: Request) {
  try {
    const user = await requireUser(req);
    const { item, txHash, lessonId } = Body.parse(await req.json());
    return Response.json(await buyItem(user, item, txHash as `0x${string}`, lessonId), { headers: noStore });
  } catch (e) {
    if (e instanceof PurchaseError) return Response.json({ error: e.message }, { status: e.status });
    if (e instanceof z.ZodError || e instanceof SyntaxError) return Response.json({ error: "That is not a purchase we can read." }, { status: 400 });
    return authFail(e);
  }
}
