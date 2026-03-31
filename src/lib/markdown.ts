import { defaultMarkdownParser, defaultMarkdownSerializer } from "prosemirror-markdown";
import type { Node as PMNode } from "prosemirror-model";
import { schema } from "@/lib/schema";

export function mdToDoc(markdown: string): PMNode {
  // Note: defaultMarkdownParser is tied to prosemirror-schema-basic.
  // Our schema is basic+lists, so this works for common Markdown.
  return defaultMarkdownParser.parse(markdown || "");
}

export function docToMd(doc: PMNode): string {
  return defaultMarkdownSerializer.serialize(doc);
}

export { schema };
