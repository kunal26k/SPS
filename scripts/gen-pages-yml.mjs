// Generates .pages.yml (Pages CMS config, https://pagescms.org/docs/configuration/) from the
// content JSON files, so the CMS form always lists exactly the keys the JSON has.
//
//   node scripts/gen-pages-yml.mjs          writes .pages.yml at the repo root
//   node scripts/check-pages-yml.mjs        validates .pages.yml against the JSON files
//
// Rules (see the task brief): every JSON key gets a field in JSON order; no field without a key;
// no rich-text (it would rewrite HTML to Markdown); strings holding HTML, or used raw as
// {{{path}}} in a template, become `text` with a "keep the tags" note.
// Labels and descriptions can be refined in OVERRIDES below, then re-run the script.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(join(root, p), "utf8");

// ---------------------------------------------------------------------------------------------
// Everything editorial lives here.
// Path keys look like "<file id>:<json path>", where "[]" marks "every item of this list",
// e.g. "home:news.newsFaq[].nfPhoto".
// ---------------------------------------------------------------------------------------------
const OVERRIDES = {
  // Text shown on every "visible" toggle.
  visible: { label: "Show this section", description: "Turn off to hide the whole section on the website." },

  descriptions: {
    html: "Simple formatting allowed: <em>, <strong>, <br>, <a href=…>. Keep the tags as they are.",
    alt: "Describe the photo for people using screen readers.",
    link: "A page like /admissions, a section like #faq, a full https:// address, or tel:/mailto: for phone and email.",
    readonlyPhoto: "Set automatically when photos are processed.",
    albumId: "Short name used in the web address, lowercase-with-dashes. Don't change for existing albums.",
    // Exact-path descriptions (win over the generic ones above).
    byPath: {},
  },

  // Section-level and other exact-path labels.
  labels: {
    // Home
    "home:home": "Hero (top banner)",
    "home:pillars": "Three pillars",
    "home:glance": "At a glance",
    "home:about": "About the school",
    "home:academics": "Programs",
    "home:community-voices": "Community voices",
    "home:events": "Events strip",
    "home:principal": "Principal's message",
    "home:news": "News & events",
    "home:gallery": "Photo gallery",
    "home:admissions": "Admissions call-out",
    "home:testimonials": "Testimonials",
    "home:contact": "Contact",
    // About
    "about:header": "Page banner",
    "about:contact": "School contact",
    "about:principal": "Principal's office",
    "about:admissions": "Admissions at a glance",
    "about:help": "Help & feedback",
    "about:testimonials": "Testimonials",
    "about:ctaStrip": "Closing call-to-action strip",
    // Academics
    "academics:header": "Page banner",
    "academics:programs": "Programs",
    "academics:philosophy": "Teaching philosophy",
    "academics:subjects": "Subjects & streams",
    "academics:arts": "Arts, sports & clubs",
    "academics:support": "Student support",
    "academics:results": "Results & where graduates go",
    "academics:signature": "Signature programs",
    "academics:international": "International fellow",
    "academics:events": "Academic calendar",
    "academics:visit": "Campus visit",
    "academics:faq": "Questions parents ask",
    "academics:ctaStrip": "Closing call-to-action strip",
    // Admissions
    "admissions:openBar": "Admissions-open bar",
    "admissions:header": "Page banner",
    "admissions:why": "Why SPS",
    "admissions:process": "How to apply",
    "admissions:age": "Age criteria",
    "admissions:assessment": "Assessment",
    "admissions:visit": "Campus visit",
    "admissions:fees": "Fees",
    "admissions:after": "After you apply",
    "admissions:faq": "Admissions FAQ",
    "admissions:enquire": "Enquiry call-to-action",
    "admissions:stickWidget": "Floating enquiry widget",
    // Events & Gallery intro
    "events-gallery:header": "Page header",
    // Site settings
    "site:nav": "Top menu",
    "site:footer": "Footer",
    "site:nav.links": "Menu links",
    "site:footer.admissionsLinks": "Admissions links",
    // Albums
    "albums:albums": "Albums",
    "albums:albums[].id": "Web address name",
    "albums:albums[].cat": "Category",
    "albums:albums[].desc": "Description",
    "albums:albums[].photos": "Photos",
    "albums:albums[].photos[].w": "Width (px)",
    "albums:albums[].photos[].h": "Height (px)",
    "albums:albums[].photos[].thumb": "Thumbnail",
    "albums:albums[].photos[].src": "Photo file",
  },

  // Labels for a key wherever it appears.
  keyLabels: {
    num: "Number",
    av: "Avatar initials",
    sig: "Signature line",
    openQ: "Opening quote mark",
    mark: "Quote mark",
    quote: "Quote",
    attrib: "Attribution",
    stars: "Star rating",
    tourItem: "Role / contact line",
    pgPlusD: "Plus sign (hover)",
    pgNum: "Card number",
    pgChecks: "Checklist",
    pgPlusD2: "Plus sign",
    amberLink: "Highlighted button link",
    amberLabel: "Highlighted button label",
    outlLink: "Outline button link",
    outlLabel: "Outline button label",
    gstatNum: "Number",
    gstatLabel: "Label",
    evDate: "Date",
    crumb: "Breadcrumb",
    lede: "Intro line",
    headPhoto: "Banner photo",
    headPhotoAlt: "Banner photo alt text",
    headTag: "Banner tag line",
    ctaStrip: "Call-to-action strip",
    id: "ID",
    url: "Web address",
    mapEmbed: "Map embed code",
  },

  // For a list of objects: which child field shows in the collapsed summary
  // (default: the first plain string/text field).
  summaryField: {
    "albums:albums": "title",
    "albums:albums[].photos": "alt",
  },
};

