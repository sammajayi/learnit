"use client";
import { useQuery } from "@tanstack/react-query";
import type { HardQuestion } from "@learnit/backend/typedAnswer";
import { useApi } from "./useApi";

export type Hard = { id: string; title: string; speechLang: string; priceG: string; /** The lesson is passed, so hard mode can be unlocked. */ open: boolean; unlocked: boolean; gold: boolean; questions: HardQuestion[] | null };

/** Hard mode for one lesson: whether it is unlocked, what it costs, and its questions once it is. */
export function useHard(id: string, enabled = true) {
  const api = useApi();
  return useQuery({ queryKey: ["hard", id], queryFn: () => api<Hard>(`/api/lessons/${id}/hard`), enabled, retry: 1 });
}
