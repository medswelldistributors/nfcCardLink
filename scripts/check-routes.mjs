#!/usr/bin/env node
// No-404 guard for the static catalogue.
// Part A (static): every internal link in out/**/*.html must point at a page, a public file, or a known redirect.
// Part B (HTTP, through nginx): every page answers 200, every old URL answers its redirect, headers are right.
// Usage: node scripts/check-routes.mjs [baseUrl=http://localhost:3398] [outDir=out]
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';

const BASE = process.argv[2] || 'http://localhost:3398';
const OUT = process.argv[3] || 'out';
const HOST = 'medswelldistributors.in';
const failures = [];
const fail = (msg) => failures.push(msg);

// ---------- Part A: static ----------
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : [p];
  });
}
const files = walk(OUT).map((f) => '/' + path.relative(OUT, f).split(path.sep).join('/'));
const fileSet = new Set(files);
const NOT_PAGES = new Set(['/404.html', '/_not-found.html', '/product-fallback.html']);
const pagePaths = files
  .filter((f) => f.endsWith('.html') && !f.startsWith('/_next/') && !NOT_PAGES.has(f))
  .map((f) => (f === '/index.html' ? '/' : f.slice(0, -'.html'.length)));
const pageSet = new Set(pagePaths);

// Old URLs and their new homes (section 5.6). Part B checks each one over HTTP.
const REDIRECTS = {
  '/index.html': '/', '/index': '/', '/catlogue.html': '/catlogue', '/catalogue': '/catlogue',
  '/login.html': '/login', '/addProduct.html': '/admin/add-product', '/addProduct': '/admin/add-product',
  '/updateProduct.html': '/admin/update-product', '/updateProduct': '/admin/update-product',
  '/help.html': '/admin/help', '/help': '/admin/help', '/landingPage.html': '/', '/landingpage': '/',
  '/assets/card.jpg': '/assets/Card.jpg', '/catlogue/': '/catlogue',
};

let linkCount = 0;
for (const page of files.filter((f) => f.endsWith('.html') && !f.startsWith('/_next/'))) {
  const html = fs.readFileSync(path.join(OUT, page), 'utf8');
  for (const m of html.matchAll(/\shref="([^"]+)"/g)) {
    const raw = m[1].replace(/&amp;/g, '&');
    if (!raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/_next/')) continue;
    const p = decodeURI(raw.split('#')[0].split('?')[0]) || '/';
    linkCount++;
    if (pageSet.has(p) || fileSet.has(p) || p in REDIRECTS) continue;
    fail(`[static] ${page} links to ${raw}: no page, file or redirect`);
  }
}

// ---------- Part B: HTTP ----------
// node:http, not fetch: fetch silently drops a custom Host header, and the host rules need one.
function req(url, host = HOST) {
  return new Promise((resolve, reject) => {
    const r = http.get(BASE + url, { headers: { host } }, (res) => {
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (c) => (body += c));
      res.on('end', () => resolve({
        status: res.statusCode,
        location: res.headers.location || '',
        headers: { get: (k) => res.headers[k.toLowerCase()] ?? null },
        body,
      }));
    });
    r.on('error', reject);
  });
}
async function pool(items, n, fn) {
  const queue = [...items];
  await Promise.all(Array.from({ length: n }, async () => { while (queue.length) await fn(queue.shift()); }));
}

await pool(pagePaths, 16, async (p) => {
  const r = await req(encodeURI(p));
  if (r.status !== 200) fail(`[http] ${p} → ${r.status} (expected 200)`);
});
for (const [from, to] of Object.entries(REDIRECTS)) {
  const r = await req(from);
  if (r.status !== 301 || r.location !== to) fail(`[http] ${from} → ${r.status} ${r.location} (expected 301 ${to})`);
}

// Sitemap: every URL is a real page on the real domain.
const sm = await req('/sitemap.xml');
const smUrls = [...sm.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (sm.status !== 200 || smUrls.length === 0) fail(`[http] /sitemap.xml → ${sm.status}, ${smUrls.length} URLs`);
for (const u of smUrls) {
  const url = new URL(u);
  if (url.host !== HOST || url.protocol !== 'https:') fail(`[sitemap] ${u} is not on https://${HOST}`);
  if (!pageSet.has(decodeURI(url.pathname))) fail(`[sitemap] ${u} has no page`);
}

// Products added after the build: 404 status, fallback shell body.
const fb = await req('/products/zz-not-built-yet');
if (fb.status !== 404 || !fb.body.includes('data-fallback-shell')) fail(`[http] unknown product → ${fb.status}, fallback shell ${fb.body.includes('data-fallback-shell') ? 'present' : 'missing'}`);
const nf = await req('/no-such-page');
if (nf.status !== 404) fail(`[http] /no-such-page → ${nf.status} (expected 404)`);

// Host rules and headers.
const www = await req('/catlogue', 'www.medswelldistributors.in');
if (www.status !== 301 || www.location !== 'https://medswelldistributors.in/catlogue') fail(`[http] www → ${www.status} ${www.location}`);
const prod = await req('/catlogue');
if (prod.headers.get('x-robots-tag')) fail('[header] real domain must not send X-Robots-Tag');
if (prod.headers.get('x-content-type-options') !== 'nosniff') fail('[header] nosniff missing');
const preview = await req('/catlogue', 'catalogue-production.up.railway.app');
if (!/noindex/.test(preview.headers.get('x-robots-tag') || '')) fail('[header] railway.app host must send X-Robots-Tag: noindex');
const html = prod.body;
const js = html.match(/\/_next\/static\/[^"]+\.js/);
if (js) {
  const r = await req(js[0]);
  if (!/immutable/.test(r.headers.get('cache-control') || '')) fail('[header] /_next/static must be immutable');
} else fail('[static] no /_next/static script found in /catlogue');
const data = await req('/data/catalogue.json');
if (data.status !== 200 || data.headers.get('cache-control') !== 'no-cache') fail(`[header] /data/catalogue.json → ${data.status} ${data.headers.get('cache-control')}`);

console.log(`pages: ${pagePaths.length}  internal links: ${linkCount}  redirects: ${Object.keys(REDIRECTS).length}  sitemap URLs: ${smUrls.length}`);
if (failures.length) {
  console.log(`FAIL (${failures.length})`);
  for (const f of failures.slice(0, 50)) console.log('  ' + f);
  process.exit(1);
}
console.log('OK: no 404 for any page, link, sitemap URL or old URL');
