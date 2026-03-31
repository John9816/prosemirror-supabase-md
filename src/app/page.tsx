import { Editor } from "@/components/Editor";

export default function Home() {
  // In anon+RLS mode this is treated as sparks.id (uuid string).
  const slug = process.env.DEFAULT_DOC_SLUG || "00000000-0000-0000-0000-000000000000";

  return (
    <div className="min-h-screen p-6 sm:p-10 bg-neutral-50">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-semibold mb-2">ProseMirror + Supabase (anon + RLS)</h1>
        <p className="text-sm text-neutral-600 mb-6">
          Autosave Markdown. To edit, open with <code>?key=...</code>.
        </p>
        <Editor slug={slug} />
      </div>
    </div>
  );
}
