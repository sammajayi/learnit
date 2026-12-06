"use client";
import { useCallback, useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/useAuth";
import { useApi, ApiError } from "@/lib/useApi";
import { isOnline, outbox, savePacks, syncOutbox, type Pack } from "@/lib/offline";

const EVERY_MS = 30 * 60_000;
export const PACKS_REFRESH = "learnit:packs-refresh";

/**
 * Keeps lessons ready for when there is no connection, and sends in the ones that were played without one.
 * Renders nothing. Runs when the app opens, when the phone comes back online, and after each finished lesson.
 */
export function OfflineSync() {
  const { ready, authenticated } = useAuth();
  const api = useApi();
  const qc = useQueryClient();
  const last = useRef(0);
  const busy = useRef(false);

  const run = useCallback(async (force = false) => {
    if (busy.current || !ready || !authenticated || !isOnline()) return;
    busy.current = true;
    try {
      // First the lessons played offline, so the path and streak are up to date before new lessons are fetched.
      if (outbox().length) {
        const sent = await syncOutbox((q) => api(`/api/lessons/${q.id}/submit`, { method: "POST", body: JSON.stringify({ token: q.token, answers: q.answers, elapsedS: q.elapsedS }) }).then(() => undefined));
        if (sent) for (const key of ["today", "me", "leaderboard", "cohorts", "vouchers"]) void qc.invalidateQueries({ queryKey: [key] });
      }
      if (force || Date.now() - last.current > EVERY_MS) {
        const r = await api<{ packs: Pack[] }>("/api/lessons/pack");
        savePacks(r.packs);
        last.current = Date.now();
        // Ask the service worker to keep each lesson's page and scripts, so the page itself opens offline too.
        navigator.serviceWorker?.controller?.postMessage({ type: "warm", urls: ["/learn", "/home", ...r.packs.map((p) => `/learn/${p.id}`)] });
      }
    } catch (e) {
      // Not verified yet, or no connection: nothing to download. Anything else is retried on the next trigger.
      if (!(e instanceof ApiError) && !(e instanceof TypeError)) console.error("offline sync", e);
    } finally { busy.current = false; }
  }, [ready, authenticated, api, qc]);

  useEffect(() => {
    void run();
    const again = () => void run();
    const forced = () => void run(true);
    window.addEventListener("online", again);
    window.addEventListener(PACKS_REFRESH, forced);
    const shown = () => { if (document.visibilityState === "visible") again(); };
    document.addEventListener("visibilitychange", shown);
    return () => { window.removeEventListener("online", again); window.removeEventListener(PACKS_REFRESH, forced); document.removeEventListener("visibilitychange", shown); };
  }, [run]);
  return null;
}
