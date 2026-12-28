const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I18N = require('../js/i18n.js');

const ROOT = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

test('v4.4.0 natural Bangladeshi student Bangla terminology & English polish', () => {
  assert.equal(I18N.t('bn', 'deptLabel'), 'ডিপার্টমেন্ট');
  assert.equal(I18N.t('bn', 'planModeRetake'), 'ইমপ্রুভমেন্ট');
  assert.equal(I18N.t('bn', 'retakeTitle'), 'ইমপ্রুভমেন্ট সিমুলেটর');
  assert.equal(I18N.t('bn', 'quickTitle'), 'কুইক সিজিপিএ');
  assert.equal(I18N.t('bn', 'resultTitle'), 'রেজাল্ট সামারি');
  assert.equal(I18N.t('bn', 'printPdf'), 'প্রিন্ট / পিডিএফ');
  assert.equal(I18N.t('bn', 'about'), 'অ্যাবাউট');
  assert.match(I18N.t('bn', 'printFoot'), /nucgpa\.pages\.dev/);
  assert.match(I18N.t('en', 'printFoot'), /nucgpa\.pages\.dev/);
});

test('v4.4.0 custom NU CGPA SVG logo & Cloudflare Pages URL wired everywhere', () => {
  const svg = read('icon.svg');
  assert.match(svg, /#F59E0B/);
  assert.match(svg, /#1D4ED8/);
  assert.match(svg, /<path /);
  assert.match(read('js/app.js'), /var SITE = 'nucgpa\.pages\.dev'/);
  assert.match(read('js/card.js'), /nucgpa\.pages\.dev/);
  assert.match(read('index.html'), /https:\/\/nucgpa\.pages\.dev\/og\.png/);
  assert.match(read('README.md'), /https:\/\/nucgpa\.pages\.dev/);
});

test('v4.4.0 service worker cache and package version bumped', () => {
  assert.match(read('sw.js'), /nu-cgpa-v4\.4\.0/);
  assert.equal(JSON.parse(read('package.json')).version, '4.4.0');
});
