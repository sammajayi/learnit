"use client";

/**
 * Feedback sounds. Each has a short recording, loaded when a lesson opens: the playful set first, and the warm set for any sound that
 * cannot load from it. Until one has loaded, or if neither can, the synthesized version below plays instead, so a slow connection never
 * means silence. Playing needs a prior tap, which the Check button and pair taps provide.
 */
let ctx: AudioContext | null = null;
const KEY = "learnit.sound";

/** "Can't listen now": silent for the lesson being played only. Never saved, so the next lesson has sound again. */
let quietLesson = false;
export function setQuietLesson(on: boolean) { quietLesson = on; }

export function soundEnabled(): boolean {
  if (quietLesson) return false;
  try { return localStorage.getItem(KEY) !== "off"; } catch { return true; }
}
export function setSoundEnabled(on: boolean) {
  try { localStorage.setItem(KEY, on ? "on" : "off"); } catch {}
}

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx ??= new Ctor();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

const CLIPS = ["tap", "correct", "wrong", "accuracy", "time", "streak", "tile", "finish"] as const;
type Clip = (typeof CLIPS)[number];
/** Where the recordings live, in the order they are tried. Both sets use the same names and are timed to the same moments. */
const SETS = ["/sounds/playful", "/sounds"];
const clips = new Map<Clip, AudioBuffer>();
let loading = false;

/** Fetches the recordings ahead of time, so each one plays the moment it is needed. Safe to call for every lesson: only missing ones load. */
export async function preloadSounds() {
  const c = ac();
  if (!c || loading) return;
  loading = true;
  await Promise.all(CLIPS.filter((n) => !clips.has(n)).map(async (n) => {
    for (const set of SETS) {
      try {
        const res = await fetch(`${set}/${n}.mp3`);
        if (!res.ok) continue;
        clips.set(n, await c.decodeAudioData(await res.arrayBuffer()));
        return;
      } catch { /* try the next set; after the last one, the synthesized sound plays instead */ }
    }
  }));
  loading = false;
}

/** Plays a recording, `rate` times faster and higher. False when it is not loaded, so the caller can fall back. */
function clip(name: Clip, rate = 1): boolean {
  const c = ac(), buffer = clips.get(name);
  if (!c || !buffer) return false;
  const s = c.createBufferSource();
  s.buffer = buffer; s.playbackRate.value = rate;
  s.connect(c.destination);
  s.start();
  return true;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType, gain: number) {
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + start;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

/** Soft, very short tick the moment Check is pressed, so the button answers before the network does. */
export function playTap() {
  if (!soundEnabled()) return;
  if (clip("tap")) return;
  tone(440, 0, 0.05, "sine", 0.1);
  tone(660, 0.012, 0.05, "sine", 0.06);
}

/** Bright rising two-note chime. */
export function playCorrect(inARow = 1) {
  if (!soundEnabled()) return;
  // Each answer in a row lifts the chime a whole tone, up to a fifth, so a run feels like it is building.
  const lift = 2 ** ((Math.min(Math.max(inARow, 1) - 1, 4) * 2) / 12);
  if (clip("correct", lift)) return;
  tone(659.25 * lift, 0, 0.16, "sine", 0.22);   // E5
  tone(987.77 * lift, 0.09, 0.28, "sine", 0.2); // B5
}

/** A soft low bloop stepping down: gentle, not a telling-off. */
export function playWrong() {
  if (!soundEnabled()) return;
  if (clip("wrong")) return;
  tone(196, 0, 0.18, "triangle", 0.25);    // G3
  tone(155.56, 0.12, 0.26, "triangle", 0.25); // Eb3
}

/** The accuracy and time moments: notes that climb with the number, and a clock that ticks to a bell. */
export function playBeat(moment: "accuracy" | "time") {
  if (!soundEnabled()) return;
  if (clip(moment)) return;
  tone(783.99, 0, 0.18, "sine", 0.12); // G5
}

/** A small spark, then a lift, for the streak. */
export function playFlame() {
  if (!soundEnabled()) return;
  if (clip("streak")) return;
  tone(587.33, 0, 0.14, "sine", 0.18);  // D5
  tone(739.99, 0.08, 0.14, "sine", 0.18); // F#5
  tone(987.77, 0.16, 0.3, "sine", 0.18);  // B5
}

/** A small pop as each result tile appears. */
export function playTile() {
  if (!soundEnabled()) return;
  if (clip("tile")) return;
  tone(880, 0, 0.1, "sine", 0.1); // A5
}

/** Milliseconds from the start of the playful finish recording to its last chord. The warm one lands about 70ms later. */
export const FINISH_HIT_MS = 780;

/** The finish: a happy little jingle. Plays on every completed lesson, whatever the score. */
export function playFinish() {
  if (!soundEnabled()) return;
  if (clip("finish")) return;
  [261.63, 329.63, 392, 523.25].forEach((f, k) => { // C4 E4 G4 C5
    tone(f, k * 0.04, 1.1, "triangle", 0.14);
    tone(f * 2, k * 0.04, 0.9, "sine", 0.05);
  });
}
