# VVN OS

Private President + EB workspace for AIESEC in VVN.

## Stack
- Next.js App Router + TypeScript
- Supabase Auth + PostgreSQL + Row Level Security
- Vercel deployment

## 1. Create Supabase project
Create a project at https://supabase.com. In **Project Settings → API**, copy the project URL, publishable/anon key and service-role key.

## 2. Configure environment
Copy `.env.example` to `.env.local` and fill in the values. Never expose `SUPABASE_SERVICE_ROLE_KEY` to browser code or commit `.env.local`.

## 3. Apply database migration
In Supabase → SQL Editor, run `supabase/migrations/0001_initial_schema.sql`.

## 4. Create the first President
In Supabase → Authentication → Users, invite/create the President user. Copy that user's UUID. In SQL Editor, run:

```sql
insert into public.profiles (id, full_name, email)
select id, coalesce(raw_user_meta_data->>'full_name', split_part(email, '@', 1)), email
from auth.users where id = 'PASTE-AUTH-USER-UUID';

insert into public.user_roles (user_id, role)
values ('PASTE-AUTH-USER-UUID', 'president');
```

Then sign in at `/login`.

## 5. Run locally
```bash
npm install
npm run dev
```

Open http://localhost:3000.

## 6. Invite EB members
Sign in as President. The invitation endpoint is `POST /api/admin/invite` and requires a President session. Example request body:

```json
{
  "email": "vp@example.com",
  "fullName": "VP Name",
  "role": "vp",
  "portfolioCode": "BD"
}
```

The endpoint sends a Supabase invitation and assigns the selected portfolio. Configure the Supabase Auth email templates and allowed redirect URLs (`http://localhost:3000/**` and your production domain) before inviting people.

## 7. Deploy to Vercel
Push this repository to GitHub, import it into Vercel, add the four environment variables from `.env.example`, and deploy. Set `NEXT_PUBLIC_APP_URL` to your production URL and add that URL to Supabase Auth redirect allow-list.

## Security notes
- Public sign-up is not implemented. Users must be invited.
- Role checks happen server-side and database access is additionally protected by RLS.
- The service-role key is used only in the server-side invite route.
- The first President is bootstrapped manually to avoid a public privilege-escalation path.
- This is the foundation milestone. The dashboard counts are live database queries; the operational CRUD screens for CTAs, reports, meetings, announcements and KPIs are subsequent milestones.
