"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { HTTP_BACKEND } from "@/config";
import { Plus, LogOut, ArrowRight, Paintbrush, Loader2, Sparkles } from "lucide-react";

interface Room {
  id: number;
  slug: string;
  CreatedAt: string;
}

export default function Dashboard() {
  const router = useRouter();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [newRoomName, setNewRoomName] = useState("");
  const [joinSlug, setJoinSlug] = useState("");
  const [loading, setLoading] = useState(true);
  const [createLoading, setCreateLoading] = useState(false);
  const [joinLoading, setJoinLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/signin");
      return;
    }
    fetchRooms(token);
  }, [router]);

  const fetchRooms = async (token: string) => {
    try {
      const res = await axios.get(`${HTTP_BACKEND}/rooms`, {
        headers: { Authorization: token },
      });
      setRooms(res.data.rooms || []);
    } catch (err) {
      console.error("Error fetching rooms:", err);
      setError("Failed to load your drawing rooms.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/signin");
      return;
    }
    if (!newRoomName.trim()) {
      setError("Please enter a room name.");
      return;
    }
    setError(null);
    setCreateLoading(true);

    try {
      const res = await axios.post(
        `${HTTP_BACKEND}/room`,
        { name: newRoomName.trim() },
        { headers: { Authorization: token } }
      );
      if (res.data.roomId) {
        router.push(`/canvas/${res.data.roomId}`);
      } else {
        setError(res.data.message || "Failed to create room.");
      }
    } catch (err) {
      console.error(err);
      const message = axios.isAxiosError(err)
        ? (err.response?.data as { message?: string } | undefined)?.message
        : undefined;
      setError(message || "Error creating room. Name might already be taken.");
    } finally {
      setCreateLoading(false);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinSlug.trim()) {
      setError("Please enter a room slug/code.");
      return;
    }
    setError(null);
    setJoinLoading(true);

    try {
      const res = await axios.get(`${HTTP_BACKEND}/room/${joinSlug.trim()}`);
      if (res.data.room && res.data.room.id) {
        router.push(`/canvas/${res.data.room.id}`);
      } else {
        setError("Room not found. Check the room code.");
      }
    } catch (err) {
      console.error(err);
      const message = axios.isAxiosError(err)
        ? (err.response?.data as { message?: string } | undefined)?.message
        : undefined;
      setError(message || "Room not found.");
    } finally {
      setJoinLoading(false);
    }
  };

  const handleSignOut = () => {
    localStorage.removeItem("token");
    router.push("/signin");
  };

  return (
    <div className="relative min-h-screen bg-zinc-950 text-white font-sans overflow-hidden">
      {/* Background gradients */}
      <div className="absolute top-[-15%] left-[-10%] w-[60%] h-[60%] rounded-full bg-indigo-900/10 blur-[130px] pointer-events-none" />
      <div className="absolute bottom-[-15%] right-[-10%] w-[60%] h-[60%] rounded-full bg-purple-950/15 blur-[130px] pointer-events-none" />

      {/* Navigation Header */}
      <nav className="border-b border-zinc-800/80 bg-zinc-900/40 backdrop-blur-md sticky top-0 z-30 px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-2 font-bold text-xl tracking-tight text-white hover:opacity-90 transition-opacity">
          <div className="bg-indigo-600 p-2 rounded-lg text-white">
            <Paintbrush className="w-5 h-5" />
          </div>
          <span>DrawApp <span className="text-indigo-400 text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/20">Studio</span></span>
        </div>
        <button
          onClick={handleSignOut}
          className="flex items-center gap-2 px-4 py-2 border border-zinc-800 rounded-xl hover:bg-zinc-900 hover:text-red-400 text-sm font-medium transition-all"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </nav>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-6 py-10 relative z-10">
        {/* Welcome Section */}
        <div className="mb-10">
          <h1 className="text-4xl font-extrabold tracking-tight text-white flex items-center gap-2">
            Welcome to your Workspace <Sparkles className="text-indigo-400 w-6 h-6 animate-pulse" />
          </h1>
          <p className="text-zinc-400 mt-2 text-base">
            Create a new canvas, share a room slug to collaborate, or jump back into your recent works.
          </p>
        </div>

        {error && (
          <div className="mb-8 p-4 rounded-xl bg-red-950/20 border border-red-500/20 text-red-400 text-sm flex gap-2 items-start max-w-3xl">
            <svg className="w-5 h-5 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        {/* Dashboard Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left/Middle: Rooms Listing */}
          <div className="lg:col-span-2 space-y-6">
            <h2 className="text-2xl font-bold tracking-tight text-white">Your Canvas Rooms</h2>
            
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 bg-zinc-900/30 border border-zinc-800/80 rounded-2xl gap-3">
                <Loader2 className="w-8 h-8 text-indigo-500 animate-spin" />
                <span className="text-zinc-400 text-sm">Loading rooms...</span>
              </div>
            ) : rooms.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 bg-zinc-900/30 border border-zinc-800/80 rounded-2xl text-center px-6">
                <div className="bg-zinc-800/50 p-4 rounded-full mb-4">
                  <Paintbrush className="w-8 h-8 text-zinc-500" />
                </div>
                <h3 className="text-lg font-semibold text-white">No active canvases</h3>
                <p className="text-zinc-400 text-sm max-w-sm mt-1">
                  You haven&apos;t created any rooms yet. Use the dashboard panel to launch your first collaborative room.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {rooms.map((room) => (
                  <div
                    key={room.id}
                    onClick={() => router.push(`/canvas/${room.id}`)}
                    className="p-6 rounded-2xl bg-zinc-900/40 border border-zinc-850 hover:border-indigo-500/50 hover:bg-zinc-900/60 transition-all cursor-pointer group flex flex-col justify-between h-40 shadow-sm"
                  >
                    <div>
                      <div className="flex justify-between items-start">
                        <span className="text-xs font-semibold px-2 py-1 rounded bg-zinc-800 text-indigo-400 border border-zinc-700/50">
                          ID: #{room.id}
                        </span>
                        <span className="text-zinc-500 text-xs">
                          {new Date(room.CreatedAt).toLocaleDateString(undefined, {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-white mt-4 group-hover:text-indigo-400 transition-colors truncate">
                        {room.slug}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1 text-zinc-400 text-xs font-medium group-hover:text-white transition-colors mt-2">
                      Open Canvas
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Panel: Actions */}
          <div className="space-y-6">
            {/* Create Room Card */}
            <div className="p-6 rounded-2xl bg-zinc-900/40 border border-zinc-850 backdrop-blur-sm space-y-4">
              <h3 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                Create New Room
              </h3>
              <p className="text-zinc-400 text-xs">
                Launch a collaborative room. Share the room slug so others can view and edit the canvas.
              </p>
              <form onSubmit={handleCreateRoom} className="space-y-3">
                <input
                  type="text"
                  placeholder="e.g. design-feedback"
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                  className="w-full px-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-650 focus:outline-none focus:border-indigo-500 transition-colors text-sm"
                />
                <button
                  type="submit"
                  disabled={createLoading}
                  className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium rounded-xl transition-all flex justify-center items-center gap-2 text-sm shadow-md shadow-indigo-600/10"
                >
                  {createLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  Launch Canvas
                </button>
              </form>
            </div>

            {/* Join Room Card */}
            <div className="p-6 rounded-2xl bg-zinc-900/40 border border-zinc-850 backdrop-blur-sm space-y-4">
              <h3 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                Join Existing Room
              </h3>
              <p className="text-zinc-400 text-xs">
                Collaboration made easy. Enter the slug of the room you wish to connect to.
              </p>
              <form onSubmit={handleJoinRoom} className="space-y-3">
                <input
                  type="text"
                  placeholder="Enter room slug"
                  value={joinSlug}
                  onChange={(e) => setJoinSlug(e.target.value)}
                  className="w-full px-4 py-2.5 bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-650 focus:outline-none focus:border-indigo-500 transition-colors text-sm"
                />
                <button
                  type="submit"
                  disabled={joinLoading}
                  className="w-full py-2.5 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-white font-medium rounded-xl transition-all flex justify-center items-center gap-2 text-sm border border-zinc-700/50"
                >
                  {joinLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ArrowRight className="w-4 h-4" />
                  )}
                  Join Room
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
