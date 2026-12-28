import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronLeft } from "@/components/icons";

/** The title of a page opened from Rewards (Shop, Stake, Cash out), with the way back in front of it. */
export function SubHeader({ title, description, action }: { title: ReactNode; description?: ReactNode; action?: ReactNode }) {
  return (
    <header>
      <div className="flex items-center gap-1">
        <Link href="/earn" aria-label="Back to Rewards" className="-ml-3 grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink-2 transition-colors hover:bg-sunken hover:text-ink"><ChevronLeft size={22} aria-hidden /></Link>
        <h1 className="min-w-0 flex-1 font-display text-display-md text-ink sm:text-[2rem]">{title}</h1>
        {action && <div className="shrink-0">{action}</div>}
      </div>
      {description && <p className="mt-2 max-w-[60ch] text-pretty text-[15px] leading-relaxed text-muted">{description}</p>}
    </header>
  );
}
