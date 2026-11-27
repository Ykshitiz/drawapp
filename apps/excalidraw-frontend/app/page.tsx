"use client";

import Link from "next/link";
import { Paintbrush, Share2, Layers, Zap, MousePointer, ShieldAlert } from "lucide-react";
import { useEffect, useState } from "react";

export default function Home() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    setIsLoggedIn(!!localStorage.getItem("token"));
  }, []);

  return (
    <div className="relative min-h-screen bg-zinc-950 text-white font-sans overflow-hidden">
      {/* Ambient background glows */}
      <div className="absolute top-[-10%] left-[-15%] w-[60%] h-[60%] rounded-full bg-indigo-900/10 blur-[130px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-15%] w-[60%] h-[60%] rounded-full bg-purple-950/15 blur-[130px] pointer-events-none" />
      
      {/* Floating grid pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f1f2e_1px,transparent_1px),linear-gradient(to_bottom,#1f1f2e_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-30 pointer-events-none" />

      {/* Header */}
      <header className="max-w-7xl mx-auto px-6 py-6 flex justify-between items-center relative z-10">
        <div className="flex items-center gap-2 font-bold text-xl tracking-tight">
          <div className="bg-indigo-600 p-2 rounded-lg text-white">
            <Paintbrush className="w-5 h-5" />
          </div>
          <span>DrawApp</span>
        </div>
        <div className="flex items-center gap-4">
          {isLoggedIn ? (
            <Link
              href="/dashboard"
              className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-medium text-sm transition-all shadow-lg shadow-indigo-600/10"
            >
              Go to Workspace
            </Link>
          ) : (
            <>
              <Link
                href="/signin"
                className="px-4 py-2 text-zinc-400 hover:text-white text-sm font-medium transition-colors"
              >
                Sign In
              </Link>
              <Link
                href="/signup"
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-xl font-medium text-sm transition-all shadow-lg shadow-indigo-600/10"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-5xl mx-auto px-6 pt-20 pb-16 text-center relative z-10">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold mb-6">
          <SparkleIcon className="w-3.5 h-3.5 animate-spin" />
          <span>Real-time Drawing Collaboration</span>
        </div>
        <h1 className="text-5xl sm:text-7xl font-extrabold tracking-tight text-white leading-tight">
          Sketch ideas. <br />
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400">
            Collaborate live.
          </span>
        </h1>
        <p className="mt-6 text-zinc-400 text-lg sm:text-xl max-w-2xl mx-auto font-light leading-relaxed">
          An Excalidraw-like collaborative workspace where you can draw shapes, highlight flows, write text, and work together in real-time. Jump straight in — no account required.
        </p>
        <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Link
            href="/canvas"
            className="w-full sm:w-auto px-8 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-medium rounded-xl transition-all text-base shadow-xl shadow-indigo-600/20 flex items-center justify-center gap-2"
          >
            Start Drawing Free
            <ArrowRightIcon className="w-4 h-4" />
          </Link>
          <a
            href="#features"
            className="w-full sm:w-auto px-8 py-3.5 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800/80 rounded-xl font-medium text-sm transition-all flex items-center justify-center"
          >
            Learn More
          </a>
        </div>
        <p className="mt-4 text-zinc-500 text-xs sm:text-sm">
          No sign-up needed. Sign in only when you want to save diagrams, create rooms, or manage your workspace.
        </p>
      </section>

      {/* Interactive Mockup Preview */}
      <section className="max-w-5xl mx-auto px-6 pb-24 relative z-10">
        <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-3 backdrop-blur-md shadow-2xl relative overflow-hidden group">
          <div className="absolute inset-0 bg-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none" />
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 overflow-hidden relative aspect-video flex items-center justify-center text-center">
            {/* Visual Canvas representation */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#171725_1px,transparent_1px),linear-gradient(to_bottom,#171725_1px,transparent_1px)] bg-[size:1.5rem_1.5rem]" />
            <div className="relative z-10 px-6 max-w-md">
              {/* Shape mock graphics */}
              <div className="flex gap-4 justify-center items-center mb-6">
                <div className="w-12 h-12 rounded border-2 border-indigo-400/80 flex items-center justify-center animate-bounce" style={{ animationDelay: "0.2s" }} />
                <div className="w-12 h-12 rounded-full border-2 border-purple-400/80 flex items-center justify-center animate-bounce" style={{ animationDelay: "0s" }} />
                <div className="w-16 h-8 rounded border-2 border-pink-400/80 flex items-center justify-center animate-bounce" style={{ animationDelay: "0.4s" }} />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Infinite Visual Canvas</h3>
              <p className="text-zinc-500 text-xs sm:text-sm">
                Draw with precision. Featuring custom colors, stroke sizing, freehand pencil curves, arrows, rects, text, and mouse pan/zooming options.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="max-w-6xl mx-auto px-6 py-20 border-t border-zinc-900/80 relative z-10">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-extrabold text-white">Full Suite of Creative Tools</h2>
          <p className="text-zinc-500 text-sm sm:text-base mt-2">
            Engineered for real-time collaboration, responsiveness, and clean design.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <FeatureCard
            icon={<Share2 className="w-5 h-5 text-indigo-400" />}
            title="Real-Time Sync"
            description="Sync canvas actions and visual edits instantaneously with coworkers in the room via WebSocket connections."
          />
          <FeatureCard
            icon={<Layers className="w-5 h-5 text-purple-400" />}
            title="Multiple Shape Types"
            description="Supports Rectangles, Circles, straight Lines, pointing Arrows, freehand Pencil lines, and custom Text blocks."
          />
          <FeatureCard
            icon={<Zap className="w-5 h-5 text-pink-400" />}
            title="Performant Canvas"
            description="Built using HTML5 Canvas APIs for maximum drawing rendering speed, optimized loops, and zero interface lagging."
          />
          <FeatureCard
            icon={<MousePointer className="w-5 h-5 text-emerald-400" />}
            title="Collaborative Cursors"
            description="See where your teammates are looking and pointing in real-time with live collaborative cursor trails."
          />
          <FeatureCard
            icon={<ShieldAlert className="w-5 h-5 text-amber-400" />}
            title="Neon Postgres Integration"
            description="Fully integrated with Prisma and Neon DB Postgres database to store drawing timelines and replay canvas states."
          />
          <FeatureCard
            icon={<SparkleIcon className="w-5 h-5 text-blue-400" />}
            title="Undo & Zoom Tools"
            description="Easily revert incorrect drawings using real-time undo triggers. Zoom and pan freely to manage larger charts."
          />
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-900 py-8 text-center text-zinc-600 text-xs relative z-10">
        <p>© 2026 DrawApp Inc. Built with Next.js, Prisma, Neon DB, and WebSockets.</p>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="p-6 rounded-2xl bg-zinc-900/30 border border-zinc-850 hover:bg-zinc-900/50 transition-all flex flex-col gap-4">
      <div className="inline-flex p-3 rounded-xl bg-zinc-900 border border-zinc-800 w-fit">
        {icon}
      </div>
      <h3 className="text-lg font-bold text-white">{title}</h3>
      <p className="text-zinc-400 text-sm leading-relaxed">{description}</p>
    </div>
  );
}

function SparkleIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" {...props}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 21l-.813-5.096L3 15l5.096-.813L9 9l.813 5.096L15 15l-5.187.904z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.071 4.929l-.707 3.535-3.536.708 3.536.707.707 3.536.707-3.536 3.536-.707-3.536-.708-.707-3.535z" />
    </svg>
  );
}

function ArrowRightIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" {...props}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
    </svg>
  );
}
