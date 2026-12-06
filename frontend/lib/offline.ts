"use client";
import { useEffect, useState } from "react";
import type { PublicExercise } from "@learnit/backend/lessons";

/**
 * Lessons taken without a connection. While online, the app downloads the next few lessons (answers included) and keeps them
 * on the device. A lesson played from there is graded on the phone, and its answers wait in an outbox until the phone is back
 * online, when the server re-grades them. The phone's score is only what the learner sees meanwhile.
 */

type FullExercise =
  | { id: string; type: "mc"; prompt: string; speak?: string; options: string[]; answer: number }
  | { id: string; type: "translate"; prompt: string; bank: string[]; answer: string[] }
  | { id: string; type: "match"; prompt: string; pairs: { target: string; english: string }[] };

export type Pack = { id: string; title: string; intro: { target: string; english: string }[]; tip: { title: string; body: string } | null; speechLang: string; token: string; review: number; exercises: FullExercise[]; issuedAt: number };
export type Queued = { id: string; token: string; answers: Record<string, unknown>; elapsedS: number; at: number };

const PACKS = "learnit:packs:v1";
const OUTBOX = "learnit:outbox:v1";
/** Downloaded lessons are signed for a week. Past that the server refuses them, so the device stops offering them a day early. */
const KEEP_MS = 6 * 86400_000;

const read = <T,>(key: string, fallback: T): T => { try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; } };
const write = (key: string, v: unknown) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* storage full or blocked: offline just stays off */ } };

export function savePacks(packs: Pack[]) { write(PACKS, packs); }
export function storedPacks(): Pack[] { return read<Pack[]>(PACKS, []).filter((p) => Date.now() - p.issuedAt < KEEP_MS); }
export function packFor(id: string): Pack | null { return storedPacks().find((p) => p.id === id) ?? null; }
/** A lesson that was played offline is used up: its token is spent once sent, so it leaves the shelf. */
export function dropPack(id: string) { write(PACKS, read<Pack[]>(PACKS, []).filter((p) => p.id !== id)); }

export const outbox = (): Queued[] => read<Queued[]>(OUTBOX, []);
export function queueResult(q: Queued) { write(OUTBOX, [...outbox().filter((x) => x.token !== q.token), q]); }
export function removeQueued(token: string) { write(OUTBOX, outbox().filter((x) => x.token !== token)); }

/** Is the phone online right now? Best effort: the browser can say yes with no real connection, so a failed request also counts as offline. */
export const isOnline = () => typeof navigator === "undefined" || navigator.onLine !== false;
/** A request that never reached our server (no connection), as opposed to one the server answered. */
export const isNetworkError = (e: unknown) => e instanceof TypeError || (e instanceof DOMException && e.name === "AbortError");

export function useOnline() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    setOn(isOnline());
    const up = () => setOn(true), down = () => setOn(false);
    window.addEventListener("online", up); window.addEventListener("offline", down);
    return () => { window.removeEventListener("online", up); window.removeEventListener("offline", down); };
  }, []);
  return on;
}

/** The exercise as the learner sees it: no answers. */
export function toPlayable(ex: FullExercise): PublicExercise {
  if (ex.type === "mc") return { id: ex.id, type: "mc", prompt: ex.prompt, speak: ex.speak, options: ex.options };
  if (ex.type === "translate") return { id: ex.id, type: "translate", prompt: ex.prompt, bank: ex.bank };
  const left = ex.pairs.map((p) => p.target);
  // Rotate the right-hand column so no pair sits across from its partner.
  const eng = ex.pairs.map((p) => p.english);
  const right = eng.map((_, i) => eng[(i + 1) % eng.length]);
  return { id: ex.id, type: "match", prompt: ex.prompt, left, right, pairs: ex.pairs.map((p) => ({ target: p.target, english: p.english })) };
}

type Pair = { target: string; english: string };
/** Same rules as the server's grading, for the on-device check. Returns what to show: right or not, and the answer. */
export function gradeLocal(ex: FullExercise, ans: unknown): { correct: boolean; answer: unknown; score: number } {
  if (ex.type === "mc") { const ok = ans === ex.answer; return { correct: ok, answer: ex.answer, score: ok ? 1 : 0 }; }
  if (ex.type === "translate") {
    const ok = Array.isArray(ans) && ans.length === ex.answer.length && ans.every((t, i) => t === ex.answer[i]);
    return { correct: ok, answer: ex.answer, score: ok ? 1 : 0 };
  }
  const given = Array.isArray(ans) ? (ans as Pair[]) : [];
  const wrong = ex.pairs.filter((p) => !given.some((g) => g && g.target === p.target && g.english === p.english));
  return { correct: wrong.length === 0, answer: ex.pairs, score: (ex.pairs.length - wrong.length) / ex.pairs.length };
}

export function accuracyOf(pack: Pack, answers: Record<string, unknown>) {
  const scores = pack.exercises.map((e) => gradeLocal(e, answers[e.id]).score);
  return scores.reduce((a, b) => a + b, 0) / scores.length;
}

/** Sends every queued lesson. Stops at the first one that fails to connect and keeps it. Returns how many the server accepted. */
export async function syncOutbox(send: (q: Queued) => Promise<void>): Promise<number> {
  let sent = 0;
  for (const q of outbox()) {
    try { await send(q); removeQueued(q.token); sent++; }
    catch (e) {
      const status = (e as { status?: number }).status;
      // The server answered with a refusal (already saved, expired, not verified): resending cannot help, so let it go.
      if (typeof status === "number" && status < 500 && status !== 401 && status !== 429) { removeQueued(q.token); continue; }
      break;
    }
  }
  return sent;
}
