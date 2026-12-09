// Tiny template renderer for the page bodies in src/site/<page>/template.html.
// Content lives in content/pages/<page>.json; this file only fills the blanks.
//
//   {{path.to.value}}      value, HTML-escaped (& < > ")
//   {{{path.to.value}}}    value as raw HTML (rich text containing <strong>, <a>, <br>, <em> ...)
//   {{#each path}}...{{/each}}   repeat for every entry of a list; inside, {{this.field}} /
//                                {{{this.field}}} read the entry, and {{this}} is the entry
//                                itself when the list holds plain strings. Loops may nest.
//   {{#if path}}...{{/if}}  render the block only when the value is truthy
//
// A path starts at the top of the page's JSON ("programs.title"), or with "this." inside a loop.
// A missing value renders as blank (an {{#each}} over a missing list repeats nothing), because
// Pages CMS removes a field from the JSON when an admin leaves it empty. Typos in field names are
// caught by scripts/check-pages-yml.mjs instead. A value of the wrong type still throws.

type Node =
  | { kind: "text"; text: string }
  | { kind: "var"; path: string; raw: boolean }
  | { kind: "each"; path: string; body: Node[] }
  | { kind: "if"; path: string; body: Node[] };

const TAG = /\{\{\{([\s\S]*?)\}\}\}|\{\{([\s\S]*?)\}\}/g;

function parse(template: string): Node[] {
  const root: Node[] = [];
  const stack: { kind: "each" | "if"; body: Node[] }[] = [];
  const current = () => (stack.length ? stack[stack.length - 1].body : root);
  let last = 0;
  for (const m of template.matchAll(TAG)) {
    const index = m.index ?? 0;
    if (index > last) current().push({ kind: "text", text: template.slice(last, index) });
    last = index + m[0].length;
    const raw = m[1] !== undefined;
    const inner = (m[1] ?? m[2]).trim();
    if (raw) {
      current().push({ kind: "var", path: inner, raw: true });
    } else if (inner.startsWith("#each ") || inner.startsWith("#if ")) {
      const kind = inner.startsWith("#each ") ? "each" : "if";
      const node = { kind, path: inner.slice(kind.length + 2).trim(), body: [] as Node[] } as Node & { body: Node[] };
      current().push(node);
      stack.push(node as { kind: "each" | "if"; body: Node[] });
    } else if (inner === "/each" || inner === "/if") {
      const open = stack.pop();
      if (!open || `/${open.kind}` !== inner) throw new Error(`Template error: unexpected {{${inner}}}`);
    } else {
      current().push({ kind: "var", path: inner, raw: false });
    }
  }
  if (stack.length) throw new Error(`Template error: unclosed {{#${stack[stack.length - 1].kind}}}`);
  if (last < template.length) root.push({ kind: "text", text: template.slice(last) });
  return root;
}

function lookup(path: string, root: unknown, scope: unknown): unknown {
  if (path === "this") return scope;
  const parts = path.split(".");
  let value: unknown = root;
  if (parts[0] === "this") {
    value = scope;
    parts.shift();
  }
  for (const part of parts) {
    if (value === null || typeof value !== "object" || !(part in value)) return undefined;
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}

const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

function render(nodes: Node[], root: unknown, scope: unknown): string {
  let out = "";
  for (const n of nodes) {
    if (n.kind === "text") {
      out += n.text;
    } else if (n.kind === "var") {
      const v = lookup(n.path, root, scope) ?? "";
      if (typeof v !== "string" && typeof v !== "number") {
        throw new Error(`Content error: "${n.path}" must be text or a number, found ${v === null ? "null" : typeof v}`);
      }
      out += n.raw ? String(v) : escapeHtml(String(v));
    } else if (n.kind === "if") {
      if (lookup(n.path, root, scope)) out += render(n.body, root, scope);
    } else {
      const list = lookup(n.path, root, scope) ?? [];
      if (!Array.isArray(list)) throw new Error(`Content error: "${n.path}" must be a list`);
      for (const item of list) out += render(n.body, root, item);
    }
  }
  return out;
}

export function renderTemplate(template: string, data: object): string {
  return render(parse(template), data, data);
}
