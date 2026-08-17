"use client";
import { WS_URL } from "@/config";
import { useEffect, useState } from "react";
import { Canvas } from "./Canvas";
import { useRouter } from "next/navigation";

export function RoomCanvas({ roomId }: { roomId: string }) {
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setError("Please sign in to access this canvas");
      router.push("/signin");
      return;
    }

    let ws: WebSocket;
    try {
      ws = new WebSocket(`${WS_URL}?token=${token}`);
    } catch (e) {
      console.error("Failed to connect to WS:", e);
      setError("WebSocket connection failed");
      return;
    }

    ws.onopen = () => {
      setSocket(ws);
      ws.send(
        JSON.stringify({
          type: "join_room",
          roomId,
        })
      );
    };

    ws.onerror = (e) => {
      console.error("WS error:", e);
      setError("Connection error. Please try again.");
    };

    ws.onclose = () => {
      setSocket(null);
    };

    return () => {
      ws.close();
    };
  }, [roomId, router]);

  if (error) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-zinc-950 text-white font-sans flex-col gap-4">
        <div className="text-xl font-medium tracking-tight text-red-400">{error}</div>
        <button
          onClick={() => router.push("/signin")}
          className="px-4 py-2 bg-indigo-600 rounded-lg text-sm font-medium hover:bg-indigo-500 transition-colors"
        >
          Go to Sign In
        </button>
      </div>
    );
  }

  if (!socket) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-zinc-950 text-white font-sans flex-col gap-3">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-indigo-500 border-r-2"></div>
        <div className="text-zinc-400 text-sm animate-pulse">Connecting to collaborative canvas...</div>
      </div>
    );
  }

  return (
    <div>
      <Canvas roomId={roomId} socket={socket}></Canvas>
    </div>
  );
}
