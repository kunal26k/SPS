// Compares two static exports (e.g. before/after moving content into JSON) page by page.
//
//   node scripts/check-content.mjs <before-folder> <after-folder>
//
// For index, about, academics, admissions and events-gallery it extracts, in document order:
//   - visible text (whitespace-collapsed, entities decoded, <script>/<style> excluded)
//   - every img src + alt, every a href, every inline background url(...)
//   - every element's tag and attributes ("markup" line), so structure changes show up too
// and prints "identical" or the first 20 differences. It also counts byte-level changes in the
// pages' own inline <script> blocks (Next's flight-data scripts, self.__next_f, are skipped:
// they embed the page HTML and legitimately differ in whitespace).
// Exit code 1 when anything differs.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const PAGES = ["index", "about", "academics", "admissions", "events-gallery"];
const NAMED = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ldquo: "“", rdquo: "”", lsquo: "‘", rsquo: "’", ndash: "–", mdash: "—", hellip: "…", middot: "·", bull: "•", copy: "©", times: "×" };

const decode = (s) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-zA-Z]+);/gi, (m, e) => {
    if (e[0] === "#") return String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return NAMED[e] ?? m;
  });
// Only ASCII whitespace collapses, so a non-breaking space is a real difference.
const collapse = (s) => s.replace(/[ \t\r\n\f]+/g, " ").trim();

export function extract(html) {
  const items = [];
  const scripts = [];
  const re = /<!--[\s\S]*?-->|<(script|style)\b([^>]*)>([\s\S]*?)<\/\1>|<([a-zA-Z][a-zA-Z0-9-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>|([^<]+)/g;
  let m;
  while ((m = re.exec(html))) {
    if (m[0].startsWith("<!--")) continue;
    if (m[1]) {
      if (m[1] === "script" && !m[3].startsWith("self.__next_f")) scripts.push(m[3]);
      continue;
    }
    if (m[4]) {
      const tag = m[4].toLowerCase();
      const attrs = {};
      for (const a of m[5].matchAll(/([^\s=>\/"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
        attrs[a[1]] = decode(a[2] ?? a[3] ?? a[4] ?? "");
      }
      if (tag === "img") items.push(`IMG ${attrs.src ?? ""} | alt="${attrs.alt ?? ""}"`);
      if (tag === "a") items.push(`A ${attrs.href ?? ""}`);
      if (attrs.style && /background/i.test(attrs.style)) {
        for (const u of attrs.style.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/g)) items.push(`BG ${u[1]}`);
      }
      // next's generated asset links (hashed filenames) would differ between builds, so skip <link>/<meta>
      if (tag !== "link" && tag !== "meta") {
        items.push(`MARKUP <${tag}${Object.entries(attrs).map(([k, v]) => ` ${k}="${v}"`).join("")}>`);
      }
      continue;
    }
    const t = collapse(decode(m[6]));
    if (t) items.push(`TEXT ${t}`);
  }
  return { items, scripts };
}

function diff(a, b) {
  const out = [];
  const n = Math.max(a.length, b.length);
  // Walk both lists; on a mismatch, resync on the next equal line (small look-ahead).
  let i = 0, j = 0;
  while ((i < a.length || j < b.length) && out.length < 20) {
    if (a[i] === b[j]) { i++; j++; continue; }
    let found = false;
    for (let k = 1; k <= 40 && !found; k++) {
      if (a[i + k] === b[j] && b[j] !== undefined) { for (let x = 0; x < k && out.length < 20; x++) out.push(`- ${a[i + x]}`); i += k; found = true; }
      else if (a[i] === b[j + k] && a[i] !== undefined) { for (let x = 0; x < k && out.length < 20; x++) out.push(`+ ${b[j + x]}`); j += k; found = true; }
    }
    if (!found) { if (i < a.length) out.push(`- ${a[i++]}`); if (j < b.length && out.length < 20) out.push(`+ ${b[j++]}`); }
  }
  void n;
  return out;
}

const KINDS = ["TEXT", "IMG", "A", "BG", "MARKUP"];

function main() {
  const [beforeDir, afterDir] = process.argv.slice(2);
  if (!beforeDir || !afterDir) {
    console.error("usage: node scripts/check-content.mjs <before-folder> <after-folder>");
    process.exit(2);
  }
  let failed = false;
  for (const page of PAGES) {
    const fa = join(beforeDir, `${page}.html`), fb = join(afterDir, `${page}.html`);
    if (!existsSync(fa) || !existsSync(fb)) { console.log(`${page}: MISSING (${existsSync(fa) ? "after" : "before"})`); failed = true; continue; }
    const A = extract(readFileSync(fa, "utf8")), B = extract(readFileSync(fb, "utf8"));
    const lines = [];
    for (const kind of KINDS) {
      const ka = A.items.filter((x) => x.startsWith(kind + " ")), kb = B.items.filter((x) => x.startsWith(kind + " "));
      const d = diff(ka, kb);
      if (d.length) lines.push(`  [${kind}] ${ka.length} before / ${kb.length} after`, ...d.map((x) => `    ${x}`));
    }
    let scriptChanges = 0;
    const sa = A.scripts, sb = B.scripts;
    if (sa.length !== sb.length) scriptChanges += Math.abs(sa.length - sb.length);
    for (let k = 0; k < Math.min(sa.length, sb.length); k++) if (sa[k] !== sb[k]) scriptChanges++;
    const counts = KINDS.map((k) => `${k.toLowerCase()}=${A.items.filter((x) => x.startsWith(k + " ")).length}`).join(" ");
    if (!lines.length && !scriptChanges) console.log(`${page}: identical (${counts}; ${sa.length} inline scripts, 0 changed)`);
    else {
      failed = true;
      console.log(`${page}: DIFFERENT (inline script changes: ${scriptChanges})`);
      lines.forEach((l) => console.log(l));
    }
  }
  process.exit(failed ? 1 : 0);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
