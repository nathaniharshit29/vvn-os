import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PresidentDashboard } from "@/components/dashboards/president-dashboard";
import { VPDashboard } from "@/components/dashboards/vp-dashboard";
export default async function DashboardPage() {
  const user = await requireUser(); const supabase = await createClient();
  if (user.role === "president") {
    const [ctas,reports,announcements,meetings,team] = await Promise.all([
      supabase.from("ctas").select("id,status,due_at",{count:"exact"}).neq("status","completed").neq("status","cancelled"),
      supabase.from("weekly_reports").select("id,status",{count:"exact"}).eq("status","submitted"),
      supabase.from("announcements").select("id,title,published_at,priority").eq("status","published").order("published_at",{ascending:false}).limit(4),
      supabase.from("meetings").select("id,title,starts_at,meeting_type").gte("starts_at",new Date().toISOString()).order("starts_at").limit(4),
      supabase.from("user_roles").select("user_id,profiles(full_name),portfolios(name)").eq("role","vp")
    ]);
    return <PresidentDashboard user={user} data={{activeCtas:ctas.count??0, overdueCtas:(ctas.data??[]).filter(x=>x.due_at && new Date(x.due_at)<new Date()).length, pendingReports:reports.count??0, announcements:announcements.data??[], meetings:meetings.data??[], team:team.data??[]}}/>;
  }
  const [ctas,reports,announcements,meetings] = await Promise.all([
    supabase.from("cta_assignees").select("cta:ctas(id,title,status,due_at,priority)").eq("user_id",user.id),
    supabase.from("weekly_reports").select("id,status,period_start,period_end").eq("user_id",user.id).order("period_start",{ascending:false}).limit(1),
    supabase.from("announcements").select("id,title,published_at,priority").eq("status","published").order("published_at",{ascending:false}).limit(4),
    supabase.from("meeting_participants").select("meeting:meetings(id,title,starts_at)").eq("user_id",user.id)
  ]);
  return <VPDashboard user={user} data={{ctas:ctas.data??[],latestReport:reports.data?.[0]??null,announcements:announcements.data??[],meetings:meetings.data??[]}}/>;
}
