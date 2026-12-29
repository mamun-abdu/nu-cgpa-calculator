const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../js/calc.js');
const P = require('../js/programs.js');
const S = require('../js/syllabus.js');
const I18N = require('../js/i18n.js');
const changes = require('../research/new2024/code_changes_2026.json');
const revised = require('../research/prelim/revised_2021.json');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

const flat = (items) => items.flatMap((i) => (i.group ? i.options.flatMap((o) => flat(o.items)) : [i]));
const tables = (lv) => Object.entries(S[lv]).flatMap(([d, ys]) => Object.entries(ys).map(([y, t]) => ({ d, y, t })));

test('every official table adds up and has no repeated course code', () => {
  const want = { honours: 1154, masters: 371, prelim: 265, honours2024: 677, honours2017: 81 };
  for (const lv of Object.keys(want)) {
    let n = 0;
    for (const { d, y, t } of tables(lv)) {
      assert.equal(C.yearCredits(t.items), t.totalCredits, d + ' ' + y);
      const list = flat(t.items);
      n += list.length;
      if (lv === 'honours2024' || lv === 'prelim') assert.equal(new Set(list.map((c) => c.code)).size, list.length, d + ' ' + y);
      assert.match(t.source, /^https:\/\/www\.nu\.ac\.bd\//);
    }
    assert.equal(n, want[lv], lv);
  }
  assert.equal(tables('honours2024').length, 59);
});

test('1st-year 2024-25 codes follow the 30 November 2026 notice', () => {
  const ids = Object.keys(changes.departments);
  assert.equal(ids.length, 30);
  for (const d of ids) {
    const t = S.honours2024[d].y1;
    const codes = flat(t.items).map((c) => c.code);
    assert.deepEqual([...codes].sort(), Object.values(changes.departments[d]).sort(), d);
    assert.ok(codes.every((c) => /^82\d{5}$/.test(c)), d);
    for (const k of ['8211571', '8216651', '8216652']) assert.ok(codes.includes(k), d + ' ' + k);
    assert.equal(t.codeSource, P.SRC.codes2026);
  }
  assert.equal(S.honours2024.history.y1.items[0].code, '8211551');
  assert.equal(S.honours2024.pali.y1.noteKey, 'paliNote');
  for (const { y, t, d } of tables('honours2024')) if (y === 'y2') assert.ok(flat(t.items).every((c) => /^82\d{5}$/.test(c.code)), d);
});

test('newly added 2024-25 tables', () => {
  const H = S.honours2024;
  for (const d of ['bangla', 'ihc', 'islamic-studies']) assert.deepEqual([H[d].y1.totalMarks, H[d].y1.totalCredits], [700, 28]);
  for (const d of ['anthropology', 'arabic', 'lis', 'sanskrit']) assert.deepEqual([H[d].y2.totalMarks, H[d].y2.totalCredits], [850, 34]);
  for (const d of ['botany', 'home-economics']) assert.deepEqual([H[d].y2.totalMarks, H[d].y2.totalCredits], [950, 38]);
  const home = C.resolveCourses(H['home-economics'].y2.items, { g0: [1], 'g0.1.g0': [1, 2, 3] });
  assert.equal(home.reduce((s, c) => s + c.credits, 0), 38);
  const chem = C.resolveCourses(H.chemistry.y1.items, {}).filter((c) => /Practical/.test(c.name));
  assert.deepEqual(chem.map((c) => [c.code, c.credits]), [['8212856', 2], ['8212860', 2]]);
});

test('Preliminary follows the revision published in March 2021', () => {
  for (const [d, r] of Object.entries(revised.departments)) {
    const t = S.prelim[d].prelim;
    assert.equal(t.source, revised.source);
    assert.deepEqual(flat(t.items).flatMap((c) => [c.code, ...(c.also || [])]).sort(), [...r.codes].sort(), d);
    assert.ok(!flat(t.items).some((c) => /Term Paper/.test(c.name)), d);
  }
  assert.equal(S.prelim.ihc.prelim.items.slice(-1)[0].code, '411618');
});

test('saved grades move to revised codes and shared codes match pasted results', () => {
  const plans = P.migrateStore(S, { 'history|honours:2024': { y1: { g: { 211503: 'A', 219901: 'B+' } } }, 'english|honours:2013': { y1: { g: { 211101: 'A' } } }, 'english|prelim:final': { final: { g: { 411116: 'C' } } } });
  assert.deepEqual(plans['history|honours:2024'].y1.g, { 8211551: 'A', 8211571: 'B+' });
  assert.deepEqual(plans['english|honours:2013'].y1.g, { 211101: 'A' });
  assert.deepEqual(plans['english|prelim:final'].final.g, { 411118: 'C' });
  const pl = P.buildPlan(S, { programme: 'prelim', dept: 'physics' });
  const r = C.parseNuResultText('412718 Physics Viva A-');
  assert.equal(P.matchPasted(pl, r.grades, 'final').length, 1);
  const st = {};
  P.applyPasted(pl.terms[0], st, r.grades);
  assert.equal(st.g['412716'], 'A-');
});

test('rows typed before a table became official are detected', () => {
  const t = { official: {} };
  assert.ok(P.hasLegacyRows(t, { g: {}, custom: [{ letter: 'A' }] }));
  assert.ok(!P.hasLegacyRows(t, { g: {}, custom: [{ letter: 'A' }], v4: 1 }));
  assert.ok(!P.hasLegacyRows(t, { custom: [{ letter: '' }] }));
});

test('professional and remaining totals', () => {
  const sum = (track) => P.buildPlan(S, { programme: 'professional', track }).terms.reduce((s, t) => s + t.credits, 0);
  assert.deepEqual(['cse', 'ece', 'bba', 'bed', 'mba'].map(sum), [138, 144, 126, 48, 36]);
});

test('source links and official result pages', () => {
  const pl = P.buildPlan(S, { programme: 'honours', dept: 'economics', session: '2024-25' });
  assert.equal(P.termSource(pl, pl.terms[0], 'honours').kind, 'pdf');
  assert.equal(P.termSource(pl, pl.terms[2], 'honours').kind, 'index');
  const cu = P.buildPlan(S, { programme: 'custom', dept: '__custom__' });
  assert.equal(P.termSource(cu, cu.terms[0], 'custom'), null);
  for (const [k, list] of P.SOURCES) {
    assert.ok(I18N.STRINGS.en[k] && I18N.STRINGS.bn[k], k);
    for (const [, u] of list) assert.equal(new URL(u).protocol, 'https:');
  }
  assert.equal(P.resultUrl('honours'), 'https://results.nu.ac.bd/honours');
  assert.equal(P.resultUrl('custom'), 'https://results.nu.ac.bd/');
});

test('app shell: guide, grade sheet, install prompt and motion settings', () => {
  const app = read('js/app.js'), css = read('css/style.css');
  for (const s of ["GUIDE_KEY = 'nu-cgpa-guide'", 'function openGrades', "'beforeinstallprompt'", "'installIos'", "'compact'"]) assert.ok(app.includes(s), s);
  assert.ok(css.indexOf('prefers-reduced-motion') > css.indexOf('@keyframes rise'));
  assert.match(read('sw.js'), /nu-cgpa-v4\.6\.0/);
  const base = { rows: [], mode: 'all' }, card = require('../js/card.js');
  assert.ok(card.computeLayout({ ...base, student: 'A' }).H > card.computeLayout(base).H);
});
