"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function DentistsLegacyRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/team");
  }, [router]);

  return (
    <main
      id="main-content"
      className="min-h-screen flex items-center justify-center bg-slate-50 px-4 text-center"
    >
      <div className="max-w-md rounded-2xl bg-white border border-slate-200 p-6 shadow-sm space-y-3">
        <h1 className="text-xl font-bold text-navy-900">
          Redirecting to Clinical Team Directory
        </h1>
        <p className="text-sm text-slate-600">
          This route has moved cleanly to the dedicated{" "}
          <code className="font-mono text-teal-700">/team</code> directory.
        </p>
        <Link
          href="/team"
          className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-navy-900 text-white text-sm font-semibold hover:bg-teal-700 transition-colors"
        >
          Go to Our Team
        </Link>
      </div>
    </main>
  );
}
