"use client";
import { useEffect, useState } from "react";
import { ButtonLink, Notice } from "./ui";
import { ArrowRight } from "@/components/icons";
import { outbox, storedPacks, type Pack } from "@/lib/offline";

/** The Learn screen with no connection: the lessons saved on the phone, in order. The full path needs the server. */
export function OfflineLessons() {
  const [packs, setPacks] = useState<Pack[] | null>(null);
  const [waiting, setWaiting] = useState(0);
  useEffect(() => { setPacks(storedPacks()); setWaiting(outbox().length); }, []);
  if (!packs) return null;
  return (
    <main className="mx-auto grid min-h-[100dvh] max-w-md content-center gap-6 px-5 py-10">
      <div>
        <p className="text-eyebrow uppercase text-muted">Offline</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-[-0.03em] text-ink">Lessons on your phone</h1>
        <p className="mt-2 text-ink-2">No connection, no problem. These count toward your streak and rewards once you are back online.</p>
      </div>
      {waiting > 0 && <Notice tone="info" title={`${waiting} finished ${waiting === 1 ? "lesson is" : "lessons are"} waiting`}>They are sent as soon as you connect.</Notice>}
      {packs.length ? (
        <ol className="grid gap-3">
          {packs.map((p, i) => (
            <li key={p.id}>
              <ButtonLink href={`/learn/${p.id}`} variant={i === 0 ? "primary" : "outline"} size="lg" iconRight={ArrowRight} className="w-full justify-between">{p.title}</ButtonLink>
            </li>
          ))}
        </ol>
      ) : (
        <Notice tone="info" title="Nothing saved yet">Open LearnIt with a connection once and the next lessons are saved to your phone automatically.</Notice>
      )}
    </main>
  );
}
