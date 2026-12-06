"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/useAuth";
import { LessonPlayer } from "@/components/LessonPlayer";
import { packFor, useOnline } from "@/lib/offline";

export default function LessonPage({ params }: { params: { id: string } }) {
  const { ready, authenticated } = useAuth();
  const router = useRouter();
  const online = useOnline();
  useEffect(() => { if (online && ready && !authenticated) router.replace("/"); }, [online, ready, authenticated, router]);
  // With no connection sign-in cannot be checked, so a lesson already saved on the phone plays straight away.
  if (!online && packFor(params.id)) return <LessonPlayer id={params.id} />;
  if (!ready || !authenticated) return null;
  return <LessonPlayer id={params.id} />;
}
