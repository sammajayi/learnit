"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { markTyped, type HardQuestion } from "@learnit/backend/typedAnswer";
import { PASS_ACCURACY } from "@learnit/backend/grading";
import { ArrowRight, Check, RotateCcw, Volume2, X } from "@/components/icons";
import { cn } from "@/lib/cn";
import { playCorrect, playFinish, playTap, playWrong, setQuietLesson, soundEnabled } from "@/lib/sounds";
import { preloadSpeech, speak, stopSpeech } from "@/lib/speech";
import { ApiError, useApi } from "@/lib/useApi";
import { useHard } from "@/lib/useHard";
import { Star3D } from "./art/Objects";
import { LessonSkeleton } from "./Skeletons";
import { Button, ButtonLink, Notice, fieldClass } from "./ui";

type Outcome = { right: number; total: number; passed: boolean; gold: boolean };
const LETTERS: Record<string, string[]> = { fr: ["é", "è", "ê", "à", "ô", "ç"], es: ["á", "é", "í", "ó", "ú", "ñ"] };
const LANGUAGE: Record<string, string> = { fr: "French", es: "Spanish" };

/** A lesson's words, typed. No lives, no G$ and no points: passing turns the lesson gold. Each answer is marked here at once, and the server marks the round again at the end. */
export function HardMode({ id }: { id: string }) {
  const { data, isError, refetch, isFetching } = useHard(id);
  // The questions for this round, kept so a background refresh cannot change them half way.
  const [questions, setQuestions] = useState<HardQuestion[] | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => { if (data?.questions && !questions) { setQuestions(data.questions); preloadSpeech(data.questions.flatMap((q) => (q.speak ? [q.speak] : [])), data.speechLang); } }, [data, questions]);
  useEffect(() => () => { setQuietLesson(false); stopSpeech(); }, []);

  const stop = (title: string, body: string, action: React.ReactNode) => (
    <main className="mx-auto grid min-h-[100dvh] max-w-md content-center px-5 py-8"><Notice tone="info" title={title} action={action}>{body}</Notice></main>
  );
  if (!data && isError) return stop("Hard mode could not load", "Check your connection and try again.", <Button size="sm" variant="outline" loading={isFetching} onClick={() => void refetch()}>Try again</Button>);
  if (data && !data.unlocked) return stop("Hard mode is locked", "Pass this lesson, then unlock hard mode from the result screen.", <ButtonLink href={`/learn/${id}`} size="sm" variant="outline">Open the lesson</ButtonLink>);
  if (!data || !questions) return <LessonSkeleton />;
  return <Round key={round} id={id} title={data.title} speechLang={data.speechLang} questions={questions} onAgain={() => setRound((n) => n + 1)} />;
}

