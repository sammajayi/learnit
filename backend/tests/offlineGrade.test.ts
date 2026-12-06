import { describe, it, expect } from "vitest";
import { COURSES, lessonExercises } from "../src/lessons";
import { gradeExercise } from "../src/grading";
import { gradeLocal } from "../../frontend/lib/offline";

const lessons = COURSES.fr.flatMap((u) => u.lessons).slice(0, 30);

// The phone grades an offline lesson with its own copy of the rules. They must agree with the server's, or the learner is told one thing and the server records another.
describe("on-device grading matches the server", () => {
  it("agrees on right answers, wrong answers and missing answers", () => {
    for (const l of lessons) {
      for (const ex of lessonExercises(l, 1234).exercises) {
        const right = ex.type === "mc" ? ex.answer : ex.type === "translate" ? ex.answer : ex.pairs.map((p) => ({ target: p.target, english: p.english }));
        const wrong = ex.type === "mc" ? (ex.answer + 1) % 4 : ex.type === "translate" ? [...ex.answer].reverse().concat("x") : ex.pairs.map((p) => ({ target: p.target, english: "nope" }));
        for (const ans of [right, wrong, undefined]) {
          const s = gradeExercise(ex, ans as never), c = gradeLocal(ex as never, ans);
          expect(c.correct).toBe(s.correct);
          expect(c.score).toBeCloseTo(s.score);
        }
      }
    }
  });
});
