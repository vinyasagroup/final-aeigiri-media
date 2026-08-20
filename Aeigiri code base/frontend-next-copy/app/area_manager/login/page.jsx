"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Lock, User, ArrowRight, Eye, EyeOff } from "lucide-react";
import Logo from "@/components/common/Logo";
import { useAuth } from "@/contexts/AuthContext";

function AreaManagerLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, isAreaManagerAuthenticated, isLoading } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const targetPath = searchParams.get("from");
  const redirectTo = (targetPath && targetPath !== "/area_manager/profile") ? targetPath : "/area_manager";



  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      await login(username, password);
      router.replace("/area_manager");
    } catch (authError) {
      setError(authError?.message || "Unable to sign in");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-md rounded-3xl border border-white/70 bg-white/90 shadow-2xl shadow-slate-900/10 backdrop-blur px-6 py-8"
    >
      <div className="flex items-center justify-between mb-8">
        <Logo className="scale-95 origin-left" />
        <span className="rounded-full bg-primary-100 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-primary-700">
          Area Manager
        </span>
      </div>

      <h1 className="text-3xl font-bold text-slate-900">Area Manager Login</h1>
      <p className="mt-2 text-sm text-slate-600">
        Sign in with your Area Manager account to manage localized news and categories.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <label className="block">
          <span className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700">
            <User className="h-4 w-4" /> Username
          </span>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            type="text"
            autoComplete="username"
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none transition focus:border-primary-400 focus:ring-4 focus:ring-primary-100"
            placeholder="Enter your username"
            required
          />
        </label>

        <div className="relative">
          <span className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700">
            <Lock className="h-4 w-4" /> Password
          </span>
          <div className="relative">
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              className="w-full rounded-2xl border border-slate-200 bg-white pl-4 pr-12 py-3 text-slate-900 outline-none transition focus:border-primary-400 focus:ring-4 focus:ring-primary-100"
              placeholder="Enter your password"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="h-5 w-5" />
              ) : (
                <Eye className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className={`rounded-2xl border p-4 text-sm font-medium ${
            error.toLowerCase().includes("pending") 
              ? "border-amber-300 bg-amber-50 text-amber-900" 
              : "border-red-200 bg-red-50 text-red-700"
          }`}>
            <p className="font-bold mb-0.5">{error.toLowerCase().includes("pending") ? "Approval Pending" : "Login Error"}</p>
            <p className="text-xs opacity-90">{error}</p>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-primary-600 px-4 py-3 font-semibold text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {submitting ? "Signing in..." : "Sign in"}
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      <div className="mt-6 pt-6 border-t border-slate-100 flex items-center justify-between text-sm">
        <span className="text-slate-600">Don&apos;t have an account?</span>
        <Link href="/area_manager/register" className="font-semibold text-primary-600 hover:text-primary-700 hover:underline">
          Register Here
        </Link>
      </div>

      <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
        <Link href="/" className="hover:text-primary-700 hover:underline">
          Back to site
        </Link>
        <span>Area Manager Access</span>
      </div>
    </motion.div>
  );
}

export default function AreaManagerLoginPage() {
  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(15,23,42,0.08),_transparent_34%),linear-gradient(180deg,_#f8fafc_0%,_#eef2ff_100%)] flex items-center justify-center p-4">
      <Suspense fallback={<div className="text-primary-600 font-bold">Loading...</div>}>
        <AreaManagerLoginForm />
      </Suspense>
    </div>
  );
}
