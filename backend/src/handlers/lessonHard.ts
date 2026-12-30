import { z } from "zod";
import { requireUser, authFail } from "../auth";
import { finishHard, hardFor } from "../hard";

const noStore = { "cache-control": "no-store" };

/** Whether hard mode is unlocked here, what it costs, and its questions once it is. */
export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const out = await hardFor(await requireUser(req), params.id);
    return out ? Response.json(out, { headers: noStore }) : Response.json({ error: "Not found" }, { status: 404 });
  } catch (e) { return authFail(e); }
}

const Body = z.object({ answers: z.record(z.string().max(200)) });

/** Marks a finished round. */
export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const user = await requireUser(req);
    const { answers } = Body.parse(await req.json());
    const out = await finishHard(user, params.id, answers);
    return out ? Response.json(out, { headers: noStore }) : Response.json({ error: "Unlock hard mode for this lesson first." }, { status: 403 });
  } catch (e) {
    if (e instanceof z.ZodError || e instanceof SyntaxError) return Response.json({ error: "We could not read those answers. Try again." }, { status: 400 });
    return authFail(e);
  }
}
