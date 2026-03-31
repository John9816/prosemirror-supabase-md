# prosemirror-supabase-md

Next.js (App Router) + **native ProseMirror** editor that **autosaves Markdown** to Supabase.

## What you get

- ProseMirror editor (basic schema + lists)
- Markdown import/export using `prosemirror-markdown`
- Autosave (debounced) via `PATCH /api/docs/:slug`
- Read-only mode by default; add `?key=...` to enable saving

## 1) Create the Supabase table

Create a table named `documents` (SQL editor):

```sql
create extension if not exists pgcrypto;

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  content_md text not null default '',
  updated_at timestamptz not null default now()
);
```

## 2) Configure env vars

Copy `.env.example` to `.env.local` and fill:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only)
- `DOC_WRITE_KEY` (a long random string)
- `DEFAULT_DOC_SLUG` (optional)

## 3) Run locally

```bash
npm run dev
```

Open:
- Read-only: <http://localhost:3000>
- Editable: <http://localhost:3000/?key=YOUR_DOC_WRITE_KEY>

## Notes / caveats

- This is **not** real-time multi-user collaboration.
- With no login, the `DOC_WRITE_KEY` acts like an "edit password".
- For images/uploads, add an object storage bucket and store URLs in Markdown.
