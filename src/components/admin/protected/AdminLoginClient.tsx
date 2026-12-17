"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  Database,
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
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!initialError) return;
    const supabase = createSupabaseBrowserClient();
    void supabase?.auth.signOut();
  }, [initialError]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!configured || loading) return;

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError(
        "Invalid Supabase client configuration: verify NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local and restart the Next.js server."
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
            "Network error: unable to reach Supabase Authentication server. Check internet/DNS access to supabase.co or browser blockers."
          );
        } else if (signInError.status === 400) {
          setError(
            `Authentication rejected by Supabase Auth: ${signInError.message} (HTTP 400). Check your email/password spelling (this is an Auth credential error, not a clinic_staff authorization error).`
          );
        } else {
          const statusSuffix = signInError.status
            ? ` (HTTP ${signInError.status})`
            : "";
          setError(`${signInError.message}${statusSuffix}`);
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
        setError(
          mePayload?.error ||
            `Staff authorization check failed (/api/admin/me HTTP ${meRes.status}). If you recently updated .env.local, restart the Next.js server and retry.`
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
          ? "Network error reaching authentication or staff verification server. Check connectivity and verify your Next.js server is running cleanly."
          : err instanceof Error
            ? `Login error: ${err.message}`
            : "Unexpected error during login."
      );
      setLoading(false);
    }
  };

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
            className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-7 space-y-4 shadow-sm"
          >
            <div className="rounded-xl bg-mint-100/70 border border-teal-200 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-navy-900">
              <ShieldAlert className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
              <span>
                <strong>Authorised staff only.</strong> Public registration is disabled. Contact the clinic owner for access.
              </span>
            </div>

            <div>
              <label
                htmlFor="staff-email"
                className="block text-xs font-semibold text-navy-900 mb-1.5"
              >
                Staff email
              </label>
              <input
                id="staff-email"
                type="email"
                required
                autoComplete="email"
                placeholder="staff@clinic-domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:border-teal-700 transition-colors duration-150"
              />
            </div>

            <div>
              <label
                htmlFor="staff-password"
                className="block text-xs font-semibold text-navy-900 mb-1.5"
              >
                Password
              </label>
              <input
                id="staff-password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:border-teal-700 transition-colors duration-150"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 flex items-start gap-2 text-xs font-medium text-rose-800"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-navy-900 text-white text-sm font-semibold hover:bg-teal-700 disabled:opacity-60 transition-colors duration-200 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying staff session...</span>
                </>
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