function Round({ id, title, speechLang, questions, onAgain }: { id: string; title: string; speechLang: string; questions: HardQuestion[]; onAgain: () => void }) {
  const api = useApi();
  const qc = useQueryClient();
  const lang = speechLang.slice(0, 2);
  const [pos, setPos] = useState(0);
  const [text, setText] = useState("");
  const [mark, setMark] = useState<{ correct: boolean; accents: boolean } | null>(null);
  const [combo, setCombo] = useState(0);
  const [quiet, setQuiet] = useState(false);
  const [out, setOut] = useState<Outcome | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const answers = useRef<Record<string, string>>({});
  const input = useRef<HTMLInputElement>(null);
  const q = questions[pos];
  const silent = quiet || !soundEnabled();

  useEffect(() => { if (q.kind === "listen" && q.speak && !silent) speak(q.speak, speechLang); }, [q, silent, speechLang]);

  const check = () => {
    if (mark || !text.trim()) return;
    playTap();
    const m = markTyped(q, text);
    answers.current[q.id] = text;
    if (m.correct) { playCorrect(combo + 1); setCombo(combo + 1); } else { playWrong(); setCombo(0); }
    setMark(m);
  };
  const finish = async () => {
    setSaving(true); setErr(null);
    try {
      const r = await api<Outcome>(`/api/lessons/${id}/hard`, { method: "POST", body: JSON.stringify({ answers: answers.current }) });
      if (r.passed) playFinish();
      setOut(r);
      for (const key of [["today"], ["hard", id]]) void qc.invalidateQueries({ queryKey: key });
    } catch (e) {
      setErr(e instanceof ApiError && e.status < 500 ? e.message : "We could not save your round just now. Your answers are kept, so try again.");
    } finally { setSaving(false); }
  };
  const next = () => {
    if (pos + 1 >= questions.length) { void finish(); return; }
    setMark(null); setText(""); setPos(pos + 1);
  };
  /** Puts a letter where the cursor is, and leaves the cursor after it. */
  const add = (ch: string) => {
    const el = input.current, at = el?.selectionStart ?? text.length, end = el?.selectionEnd ?? at;
    setText(text.slice(0, at) + ch + text.slice(end));
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(at + ch.length, at + ch.length); });
  };

  if (out) return <Done out={out} title={title} onAgain={onAgain} />;

  const done = pos + (mark ? 1 : 0);
  const heading = q.kind === "listen" ? (silent ? `Type “${q.english}”` : "Type what you hear") : q.kind === "gap" ? "Type the missing word" : `Type “${q.english}”`;
  return (
    <div className="flex min-h-[100dvh] flex-col bg-canvas">
      <header className="sticky top-0 z-20 border-b border-line/70 bg-canvas">
        <div className="mx-auto flex h-16 max-w-2xl items-center gap-4 px-3 sm:px-5">
          <Link href="/learn" aria-label="Quit hard mode" className="grid h-11 w-11 place-items-center rounded-full text-ink-2 transition hover:bg-sunken hover:text-ink"><X size={20} aria-hidden /></Link>
          <div className="min-w-0 flex-1">
            <p className="mb-1.5 truncate text-xs font-medium text-muted">{title}: hard mode</p>
            <div className="h-3.5 overflow-hidden rounded-full bg-sunken" role="progressbar" aria-label="Hard mode progress" aria-valuenow={done} aria-valuemin={0} aria-valuemax={questions.length}>
              <div className="h-full rounded-full bg-sage-600 transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${(done / questions.length) * 100}%` }} />
            </div>
          </div>
          <Star3D size={30} className="shrink-0" />
        </div>
      </header>

      <form id="hard" noValidate onSubmit={(e) => { e.preventDefault(); check(); }} className="mx-auto w-full max-w-2xl flex-1 px-5 pb-44 pt-8 sm:pt-14">
        <h1 className="text-balance text-[1.75rem] font-semibold leading-tight tracking-[-0.025em] text-ink sm:text-[2rem]">{heading}</h1>
        {q.kind === "listen" && !silent && (
          <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1">
            <button type="button" onClick={() => speak(q.speak!, speechLang)} className="inline-flex min-h-11 items-center gap-2.5 rounded-full border border-line-strong bg-surface py-2 pl-2 pr-4 text-[15px] font-medium text-ink transition hover:border-ink/30">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-sage-100 text-sage-700"><Volume2 size={16} aria-hidden /></span> Listen again
            </button>
            <button type="button" onClick={() => { setQuietLesson(true); setQuiet(true); stopSpeech(); }} className="inline-flex min-h-11 items-center rounded-input px-2 text-[15px] font-semibold text-ink-2 transition hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink">Can’t listen now</button>
          </div>
        )}
        {q.kind === "gap" && (
          <>
            <p lang={lang} className="mt-5 text-xl font-medium leading-relaxed text-ink">{q.before} <span className="inline-block w-20 border-b-2 border-ink align-baseline"><span className="sr-only">missing word</span>&nbsp;</span> {q.after}</p>
            <p className="mt-2 text-base text-ink-2">{q.english}</p>
          </>
        )}
        <label htmlFor="hard-answer" className="mt-8 block text-[15px] font-semibold text-ink">Your answer in {LANGUAGE[lang]}</label>
        {/* Keyed by question, so each one starts with the cursor in the box. */}
        <input key={q.id} id="hard-answer" ref={input} lang={lang} value={text} onChange={(e) => setText(e.target.value)} readOnly={!!mark} autoFocus autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} enterKeyHint="done" maxLength={120}
          aria-invalid={mark ? !mark.correct : undefined} className={cn(fieldClass, "mt-2 h-14 text-[19px] font-semibold")} />
        <div className="mt-3.5 flex flex-wrap gap-2.5">
          {(LETTERS[lang] ?? []).map((ch) => (
            <button key={ch} type="button" aria-label={`Add ${ch}`} disabled={!!mark} onMouseDown={(e) => e.preventDefault()} onClick={() => add(ch)}
              className="grid h-11 w-11 place-items-center rounded-xl bg-surface text-lg font-semibold text-ink shadow-[inset_0_0_0_1.5px_var(--line-strong),0_3px_0_var(--line-strong)] transition-transform duration-100 active:translate-y-[2px] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ink/15 motion-reduce:active:translate-y-0">{ch}</button>
          ))}
        </div>
        {q.article && <p className="mt-3.5 text-sm text-muted">Include {lang === "es" ? "el, la, los or las" : "le, la, l’ or les"}.</p>}
        {err && <Notice tone="danger" className="mt-6">{err}</Notice>}
      </form>

      <div className="fixed inset-x-0 bottom-0 z-20">
        {mark ? (
          <div role="status" className={cn("border-t pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5", mark.correct ? "border-sage-100 bg-sage-50" : "border-coral-100 bg-coral-50")}>
            <div className="mx-auto flex max-w-2xl flex-col gap-4 px-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-full text-white", mark.correct ? "bg-sage-600" : "bg-coral-600")}>{mark.correct ? <Check size={20} strokeWidth={3} aria-hidden /> : <X size={20} strokeWidth={3} aria-hidden />}</span>
                <div>
                  <p className={cn("text-lg font-semibold tracking-[-0.015em]", mark.correct ? "text-sage-700" : "text-coral-700")}>{mark.correct ? "Right" : "Not quite"}</p>
                  {!(mark.correct && mark.accents) && <p className="mt-0.5 text-[15px] text-ink-2">{mark.correct ? "Watch the accents: " : "Correct answer: "}<span lang={lang} className="font-semibold text-ink">{spelling(q, text)}</span></p>}
                </div>
              </div>
              <Button key={pos} onClick={next} size="lg" variant={mark.correct ? "secondary" : "primary"} iconRight={ArrowRight} loading={saving} className="sm:min-w-[180px]" autoFocus>{err ? "Try again" : "Continue"}</Button>
            </div>
          </div>
        ) : (
          <div className="border-t border-line bg-surface pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5">
            <div className="mx-auto flex max-w-2xl justify-end px-5"><Button type="submit" form="hard" disabled={!text.trim()} size="lg" variant="secondary" className="max-sm:w-full sm:min-w-[180px]">Check answer</Button></div>
          </div>
        )}
      </div>
    </div>
  );
}

