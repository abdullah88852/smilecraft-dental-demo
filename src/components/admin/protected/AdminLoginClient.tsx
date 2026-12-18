"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  ShieldAlert,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

interface AdminLoginClientProps {
  configured: boolean;
  missingEnv: string[];
  initialError?: string;
}

export function AdminLoginClient({
  configured,
  missingEnv,
  initialError,
}: AdminLoginClientProps) {
  const router = useRouter();
  const prefersReduced = useReducedMotion();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  const [error, setError] = useState<string | null>(initialError ?? null);
  const [loading, setLoading] = useState(false);
  const [shakeTick, setShakeTick] = useState(0);
  const [failCount, setFailCount] = useState(0);
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  const passwordInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!initialError) return;
    const supabase = createSupabaseBrowserClient();
    void supabase?.auth.signOut();
  }, [initialError]);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  const triggerCredentialFailure = (message: string) => {
    const nextFails = failCount + 1;
    setFailCount(nextFails);
    setPassword("");
    setError(message);
    setShakeTick((t) => t + 1);
    if (nextFails >= 3) {
      const waitSecs = Math.min((nextFails - 2) * 5, 20);
      setCooldownSeconds(waitSecs);
    }
    requestAnimationFrame(() => {
      passwordInputRef.current?.focus();
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!configured || loading || cooldownSeconds > 0) return;

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError(
        "Invalid Supabase client configuration: verify NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local and restart the server."
      );
      return;
    }

    setError(null);
    setLoading(true);

    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (signInError) {
        const isNetworkError =
          signInError.name === "AuthRetryableFetchError" ||
          signInError.status === 0 ||
          /failed to fetch|fetch failed|networkerror|network request failed/i.test(
            signInError.message || ""
          );

        if (isNetworkError) {
          setError(
            "Unable to reach the authentication server. Check your internet connection and retry."
          );
        } else if (signInError.status === 429) {
          setCooldownSeconds(15);
          setPassword("");
          setShakeTick((t) => t + 1);
          setError("Too many sign-in attempts. Please wait a few seconds before trying again.");
          requestAnimationFrame(() => passwordInputRef.current?.focus());
        } else {
          // Generic credential message — never reveal whether email or password was wrong
          triggerCredentialFailure("Email or password is incorrect.");
        }
        setLoading(false);
        return;
      }

      // Server-side RBAC check before allowing dashboard entry
      const meRes = await fetch("/api/admin/me", { cache: "no-store" });
      const rawBody = await meRes.text();
      let mePayload: { error?: string } | null = null;
      try {
        mePayload = rawBody ? (JSON.parse(rawBody) as { error?: string }) : null;
      } catch {
        mePayload = null;
      }

      if (!meRes.ok || !mePayload) {
        await supabase.auth.signOut().catch(() => undefined);
        triggerCredentialFailure(
          meRes.status === 401 || meRes.status === 403
            ? "Email or password is incorrect."
            : mePayload?.error || "Unable to verify staff session. Please try again."
        );
        setLoading(false);
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch (err) {
      const isFetchFailure =
        err instanceof TypeError ||
        (err instanceof Error &&
          /failed to fetch|fetch failed|network/i.test(err.message));
      setError(
        isFetchFailure
          ? "Network error reaching the authentication server. Check connectivity and try again."
          : "Unable to complete sign-in right now. Please try again."
      );
      setLoading(false);
    }
  };

  const emailFloated = emailFocused || email.length > 0;
  const passwordFloated = passwordFocused || password.length > 0;

  return (
    <div className="min-h-screen bg-mint-50/40 flex flex-col justify-center px-4 py-10">
      <div className="max-w-md w-full mx-auto space-y-5">
        <div className="text-center space-y-2">
          <div className="w-11 h-11 rounded-xl bg-navy-900 text-white font-semibold flex items-center justify-center mx-auto shadow-sm">
            <Lock className="w-5 h-5 text-teal-300" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-navy-900 tracking-tight">
            SmileCraft staff portal
          </h1>
          <p className="text-sm text-slate-600">
            Sign in with your clinic account for appointments, schedule, and patient reception tools.
          </p>
        </div>

        {!configured ? (
          <div className="rounded-2xl bg-white border border-amber-300 p-6 space-y-4 shadow-sm">
            <div className="flex items-start gap-3">
              <Database className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-navy-900">
                  Supabase setup required
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  No active Supabase credentials were found on this server, so
                  authentication and patient records remain locked. No mock
                  bypass is allowed on <code>/admin</code>.
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 space-y-1.5 text-xs text-amber-950">
              <p className="font-semibold">Missing environment variables:</p>
              <ul className="list-disc pl-4 font-mono text-[11px] space-y-0.5">
                {missingEnv.map((key) => (
                  <li key={key}>{key}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-700 space-y-1.5">
              <p className="font-semibold text-navy-900">Configuration steps:</p>
              <ol className="list-decimal pl-4 space-y-1">
                <li>
                  Copy <code>.env.example</code> to <code>.env.local</code> and
                  add your Supabase URL, publishable key, and service role key.
                </li>
                <li>
                  Run SQL files in <code>supabase/migrations/</code> and{" "}
                  <code>supabase/seed.sql</code> in the Supabase SQL Editor.
                </li>
                <li>
                  Create your staff user in Supabase Auth and link their{" "}
                  <code>auth_user_id</code> inside <code>public.clinic_staff</code>.
                </li>
              </ol>
              <p className="text-[11px] text-slate-500 pt-1">
                See <code>docs/SUPABASE_BACKEND_SETUP.md</code> for setup details.
              </p>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-7 space-y-5 shadow-sm"
          >
            <div className="rounded-xl bg-mint-100/70 border border-teal-200 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-navy-900">
              <ShieldAlert className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
              <span>
                <strong>Authorised staff only.</strong> Public registration is disabled. Contact the clinic owner for access.
              </span>
            </div>

            {/* Floating-Label Email Field */}
            <div className="relative">
              <input
                id="staff-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onFocus={() => setEmailFocused(true)}
                onBlur={() => setEmailFocused(false)}
                onChange={(e) => setEmail(e.target.value)}
                placeholder=" "
                className={`peer w-full h-14 rounded-xl border bg-white px-3.5 pt-5 pb-1.5 text-sm text-navy-900 focus:outline-none transition-colors duration-200 ${
                  emailFocused
                    ? "border-teal-700 ring-1 ring-teal-700/30"
                    : "border-slate-300"
                }`}
              />
              <label
                htmlFor="staff-email"
                className={`pointer-events-none absolute left-3.5 transition-all duration-200 ease-out origin-left ${
                  emailFloated
                    ? "top-2 text-[11px] font-semibold text-teal-800"
                    : "top-1/2 -translate-y-1/2 text-sm text-slate-500"
                }`}
              >
                Staff email
              </label>
            </div>

            {/* Floating-Label Password Field with Shake + Show/Hide Toggle */}
            <motion.div
              key={shakeTick}
              animate={
                shakeTick > 0 && !prefersReduced
                  ? { x: [0, -8, 8, -6, 6, -3, 3, 0] }
                  : { x: 0 }
              }
              transition={{ duration: 0.4, ease: "easeInOut" }}
              className="relative"
            >
              <input
                ref={passwordInputRef}
                id="staff-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onFocus={() => setPasswordFocused(true)}
                onBlur={() => setPasswordFocused(false)}
                onChange={(e) => setPassword(e.target.value)}
                placeholder=" "
                aria-invalid={Boolean(error)}
                className={`peer w-full h-14 rounded-xl border bg-white pl-3.5 pr-12 pt-5 pb-1.5 text-sm text-navy-900 focus:outline-none transition-colors duration-200 ${
                  error
                    ? "border-rose-400 focus:border-teal-700 focus:ring-1 focus:ring-teal-700/30"
                    : passwordFocused
                      ? "border-teal-700 ring-1 ring-teal-700/30"
                      : "border-slate-300"
                }`}
              />
              <label
                htmlFor="staff-password"
                className={`pointer-events-none absolute left-3.5 transition-all duration-200 ease-out origin-left ${
                  passwordFloated
                    ? "top-2 text-[11px] font-semibold text-teal-800"
                    : "top-1/2 -translate-y-1/2 text-sm text-slate-500"
                }`}
              >
                Password
              </label>
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg text-slate-500 hover:text-navy-900 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </motion.div>

            {/* Aria-live Error / Cooldown Announcement */}
            <div aria-live="assertive" className="min-h-[1px]">
              {error && (
                <div
                  role="alert"
                  className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 flex items-start gap-2 text-xs font-medium text-rose-800"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    {error}
                    {cooldownSeconds > 0
                      ? ` Please wait ${cooldownSeconds}s before trying again.`
                      : ""}
                  </span>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || cooldownSeconds > 0}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-navy-900 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-60 transition-colors duration-200 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying staff session...</span>
                </>
              ) : cooldownSeconds > 0 ? (
                <span>Try again in {cooldownSeconds}s</span>
              ) : (
                <>
                  <KeyRound className="w-4 h-4 text-teal-300" />
                  <span>Sign in to admin portal</span>
                </>
              )}
            </button>
          </form>
        )}

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 text-xs font-medium text-slate-600 hover:text-navy-900 transition-colors duration-150"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to SmileCraft website</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
