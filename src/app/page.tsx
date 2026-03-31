import { Editor } from "@/components/Editor";

export default function Home() {
  const slug = process.env.DEFAULT_DOC_SLUG || "default";

  return (
    <div className="min-h-screen p-6 sm:p-10 bg-neutral-50">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-2xl font-semibold mb-2">ProseMirror + Supabase</h1>
        <p className="text-sm text-neutral-600 mb-6">
          Autosave Markdown via <code>/api/docs/{slug}</code>. To edit, open with
          <code>?key=YOUR_WRITE_KEY</code>.
        </p>
        <Editor slug={slug} />
      </div>
    </div>
  );
}
