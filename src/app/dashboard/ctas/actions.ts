"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function createVpCtas(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const titles = formData.getAll("title").map(String);
  const descriptions = formData.getAll("description").map(String);
  const outcomes = formData.getAll("expectedOutcome").map(String);
  const dueDates = formData.getAll("dueAt").map(String);
  const priorities = formData.getAll("priority").map(String);

  for (let index = 0; index < titles.length; index += 1) {
    const title = titles[index].trim();
    if (!title) continue;

    const dueAtValue = dueDates[index] ?? "";
    const dueAt = dueAtValue ? new Date(dueAtValue).toISOString() : null;

    const { error } = await supabase.rpc("create_vp_cta", {
      cta_title: title,
      cta_description: descriptions[index]?.trim() || null,
      cta_expected_outcome: outcomes[index]?.trim() || null,
      cta_due_at: dueAt,
      cta_priority: priorities[index] ?? "medium",
      evidence_files: [],
    });

    if (error) throw new Error(error.message);
  }

  revalidatePath("/dashboard/ctas");
}

export async function updateCtaStatus(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const ctaId = String(formData.get("ctaId") ?? "");
  const status = String(formData.get("status") ?? "");

  const { error } = await supabase.rpc("update_cta_status", {
    cta_id: ctaId,
    next_status: status,
  });

  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/ctas");
}

export async function reviewCta(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const ctaId = String(formData.get("ctaId") ?? "");
  const status = String(formData.get("status") ?? "");
  const note = String(formData.get("note") ?? "").trim() || null;

  const { error } = await supabase.rpc("review_cta", {
    cta_id: ctaId,
    review_status: status,
    review_note: note,
  });

  if (error) throw new Error(error.message);
  revalidatePath("/dashboard/ctas");
}
