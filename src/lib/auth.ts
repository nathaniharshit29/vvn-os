
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AppRole = "president" | "vp";

export type UserContext = {
  id: string;
  email: string;
  fullName: string;
  role: AppRole;
  portfolioId: string | null;
  portfolioName: string | null;
  portfolioCode: string | null;
};

export async function getUserContext(): Promise<UserContext | null> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    console.error("VVN OS auth error:", authError);
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name,email")
    .eq("id", user.id)
    .maybeSingle();

  const { data: roleRow } = await supabase
    .from("user_roles")
    .select("role,portfolio_id")
    .eq("user_id", user.id)
    .maybeSingle();

  const appRole = user.app_metadata?.role;
  const metadataPortfolioCode = user.app_metadata?.portfolio_code as
    | string
    | undefined;

  let role = roleRow?.role as AppRole | undefined;

  if (!role && (appRole === "president" || appRole === "vp")) {
    role = appRole;
  }

  if (!role) {
    console.error(
      "VVN OS role lookup error: no database role or app metadata role"
    );
    return null;
  }

  const portfolioId: string | null = roleRow?.portfolio_id ?? null;
  let portfolioName: string | null = null;
  let portfolioCode: string | null =
    role === "vp" ? metadataPortfolioCode ?? null : null;

  if (portfolioId) {
    const { data: portfolio } = await supabase
      .from("portfolios")
      .select("name,code")
      .eq("id", portfolioId)
      .maybeSingle();

    portfolioName = portfolio?.name ?? null;
    portfolioCode = portfolio?.code ?? portfolioCode;
  }

  return {
    id: user.id,
    email: user.email ?? "",
    fullName:
      profile?.full_name ??
      user.user_metadata?.full_name ??
      user.email ??
      "Member",
    role,
    portfolioId,
    portfolioName,
    portfolioCode,
  };
}

export async function requireUser() {
  const context = await getUserContext();

  if (!context) {
    redirect("/login?error=not-provisioned");
  }

  return context;
}

export async function requirePresident() {
  const context = await requireUser();

  if (context.role !== "president") {
    redirect("/dashboard");
  }

  return context;
}
