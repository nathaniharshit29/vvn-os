import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AppRole = "president" | "vp";
export type UserContext = {
  id: string; email: string; fullName: string; role: AppRole;
  portfolioId: string | null; portfolioName: string | null; portfolioCode: string | null;
};

export async function getUserContext(): Promise<UserContext | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: profile } = await supabase.from("profiles").select("full_name,email").eq("id", user.id).maybeSingle();
  const { data: roleRow } = await supabase.from("user_roles")
    .select("role,portfolio_id,portfolios(name,code)").eq("user_id", user.id).maybeSingle();
  if (!roleRow) return null;
  const portfolio = roleRow.portfolios as unknown as { name: string; code: string } | null;
  return {
    id: user.id, email: user.email ?? "", fullName: profile?.full_name ?? user.email ?? "Member",
    role: roleRow.role as AppRole, portfolioId: roleRow.portfolio_id,
    portfolioName: portfolio?.name ?? null, portfolioCode: portfolio?.code ?? null
  };
}

export async function requireUser() {
  const context = await getUserContext();
  if (!context) redirect("/login");
  return context;
}

export async function requirePresident() {
  const context = await requireUser();
  if (context.role !== "president") redirect("/dashboard");
  return context;
}
