import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Megaphone,
  Target,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { UserContext } from "@/lib/auth";

type CTA = {
  id: string;
  title: string;
  status: string;
  due_at: string | null;
};

type Report = {
  period_start: string;
  period_end: string;
  status: string;
};

type Announcement = {
  title: string;
  priority: string | null;
};

type Meeting = {
  title: string;
  starts_at: string | null;
};

type MeetingAssignment = {
  meeting: Meeting[] | null;
};

type Props = {
  user: UserContext;
  data: {
    ctas: { cta: CTA[] | null }[];
    latestReport: Report | null;
    announcements: Announcement[];
    meetings: MeetingAssignment[];
  };
};

export function VPDashboard({ user, data }: Props) {
  const tasks = data.ctas
    .flatMap((item) => item.cta ?? [])
    .filter((task): task is CTA => task !== null);

  return (
    <div className="space-y-7">
      <header>
        <p className="text-sm text-blue-700 font-semibold">
          MY EB WORKSPACE · {user.portfolioCode ?? "VP"}
        </p>
        <h1 className="text-3xl font-bold mt-1">
          Welcome, {user.fullName.split(" ")[0]}.
        </h1>
        <p className="text-slate-500 mt-2">
          Your responsibilities, reporting and portfolio updates in one place.
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <Stat
          label="My open CTAs"
          value={
            tasks.filter(
              (task) => !["completed", "cancelled"].includes(task.status)
            ).length
          }
          Icon={Target}
        />
        <Stat
          label="Submitted report"
          value={data.latestReport ? 1 : 0}
          Icon={ClipboardList}
        />
        <Stat
          label="Upcoming meetings"
          value={data.meetings.length}
          Icon={CalendarDays}
        />
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex justify-between mb-4">
            <h2 className="font-bold text-lg">My CTAs</h2>
            <Target className="text-blue-700" />
          </div>

          {tasks.length ? (
            tasks.map((task) => (
              <div
                key={task.id}
                className="border-t border-slate-100 py-3"
              >
                <div className="font-medium text-sm">{task.title}</div>
                <div className="text-xs text-slate-400 mt-1">
                  {task.status.replaceAll("_", " ")} ·{" "}
                  {task.due_at
                    ? new Date(task.due_at).toLocaleDateString("en-IN")
                    : "No due date"}
                </div>
              </div>
            ))
          ) : (
            <Empty text="No CTAs assigned yet." />
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex justify-between mb-4">
            <h2 className="font-bold text-lg">Weekly reporting</h2>
            <ClipboardList className="text-blue-700" />
          </div>

          {data.latestReport ? (
            <>
              <p className="text-sm text-slate-600">
                Latest report: {data.latestReport.period_start} –{" "}
                {data.latestReport.period_end}
              </p>
              <span className="inline-block mt-3 rounded-full bg-blue-50 text-blue-700 px-3 py-1 text-xs font-semibold">
                {data.latestReport.status}
              </span>
            </>
          ) : (
            <Empty text="Your first weekly report has not been submitted yet." />
          )}

          <Link
            href="/dashboard/reports"
            className="inline-block mt-5 text-sm font-semibold text-blue-700"
          >
            Open weekly reports →
          </Link>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <Panel
          title="Announcements"
          items={data.announcements.map((announcement) => ({
            title: announcement.title,
            meta: announcement.priority ?? "General",
          }))}
          empty="No announcements yet."
        />

        <Panel
          title="My upcoming meetings"
          items={data.meetings
            .flatMap((item) => item.meeting ?? [])
            .map((meeting) => ({
              title: meeting.title,
              meta: meeting.starts_at
                ? new Date(meeting.starts_at).toLocaleString("en-IN")
                : "Scheduled",
            }))}
          empty="No meetings assigned."
        />
      </section>

      <div className="rounded-xl bg-blue-50 border border-blue-100 p-4 text-sm text-blue-900 flex gap-3">
        <CheckCircle2 size={18} />
        <p>
          Keep your CTA statuses and weekly commitments updated so your
          President has an accurate view of portfolio progress.
        </p>
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  Icon,
}: {
  label: string;
  value: number;
  Icon: LucideIcon;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex justify-between text-sm text-slate-500">
        {label}
        <Icon size={18} className="text-blue-700" />
      </div>
      <div className="text-3xl font-bold mt-3">{value}</div>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <p className="py-8 text-sm text-slate-400 text-center">{text}</p>
  );
}

function Panel({
  title,
  items,
  empty,
}: {
  title: string;
  items: { title: string; meta: string }[];
  empty: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex justify-between mb-3">
        <h2 className="font-bold">{title}</h2>
        <Megaphone size={17} className="text-blue-700" />
      </div>

      {items.length ? (
        items.map((item, index) => (
          <div key={index} className="py-3 border-t border-slate-100">
            <div className="text-sm font-medium">{item.title}</div>
            <div className="text-xs text-slate-400 mt-1">{item.meta}</div>
          </div>
        ))
      ) : (
        <Empty text={empty} />
      )}
    </div>
  );
}
