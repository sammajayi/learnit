"use client";
import { useEffect, useState } from "react";
import { ArrowRight, Flame } from "@/components/icons";
import { useMe } from "@/lib/useMe";
import { useToday } from "@/lib/useToday";
import { Button, ButtonLink } from "./ui";
import { Sheet } from "./ui/Sheet";

/**
 * A popup that asks people who have not done today's lesson to do one now. It opens a few seconds after Home settles, and only for
 * someone who is onboarded and has not learned today. It waits behind any other popup (the vote popup, say) so two never stack.
 * "Not now" only hides it for this visit: it comes back the next time Home is opened, until today's lesson is done.
 */
export function LessonPrompt() {
  const { data: me } = useMe();
  const today = useToday();
  const t = today.data;
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  const eligible = !open && !dismissed && !!me?.onboarded && !!t && !t.todayDone;
  useEffect(() => {
    if (!eligible) return;
    const id = setInterval(() => {
      if (document.querySelector('[role="dialog"]')) return; // another popup is up: wait
      setOpen(true);
    }, 3000);
    return () => clearInterval(id);
  }, [eligible]);

  const notNow = () => { setDismissed(true); setOpen(false); };
  const streak = t?.streak ?? 0;

  return (
    <Sheet modal open={open} onClose={notNow} title="Take a lesson now">
      <div className="grid gap-4">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-input bg-sunken text-ink-2"><Flame size={18} strokeWidth={1.85} aria-hidden /></span>
          <p className="pt-2 text-[15px] text-ink-2">{streak > 0 ? `Do 1 lesson to keep your ${streak}-day streak.` : "One short lesson takes about 10 minutes."}</p>
        </div>
        <div className="flex flex-col gap-2">
          <ButtonLink size="lg" block href="/learn" iconRight={ArrowRight}>Start a lesson</ButtonLink>
          <Button size="lg" variant="ghost" block onClick={notNow}>Not now</Button>
        </div>
      </div>
    </Sheet>
  );
}