// ---------------------------------------------------------------------------------------------
// Which JSON files go into the config, and in what sidebar shape.
// ---------------------------------------------------------------------------------------------
const FILES = {
  home: { path: "content/pages/home.json", template: "src/site/home/template.html" },
  about: { path: "content/pages/about.json" },
  academics: { path: "content/pages/academics.json", template: "src/site/academics/template.html" },
  admissions: { path: "content/pages/admissions.json", template: "src/site/admissions/template.html" },
  "events-gallery": { path: "content/pages/events-gallery.json" },
  albums: { path: "src/site/events/albums.json" },
  site: { path: "content/site.json" },
};

const HIDDEN_PATHS = new Set(); // ids ("<file>:<path>") to write with hidden: true

// Fields that are written by tooling, not by hand (a later step adds photo uploads).
const READONLY_PATHS = new Set([
  "albums:albums[].photos[].src",
  "albums:albums[].photos[].thumb",
  "albums:albums[].photos[].w",
  "albums:albums[].photos[].h",
]);

// The upload box on every album. scripts/process-photos.mjs (run by the site workflow) turns each item
// into a resized photo + thumbnail in `photos`, then empties this list.
const NEW_PHOTOS_FIELD = {
  name: "newPhotos",
  label: "Add photos",
  type: "object",
  description: "Upload photos here and save. A few minutes later they are resized, added to Photos above, and this list empties.",
  list: { collapsible: { collapsed: false, summary: "{index}. {caption}" } },
  fields: [
    { name: "photo", label: "Photo", type: "image", options: { media: "inbox" }, required: true },
    { name: "caption", label: "Caption", type: "string", description: OVERRIDES.descriptions.alt },
  ],
};

// Number fields that are currently `null` in the data.
const NULL_AS_NUMBER = new Set(["bookCount", "capacity", "vehicleCount"]);

// ---------------------------------------------------------------------------------------------
// Template analysis: which paths are printed raw ({{{...}}}) and so may carry HTML.
// ---------------------------------------------------------------------------------------------
const TAG = /\{\{\{([\s\S]*?)\}\}\}|\{\{([\s\S]*?)\}\}/g;

