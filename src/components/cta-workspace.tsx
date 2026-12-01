"use client";

import { useState } from "react";
import { createVpCtas, reviewCta, updateCtaStatus } from "@/app/dashboard/ctas/actions";

type Evidence = {
  id: string;
  file_name: string;
  file_type: string | null;
  file_size: number | null;
  signed_url: string | null;
};

type Cta = {
  id: string;
  title: string;
  description: string | null;
  cta_type: string;
  priority: string;
  status: string;
  expected_outcome: string | null;
  due_at: string | null;
  cta_assignees: { user_id: string }[];
  cta_evidence?: Evidence[];
};

export function CtaWorkspace({ role, ctas }: { role: "president" | "vp"; ctas: Cta[] }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [drafts, setDrafts] = useState([
    { title: "", priority: "medium", description: "", dueAt: "", expectedOutcome: "" },
  ]);

  async function run(action: (formData: FormData) => Promise<void>, formData: FormData) {
    setBusy(true);
    setError("");
    try { await action(formData); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not complete action"); }
    finally { setBusy(false); }
  }

  return (
    <div className="space-y-7">
      <header>
        <p className="text-sm font-semibold text-blue-700">OPERATIONS</p>
        <h1 className="mt-1 text-3xl font-bold">CTA Management</h1>
        <p className="mt-2 text-slate-500">
          {role === "vp"
            ? "Submit multiple weekly commitments together."
            : "Review VP weekly commitments and add presidential feedback."}
        </p>
      </header>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {role === "vp" && (
        <form action={(formData) => run(createVpCtas, formData)} className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div><h2 className="text-lg font-bold">Submit weekly CTAs</h2><p className="text-sm text-slate-500">Add as many commitments as needed for this week.</p></div>
            <button type="button" onClick={() => setDrafts(items => [...items, { title: "", priority: "medium", description: "", dueAt: "", expectedOutcome: "" }])} className="shrink-0 rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700">+ Add CTA</button>
          </div>

          <div className="space-y-4">
            {drafts.map((draft, index) => (
              <fieldset key={index} className="rounded-xl border border-slate-200 p-4">
                <legend className="px-2 text-sm font-bold text-slate-700">CTA {index + 1}</legend>
                <div className="grid gap-4 md:grid-cols-2">
                  <label className="text-sm font-semibold">CTA title
                    <input name="title" required minLength={3} value={draft.title} onChange={e => setDrafts(items => items.map((item,itemIndex) => itemIndex === index ? {...item,title:e.target.value} : item))} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal" placeholder="Recruit 20 members" />
                  </label>
                  <label className="text-sm font-semibold">Priority
                    <select name="priority" value={draft.priority} onChange={e => setDrafts(items => items.map((item,itemIndex) => itemIndex === index ? {...item,priority:e.target.value} : item))} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal">
                      <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option>
                    </select>
                  </label>
                  <label className="text-sm font-semibold md:col-span-2">Work plan
                    <textarea name="description" rows={2} value={draft.description} onChange={e => setDrafts(items => items.map((item,itemIndex) => itemIndex === index ? {...item,description:e.target.value} : item))} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal" placeholder="Describe the work and expected steps." />
                  </label>
                  <label className="text-sm font-semibold">Due date
                    <input name="dueAt" type="datetime-local" value={draft.dueAt} onChange={e => setDrafts(items => items.map((item,itemIndex) => itemIndex === index ? {...item,dueAt:e.target.value} : item))} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal" />
                  </label>
                  <label className="text-sm font-semibold">Expected measurable outcome
                    <input name="expectedOutcome" value={draft.expectedOutcome} onChange={e => setDrafts(items => items.map((item,itemIndex) => itemIndex === index ? {...item,expectedOutcome:e.target.value} : item))} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal" placeholder="What result proves completion?" />
                  </label>
                </div>
                {drafts.length > 1 && <button type="button" onClick={() => setDrafts(items => items.filter((_,itemIndex) => itemIndex !== index))} className="mt-3 text-xs font-semibold text-red-600">Remove CTA</button>}
              </fieldset>
            ))}
          </div>

          <button disabled={busy} className="mt-5 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">
            {busy ? "Submitting…" : `Submit ${drafts.length} CTA${drafts.length === 1 ? "" : "s"}`}
          </button>
        </form>
      )}

      <section className="space-y-3">
        <div className="flex items-end justify-between"><div><h2 className="text-lg font-bold">CTAs</h2><p className="text-sm text-slate-500">{ctas.length} total</p></div></div>
        {ctas.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            No CTAs submitted yet.
          </div>
        ) : ctas.map(cta => (
          <article key={cta.id} className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold">{cta.title}</h3>
                  <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">{cta.priority}</span>
                </div>
                <p className="mt-1 text-sm text-slate-500">{cta.description || "No description"}</p>
              </div>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">{cta.status.replaceAll("_", " ")}</span>
            </div>

            {cta.expected_outcome && <p className="mt-3 text-sm"><strong>Expected:</strong> {cta.expected_outcome}</p>}
            {cta.due_at && <p className="mt-2 text-xs text-slate-400">Due {new Date(cta.due_at).toLocaleString("en-IN")}</p>}

            {role === "vp" && cta.status === "revision_requested" && (
              <div className="mt-4 border-t border-slate-100 pt-4">
                <form action={(formData) => run(updateCtaStatus, formData)}>
                  <input type="hidden" name="ctaId" value={cta.id} />
                  <button name="status" value="submitted" disabled={busy} className="rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-60">Resubmit revised CTA</button>
                </form>
              </div>
            )}

            {role === "president" && (
              <form action={(formData) => run(reviewCta, formData)} className="mt-4 border-t border-slate-100 pt-4">
                <input type="hidden" name="ctaId" value={cta.id} />
                <label className="block text-xs font-semibold">Presidential note
                  <textarea name="note" rows={2} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-normal" placeholder="Optional feedback or revision instructions" />
                </label>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[["under_review","Mark under review"],["revision_requested","Request revision"],["completed","Approve & complete"],["cancelled","Cancel"]].map(([status,label]) => (
                    <button key={status} name="status" value={status} disabled={busy} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold hover:border-blue-600 hover:text-blue-700 disabled:opacity-60">{label}</button>
                  ))}
                </div>
              </form>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}
