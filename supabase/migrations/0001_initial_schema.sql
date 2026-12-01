-- VVN OS initial schema. Apply in Supabase SQL Editor.

create extension if not exists pgcrypto;

-- 1. PORTFOLIOS
create table if not exists public.portfolios (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  code text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.portfolios(name,code) values
 ('Outgoing Global Volunteer','oGV'),
 ('Incoming Global Volunteer','iGV'),
 ('Outgoing Global Talent','oGTa'),
 ('Business Development','BD'),
 ('Marketing','MKT'),
 ('People Management','PM')
on conflict(code) do nothing;

-- 2. PROFILES AND ROLES
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  role text not null check(role in ('president','vp')),
  portfolio_id uuid references public.portfolios(id),
  created_at timestamptz not null default now(),
  constraint role_portfolio_check check (
    (role='president' and portfolio_id is null)
    or
    (role='vp' and portfolio_id is not null)
  )
);

-- 3. HELPER FUNCTIONS
create or replace function public.is_president()
returns boolean
language sql stable security definer
set search_path=public
as $$
  select
    coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'president', false)
    or exists(
      select 1 from public.user_roles
      where user_id=auth.uid() and role='president'
    );
$$;

create or replace function public.current_portfolio_id()
returns uuid
language sql stable security definer
set search_path=public
as $$
  select portfolio_id
  from public.user_roles
  where user_id=auth.uid() and role='vp'
  limit 1;
$$;

