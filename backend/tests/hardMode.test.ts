import { describe, expect, it } from "vitest";
import { HARD_ROUND, hardQuestions, markHard } from "../src/hardRules";
import { COURSES } from "../src/lessons";
import { markTyped } from "../src/typedAnswer";

const all = (["fr", "es"] as const).flatMap((lang) => COURSES[lang].flatMap((u) => u.lessons.map((l) => ({ lang, id: l.id, qs: hardQuestions(l.id) }))));

describe("marking a typed answer", () => {
  const q = (...answers: string[]) => ({ answers });
  it("accepts a missing accent, and says the accents need a look", () => {
    expect(markTyped(q("à bientôt"), "a bientot")).toEqual({ correct: true, accents: false });
    expect(markTyped(q("à bientôt"), "À bientôt ")).toEqual({ correct: true, accents: true });
    expect(markTyped(q("la sœur"), "la soeur").correct).toBe(true);
    expect(markTyped(q("mañana"), "manana")).toEqual({ correct: true, accents: false });
  });
  it("ignores capitals, spacing, punctuation, and which apostrophe a phone types", () => {
    for (const t of ["L\u2019EAU", "l'eau.", "  l'eau"]) expect(markTyped(q("l'eau"), t)).toEqual({ correct: true, accents: true });
    expect(markTyped(q("s'il vous plaît"), "s'il  vous plaît!").accents).toBe(true);
  });
  it("does not accept a wrong word, a wrong article or nothing", () => {
    for (const t of ["la jus", "jus", "", "  ", "?", undefined, 3]) expect(markTyped(q("le jus"), t).correct).toBe(false);
  });
});

describe("hard mode questions", () => {
  it("gives every lesson a full round, except where there are no earlier words yet", () => {
    for (const l of all) {
      expect(l.qs.length, l.id).toBeGreaterThanOrEqual(5);
      expect(l.qs.length, l.id).toBeLessThanOrEqual(HARD_ROUND);
      if (!/-u1-l[12]$/.test(l.id)) expect(l.qs.length, l.id).toBe(HARD_ROUND);
    }
  });
  it("asks each question once, is the same every time, and every listed answer is right", () => {
    for (const l of all) {
      expect(new Set(l.qs.map((q) => q.id)).size, l.id).toBe(l.qs.length);
      expect(hardQuestions(l.id)).toEqual(l.qs);
      for (const q of l.qs) for (const a of q.answers) expect(markTyped(q, a), `${l.id} ${a}`).toEqual({ correct: true, accents: true });
    }
  });
  it("types every new word of the lesson", () => {
    const words = COURSES.fr[3].lessons[1].exercises.flatMap((e) => (e.type === "match" ? e.pairs.map((p) => p.target) : []));
    const asked = hardQuestions(COURSES.fr[3].lessons[1].id).filter((q) => q.kind === "write").map((q) => q.answers[0]);
    expect(asked).toEqual(expect.arrayContaining(words));
  });
  it("accepts either word when two share an English meaning", () => {
    const you = all.filter((l) => l.lang === "fr").flatMap((l) => l.qs).find((q) => q.kind === "write" && q.english === "you")!;
    expect(markTyped(you, "tu").correct && markTyped(you, "vous").correct).toBe(true);
  });
  it("only plays words that lessons play, so no sound is missing or matches two words", () => {
    const spoken = new Set((["fr", "es"] as const).flatMap((g) => COURSES[g].flatMap((u) => [...u.lessons.flatMap((l) => l.exercises), ...u.checkpoint.pool].flatMap((e) => (e.type === "mc" && e.speak ? [e.speak] : [])))));
    for (const q of all.flatMap((l) => l.qs)) if (q.kind === "listen") expect(spoken.has(q.speak!), q.speak).toBe(true);
  });
  it("leaves the missing word out of the sentence it shows", () => {
    for (const q of all.flatMap((l) => l.qs)) if (q.kind === "gap") { expect(`${q.before}${q.after}`.length).toBeGreaterThan(0); expect(q.answers[0].length).toBeGreaterThan(1); }
  });
  it("has nothing for a lesson that does not exist", () => expect(hardQuestions("nope")).toEqual([]));
});

describe("marking a round", () => {
  const qs = hardQuestions(COURSES.fr[3].lessons[1].id);
  const answers = (right: number) => Object.fromEntries(qs.map((q, i) => [q.id, i < right ? q.answers[0] : "zzz"]));
  it("passes at 8 of 10 and not at 7", () => {
    expect(markHard(qs, answers(8))).toMatchObject({ right: 8, total: 10, passed: true });
    expect(markHard(qs, answers(7))).toMatchObject({ right: 7, passed: false });
  });
  it("does not pass an empty round", () => { expect(markHard(qs, {}).passed).toBe(false); expect(markHard([], {}).passed).toBe(false); });
});
