/** Marking a typed answer. Kept apart from hardRules.ts, which holds the whole course, so a phone can mark answers without downloading every lesson. */
export type HardQuestion = {
  id: string;
  kind: "write" | "listen" | "gap";
  english: string;
  /** What to play, for "listen". */
  speak?: string;
  /** The sentence around the missing word, for "gap". */
  before?: string; after?: string;
  /** The word is taught with its article (le jus), so the question says to include it. */
  article?: boolean;
  /** Every answer that is right. The first is the one this lesson teaches. */
  answers: string[];
};

/** Lower case, one space between words, no punctuation. Accents stay. */
const tidy = (s: string) => s.toLowerCase().normalize("NFC").replace(/[’‘`´]/g, "'").replace(/[-–]/g, " ").replace(/[.,!?¿¡;:"«»]/g, "").replace(/\s+/g, " ").trim();
/** The same with accents taken off, so a missing accent is never a wrong answer. */
const plain = (s: string) => tidy(s).replace(/œ/g, "oe").replace(/æ/g, "ae").normalize("NFD").replace(/\p{M}/gu, "");

/** Whether a typed answer is right, and whether its accents are too. */
export function markTyped(q: Pick<HardQuestion, "answers">, typed: unknown): { correct: boolean; accents: boolean } {
  if (typeof typed !== "string" || !plain(typed)) return { correct: false, accents: false };
  const correct = q.answers.some((a) => plain(a) === plain(typed));
  return { correct, accents: correct && q.answers.some((a) => tidy(a) === tidy(typed)) };
}
