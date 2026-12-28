const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const CARD = require('../js/card.js');
const C = require('../js/calc.js');
const P = require('../js/programs.js');
const S = require('../js/syllabus.js');

const ROOT = path.resolve(__dirname, '..');

test('single-term card layout scales dynamically with course count and wrapped titles', () => {
  const pl = P.buildPlan(S, { programme: 'honours', dept: 'statistics', session: '2023-24' });
  const y1Courses = C.resolveCourses(pl.terms[0].official.items).filter(c => !c.nonCredit);
  const rows7 = y1Courses.map((c, i) => ({
    code: c.code,
    name: c.name,
    cr: String(c.credits),
    letter: 'A+',
    point: '4.00',
    tier: 'a'
  }));
  const rows14 = rows7.concat(rows7);

  const l7 = CARD.computeLayout({ mode: 'term', rows: rows7 }, (txt) => txt.length > 34 ? [txt.slice(0, 34), txt.slice(34)] : [txt]);
  const l14 = CARD.computeLayout({ mode: 'term', rows: rows14 }, (txt) => txt.length > 34 ? [txt.slice(0, 34), txt.slice(34)] : [txt]);
  const lCum = CARD.computeLayout({ mode: 'term', rows: rows7, cumulative: { label: 'Cumulative', value: '3.75' } });

  assert.equal(l7.isTerm, true);
  assert.equal(l7.rowLayouts.length, rows7.length);
  assert.equal(l14.rowLayouts.length, rows14.length);
  assert.ok(l14.H > l7.H + 300, '14-course card must expand dynamically without truncating');
  assert.ok(lCum.headerH > l7.headerH, 'header expands when cumulative pill is shown');
});

test('cumulative card layout handles all terms cleanly', () => {
  const rows = [
    { label: '1st Year', cr: '24 cr', gpa: '3.75', letter: 'A', tier: 'a' },
    { label: '2nd Year', cr: '28 cr', gpa: '3.50', letter: 'A-', tier: 'a' },
    { label: '3rd Year', cr: '32 cr', gpa: '3.25', letter: 'B+', tier: 'b' },
    { label: '4th Year', cr: '40 cr', gpa: '3.80', letter: 'A+', tier: 'a' }
  ];
  const l = CARD.computeLayout({ mode: 'all', rows });
  assert.equal(l.isTerm, false);
  assert.equal(l.rowLayouts.length, 4);
  assert.ok(l.H > l.headerH + l.theadH + l.footH);
});

test('v4.2.0 bundles Bangladeshi editorial Bangla fonts and removes Hind Siliguri', () => {
  assert.ok(fs.existsSync(path.join(ROOT, 'fonts/solaimanlipi.woff2')));
  assert.ok(fs.existsSync(path.join(ROOT, 'fonts/tiro-bangla.woff2')));
  assert.ok(!fs.existsSync(path.join(ROOT, 'fonts/hind-siliguri-400.woff2')));
  const css = fs.readFileSync(path.join(ROOT, 'css/style.css'), 'utf8');
  assert.ok(css.includes("'SolaimanLipi'") && css.includes("'Tiro Bangla'"));
  assert.ok(!css.includes('Hind Siliguri'));
  assert.ok(css.includes('#F6F8FB') && css.includes('#0F2544'));
});