function rawPathsOf(templatePath) {
  const raw = new Set();
  const scopes = [""]; // "" = JSON root; "faq.items[]" = inside {{#each faq.items}}
  const resolve = (p) => {
    const scope = scopes[scopes.length - 1];
    if (p === "this") return scope;
    if (p.startsWith("this.")) return `${scope}.${p.slice(5)}`;
    return p;
  };
  const opened = [];
  for (const m of read(templatePath).matchAll(TAG)) {
    const isRaw = m[1] !== undefined;
    const inner = (m[1] ?? m[2]).trim();
    if (isRaw) raw.add(resolve(inner));
    else if (inner.startsWith("#each ")) {
      scopes.push(`${resolve(inner.slice(6).trim())}[]`);
      opened.push("each");
    } else if (inner.startsWith("#if ")) opened.push("if");
    else if (inner === "/each") {
      scopes.pop();
      opened.pop();
    } else if (inner === "/if") opened.pop();
  }
  return raw;
}

// ---------------------------------------------------------------------------------------------
// Labels
// ---------------------------------------------------------------------------------------------
const WORDS = { alt: "alt text", cta: "button", btn: "button", av: "avatar initials", img: "image", num: "number", url: "URL", seo: "SEO", q: "question" };

function humanise(key) {
  let k = key
    .replace(/^(pg|sp|subj|art)Card(?=\d)/, "card")
    .replace(/^pg(?=[A-Z])/, "")
    .replace(/^subj(?=[A-Z])/, "")
    .replace(/^admCta(\d)Cta/, "button$1")
    .replace(/^adm(?=[A-Z])/, "admissions")
    .replace(/^newsCta/, "banner")
    .replace(/^nfItem(\d)/, "item$1")
    .replace(/^nf(?=[A-Z])/, "")
    .replace(/^gi(\d)Text$/, "image$1Caption")
    .replace(/^gi(\d)Image/, "image$1")
    .replace(/^testi(\d)/, "testimonial$1")
    .replace(/^marqueeItem(\d)/, "scrollingWord$1")
    .replace(/Ci(?=Icon)/, "");
  const words = k
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([A-Za-z])(\d)/g, "$1 $2")
    .replace(/(\d)([A-Za-z])/g, "$1 $2")
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((w) => WORDS[w.toLowerCase()] ?? w.toLowerCase());
  const text = words.join(" ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// ---------------------------------------------------------------------------------------------
// Inference
// ---------------------------------------------------------------------------------------------
const IMAGE_EXT = /\.(jpe?g|png|webp|svg|gif)$/i;
const HAS_HTML = /<[a-zA-Z/]|&[#a-zA-Z0-9]+;/;
const typeOf = (v) => (v === null ? "null" : Array.isArray(v) ? "array" : typeof v);

function unionKeys(objects) {
  const keys = [];
  const seen = new Set();
  for (const o of objects) {
    for (const k of Object.keys(o)) {
      if (!seen.has(k)) {
        seen.add(k);
        keys.push(k);
      }
    }
  }
  return keys;
}

function ctxFor(fileId) {
  return { fileId, raw: FILES[fileId].template ? rawPathsOf(FILES[fileId].template) : new Set(), albumCats: [] };
}

function inferFields(objects, parentPath, ctx) {
  return unionKeys(objects).map((key) => {
    const values = objects.filter((o) => Object.prototype.hasOwnProperty.call(o, key)).map((o) => o[key]);
    return inferField(key, values, parentPath ? `${parentPath}.${key}` : key, ctx);
  });
}

function inferField(key, values, path, ctx) {
  const id = `${ctx.fileId}:${path}`;
  if (id === "albums:albums[].newPhotos") return NEW_PHOTOS_FIELD; // always [] in the data, so it cannot be inferred
  const present = values.filter((v) => v !== null);
  const kinds = new Set(present.map(typeOf));
  if (kinds.size > 1) throw new Error(`Mixed types at ${id}: ${[...kinds].join(", ")}`);
  const kind = [...kinds][0] ?? "null";

  const field = { name: key, label: OVERRIDES.labels[id] ?? OVERRIDES.keyLabels[key] ?? humanise(key), type: "string" };
  let description = OVERRIDES.descriptions.byPath[id];
  const generic = (d) => (description === undefined ? (description = d) : undefined);

  if (key === "visible" && kind === "boolean") {
    field.label = OVERRIDES.visible.label;
    generic(OVERRIDES.visible.description);
  }

  if (kind === "array") {
    const elements = present.flat();
    const itemPath = `${path}[]`;
    const elementKinds = new Set(elements.map(typeOf));
    if (elementKinds.size > 1) throw new Error(`Mixed list items at ${id}: ${[...elementKinds].join(", ")}`);
    if (elementKinds.has("object")) {
      field.type = "object";
      const fields = inferFields(elements, itemPath, ctx);
      const wanted = OVERRIDES.summaryField[id];
      const summaryName =
        wanted ?? fields.find((f) => (f.type === "string" || f.type === "text") && !f.readonly)?.name ?? null;
      field.list = {
        collapsible: { collapsed: true, summary: summaryName ? `{index}. {${summaryName}}` : "{index}" },
      };
      field.fields = fields;
    } else {
      const item = inferScalar(key, elements, itemPath, ctx, id);
      Object.assign(field, item.props);
      field.list = true;
      if (item.description) generic(item.description);
    }
  } else if (kind === "object") {
    field.type = "object";
    field.fields = inferFields(present, path, ctx);
  } else {
    const effective = kind === "null" ? (NULL_AS_NUMBER.has(key) ? "number" : "string") : kind;
    const item = inferScalar(key, present, path, ctx, id, effective);
    Object.assign(field, item.props);
    if (item.description) generic(item.description);
  }

  if (/(^alt$|Alt$)/.test(key)) generic(OVERRIDES.descriptions.alt);
  if (/(link|href)\d*$/i.test(key)) generic(OVERRIDES.descriptions.link);
  if (description !== undefined) field.description = description;

  // Re-order so the output is stable and readable.
  const { name, label, type, ...rest } = field;
  const ordered = { name, label, type };
  if (rest.description !== undefined) ordered.description = rest.description;
  if (rest.readonly) ordered.readonly = true;
  // A "Show this section" toggle defaults to on: Pages CMS drops empty values on save, and
  // scripts/fill-empty-fields.mjs restores a missing `visible` from this default.
  if (key === "visible" && type === "boolean") ordered.default = true;
  if (HIDDEN_PATHS.has(id)) ordered.hidden = true;
  for (const k of ["list", "options", "fields"]) if (rest[k] !== undefined) ordered[k] = rest[k];
  return ordered;
}

function inferScalar(key, values, path, ctx, id, forcedKind) {
  const kind = forcedKind ?? typeOf(values[0] ?? null);
  const props = {};
  let description;
  const itemId = `${ctx.fileId}:${path}`;

  if (kind === "boolean") return { props: { type: "boolean" } };

  if (kind === "number") {
    props.type = "number";
    if (READONLY_PATHS.has(itemId)) {
      props.readonly = true;
      description = OVERRIDES.descriptions.readonlyPhoto;
    }
    return { props, description };
  }

  // strings
  if (ctx.fileId === "albums" && itemId === "albums:albums[].date") {
    return { props: { type: "date", options: { format: "yyyy-MM-dd" } } };
  }
  if (ctx.fileId === "albums" && itemId === "albums:albums[].cat") {
    return { props: { type: "select", options: { values: [...new Set(values)] } } };
  }
  if (itemId === "albums:albums[].id") return { props: { type: "string" }, description: OVERRIDES.descriptions.albumId };
  if (READONLY_PATHS.has(itemId)) {
    return { props: { type: "string", readonly: true }, description: OVERRIDES.descriptions.readonlyPhoto };
  }

  const nonEmpty = values.filter((v) => v !== "");
  if (nonEmpty.length && nonEmpty.every((v) => IMAGE_EXT.test(v))) {
    const media = nonEmpty.every((v) => v.replace(/^\//, "").startsWith("uploads/")) ? "uploads" : "photos";
    return { props: { type: "image", options: { media } } };
  }

  const html = values.some((v) => HAS_HTML.test(v)) || ctx.raw.has(path);
  if (html) return { props: { type: "text" }, description: OVERRIDES.descriptions.html };
  const longest = Math.max(0, ...values.map((v) => v.length));
  return { props: { type: longest > 90 ? "text" : "string" } };
}

// ---------------------------------------------------------------------------------------------
// Build the config object
// ---------------------------------------------------------------------------------------------
function fileEntry(fileId, name, label, extra = {}) {
  const ctx = ctxFor(fileId);
  const data = JSON.parse(read(FILES[fileId].path));
  const fields = inferFields([data], "", ctx);
  return { name, label, type: "file", path: FILES[fileId].path, ...extra, fields };
}

const config = {
  media: [
    { name: "photos", label: "Photos", input: "public/photos", output: "/photos", categories: ["image"] },
    { name: "uploads", label: "Uploads", input: "public/uploads", output: "/uploads", categories: ["image"] },
    { name: "inbox", label: "Photo inbox", input: "public/uploads/inbox", output: "/uploads/inbox", categories: ["image"] },
  ],
  content: [
    {
      name: "pages",
      label: "Pages",
      type: "group",
      icon: "News01",
      items: [
        fileEntry("home", "home", "Home", { icon: "Home01" }),
        fileEntry("about", "about", "About"),
        fileEntry("academics", "academics", "Academics"),
        fileEntry("admissions", "admissions", "Admissions"),
        fileEntry("events-gallery", "events-gallery", "Events & Gallery intro"),
      ],
    },
    fileEntry("albums", "albums", "Event albums", { icon: "Image01" }),
    {
      name: "site-settings",
      label: "Site settings",
      type: "group",
      icon: "Settings01",
      items: [
        fileEntry("site", "site", "Menu & footer"),
      ],
    },
  ],
};

// ---------------------------------------------------------------------------------------------
// YAML writer for the subset used here (maps, block lists of maps, scalars, flow lists of scalars)
// ---------------------------------------------------------------------------------------------
const RESERVED = /^(true|false|yes|no|on|off|null|y|n|~)$/i;
function scalar(v) {
  if (typeof v === "boolean" || typeof v === "number") return String(v);
  if (/^[A-Za-z][A-Za-z0-9_\-]*( [A-Za-z0-9_\-]+)*$/.test(v) && !RESERVED.test(v)) return v;
  return JSON.stringify(v);
}

function emitMap(obj, indent) {
  const pad = " ".repeat(indent);
  const out = [];
  for (const [k, v] of Object.entries(obj)) {
    if (Array.isArray(v)) {
      if (v.every((x) => typeof x !== "object")) out.push(`${pad}${k}: [${v.map(scalar).join(", ")}]`);
      else {
        out.push(`${pad}${k}:`);
        for (const item of v) {
          const lines = emitMap(item, indent + 4);
          lines[0] = `${pad}  - ${lines[0].slice(indent + 4)}`;
          out.push(...lines);
        }
      }
    } else if (v !== null && typeof v === "object") {
      out.push(`${pad}${k}:`, ...emitMap(v, indent + 2));
    } else out.push(`${pad}${k}: ${scalar(v)}`);
  }
  return out;
}

const header = [
  "# Pages CMS configuration — https://pagescms.org/docs/configuration/",
  "# Generated by scripts/gen-pages-yml.mjs — edit the script, not this file.",
  "",
];
writeFileSync(join(root, ".pages.yml"), [...header, ...emitMap(config, 0), ""].join("\n"));
console.log("wrote .pages.yml");
