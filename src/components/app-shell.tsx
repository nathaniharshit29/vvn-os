import Link from "next/link";
import { LayoutDashboard, ListChecks, ClipboardList, Megaphone, CalendarDays, ChartNoAxesCombined, HeartHandshake, Users, Settings } from "lucide-react";
import { SignOutButton } from "@/components/sign-out-button";
import type { UserContext } from "@/lib/auth";
const links = [
  ["Overview","/dashboard",LayoutDashboard], ["CTA Management","/dashboard/ctas",ListChecks],
  ["Weekly Reports","/dashboard/reports",ClipboardList], ["Announcements","/dashboard/announcements",Megaphone],
  ["Meetings","/dashboard/meetings",Users], ["Performance","/dashboard/performance",ChartNoAxesCombined],
  ["Calendar","/dashboard/calendar",CalendarDays], ["Culture","/dashboard/culture",HeartHandshake]
] as const;
export function AppShell({ user, children }: { user: UserContext; children: React.ReactNode }) {
  return <div className="min-h-screen md:flex">
    <aside className="w-full md:w-64 bg-white border-r border-slate-200 md:min-h-screen p-5 flex flex-col">
      <Link href="/dashboard" className="flex items-center gap-3 mb-9"><div className="h-10 w-10 rounded-xl bg-blue-700 text-white grid place-items-center font-black">V</div><div><div className="font-bold">VVN OS</div><div className="text-[10px] tracking-wide text-slate-500">AIESEC IN VVN</div></div></Link>
      <div className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-3">Workspace</div>
      <nav className="space-y-1">{links.map(([label,href,Icon])=><Link key={href} href={href} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-600 hover:bg-blue-50 hover:text-blue-800"><Icon size={17}/>{label}</Link>)}</nav>
      {user.role === "president" && <div className="mt-8"><div className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-3">Administration</div><Link href="/dashboard/team" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-600 hover:bg-blue-50"><Users size={17}/>EB & Invitations</Link><Link href="/dashboard/settings" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-600 hover:bg-blue-50"><Settings size={17}/>Settings</Link></div>}
      <div className="mt-auto pt-8"><div className="rounded-xl bg-slate-50 p-3 mb-3"><div className="text-sm font-semibold truncate">{user.fullName}</div><div className="text-xs text-slate-500">{user.role === "president" ? "President" : user.portfolioName || "Executive Board"}</div></div><SignOutButton/></div>
    </aside>
    <main className="flex-1 min-w-0 p-5 md:p-9"><div className="max-w-7xl mx-auto">{children}</div></main>
  </div>;
}