/** The spelling to show: of the word they typed when it was right (tu for "you", not vous), otherwise the one this lesson teaches. */
const spelling = (q: HardQuestion, typed: string) => q.answers.find((a) => markTyped({ answers: [a] }, typed).correct) ?? q.answers[0];

function Done({ out, title, onAgain }: { out: Outcome; title: string; onAgain: () => void }) {
  const need = Math.ceil(out.total * PASS_ACCURACY - 1e-9);
  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-lg flex-col px-5 pb-8 pt-12 text-center">
      <div className="my-auto pb-10" role="status">
        <Star3D size={116} className={cn("mx-auto", !out.passed && "opacity-60 grayscale")} />
        <h1 className="mt-5 text-balance font-display text-[32px] font-semibold leading-tight tracking-[-0.02em] text-ink">{out.passed ? "This lesson is gold" : "Almost there"}</h1>
        <p className="mx-auto mt-3 max-w-[32ch] text-pretty text-base leading-relaxed text-ink-2">
          {out.passed ? <>You typed <b className="tabular font-semibold text-ink">{out.right} of {out.total}</b> right with no options to pick from. {title} now has a star on your path.</>
            : <>You got <b className="tabular font-semibold text-ink">{out.right} of {out.total}</b> right. Get {need} to turn this lesson gold. Trying again is free.</>}
        </p>
      </div>
      <div className="grid gap-4">
        {!out.passed && <Button onClick={onAgain} size="lg" block icon={RotateCcw}>Try again</Button>}
        <ButtonLink href="/learn" size="lg" block variant={out.passed ? "primary" : "outline"} iconRight={out.passed ? ArrowRight : undefined}>{out.passed ? "Continue" : "Back to your path"}</ButtonLink>
      </div>
    </main>
  );
}
