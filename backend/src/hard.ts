import type { User } from "@prisma/client";
import { ADDR } from "./chain";
import { treasury } from "./chatCredits";
import { db } from "./db";
import { HARD_PRICE_G, hardQuestions, markHard } from "./hardRules";
import { findLesson } from "./lessons";

export const hasPassed = async (userId: string, lessonId: string) => !!(await db.lessonAttempt.findFirst({ where: { userId, lessonId, kind: "lesson", passed: true }, select: { id: true } }));

/** Hard mode for one lesson and one person. The questions are only sent once it is unlocked. Null when there is no such lesson. */
export async function hardFor(user: User, lessonId: string) {
  const hit = findLesson(lessonId);
  if (!hit) return null;
  const [passed, row] = await Promise.all([hasPassed(user.id, lessonId), db.hardLesson.findUnique({ where: { userId_lessonId: { userId: user.id, lessonId } } })]);
  return {
    id: lessonId, title: hit.lesson.title, speechLang: hit.unit.speechLang, priceG: HARD_PRICE_G, treasury: treasury(), token: ADDR.gd,
    open: passed, unlocked: !!row, gold: !!row?.passedAt, questions: row ? hardQuestions(lessonId) : null,
  };
}

/** Marks a round and keeps the best score. It pays no G$, gives no points and does not touch lives or the streak: a pass only turns the lesson gold. */
export async function finishHard(user: User, lessonId: string, answers: Record<string, unknown>) {
  const where = { userId_lessonId: { userId: user.id, lessonId } };
  const row = await db.hardLesson.findUnique({ where });
  if (!row) return null;
  const out = markHard(hardQuestions(lessonId), answers);
  await db.hardLesson.update({ where, data: { bestScore: Math.max(row.bestScore, out.score), ...(out.passed && !row.passedAt ? { passedAt: new Date() } : {}) } });
  return { ...out, gold: out.passed || !!row.passedAt };
}

/** The lessons this person has turned gold. An empty list if it cannot be read, so the path always loads. */
export async function goldLessons(userId: string): Promise<Set<string>> {
  try {
    return new Set((await db.hardLesson.findMany({ where: { userId, passedAt: { not: null } }, select: { lessonId: true } })).map((r) => r.lessonId));
  } catch (e) { console.error("gold lessons", e instanceof Error ? e.message.split("\n").pop() : e); return new Set(); }
}
