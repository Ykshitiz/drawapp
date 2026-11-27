"use client";
import { HTTP_BACKEND, WS_URL } from "@/config";
import { useEffect, useState } from "react";
import axios from "axios";
import { Canvas } from "./Canvas";
import { useRouter } from "next/navigation";

export function RoomCanvas({ roomId }: { roomId: string }) {
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [isGuest, setIsGuest] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    let ws: WebSocket | null = null;
    let opened = false;

    const connect = async () => {
      setError(null);
      setSocket(null);

      const token = localStorage.getItem("token");
      let guest = !token;

      // Verify the saved token before connecting. This keeps the UI honest
      // when a session has expired: the server would otherwise silently treat
      // the connection as a guest.
      if (token) {
        try {
          await axios.get(`${HTTP_BACKEND}/me`, {
            headers: { Authorization: token },
          });
        } catch (err) {
          const isAuthError =
            axios.isAxiosError(err) && err.response?.status === 403;

          if (isAuthError) {
            localStorage.removeItem("token");
            guest = true;
          }
        }
      }

      if (cancelled) return;
      setIsGuest(guest);

      try {
        ws = new WebSocket(
          guest ? WS_URL : `${WS_URL}?token=${encodeURIComponent(token!)}`
        );
      } catch (e) {
        console.error("Failed to connect to WS:", e);
        setError("WebSocket connection failed");
        return;
      }

      ws.onopen = () => {
        if (cancelled || !ws) return;
        opened = true;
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
      };

      ws.onclose = () => {
        if (cancelled) return;
        setSocket(null);
        setError(
          opened
            ? "Connection lost. Please try again."
            : "Could not connect to the collaborative canvas."
        );
      };
    };

    connect();

    return () => {
      cancelled = true;
      ws?.close();
    };
  }, [roomId, attempt]);

  if (error) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-zinc-950 text-white font-sans flex-col gap-4 px-6 text-center">
        <div className="text-xl font-medium tracking-tight text-red-400">{error}</div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => {
              setError(null);
              setAttempt((a) => a + 1);
            }}
            className="px-4 py-2 bg-indigo-600 rounded-lg text-sm font-medium hover:bg-indigo-500 transition-colors"
          >
            Retry Connection
          </button>
          <button
            onClick={() => router.push("/")}
            className="px-4 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-sm font-medium hover:bg-zinc-800 transition-colors"
          >
            Back to Home
          </button>
        </div>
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
      <Canvas roomId={roomId} socket={socket} isGuest={isGuest}></Canvas>
    </div>
  );
}
