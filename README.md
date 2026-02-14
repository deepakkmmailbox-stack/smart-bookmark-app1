Smart Bookmark App

Private, real‑time bookmarks with Next.js (App Router), Supabase (Auth/DB/Realtime), and Tailwind CSS.

Tech
- Next.js App Router + TypeScript
- Supabase Auth (Google OAuth only), Database, Realtime
- Tailwind CSS

Local Setup
- Clone this repo and install deps:

```
npm install
```

- Create a Supabase project and set up Google OAuth (Authentication → Providers → Google). Add your Vercel domain and http://localhost:3000 to Authorized Redirect URIs with /auth/callback appended (e.g., http://localhost:3000/auth/callback).

- Copy .env.example to .env.local and set:

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

- Create database objects and policies (SQL → New query):

```
-- Enable the 'extensions' schema if needed
create extension if not exists pgjwt;
create extension if not exists pgcrypto;

-- Bookmarks table
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  url text not null,
  created_at timestamptz not null default now()
);

alter table public.bookmarks enable row level security;

-- Policies
create policy "Users can read their own bookmarks"
  on public.bookmarks for select
  using (auth.uid() = user_id);

create policy "Users can insert their own bookmarks"
  on public.bookmarks for insert
  with check (auth.uid() = user_id)
  -- If inserting from the client without setting user_id explicitly,
  -- you can use a trigger or set default with auth.uid(). For simplicity,
  -- we will set user_id in the insert via the JWT.
;

create policy "Users can delete their own bookmarks"
  on public.bookmarks for delete
  using (auth.uid() = user_id);
```

- If you prefer not to send user_id from the client, add this trigger so inserts default to auth.uid():

```
create function public.set_user_id() returns trigger as $$
begin
  if new.user_id is null then
    new.user_id = auth.uid();
  end if;
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists set_user_id_before_insert on public.bookmarks;
create trigger set_user_id_before_insert
before insert on public.bookmarks
for each row execute function public.set_user_id();
```

- Enable Realtime for the public schema or bookmarks table (Database → Replication → Configure → add public.bookmarks).

- Start dev:

```
npm run dev
```

Deploy on Vercel
- Import the repo into Vercel.
- Add environment variables in Project Settings → Environment Variables:
  - NEXT_PUBLIC_SUPABASE_URL
  - NEXT_PUBLIC_SUPABASE_ANON_KEY
- Set your Supabase Auth redirect URL to https://<your-vercel-domain>/auth/callback.
- Deploy.

Notes on Auth
- The app uses @supabase/ssr to manage cookies/session across server components and middleware. The /auth/callback route exchanges the OAuth code for a session.
- The client subscribes to Realtime with a filter on user_id to ensure each user only sees their own events.

Problems Encountered and How They Were Solved
- PowerShell blocked NPX scripts (ExecutionPolicy): The environment prevented running npx.ps1. Instead of relying on create-next-app, the project files were scaffolded directly to avoid the restriction.
- Interactive scaffold prompt (React Compiler): Newer create-next-app versions introduced a prompt that complicates non‑interactive automation. Manual scaffolding avoids this and yields a minimal, predictable setup.
- Auth session with App Router: Ensuring cookies are refreshed required middleware that calls supabase.auth.getUser(). Using @supabase/ssr with cookie adapters keeps the session in sync for both server and client.
- Realtime scope: To prevent cross‑user updates in Realtime, the client uses a filtered channel (filter: user_id=eq.<uid>) and RLS enforces per‑user access on the table.

What’s Implemented
- Google‑only sign in/out
- Add bookmark (title + URL, with URL normalization)
- Private per‑user bookmarks
- Realtime updates across tabs
- Delete bookmark (own entries only)

Folder Overview
- app/ – App Router pages and routes (including /auth/callback)
- components/ – Auth and bookmark UI
- lib/supabase – Supabase client helpers (server + browser)
- Tailwind setup – tailwind.config.ts, postcss.config.mjs, app/globals.css

Testing
- Type check: `npm run typecheck`
- Lint: `npm run lint`
- Build: `npm run build`

Supabase Security Checklist
- Row‑level security policies only permit a user to read/insert/delete their own rows.
- Realtime subscription filtered by user_id.
- No secrets committed; only anon key and URL are required as public env vars.
