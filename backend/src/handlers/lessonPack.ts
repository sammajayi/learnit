import { requireUser, authFail } from "../auth";
import { notVerifiedResponse } from "../verifiedGate";
import { issueStart } from "../token";
import { db } from "../db";
import { offlineLessonsFor, lessonExercises } from "../lessons";
import type { Lang } from "../content/schema";

/**
 * The next few lessons, complete with their answers, so the app can run them with no connection and grade them on the device.
 * Each comes with its own offline token. The server still re-grades every answer when the lesson is sent in, so the device's
 * score is only what the learner sees meanwhile. Nothing here is a reward: those are decided at submit time.
 */
export async function GET(req: Request) {
  try {
    const user = await requireUser(req);
    const blocked = await notVerifiedResponse(user);
    if (blocked) return blocked;
    const passed = await db.lessonAttempt.findMany({ where: { userId: user.id, passed: true }, select: { lessonId: true } });
    const course = (user.course === "es" ? "es" : "fr") as Lang;
    const { unit, lessons } = offlineLessonsFor(course, new Set(passed.map((p) => p.lessonId)));
    const now = Date.now();
    const packs = lessons.map((l, i) => {
      const startedAt = now + i; // distinct per lesson, so each token has its own replay key
      const seed = startedAt % 100000;
      const token = issueStart({ userId: user.id, kind: "lesson", targetId: l.id, startedAt, seed, offline: true });
      const { exercises, review } = lessonExercises(l, seed);
      return { id: l.id, title: l.title, intro: l.intro ?? [], tip: l.tip ?? null, speechLang: unit.speechLang, token, review, exercises, issuedAt: startedAt };
    });
    return Response.json({ packs });
  } catch (e) { return authFail(e); }
}
