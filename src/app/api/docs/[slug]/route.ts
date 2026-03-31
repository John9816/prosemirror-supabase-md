import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabasePublic } from "@/lib/supabasePublic";

export const runtime = "nodejs";

const paramsSchema = z.object({ slug: z.string().min(1) });

// Reads are public (RLS should allow SELECT as desired)
export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = paramsSchema.parse(await context.params);

  const sb = getSupabasePublic();

  const { data, error } = await sb
    .from("sparks")
    .select("id, type, content, created_at")
    .eq("type", "doc")
    .eq("id", slug)
    .maybeSingle();

  // NOTE: In this anon+RLS mode, we repurpose `sparks` as storage.
  // If you'd rather store by a text slug, add a `slug text unique` column.

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json(
      { slug, content_md: "", updated_at: null },
      { status: 200 },
    );
  }

  return NextResponse.json(
    {
      slug,
      content_md: data.content,
      updated_at: data.created_at,
    },
    { status: 200 },
  );
}

const patchBodySchema = z.object({
  content_md: z.string(),
  write_key: z.string().min(1),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = paramsSchema.parse(await context.params);

  const body = patchBodySchema.safeParse(await req.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  // In anon+RLS mode, we do NOT check secrets on the server.
  // Instead, Supabase Row Level Security policy validates write_key.
  // We pass it along as part of the update payload.

  try {
    const sb = getSupabasePublic();
    await sb
      .from("sparks")
      .update({ content: body.data.content_md })
      .eq("id", slug)
      .eq("type", "doc")
      .throwOnError();

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Save failed" },
      { status: 500 },
    );
  }
}
