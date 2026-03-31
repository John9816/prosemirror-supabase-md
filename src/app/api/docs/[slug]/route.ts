import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export const runtime = "nodejs";

const paramsSchema = z.object({ slug: z.string().min(1) });

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = paramsSchema.parse(await context.params);

  const sb = supabaseAdmin();
  const { data, error } = await sb
    .from("documents")
    .select("slug, content_md, updated_at")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json(
      { slug, content_md: "", updated_at: null },
      { status: 200 },
    );
  }

  return NextResponse.json(data, { status: 200 });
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

  const expected = process.env.DOC_WRITE_KEY;
  if (!expected || body.data.write_key !== expected) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sb = supabaseAdmin();

  // Upsert by slug (requires unique constraint on documents.slug)
  const { data, error } = await sb
    .from("documents")
    .upsert(
      {
        slug,
        content_md: body.data.content_md,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "slug" },
    )
    .select("slug, updated_at")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, ...data }, { status: 200 });
}