-- 4. CTA MANAGEMENT
create table if not exists public.ctas (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  cta_type text not null check(
    cta_type in ('presidential','weekly_commitment','meeting_action')
  ),
  created_by uuid not null references public.profiles(id),
  portfolio_id uuid references public.portfolios(id),
  priority text not null default 'medium'
    check(priority in ('low','medium','high','critical')),
  status text not null default 'assigned'
    check(status in (
      'assigned','acknowledged','in_progress','submitted',
      'under_review','revision_requested','completed','cancelled'
    )),
  expected_outcome text,
  due_at timestamptz,
  requires_approval boolean not null default true,
  origin_meeting_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cta_assignees (
  id uuid primary key default gen_random_uuid(),
  cta_id uuid not null references public.ctas(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  assigned_at timestamptz not null default now(),
  unique(cta_id,user_id)
);

create table if not exists public.cta_comments (
  id uuid primary key default gen_random_uuid(),
  cta_id uuid not null references public.ctas(id) on delete cascade,
  user_id uuid not null references public.profiles(id),
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.cta_activity (
  id uuid primary key default gen_random_uuid(),
  cta_id uuid not null references public.ctas(id) on delete cascade,
  actor_id uuid not null references public.profiles(id),
  action text not null,
  old_value jsonb,
  new_value jsonb,
  created_at timestamptz not null default now()
);

-- 5. WEEKLY REPORTS
create table if not exists public.weekly_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  portfolio_id uuid not null references public.portfolios(id),
  period_start date not null,
  period_end date not null,
  achievements text,
  performance_data jsonb not null default '{}',
  incomplete_work text,
  challenges text,
  support_required text,
  next_week_plan text,
  status text not null default 'draft'
    check(status in (
      'draft','submitted','under_review','revision_requested','reviewed'
    )),
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id,period_start,period_end),
  check(period_end>=period_start)
);

create table if not exists public.report_reviews (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.weekly_reports(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id),
  feedback text,
  decision text not null check(decision in ('reviewed','revision_requested')),
  created_at timestamptz not null default now()
);

create table if not exists public.report_versions (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.weekly_reports(id) on delete cascade,
  version_number integer not null,
  snapshot jsonb not null,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  unique(report_id,version_number)
);

-- 6. ANNOUNCEMENTS
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  category text not null default 'general',
  priority text not null default 'normal'
    check(priority in ('normal','important','critical')),
  status text not null default 'draft'
    check(status in ('draft','published','archived')),
  audience_type text not null default 'all_eb'
    check(audience_type in ('all_eb','selected_users','portfolio')),
  audience_user_ids uuid[] not null default '{}',
  audience_portfolio_ids uuid[] not null default '{}',
  requires_acknowledgement boolean not null default false,
  published_at timestamptz,
  expires_at timestamptz,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.announcement_reads (
  id uuid primary key default gen_random_uuid(),
  announcement_id uuid not null references public.announcements(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  read_at timestamptz,
  acknowledged_at timestamptz,
  unique(announcement_id,user_id)
);

-- 7. MEETINGS
create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  meeting_type text not null,
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  location text,
  meeting_link text,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.meeting_participants (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings(id) on delete cascade,
  user_id uuid not null references public.profiles(id),
  attendance_status text not null default 'invited',
  unique(meeting_id,user_id)
);

create table if not exists public.meeting_agenda (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings(id) on delete cascade,
  title text not null,
  owner_id uuid references public.profiles(id),
  duration_minutes integer,
  expected_outcome text,
  sort_order integer not null default 0
);

create table if not exists public.meeting_minutes (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null unique references public.meetings(id) on delete cascade,
  summary text,
  decisions jsonb not null default '[]',
  recorded_by uuid not null references public.profiles(id),
  updated_at timestamptz not null default now()
);

create table if not exists public.meeting_actions (
  id uuid primary key default gen_random_uuid(),
  meeting_id uuid not null references public.meetings(id) on delete cascade,
  agenda_item_id uuid references public.meeting_agenda(id),
  title text not null,
  owner_id uuid references public.profiles(id),
  due_at timestamptz,
  cta_id uuid references public.ctas(id),
  created_at timestamptz not null default now()
);

-- 8. PERFORMANCE TRACKING
create table if not exists public.kpis (
  id uuid primary key default gen_random_uuid(),
  portfolio_id uuid not null references public.portfolios(id),
  name text not null,
  unit text,
  annual_target numeric,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.kpi_entries (
  id uuid primary key default gen_random_uuid(),
  kpi_id uuid not null references public.kpis(id),
  recorded_by uuid not null references public.profiles(id),
  value numeric not null,
  period_start date not null,
  period_end date not null,
  created_at timestamptz not null default now()
);

-- 9. CALENDAR
create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  event_type text not null,
  starts_at timestamptz not null,
  ends_at timestamptz,
  portfolio_id uuid references public.portfolios(id),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

-- 10. RECOGNITION
create table if not exists public.recognitions (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id),
  created_by uuid not null references public.profiles(id),
  category text not null,
  message text not null,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

-- 11. PULSE CHECKS
create table if not exists public.pulse_checks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  opens_at timestamptz,
  closes_at timestamptz,
  is_active boolean not null default true,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.pulse_responses (
  id uuid primary key default gen_random_uuid(),
  pulse_check_id uuid not null references public.pulse_checks(id) on delete cascade,
  user_id uuid not null references public.profiles(id),
  confidence smallint check(confidence between 1 and 5),
  week_rating smallint check(week_rating between 1 and 5),
  challenge text,
  support_required text,
  private_note text,
  created_at timestamptz not null default now(),
  unique(pulse_check_id,user_id)
);

-- 12. NOTIFICATIONS AND AUDIT LOGS
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text,
  href text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id),
  entity_type text not null,
  entity_id uuid,
  action text not null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- 13. INDEXES
create index if not exists idx_ctas_due_status
on public.ctas(status,due_at);

create index if not exists idx_cta_assignees_user
on public.cta_assignees(user_id);

create index if not exists idx_reports_period
on public.weekly_reports(period_start,period_end,status);

create index if not exists idx_meetings_starts
on public.meetings(starts_at);

create index if not exists idx_kpi_entries_period
on public.kpi_entries(kpi_id,period_start);

-- 14. UPDATED TIMESTAMP FUNCTION
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at=now();
  return new;
end;
$$;

-- Create triggers only if they do not already exist
do $$
begin
  if not exists (
    select 1 from pg_trigger where tgname='profiles_updated_at'
  ) then
    create trigger profiles_updated_at
    before update on public.profiles
    for each row execute function public.set_updated_at();
  end if;

  if not exists (
    select 1 from pg_trigger where tgname='ctas_updated_at'
  ) then
    create trigger ctas_updated_at
    before update on public.ctas
    for each row execute function public.set_updated_at();
  end if;

  if not exists (
    select 1 from pg_trigger where tgname='reports_updated_at'
  ) then
    create trigger reports_updated_at
    before update on public.weekly_reports
    for each row execute function public.set_updated_at();
  end if;
end $$;

-- 15. ENABLE ROW LEVEL SECURITY
do $$
declare t text;
begin
 foreach t in array array[
  'portfolios','profiles','user_roles','ctas','cta_assignees',
  'cta_comments','cta_activity','weekly_reports','report_reviews',
  'report_versions','announcements','announcement_reads','meetings',
  'meeting_participants','meeting_agenda','meeting_minutes',
  'meeting_actions','kpis','kpi_entries','calendar_events',
  'recognitions','pulse_checks','pulse_responses','notifications',
  'audit_logs'
 ] loop
  execute format(
    'alter table public.%I enable row level security',t
  );
 end loop;
end $$;

-- 16. PORTFOLIOS
create policy "portfolios_read_authenticated"
on public.portfolios for select to authenticated
using (is_active or public.is_president());

create policy "portfolios_president_manage"
on public.portfolios for all to authenticated
using (public.is_president())
with check (public.is_president());

-- 17. PROFILES AND ROLES
create policy "profiles_read_self_or_president"
on public.profiles for select to authenticated
using (id=auth.uid() or public.is_president());

create policy "profiles_update_self_or_president"
on public.profiles for update to authenticated
using (id=auth.uid() or public.is_president())
with check (id=auth.uid() or public.is_president());

create policy "roles_read_self_or_president"
on public.user_roles for select to authenticated
using (user_id=auth.uid() or public.is_president());

create policy "roles_president_manage"
on public.user_roles for all to authenticated
using (public.is_president())
with check (public.is_president());

-- 18. CTA POLICIES
create policy "ctas_read_president_or_assignee"
on public.ctas for select to authenticated
using (
  public.is_president()
  or exists(
    select 1 from public.cta_assignees a
    where a.cta_id=ctas.id and a.user_id=auth.uid()
  )
);

create policy "ctas_president_insert"
on public.ctas for insert to authenticated
with check (public.is_president() and created_by=auth.uid());

create policy "ctas_president_update"
on public.ctas for update to authenticated
using (public.is_president())
with check (public.is_president());

create policy "cta_assignees_read"
on public.cta_assignees for select to authenticated
using (public.is_president() or user_id=auth.uid());

create policy "cta_assignees_president_manage"
on public.cta_assignees for all to authenticated
using (public.is_president())
with check (public.is_president());

create policy "cta_comments_read"
on public.cta_comments for select to authenticated
using (
  public.is_president()
  or user_id=auth.uid()
  or exists(
    select 1 from public.cta_assignees a
    where a.cta_id=cta_comments.cta_id and a.user_id=auth.uid()
  )
);

create policy "cta_comments_add"
on public.cta_comments for insert to authenticated
with check (
  user_id=auth.uid()
  and (
    public.is_president()
    or exists(
      select 1 from public.cta_assignees a
      where a.cta_id=cta_comments.cta_id
      and a.user_id=auth.uid()
    )
  )
);

create policy "cta_activity_read"
on public.cta_activity for select to authenticated
using (
  public.is_president()
  or exists(
    select 1 from public.cta_assignees a
    where a.cta_id=cta_activity.cta_id
    and a.user_id=auth.uid()
  )
);

-- 19. WEEKLY REPORT POLICIES
create policy "reports_read_self_or_president"
on public.weekly_reports for select to authenticated
using (user_id=auth.uid() or public.is_president());

create policy "reports_insert_self"
on public.weekly_reports for insert to authenticated
with check (
  user_id=auth.uid()
  and portfolio_id=public.current_portfolio_id()
);

create policy "reports_update_self_draft"
on public.weekly_reports for update to authenticated
using (
  user_id=auth.uid()
  and status in ('draft','revision_requested')
)
with check (user_id=auth.uid());

create policy "reports_president_update"
on public.weekly_reports for update to authenticated
using (public.is_president())
with check (public.is_president());

create policy "report_reviews_read"
on public.report_reviews for select to authenticated
using (
  public.is_president()
  or exists(
    select 1 from public.weekly_reports r
    where r.id=report_reviews.report_id and r.user_id=auth.uid()
  )
);

create policy "report_reviews_president_insert"
on public.report_reviews for insert to authenticated
with check (public.is_president() and reviewer_id=auth.uid());

create policy "report_versions_read"
on public.report_versions for select to authenticated
using (
  public.is_president()
  or exists(
    select 1 from public.weekly_reports r
    where r.id=report_versions.report_id and r.user_id=auth.uid()
  )
);

create policy "report_versions_insert_owner"
on public.report_versions for insert to authenticated
with check (
  created_by=auth.uid()
  and exists(
    select 1 from public.weekly_reports r
    where r.id=report_versions.report_id and r.user_id=auth.uid()
  )
);

-- 20. ANNOUNCEMENT POLICIES
create policy "announcements_read_audience"
on public.announcements for select to authenticated
using (
 public.is_president()
 or (
  status='published'
  and (expires_at is null or expires_at>now())
  and (
   audience_type='all_eb'
   or (
    audience_type='selected_users'
    and auth.uid()=any(audience_user_ids)
   )
   or (
    audience_type='portfolio'
    and public.current_portfolio_id()=any(audience_portfolio_ids)
   )
  )
 )
);

create policy "announcements_president_manage"
on public.announcements for all to authenticated
using (public.is_president())
with check (public.is_president());

create policy "announcement_reads_self_or_president"
on public.announcement_reads for select to authenticated
using (user_id=auth.uid() or public.is_president());

create policy "announcement_reads_self_insert"
on public.announcement_reads for insert to authenticated
with check (user_id=auth.uid());

create policy "announcement_reads_self_update"
on public.announcement_reads for update to authenticated
using (user_id=auth.uid())
with check (user_id=auth.uid());

-- 21. MEETING POLICIES
create policy "meetings_read_participant_or_president"
on public.meetings for select to authenticated
using (
  public.is_president()
  or exists(
    select 1 from public.meeting_participants p
    where p.meeting_id=meetings.id and p.user_id=auth.uid()
  )
);

create policy "meetings_president_manage"
on public.meetings for all to authenticated
using (public.is_president())
with check (public.is_president());

create policy "participants_read"
on public.meeting_participants for select to authenticated
using (user_id=auth.uid() or public.is_president());

create policy "participants_president_manage"
on public.meeting_participants for all to authenticated
using (public.is_president())
with check (public.is_president());

create policy "agenda_read"
on public.meeting_agenda for select to authenticated
using (
  public.is_president()
  or exists(
    select 1 from public.meeting_participants p
    where p.meeting_id=meeting_agenda.meeting_id
    and p.user_id=auth.uid()
  )
);

create policy "agenda_president_manage"
on public.meeting_agenda for all to authenticated
using (public.is_president())
with check (public.is_president());

create policy "minutes_read"
on public.meeting_minutes for select to authenticated
using (
  public.is_president()
  or exists(
    select 1 from public.meeting_participants p
    where p.meeting_id=meeting_minutes.meeting_id
    and p.user_id=auth.uid()
  )
);

create policy "minutes_president_manage"
on public.meeting_minutes for all to authenticated
using (public.is_president())
with check (public.is_president());

create policy "meeting_actions_read"
on public.meeting_actions for select to authenticated
using (public.is_president() or owner_id=auth.uid());

create policy "meeting_actions_president_manage"
on public.meeting_actions for all to authenticated
using (public.is_president())
with check (public.is_president());

-- 22. CALENDAR POLICIES
create policy "calendar_read"
on public.calendar_events for select to authenticated
using (
  public.is_president()
  or portfolio_id is null
  or portfolio_id=public.current_portfolio_id()
);

create policy "calendar_president_manage"
on public.calendar_events for all to authenticated
using (public.is_president())
with check (public.is_president());

-- 23. KPI POLICIES
create policy "kpis_read_portfolio"
on public.kpis for select to authenticated
using (
  public.is_president()
  or portfolio_id=public.current_portfolio_id()
);

create policy "kpis_president_manage"
on public.kpis for all to authenticated
using (public.is_president())
with check (public.is_president());

create policy "kpi_entries_read_portfolio"
on public.kpi_entries for select to authenticated
using (
  public.is_president()
  or exists(
    select 1 from public.kpis k
    where k.id=kpi_entries.kpi_id
    and k.portfolio_id=public.current_portfolio_id()
  )
);

create policy "kpi_entries_owner_insert"
on public.kpi_entries for insert to authenticated
with check (
  recorded_by=auth.uid()
  and exists(
    select 1 from public.kpis k
    where k.id=kpi_entries.kpi_id
    and k.portfolio_id=public.current_portfolio_id()
  )
);

-- 24. RECOGNITION POLICIES
create policy "recognitions_read_published"
on public.recognitions for select to authenticated
using (
  public.is_president()
  or (is_published and recipient_id=auth.uid())
);

create policy "recognitions_president_manage"
on public.recognitions for all to authenticated
using (public.is_president())
with check (public.is_president());

-- 25. PULSE CHECK POLICIES
create policy "pulse_checks_read_active"
on public.pulse_checks for select to authenticated
using (
  public.is_president()
  or (
    is_active
    and (opens_at is null or opens_at<=now())
    and (closes_at is null or closes_at>=now())
  )
);

create policy "pulse_checks_president_manage"
on public.pulse_checks for all to authenticated
using (public.is_president())
with check (public.is_president());

create policy "pulse_responses_read_self_or_president"
on public.pulse_responses for select to authenticated
using (user_id=auth.uid() or public.is_president());

create policy "pulse_responses_insert_self"
on public.pulse_responses for insert to authenticated
with check (user_id=auth.uid());

create policy "pulse_responses_update_self"
on public.pulse_responses for update to authenticated
using (user_id=auth.uid())
with check (user_id=auth.uid());

-- 26. NOTIFICATION POLICIES
create policy "notifications_read_self"
on public.notifications for select to authenticated
using (user_id=auth.uid());

create policy "notifications_update_self"
on public.notifications for update to authenticated
using (user_id=auth.uid())
with check (user_id=auth.uid());

create policy "notifications_president_insert"
on public.notifications for insert to authenticated
with check (public.is_president());

-- 27. AUDIT LOG POLICIES
create policy "audit_logs_president_read"
on public.audit_logs for select to authenticated
using (public.is_president());

create policy "audit_logs_insert_actor"
on public.audit_logs for insert to authenticated
with check (actor_id=auth.uid());

-- 28. SECURE VP PROVISIONING
create or replace function public.provision_vp(
  invited_user_id uuid,
  invited_full_name text,
  invited_email text,
  invited_portfolio_code text
)
returns void
language plpgsql
security definer
set search_path=public
as $$
declare
  invited_portfolio_id uuid;
begin
  if not public.is_president() then
    raise exception 'President access required';
  end if;

  select id into invited_portfolio_id
  from public.portfolios
  where lower(code)=lower(invited_portfolio_code)
  limit 1;

  if invited_portfolio_id is null then
    raise exception 'Portfolio not found';
  end if;

  insert into public.profiles (id, full_name, email)
  values (invited_user_id, invited_full_name, invited_email)
  on conflict (id) do update
  set full_name=excluded.full_name,
      email=excluded.email,
      updated_at=now();

  insert into public.user_roles (user_id, role, portfolio_id)
  values (invited_user_id, 'vp', invited_portfolio_id)
  on conflict (user_id) do update
  set role='vp',
      portfolio_id=excluded.portfolio_id;
end;
$$;

revoke all on function public.provision_vp(uuid,text,text,text) from public;
grant execute on function public.provision_vp(uuid,text,text,text) to authenticated;

-- 29. SERVICE ROLE TABLE AND SEQUENCE GRANTS
-- Ensure server-side admin operations can provision accounts and manage tables.
grant usage on schema public to service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant all privileges on all functions in schema public to service_role;

-- 30. CTA WORKFLOWS
create or replace function public.is_cta_assignee(cta_id uuid)
returns boolean
language sql stable security definer
set search_path=public
as $$
  select exists(
    select 1 from public.cta_assignees
    where cta_assignees.cta_id=is_cta_assignee.cta_id
      and cta_assignees.user_id=auth.uid()
  );
$$;

-- 31. VP WEEKLY CTA + EVIDENCE WORKFLOW
create table if not exists public.cta_evidence (
  id uuid primary key default gen_random_uuid(),
  cta_id uuid not null references public.ctas(id) on delete cascade,
  uploaded_by uuid not null references public.profiles(id),
  file_name text not null,
  file_type text,
  file_size bigint,
  storage_path text not null,
  created_at timestamptz not null default now()
);

alter table public.cta_evidence enable row level security;

create policy "evidence_read_assignee_or_president"
on public.cta_evidence for select to authenticated
using (
  public.is_president()
  or uploaded_by=auth.uid()
  or public.is_cta_assignee(cta_id)
);

create policy "evidence_insert_assignee"
on public.cta_evidence for insert to authenticated
with check (
  uploaded_by=auth.uid()
  and public.is_cta_assignee(cta_id)
);

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values (
  'cta-evidence','cta-evidence',false,20971520,
  array['application/pdf','image/png','image/jpeg','image/webp','image/gif','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-excel','text/plain']
)
on conflict (id) do update set
  public=excluded.public,
  file_size_limit=excluded.file_size_limit,
  allowed_mime_types=excluded.allowed_mime_types;

create or replace function public.create_vp_cta(
  cta_title text,
  cta_description text,
  cta_expected_outcome text,
  cta_due_at timestamptz,
  cta_priority text,
  evidence_files jsonb default '[]'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path=public
as $$
declare
  new_cta_id uuid;
  vp_portfolio_id uuid;
  evidence jsonb;
begin
  if coalesce((auth.jwt() -> 'app_metadata' ->> 'role'),'') <> 'vp'
     and not exists(select 1 from public.user_roles where user_id=auth.uid() and role='vp') then
    raise exception 'VP access required';
  end if;

  select portfolio_id into vp_portfolio_id
  from public.user_roles
  where user_id=auth.uid()
  limit 1;

  insert into public.profiles (id,full_name,email)
  select id,
         coalesce(raw_user_meta_data->>'full_name', split_part(email,'@',1)),
         email
  from auth.users
  where id=auth.uid()
  on conflict (id) do update set
    full_name=excluded.full_name,
    email=excluded.email,
    updated_at=now();

  insert into public.ctas (
    title,description,cta_type,created_by,portfolio_id,priority,
    status,expected_outcome,due_at,requires_approval
  ) values (
    cta_title,cta_description,'weekly_commitment',auth.uid(),vp_portfolio_id,cta_priority,
    'submitted',cta_expected_outcome,cta_due_at,true
  ) returning id into new_cta_id;

  insert into public.cta_assignees (cta_id,user_id)
  values (new_cta_id,auth.uid())
  on conflict (cta_id,user_id) do nothing;

  if evidence_files is not null then
    for evidence in select * from jsonb_array_elements(evidence_files)
    loop
      insert into public.cta_evidence (
        cta_id,uploaded_by,file_name,file_type,file_size,storage_path
      ) values (
        new_cta_id,
        auth.uid(),
        evidence->>'file_name',
        evidence->>'file_type',
        nullif(evidence->>'file_size','')::bigint,
        evidence->>'storage_path'
      );
    end loop;
  end if;

  insert into public.cta_activity (cta_id,actor_id,action,new_value)
  values (new_cta_id,auth.uid(),'submitted',jsonb_build_object('status','submitted'));

  return new_cta_id;
end;
$$;

revoke all on function public.create_vp_cta(text,text,text,timestamptz,text,jsonb) from public;
grant execute on function public.create_vp_cta(text,text,text,timestamptz,text,jsonb) to authenticated;

create or replace function public.review_cta(
  cta_id uuid,
  review_status text,
  review_note text default null
)
returns void
language plpgsql
security definer
set search_path=public
as $$
declare
  old_status text;
begin
  if not public.is_president() then
    raise exception 'President access required';
  end if;
  if review_status not in ('under_review','revision_requested','completed','cancelled') then
    raise exception 'Invalid review status';
  end if;

  select status into old_status from public.ctas where id=cta_id;
  update public.ctas set status=review_status, updated_at=now() where id=cta_id;

  insert into public.cta_activity (cta_id,actor_id,action,old_value,new_value)
  values (
    cta_id,auth.uid(),'presidential_review',
    jsonb_build_object('status',old_status),
    jsonb_build_object('status',review_status,'note',review_note)
  );
end;
$$;

revoke all on function public.review_cta(uuid,text,text) from public;
grant execute on function public.review_cta(uuid,text,text) to authenticated;
