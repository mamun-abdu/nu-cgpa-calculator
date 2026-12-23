#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const headers = fs.readFileSync(path.join(root, '_headers'), 'utf8');

// 1. Zero inline <script> blocks
const scriptTags = html.match(/<script\b[^>]*>([\s\S]*?)<\/script>/gi) || [];
for (const tag of scriptTags) {
  const hasSrc = /\bsrc\s*=\s*["'][^"']+["']/i.test(tag);
  const body = tag.replace(/^<script\b[^>]*>/i, '').replace(/<\/script>$/i, '').trim();
  assert.ok(hasSrc && body === '', 'Inline <script> is forbidden: ' + tag.slice(0, 80));
}

// 2. Strict CSP & referrer meta tags
const cspMatch = html.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i);
assert.ok(cspMatch, 'Missing Content-Security-Policy meta tag');
const csp = cspMatch[1];
for (const directive of ["default-src 'self'", "script-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'"]) {
  assert.ok(csp.includes(directive), 'CSP missing directive: ' + directive);
}
assert.ok(!csp.includes('unsafe-inline') && !csp.includes('unsafe-eval'), 'CSP must not allow unsafe-inline or unsafe-eval');
assert.ok(/<meta\s+name="referrer"\s+content="no-referrer"/i.test(html), 'Missing no-referrer meta tag');

// 3. Every target="_blank" link has rel="noopener noreferrer"
const blankLinks = html.match(/<a\b[^>]*target=["']_blank["'][^>]*>/gi) || [];
for (const link of blankLinks) {
  assert.ok(/rel=["'][^"']*noopener[^"']*noreferrer[^"']*["']/i.test(link), 'External link missing rel="noopener noreferrer": ' + link);
}

// 4. Required security headers in _headers
for (const h of ['Content-Security-Policy:', 'X-Content-Type-Options: nosniff', 'X-Frame-Options: DENY', 'Referrer-Policy: no-referrer', 'Permissions-Policy:']) {
  assert.ok(headers.includes(h), '_headers missing: ' + h);
}

// 5. Required PWA manifest, Service Worker, fonts, icons & core assets exist
const required = [
  'icon.svg', 'og.png', 'manifest.webmanifest', 'sw.js',
  'css/style.css', 'js/theme.js', 'js/syllabus.js', 'js/calc.js', 'js/app.js',
  'fonts/plus-jakarta-sans.woff', 'fonts/jetbrains-mono.woff',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'
];
for (const rel of required) {
  assert.ok(fs.existsSync(path.join(root, rel)), 'Missing required asset: ' + rel);
}

// 6. Validate manifest.webmanifest JSON & sw.js cache list
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
assert.equal(manifest.display, 'standalone');
assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 3, 'Manifest missing PWA icons');
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
assert.ok(sw.includes('nu-cgpa-v3.0.0') && sw.includes('./manifest.webmanifest'), 'sw.js missing v3 cache or manifest');

console.log('verify-site: OK (strict CSP, zero inline scripts, PWA manifest & SW, fonts, icons & headers verified)');
