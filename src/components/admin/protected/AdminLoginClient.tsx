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
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-10">
      <div className="max-w-md w-full mx-auto space-y-5">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-navy-900 to-teal-600 text-white font-extrabold flex items-center justify-center mx-auto shadow-md">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-extrabold text-navy-900">
            SmileCraft Clinic Staff Portal
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            Protected multi-role administration for Owner, Administrator,
            Receptionist &amp; Dentist accounts.
          </p>
        </div>

        {!configured ? (
          <div className="rounded-3xl bg-white border border-amber-300 shadow-sm p-6 space-y-4">
            <div className="flex items-start gap-3">
              <Database className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h2 className="text-base font-extrabold text-navy-900">
                  Supabase Backend Setup Required
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  No active Supabase credentials were found on this server, so
                  authentication and patient records remain locked. No mock
                  bypass is allowed on <code>/admin</code>.
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 space-y-1.5 text-xs text-amber-950">
              <p className="font-bold">Missing Environment Variables:</p>
              <ul className="list-disc pl-4 font-mono text-[11px] space-y-0.5">
                {missingEnv.map((key) => (
                  <li key={key}>{key}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-700 space-y-1.5">
              <p className="font-bold text-navy-900">Configuration Steps:</p>
              <ol className="list-decimal pl-4 space-y-1">
                <li>
                  Copy <code>.env.example</code> to <code>.env.local</code> and
                  add your Supabase URL, Anon Key, and Service Role Key.
                </li>
                <li>
                  Run SQL files in <code>supabase/migrations/</code> and{" "}
                  <code>supabase/seed.sql</code> in the Supabase SQL Editor.
                </li>
                <li>
                  Create your first staff user in Supabase Auth and link their{" "}
                  <code>auth_user_id</code> inside <code>public.clinic_staff</code>.
                </li>
              </ol>
              <p className="text-[11px] text-slate-500 pt-1">
                See <code>docs/SUPABASE_BACKEND_SETUP.md</code> for full step-by-step instructions.
              </p>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="rounded-3xl bg-white border border-slate-200 shadow-sm p-6 sm:p-7 space-y-4"
          >
            <div className="rounded-xl bg-teal-50/80 border border-teal-200 px-3.5 py-2.5 flex items-start gap-2 text-xs text-teal-950">
              <ShieldAlert className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
              <span>
                <strong>Authorized Staff Only.</strong> Public administrator
                registration is disabled. Contact the clinic owner for access.
              </span>
            </div>

            <div>
              <label
                htmlFor="staff-email"
                className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1.5"
              >
                Staff Email
              </label>
              <input
                id="staff-email"
                type="email"
                required
                autoComplete="email"
                placeholder="staff@clinic-domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:border-teal-600"
              />
            </div>

            <div>
              <label
                htmlFor="staff-password"
                className="block text-xs font-bold uppercase tracking-wider text-navy-900 mb-1.5"
              >
                Password
              </label>
              <input
                id="staff-password"
                type="password"
                required
                autoComplete="current-password"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-navy-900 focus:outline-none focus:border-teal-600"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 flex items-start gap-2 text-xs font-semibold text-rose-800"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-navy-900 text-white text-sm font-bold hover:bg-teal-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying Staff Session...</span>
                </>
              ) : (
                <>
                  <KeyRound className="w-4 h-4 text-teal-300" />
                  <span>Sign In to Admin Portal</span>
                </>
              )}
            </button>
          </form>
        )}

        <div className="text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-navy-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to SmileCraft Website</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
