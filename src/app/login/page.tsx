"use client";
import { FormEvent, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [error, setError] = useState(""); const [loading, setLoading] = useState(false);
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("error");
    if (code === "not-provisioned") {
      setError("Your account is authenticated, but no profile or role is assigned yet. Ask the President to complete your profile setup.");
    }
  }, []);
  async function submit(e: FormEvent) {
    e.preventDefault(); setLoading(true); setError("");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) { setError(error.message); setLoading(false); return; }
    const next = new URLSearchParams(window.location.search).get("next") || "/dashboard";
    window.location.assign(next.startsWith("/") ? next : "/dashboard");
  }
  return <main className="min-h-screen flex items-center justify-center p-6">
    <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-xl p-8">
      <div className="flex items-center gap-3 mb-8"><div className="h-11 w-11 rounded-xl bg-blue-700 text-white grid place-items-center font-black">V</div><div><div className="font-bold text-xl">VVN OS</div><div className="text-xs text-slate-500">AIESEC in VVN · President&apos;s Workspace</div></div></div>
      <h1 className="text-2xl font-bold">Welcome back</h1><p className="text-slate-500 mt-2 mb-7 text-sm">Sign in using the account invited by your President.</p>
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-semibold">Email<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal outline-none focus:border-blue-600" placeholder="you@example.com" /></label>
        <label className="block text-sm font-semibold">Password<input required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 font-normal outline-none focus:border-blue-600" placeholder="Your password" /></label>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button disabled={loading} className="w-full rounded-xl bg-blue-700 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-60">{loading ? "Signing in…" : "Sign in"}</button>
      </form>
      <p className="mt-6 text-xs text-slate-400">Access is invitation-only. Contact the President if you need an account.</p>
    </div>
  </main>;
}
