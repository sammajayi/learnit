/** Hard mode: a lesson's words again, typed, with no options to pick from. No database here, so the questions and the marking can be tested on their own. */
import type { Lang, Lesson } from "./content/schema";
import { isPass } from "./grading";
import { COURSES, findLesson } from "./lessons";
import { markTyped, type HardQuestion } from "./typedAnswer";

/** One payment unlocks hard mode for one lesson, for good. */
export const HARD_PRICE_G = "25";
/** Questions in a round. The first lessons of a course have fewer, because there are no earlier words to add. */
export const HARD_ROUND = 10;

type Word = { wordId: string; target: string; english: string };
const wordsOf = (l: Lesson): Word[] => l.exercises.flatMap((e) => (e.type === "match" ? e.pairs : []));

const ARTICLE: Record<Lang, RegExp> = { fr: /^(le |la |les |l')/i, es: /^(el |la |los |las )/i };

type Index = { sameEnglish: Map<string, string[]>; spoken: Set<string> };
const indexes = new Map<Lang, Index>();
/** For one language: every word that shares an English meaning (tu and vous are both "you"), and the words lessons play aloud. */
function indexFor(lang: Lang): Index {
  const had = indexes.get(lang);
  if (had) return had;
  const sameEnglish = new Map<string, string[]>(), spoken = new Set<string>();
  for (const u of COURSES[lang]) {
    for (const w of u.lessons.flatMap(wordsOf)) sameEnglish.set(w.english, [...new Set([...(sameEnglish.get(w.english) ?? []), w.target])]);
    for (const e of [...u.lessons.flatMap((l) => l.exercises), ...u.checkpoint.pool]) if (e.type === "mc" && e.speak) spoken.add(e.speak);
  }
  const made = { sameEnglish, spoken };
  indexes.set(lang, made);
  return made;
}

/**
 * A lesson's hard mode questions, always the same ones, so the server can mark a round from the answers alone.
 * Each new word is typed from English, and typed again from its sound when lessons play it aloud (the others have no recording, or sound like another word).
 * Then one missing word from the lesson's sentence, and words from the lessons just before to fill the round.
 */
export function hardQuestions(lessonId: string): HardQuestion[] {
  const hit = findLesson(lessonId);
  if (!hit) return [];
  const { lang, lesson } = hit, { sameEnglish, spoken } = indexFor(lang);
  const write = (w: Word): HardQuestion => ({
    id: `${w.wordId}~write`, kind: "write", english: w.english, article: ARTICLE[lang].test(w.target) || undefined,
    answers: [w.target, ...(sameEnglish.get(w.english) ?? []).filter((t) => t !== w.target)],
  });
  const words = wordsOf(lesson);
  const heard = words.filter((w) => spoken.has(w.target)).map((w): HardQuestion => ({ id: `${w.wordId}~listen`, kind: "listen", english: w.english, speak: w.target, answers: [w.target] }));
  const gaps = lesson.exercises.flatMap((e): HardQuestion[] => {
    if (e.type !== "translate") return [];
    const at = e.answer.reduce((best, t, i) => (t.length > e.answer[best].length ? i : best), 0);
    return [{ id: `${e.id}~gap`, kind: "gap", english: e.prompt, before: e.answer.slice(0, at).join(" "), after: e.answer.slice(at + 1).join(" "), answers: [e.answer[at]] }];
  });
  const flat = COURSES[lang].flatMap((u) => u.lessons);
  const known = new Set(words.map((w) => w.english));
  const earlier: Word[] = [];
  const room = Math.max(0, HARD_ROUND - words.length - heard.length - gaps.length);
  for (let i = flat.findIndex((l) => l.id === lessonId) - 1; i >= 0 && earlier.length < room; i--)
    for (const w of wordsOf(flat[i])) if (earlier.length < room && !known.has(w.english)) { known.add(w.english); earlier.push(w); }
  // Earlier words first as a warm-up. The sounds come last and in reverse, so a word is not asked twice in a row.
  return [...earlier.map(write), ...words.map(write), ...gaps, ...heard.reverse()];
}

/** Marks a whole round. The pass mark is the one checkpoints use. */
export function markHard(questions: HardQuestion[], answers: Record<string, unknown>) {
  const right = questions.filter((q) => markTyped(q, answers[q.id]).correct).length;
  const score = questions.length ? right / questions.length : 0;
  return { right, total: questions.length, score, passed: questions.length > 0 && isPass(score) };
}
