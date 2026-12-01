import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CtaWorkspace } from "@/components/cta-workspace";

type CtaRow = {
  id: string;
  title: string;
  description: string | null;
  cta_type: string;
  priority: string;
  status: string;
  expected_outcome: string | null;
  due_at: string | null;
  cta_assignees: { user_id: string }[];
  cta_evidence?: never[];
};

export default async function Page() {
  const user = await requireUser();
  const supabase = await createClient();
  let ctas: CtaRow[] = [];

  if (user.role === "president") {
    const { data, error } = await supabase
      .from("ctas")
      .select("id,title,description,cta_type,priority,status,expected_outcome,due_at,cta_assignees(user_id)")
      .order("created_at", { ascending: false });

    if (!error) ctas = (data as CtaRow[] | null) ?? [];
  } else {
    const { data, error } = await supabase
      .from("cta_assignees")
      .select("cta:ctas(id,title,description,cta_type,priority,status,expected_outcome,due_at,cta_assignees(user_id))")
      .eq("user_id", user.id);

    if (!error) {
      ctas = ((data ?? [])
        .map((row) => row.cta)
        .flatMap((cta) => Array.isArray(cta) ? cta : cta ? [cta] : []) as CtaRow[]);
    }
  }

  return <CtaWorkspace role={user.role} ctas={ctas} />;
}
