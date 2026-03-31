# prosemirror-supabase-md (anon + RLS)

Next.js (App Router) + **native ProseMirror** editor that autosaves **Markdown** to Supabase using **anon key + Row Level Security**.

This mode avoids `SUPABASE_SERVICE_ROLE_KEY` entirely.

## Important: your current table `sparks`

You shared this schema:

```sql
create table public.sparks (
 id uuid default gen_random_uuid() primary key,
 user_id uuid references public.users(id) not null,
 type text not null default 'text',
 content text not null,
 created_at timestamp with time zone default timezone('utc'::text, now()) not null
);
```

Two blockers for *no-login* editing:

1) `user_id` is **NOT NULL** and references `public.users(id)` — without auth, we don't have a valid user_id.
2) To authorize edits, we need a place to store/verify a `write_key` (edit password).

### Recommended fix (minimal)

Create a separate table dedicated to docs, e.g. `public.documents`:

```sql
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  content_md text not null default '',
  write_key text not null,
  updated_at timestamptz not null default now()
);
```

Enable RLS + policies:

```sql
alter table public.documents enable row level security;

-- public read (optional)
create policy "documents_select_public"
on public.documents
for select
to anon
using (true);

-- update allowed only when write_key matches a header (recommended) OR a passed value
-- Simplest: pass write_key in request body and compare via a SECURITY DEFINER RPC (best)
```

## Env vars

Copy `.env.example` to `.env.local`:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `DEFAULT_DOC_SLUG` (optional)

## What I need from you

Because your existing `sparks` table requires `user_id`, we cannot safely write to it anonymously.

Tell me which you prefer:

A) Create a new `documents` table (recommended)
B) Relax `sparks.user_id` (make nullable) + add `write_key` column + RLS policies

Once you pick, I'll update the code + give you the exact SQL + policies.
