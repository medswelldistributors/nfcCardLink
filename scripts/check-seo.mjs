#!/usr/bin/env node
// SEO guard (brief 9.3/9.4). Scans out/**/*.html and asserts, for every INDEXABLE page:
//   one <h1>; a unique <title> of 20–70 characters; a meta description of 50–160 characters; an absolute canonical on
//   https://medswelldistributors.in equal to the page's own path; og:title/description/url/image and twitter:card;
//   a non-empty alt on every <img>; JSON-LD that parses. Every indexable page must be in sitemap.xml and every
//   sitemap URL must have a page. Pages with a noindex robots tag are not indexable and are only checked for that.
// Usage: node scripts/check-seo.mjs [outDir=out]
import fs from "node:fs";
import path from "node:path";

const OUT = process.argv[2] || "out";
const ORIGIN = "https://medswelldistributors.in";
const SKIP = (rel) => rel.startsWith("_next/") || rel === "404.html" || rel === "_not-found.html" || rel === "product-fallback.html" || rel === "login.html" || rel.startsWith("admin/");

const failures = new Map(); // rule → messages
const fail = (rule, msg) => failures.set(rule, [...(failures.get(rule) ?? []), msg]);

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}
const decode = (s) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)));
const attr = (tag, name) => {
  const m = new RegExp(`\\s${name}="([^"]*)"`, "i").exec(tag);
  return m ? decode(m[1]) : null;
};
const metaContent = (head, key, value) => {
  for (const m of head.matchAll(/<meta\s[^>]*>/gi)) if (attr(m[0], key) === value) return attr(m[0], "content");
  return null;
};

const files = walk(OUT)
  .map((f) => path.relative(OUT, f).split(path.sep).join("/"))
  .filter((rel) => rel.endsWith(".html") && !SKIP(rel));

const titles = new Map();
const indexable = new Set();
let noindexCount = 0;

for (const rel of files) {
  const pagePath = rel === "index.html" ? "/" : `/${rel.slice(0, -".html".length)}`;
  const html = fs.readFileSync(path.join(OUT, rel), "utf8");
  const head = html.slice(0, html.indexOf("</head>") + 7);
  const robots = metaContent(head, "name", "robots");
  if (robots && /noindex/i.test(robots)) {
    noindexCount++;
    continue;
  }
  indexable.add(pagePath);

  // Visible markup only: drop scripts (RSC payload, JSON-LD) before counting tags.
  const body = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");

  const h1 = (body.match(/<h1[\s>]/gi) ?? []).length;
  if (h1 !== 1) fail("one <h1>", `${pagePath}: ${h1}`);

  const t = /<title>([\s\S]*?)<\/title>/i.exec(head);
  const title = t ? decode(t[1]).trim() : "";
  if (title.length < 20 || title.length > 70) fail("title 20–70 chars", `${pagePath}: ${title.length} "${title}"`);
  titles.set(title, [...(titles.get(title) ?? []), pagePath]);

  const desc = metaContent(head, "name", "description") ?? "";
  if (desc.length < 50 || desc.length > 160) fail("description 50–160 chars", `${pagePath}: ${desc.length} "${desc}"`);

  const canon = /<link\s[^>]*rel="canonical"[^>]*>/i.exec(head);
  const href = canon ? attr(canon[0], "href") : null;
  const expected = pagePath === "/" ? [ORIGIN, `${ORIGIN}/`] : [`${ORIGIN}${pagePath}`];
  if (!href || !expected.includes(decodeURI(href))) fail("absolute self canonical", `${pagePath}: ${href}`);

  for (const p of ["og:title", "og:description", "og:url", "og:image"]) if (!metaContent(head, "property", p)) fail(`${p} present`, pagePath);
  if (!metaContent(head, "name", "twitter:card")) fail("twitter:card present", pagePath);

  for (const m of body.matchAll(/<img\s[^>]*>/gi)) {
    const alt = attr(m[0], "alt");
    if (!alt || !alt.trim()) fail("non-empty img alt", `${pagePath}: ${m[0].slice(0, 120)}`);
  }

  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) {
    try {
      JSON.parse(m[1]);
    } catch (e) {
      fail("JSON-LD parses", `${pagePath}: ${e.message}`);
    }
  }
}

for (const [title, pages] of titles) if (pages.length > 1) fail("unique title", `"${title}": ${pages.join(", ")}`);

// Sitemap ↔ pages
const smFile = path.join(OUT, "sitemap.xml");
const sm = fs.existsSync(smFile) ? fs.readFileSync(smFile, "utf8") : "";
const smPaths = new Set(
  [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => {
    const u = new URL(decode(m[1]));
    if (u.origin !== ORIGIN) fail("sitemap on the real domain", u.href);
    return decodeURI(u.pathname === "" ? "/" : u.pathname);
  }),
);
if (smPaths.size === 0) fail("sitemap.xml present", "no <loc> entries");
for (const p of indexable) if (!smPaths.has(p)) fail("indexable page in sitemap", p);
for (const p of smPaths) if (!indexable.has(p)) fail("sitemap URL has an indexable page", p);

const robotsTxt = fs.existsSync(path.join(OUT, "robots.txt")) ? fs.readFileSync(path.join(OUT, "robots.txt"), "utf8") : "";
if (!/Sitemap: https:\/\/medswelldistributors\.in\/sitemap\.xml/.test(robotsTxt)) fail("robots.txt names the sitemap", robotsTxt.slice(0, 200));

const total = [...failures.values()].reduce((n, l) => n + l.length, 0);
console.log(`pages scanned: ${files.length}  indexable: ${indexable.size}  noindex: ${noindexCount}  sitemap URLs: ${smPaths.size}`);
if (total) {
  console.log(`FAIL (${total})`);
  for (const [rule, msgs] of failures) {
    console.log(`  ${rule}: ${msgs.length}`);
    for (const m of msgs.slice(0, 5)) console.log(`    ${m}`);
  }
  process.exit(1);
}
console.log("OK: every indexable page passes the 9.3 rules, and the sitemap matches the pages");
