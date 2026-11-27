"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

function createGuestRoomId() {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);

  return `guest-${random}`;
}

export default function NewCanvasPage() {
  const router = useRouter();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    router.replace(`/canvas/${createGuestRoomId()}`);
  }, [router]);

  return (
    <div className="flex h-screen w-screen items-center justify-center bg-zinc-950 text-white font-sans flex-col gap-3">
      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-indigo-500 border-r-2"></div>
      <div className="text-zinc-400 text-sm animate-pulse">
        Preparing your canvas...
      </div>
    </div>
  );
}
