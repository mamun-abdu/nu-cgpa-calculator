#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const headers = fs.readFileSync(path.join(root, '_headers'), 'utf8');

const scriptTags = html.match(/<script\b[^>]*>([\s\S]*?)<\/script>/gi) || [];
for (const tag of scriptTags) {
  const hasSrc = /\bsrc\s*=\s*["'][^"']+["']/i.test(tag);
  const body = tag.replace(/^<script\b[^>]*>/i, '').replace(/<\/script>$/i, '').trim();
  assert.ok(hasSrc && body === '', 'Inline <script> is forbidden: ' + tag.slice(0, 80));
}

const cspMatch = html.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i);
assert.ok(cspMatch, 'Missing Content-Security-Policy meta tag');
const csp = cspMatch[1];
for (const directive of ["default-src 'self'", "script-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'"]) {
  assert.ok(csp.includes(directive), 'CSP missing directive: ' + directive);
}
assert.ok(!csp.includes('unsafe-inline') && !csp.includes('unsafe-eval'), 'CSP must not allow unsafe-inline or unsafe-eval');
assert.ok(/<meta\s+name="referrer"\s+content="no-referrer"/i.test(html), 'Missing no-referrer meta tag');

const blankLinks = html.match(/<a\b[^>]*target=["']_blank["'][^>]*>/gi) || [];
for (const link of blankLinks) {
  assert.ok(/rel=["'][^"']*noopener[^"']*noreferrer[^"']*["']/i.test(link), 'External link missing rel="noopener noreferrer": ' + link);
}

for (const h of ['Content-Security-Policy:', 'X-Content-Type-Options: nosniff', 'X-Frame-Options: DENY', 'Referrer-Policy: no-referrer', 'Permissions-Policy:']) {
  assert.ok(headers.includes(h), '_headers missing: ' + h);
}

const required = [
  'icon.svg', 'og.png', 'manifest.webmanifest', 'sw.js',
  'css/style.css', 'js/theme.js', 'js/syllabus.js', 'js/calc.js', 'js/programs.js', 'js/i18n.js', 'js/card.js', 'js/app.js',
  'fonts/hanken-grotesk.woff2', 'fonts/hind-siliguri-400.woff2', 'fonts/hind-siliguri-500.woff2', 'fonts/hind-siliguri-600.woff2', 'fonts/hind-siliguri-700.woff2', 'fonts/literata.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'
];
for (const rel of required) {
  assert.ok(fs.existsSync(path.join(root, rel)), 'Missing required asset: ' + rel);
}

const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
assert.equal(manifest.display, 'standalone');
assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 3, 'Manifest missing PWA icons');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
assert.ok(sw.includes('nu-cgpa-v4.1.0') && sw.includes('./js/i18n.js') && sw.includes('./js/card.js') && sw.includes('./js/programs.js'), 'sw.js missing v4.1.0 cache entries');

for (const rel of required) {
  if (rel !== 'sw.js') assert.ok(sw.includes("'./" + rel + "'"), 'sw.js does not cache ' + rel);
}

console.log('verify-site: OK (v4.1.0 strict CSP, zero inline scripts, Bangla/EN, PWA manifest & SW, fonts, icons & headers verified)');
