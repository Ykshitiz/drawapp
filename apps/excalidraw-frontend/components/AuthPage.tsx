"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import { HTTP_BACKEND } from "@/config";
import Link from "next/link";

export function AuthPage({ isSignin }: { isSignin: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || (!isSignin && !name)) {
      setError("Please fill in all fields.");
      return;
    }
    setError(null);
    setLoading(true);

    try {
      if (isSignin) {
        // Sign in
        const res = await axios.post(`${HTTP_BACKEND}/signin`, {
          username: email,
          password,
        });

        if (res.data.token) {
          localStorage.setItem("token", res.data.token);
          router.push("/dashboard");
        } else {
          setError(res.data.message || "Failed to sign in. Check credentials.");
        }
      } else {
        // Sign up
        await axios.post(`${HTTP_BACKEND}/signup`, {
          username: email,
          password,
          name,
        });

        // Automatically sign in after signup
        const res = await axios.post(`${HTTP_BACKEND}/signin`, {
          username: email,
          password,
        });

        if (res.data.token) {
          localStorage.setItem("token", res.data.token);
          router.push("/dashboard");
        } else {
          setError("Sign up succeeded but auto-sign in failed. Please sign in manually.");
          router.push("/signin");
        }
      }
    } catch (err) {
      console.error(err);
      const message = axios.isAxiosError(err)
        ? (err.response?.data as { message?: string } | undefined)?.message
        : undefined;
      setError(
        message ||
          "An error occurred. Please verify your credentials or server connection."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative w-screen h-screen flex justify-center items-center bg-zinc-950 font-sans overflow-hidden">
      {/* Background gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-900/20 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-violet-950/25 blur-[120px] pointer-events-none" />

      {/* Card container */}
      <div className="w-full max-w-md p-8 m-4 rounded-2xl bg-zinc-900/60 border border-zinc-800/80 backdrop-blur-xl shadow-2xl relative z-10">
        <div className="mb-8 text-center">
          <div className="inline-flex p-3 rounded-xl bg-indigo-600/10 border border-indigo-500/20 mb-3 text-indigo-400">
            <svg
              className="w-8 h-8"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"
              />
            </svg>
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-white">
            {isSignin ? "Welcome Back" : "Create Account"}
          </h2>
          <p className="text-zinc-400 text-sm mt-2">
            {isSignin
              ? "Sign in to access your collaborative rooms"
              : "Sign up to start drawing with your team"}
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-950/30 border border-red-500/20 text-red-400 text-sm flex gap-2 items-start">
            <svg
              className="w-5 h-5 shrink-0 mt-0.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {!isSignin && (
            <div>
              <label className="block text-zinc-300 text-xs font-semibold uppercase tracking-wider mb-2">
                Full Name
              </label>
              <input
                type="text"
                placeholder="John Doe"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500 transition-colors text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-zinc-300 text-xs font-semibold uppercase tracking-wider mb-2">
              Email Address
            </label>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500 transition-colors text-sm"
            />
          </div>

          <div>
            <label className="block text-zinc-300 text-xs font-semibold uppercase tracking-wider mb-2">
              Password
            </label>
            <input
              placeholder="••••••••"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-zinc-950 border border-zinc-800 rounded-xl text-white placeholder-zinc-500 focus:outline-none focus:border-indigo-500 transition-colors text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-700 disabled:opacity-50 text-white font-medium rounded-xl transition-all shadow-lg shadow-indigo-600/20 active:scale-[0.98] text-sm flex justify-center items-center gap-2"
          >
            {loading ? (
              <>
                <svg
                  className="animate-spin h-4 w-4 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  />
                </svg>
                Processing...
              </>
            ) : isSignin ? (
              "Sign In"
            ) : (
              "Create Account"
            )}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-zinc-800/80 text-center">
          <p className="text-zinc-400 text-sm">
            {isSignin ? "New to DrawApp?" : "Already have an account?"}{" "}
            <Link
              href={isSignin ? "/signup" : "/signin"}
              className="text-indigo-400 hover:text-indigo-300 font-medium transition-colors hover:underline"
            >
              {isSignin ? "Sign up free" : "Sign in instead"}
            </Link>
          </p>
          <Link
            href="/canvas"
            className="mt-4 inline-block text-zinc-500 hover:text-zinc-300 text-xs font-medium transition-colors"
          >
            Continue without an account →
          </Link>
        </div>
      </div>
    </div>
  );
}
