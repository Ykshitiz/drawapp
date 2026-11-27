"use client";

import { useEffect, useRef, useState } from "react";
import { IconButton } from "./IconButton";
import {
  Hand,
  Pencil,
  Minus,
  Square,
  Circle,
  ArrowRight,
  Type,
  Undo2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Share2,
  Home,
  Check,
  LogIn,
} from "lucide-react";
import { Game } from "@/draw/Game";
import { useRouter } from "next/navigation";

export type Tool = "hand" | "pencil" | "line" | "rect" | "circle" | "arrow" | "text";

export function Canvas({
  roomId,
  socket,
  isGuest = false,
}: {
  roomId: string;
  socket: WebSocket;
  isGuest?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [game, setGame] = useState<Game | null>(null);
  const [selectedTool, setSelectedTool] = useState<Tool>("rect");
  const [strokeColor, setStrokeColor] = useState("#ffffff");
  const [fillColor, setFillColor] = useState("transparent");
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [zoom, setZoom] = useState(100);
  const [copied, setCopied] = useState(false);
  const router = useRouter();

  // Guest rooms use a non-numeric id and live only in the browser.
  const isEphemeral = !/^\d+$/.test(roomId);

  // Color Palette Constants
  const colors = [
    { name: "White", value: "#ffffff" },
    { name: "Gray", value: "#9ca3af" },
    { name: "Red", value: "#f87171" },
    { name: "Green", value: "#4ade80" },
    { name: "Blue", value: "#60a5fa" },
    { name: "Yellow", value: "#fbbf24" },
    { name: "Pink", value: "#f472b6" },
  ];

  // Set selected tool on game engine
  useEffect(() => {
    if (game) {
      game.setTool(selectedTool);
    }
  }, [selectedTool, game]);

  // Sync styling options to game engine
  useEffect(() => {
    if (game) {
      game.strokeColor = strokeColor;
      game.strokeWidth = strokeWidth;
      // Derive translucent/solid fill colors based on selection
      if (fillColor === "transparent") {
        game.fillColor = "transparent";
      } else if (fillColor === "solid") {
        game.fillColor = strokeColor;
      } else {
        // Translucent (30% opacity)
        game.fillColor = `${strokeColor}4d`; // 4d is ~30% in hex
      }
      game.clearcanvas();
    }
  }, [strokeColor, fillColor, strokeWidth, game]);

  // Poll zoom percentage from game engine
  useEffect(() => {
    if (!game) return;
    const interval = setInterval(() => {
      setZoom(Math.round(game.scale * 100));
    }, 150);
    return () => clearInterval(interval);
  }, [game]);

  // Instantiate Game engine on mount
  useEffect(() => {
    if (canvasRef.current) {
      const g = new Game(canvasRef.current, roomId, socket, isGuest);
      setGame(g);

      return () => {
        g.destory();
      };
    }
  }, [canvasRef, roomId, socket, isGuest]);

  const handleShare = () => {
    const link = window.location.href;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleZoomIn = () => {
    if (!game) return;
    game.scale = Math.min(game.scale * 1.1, 8);
    game.clearcanvas();
    setZoom(Math.round(game.scale * 100));
  };

  const handleZoomOut = () => {
    if (!game) return;
    game.scale = Math.max(game.scale / 1.1, 0.15);
    game.clearcanvas();
    setZoom(Math.round(game.scale * 100));
  };

  const handleResetZoom = () => {
    if (!game) return;
    game.scale = 1;
    game.panOffset = { x: 0, y: 0 };
    game.clearcanvas();
    setZoom(100);
  };

  const handleUndo = () => {
    if (game) game.undo();
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-zinc-950 select-none">
      <canvas
        ref={canvasRef}
        width={typeof window !== "undefined" ? window.innerWidth : 1200}
        height={typeof window !== "undefined" ? window.innerHeight : 800}
        className="block w-full h-full cursor-crosshair"
      ></canvas>

      {/* Floating Canvas Room Identifier */}
      <div className="absolute top-4 left-4 z-20 pointer-events-none">
        <div className="px-4 py-2.5 bg-zinc-900/80 border border-zinc-800/80 backdrop-blur-md rounded-2xl flex items-center gap-2 shadow-xl">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></div>
          <span className="text-white text-xs font-semibold tracking-wide font-sans">
            {isEphemeral ? "Live Canvas" : "Collaborative Room"}: #{roomId}
          </span>
        </div>
      </div>

      {/* Guest / temporary canvas notice */}
      {isGuest ? (
        <div className="absolute top-16 right-4 z-20 w-64">
          <div className="p-3.5 bg-amber-500/10 border border-amber-500/25 backdrop-blur-md rounded-2xl shadow-xl flex flex-col gap-1.5">
            <span className="text-amber-300 text-xs font-bold uppercase tracking-wider">
              Guest mode
            </span>
            <span className="text-amber-100/70 text-[11px] leading-relaxed">
              You can draw freely. Your work is kept in this browser only and is
              not saved to the database.
            </span>
            <button
              onClick={() => router.push("/signin")}
              className="mt-1 flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300 text-[11px] font-semibold transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign in to save your work
            </button>
          </div>
        </div>
      ) : isEphemeral ? (
        <div className="absolute top-16 right-4 z-20 w-64">
          <div className="p-3.5 bg-sky-500/10 border border-sky-500/25 backdrop-blur-md rounded-2xl shadow-xl flex flex-col gap-1.5">
            <span className="text-sky-300 text-xs font-bold uppercase tracking-wider">
              Temporary canvas
            </span>
            <span className="text-sky-100/70 text-[11px] leading-relaxed">
              This quick canvas is saved in your browser, not your workspace.
              Create a room to store it in the database.
            </span>
            <button
              onClick={() => router.push("/dashboard")}
              className="mt-1 flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300 text-[11px] font-semibold transition-colors cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              Go to your workspace
            </button>
          </div>
        </div>
      ) : null}

      {/* Floating Header Toolbar */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20">
        <div className="flex items-center gap-1.5 p-1.5 bg-zinc-900/80 border border-zinc-800/80 backdrop-blur-md rounded-2xl shadow-2xl">
          <IconButton
            activated={selectedTool === "hand"}
            icon={<Hand className="w-4 h-4" />}
            onClick={() => setSelectedTool("hand")}
            title="Pan / Hand tool (Spacebar + Drag)"
          />
          <div className="w-[1px] h-6 bg-zinc-850 mx-1" />
          <IconButton
            activated={selectedTool === "pencil"}
            icon={<Pencil className="w-4 h-4" />}
            onClick={() => setSelectedTool("pencil")}
            title="Pencil / Draw"
          />
          <IconButton
            activated={selectedTool === "line"}
            icon={<Minus className="w-4 h-4 rotate-[-45deg]" />}
            onClick={() => setSelectedTool("line")}
            title="Line Tool"
          />
          <IconButton
            activated={selectedTool === "rect"}
            icon={<Square className="w-4 h-4" />}
            onClick={() => setSelectedTool("rect")}
            title="Rectangle Tool"
          />
          <IconButton
            activated={selectedTool === "circle"}
            icon={<Circle className="w-4 h-4" />}
            onClick={() => setSelectedTool("circle")}
            title="Circle Tool"
          />
          <IconButton
            activated={selectedTool === "arrow"}
            icon={<ArrowRight className="w-4 h-4" />}
            onClick={() => setSelectedTool("arrow")}
            title="Arrow Tool"
          />
          <IconButton
            activated={selectedTool === "text"}
            icon={<Type className="w-4 h-4" />}
            onClick={() => setSelectedTool("text")}
            title="Text Tool (Click canvas to type)"
          />
        </div>
      </div>

      {/* Top Right Utilities (Share & Dashboard) */}
      <div className="absolute top-4 right-4 z-20 flex gap-2">
        <button
          onClick={handleShare}
          className="flex items-center gap-2 px-4 py-2 bg-zinc-900/85 hover:bg-zinc-800 border border-zinc-800/80 backdrop-blur-md rounded-xl text-xs font-semibold text-white transition-all shadow-md active:scale-95 cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-4 h-4 text-emerald-400" />
              Copied Link
            </>
          ) : (
            <>
              <Share2 className="w-4 h-4 text-indigo-400" />
              {isEphemeral ? "Copy Live Link" : "Share Room"}
            </>
          )}
        </button>
        <button
          onClick={() => router.push(isGuest ? "/" : "/dashboard")}
          className="p-2 bg-zinc-900/85 hover:bg-zinc-800 border border-zinc-800/80 backdrop-blur-md rounded-xl text-white transition-all shadow-md active:scale-95 cursor-pointer"
          title={isGuest ? "Back to Home" : "Return to Dashboard"}
        >
          <Home className="w-4 h-4 text-indigo-400" />
        </button>
      </div>

      {/* Left Styling Floating Panel */}
      {selectedTool !== "hand" && (
        <div className="absolute left-4 top-1/2 -translate-y-1/2 z-20 w-52 p-5 bg-zinc-900/80 border border-zinc-800/80 backdrop-blur-md rounded-2xl shadow-2xl flex flex-col gap-5 font-sans">
          {/* Stroke Color */}
          <div className="space-y-2">
            <span className="text-zinc-400 text-xs font-bold uppercase tracking-wider block">
              Stroke Color
            </span>
            <div className="grid grid-cols-5 gap-1.5">
              {colors.map((c) => (
                <button
                  key={c.value}
                  onClick={() => setStrokeColor(c.value)}
                  className={`w-7 h-7 rounded-lg border transition-all cursor-pointer flex items-center justify-center`}
                  style={{
                    backgroundColor: c.value === "#ffffff" ? "#ffffff" : c.value,
                    borderColor: strokeColor === c.value ? "#6366f1" : "rgba(255,255,255,0.1)",
                    borderWidth: strokeColor === c.value ? "2px" : "1px",
                  }}
                  title={c.name}
                >
                  {strokeColor === c.value && (
                    <div
                      className={`w-2 h-2 rounded-full ${
                        c.value === "#ffffff" ? "bg-black" : "bg-white"
                      }`}
                    />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Stroke Width */}
          <div className="space-y-2">
            <span className="text-zinc-400 text-xs font-bold uppercase tracking-wider block">
              Stroke Width
            </span>
            <div className="flex gap-2">
              {[2, 4, 6].map((w) => (
                <button
                  key={w}
                  onClick={() => setStrokeWidth(w)}
                  className={`flex-1 py-1.5 rounded-lg border text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                    strokeWidth === w
                      ? "bg-indigo-600 border-indigo-500 text-white"
                      : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white"
                  }`}
                >
                  {w === 2 ? "Thin" : w === 4 ? "Medium" : "Bold"}
                </button>
              ))}
            </div>
          </div>

          {/* Fill Type */}
          {(selectedTool === "rect" || selectedTool === "circle") && (
            <div className="space-y-2">
              <span className="text-zinc-400 text-xs font-bold uppercase tracking-wider block">
                Fill Style
              </span>
              <div className="flex flex-col gap-1.5">
                {[
                  { label: "Transparent", value: "transparent" },
                  { label: "Translucent", value: "translucent" },
                  { label: "Solid Color", value: "solid" },
                ].map((f) => (
                  <button
                    key={f.value}
                    onClick={() => setFillColor(f.value)}
                    className={`w-full py-2 px-3 rounded-lg border text-xs font-medium text-left transition-all cursor-pointer ${
                      fillColor === f.value
                        ? "bg-indigo-600 border-indigo-500 text-white"
                        : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bottom Left Floating Panel (Zoom & Actions) */}
      <div className="absolute bottom-4 left-4 z-20 flex gap-2 items-center p-1.5 bg-zinc-900/80 border border-zinc-800/80 backdrop-blur-md rounded-2xl shadow-xl font-sans">
        <IconButton
          activated={false}
          icon={<ZoomOut className="w-4 h-4" />}
          onClick={handleZoomOut}
          title="Zoom Out"
        />
        <button
          onClick={handleResetZoom}
          className="px-2.5 py-1 text-zinc-400 hover:text-white text-xs font-semibold transition-colors min-w-16 text-center cursor-pointer"
          title="Reset Zoom"
        >
          {zoom}%
        </button>
        <IconButton
          activated={false}
          icon={<ZoomIn className="w-4 h-4" />}
          onClick={handleZoomIn}
          title="Zoom In"
        />
        <div className="w-[1px] h-6 bg-zinc-850 mx-1" />
        <IconButton
          activated={false}
          icon={<RotateCcw className="w-4 h-4" />}
          onClick={handleResetZoom}
          title="Reset Canvas View"
        />
        <IconButton
          activated={false}
          icon={<Undo2 className="w-4 h-4" />}
          onClick={handleUndo}
          title="Undo last stroke (Ctrl + Z)"
        />
      </div>

      {/* Hotkey Info Footer floating panel */}
      <div className="absolute bottom-4 right-4 z-20 pointer-events-none hidden md:block">
        <div className="px-4 py-2 bg-zinc-900/60 border border-zinc-850/80 backdrop-blur-sm rounded-xl">
          <span className="text-zinc-500 text-[10px] font-medium tracking-wide block">
            Space + Drag to Pan • Ctrl + Scroll to Zoom • Esc to Cancel Text
          </span>
        </div>
      </div>
    </div>
  );
}
