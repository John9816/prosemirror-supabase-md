"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { EditorState } from "prosemirror-state";
import { EditorView } from "prosemirror-view";
import { keymap } from "prosemirror-keymap";
import { baseKeymap, toggleMark, setBlockType } from "prosemirror-commands";
import { history, undo, redo } from "prosemirror-history";
import { dropCursor } from "prosemirror-dropcursor";
import { gapCursor } from "prosemirror-gapcursor";
import { schema, mdToDoc, docToMd } from "@/lib/markdown";

import "prosemirror-view/style/prosemirror.css";

type SaveState = "idle" | "saving" | "saved" | "error";

function debounce<A extends unknown[]>(fn: (...args: A) => void, ms: number) {
  let t: ReturnType<typeof setTimeout> | undefined;
  return (...args: A) => {
    if (t) clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

export function Editor({ slug }: { slug: string }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);

  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [lastSavedMd, setLastSavedMd] = useState<string>("");
  const [loaded, setLoaded] = useState(false);

  // local write key (so you can edit from your own browser). Put it in URL or localStorage.
  const writeKey = useMemo(() => {
    if (typeof window === "undefined") return "";
    const fromUrl = new URLSearchParams(window.location.search).get("key");
    const fromLs = window.localStorage.getItem("doc_write_key") || "";
    const key = fromUrl || fromLs;
    if (fromUrl) window.localStorage.setItem("doc_write_key", fromUrl);
    return key;
  }, []);

  const doSave = useMemo(
    () =>
      debounce<[string]>(async (content_md) => {
        if (!writeKey) {
          // No key: read-only mode.
          return;
        }
        setSaveState("saving");
        try {
          const res = await fetch(`/api/docs/${encodeURIComponent(slug)}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ content_md, write_key: writeKey }),
          });
          if (!res.ok) throw new Error(await res.text());
          setLastSavedMd(content_md);
          setSaveState("saved");
          setTimeout(() => setSaveState("idle"), 800);
        } catch {
          setSaveState("error");
        }
      }, 800),
    [slug, writeKey],
  );

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      const res = await fetch(`/api/docs/${encodeURIComponent(slug)}`);
      const json = await res.json();
      const md = (json?.content_md as string) || "";

      if (cancelled) return;
      setLastSavedMd(md);

      const state = EditorState.create({
        doc: mdToDoc(md),
        plugins: [
          history(),
          dropCursor(),
          gapCursor(),
          keymap({
            "Mod-z": undo,
            "Mod-y": redo,
            "Mod-Shift-z": redo,
            "Mod-b": toggleMark(schema.marks.strong),
            "Mod-i": toggleMark(schema.marks.em),
            "Mod-Alt-1": setBlockType(schema.nodes.heading, { level: 1 }),
            "Mod-Alt-2": setBlockType(schema.nodes.heading, { level: 2 }),
            "Mod-Alt-0": setBlockType(schema.nodes.paragraph),
          }),
          keymap(baseKeymap),
        ],
      });

      if (!hostRef.current) return;

      const view = new EditorView(hostRef.current, {
        state,
        dispatchTransaction(tr) {
          const nextState = view.state.apply(tr);
          view.updateState(nextState);

          if (!tr.docChanged) return;

          const mdNext = docToMd(nextState.doc);
          if (mdNext !== lastSavedMd) {
            doSave(mdNext);
          }
        },
      });

      viewRef.current = view;
      setLoaded(true);
    }

    boot();

    return () => {
      cancelled = true;
      viewRef.current?.destroy();
      viewRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, doSave]);

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-3">
        <div className="text-sm text-neutral-600">
          {writeKey ? (
            <span>
              Mode: <b>editable</b>
            </span>
          ) : (
            <span>
              Mode: <b>read-only</b> (add <code>?key=...</code> to edit)
            </span>
          )}
        </div>
        <div className="text-sm">
          {saveState === "saving" && <span>Saving…</span>}
          {saveState === "saved" && <span>Saved</span>}
          {saveState === "error" && (
            <span className="text-red-600">Save failed</span>
          )}
        </div>
      </div>

      <div className="rounded-lg border bg-white">
        <div
          ref={hostRef}
          className="ProseMirror px-4 py-3 min-h-[60vh] focus:outline-none"
        />
      </div>

      {!loaded && <div className="mt-3 text-sm text-neutral-500">Loading…</div>}

      <div className="mt-4 text-xs text-neutral-500">
        Shortcuts: <code>Ctrl/Cmd+B</code> bold, <code>Ctrl/Cmd+I</code> italic,
        <code> Ctrl/Cmd+Z</code> undo
      </div>
    </div>
  );
}
