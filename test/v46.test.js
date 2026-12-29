const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const M = require('../js/motion.js');
const I18N = require('../js/i18n.js');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('count-up eases forward and lands exactly on the score', () => {
  assert.equal(M.between(0, 3.66, 0), 0);
  assert.ok(M.between(0, 3.66, 0.5) > 1.83 && M.between(0, 3.66, 0.5) < 3.66);
  assert.equal(M.between(3.9, 3.25, 1), 3.25);
  assert.equal(M.between(0, 3.25, 4), 3.25);
  const node = { textContent: '3.66' };
  M.count(node, 0, 3.66);
  assert.equal(node.textContent, '3.66');
});

test('tilt stays within its limit', () => {
  assert.deepEqual(M.tilt(0.5, 0.5), { rx: 0, ry: 0 });
  assert.deepEqual(M.tilt(1, 0, 4), { rx: 4, ry: 4 });
  assert.deepEqual(M.tilt(-3, 9, 3), { rx: -3, ry: -3 });
});

test('install banner is replaced by a header shortcut and the menu entry remains', () => {
  const app = read('js/app.js');
  assert.ok(!app.includes('install-promo') && !read('css/style.css').includes('install-promo'));
  assert.ok(app.includes("menuLink('phone', 'installCta'"));
  assert.match(read('index.html'), /id="install-btn"[^>]*hidden/);
  assert.ok(read('sw.js').includes("'./js/motion.js'"));
  for (const l of ['en', 'bn']) for (const k of ['installShort', 'guide1', 'guide2', 'guide3']) assert.ok(I18N.STRINGS[l][k], l + k);
});

test('exported card draws the same mark as icon.svg', () => {
  const card = read('js/card.js');
  for (const [, d] of read('icon.svg').matchAll(/ d="([^"]+)"/g)) assert.ok(card.includes(d), d);
});
