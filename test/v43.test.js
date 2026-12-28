const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../js/calc.js');
const P = require('../js/programs.js');
const S = require('../js/syllabus.js');
const I18N = require('../js/i18n.js');

const ROOT = path.resolve(__dirname, '..');

test('gradedTermCount === 0: defaults Result scope to active term, not cumulative', () => {
  const pl = P.buildPlan(S, { programme: 'honours', dept: 'statistics', session: '2023-24' });
  const o = P.planResult(pl, {});
  assert.equal(o.gradedTermCount, 0);
  assert.deepEqual(o.gradedTerms, []);
  assert.equal(P.defaultResultScope(pl, {}, 'y1'), 'y1');
  assert.equal(P.defaultResultScope(pl, {}, 'y2'), 'y2');
});

test('gradedTermCount === 1: isolates single graded term and never defaults to cumulative', () => {
  const pl = P.buildPlan(S, { programme: 'honours', dept: 'statistics', session: '2023-24' });
  const y1Code = C.resolveCourses(pl.terms[0].official.items).find(c => !c.nonCredit).code;
  const storeY1 = { y1: { g: { [y1Code]: 'A+' } } };
  const o1 = P.planResult(pl, storeY1);
  assert.equal(o1.gradedTermCount, 1);
  assert.deepEqual(o1.gradedTerms, ['y1']);
  assert.equal(P.defaultResultScope(pl, storeY1, 'y2'), 'y1');

  // Even a single F grade counts the term as graded
  const y2Code = C.resolveCourses(pl.terms[1].official.items).find(c => !c.nonCredit).code;
  const storeY2Fail = { y2: { g: { [y2Code]: 'F' } } };
  const o2 = P.planResult(pl, storeY2Fail);
  assert.equal(o2.gradedTermCount, 1);
  assert.deepEqual(o2.gradedTerms, ['y2']);
  assert.equal(P.defaultResultScope(pl, storeY2Fail, 'y1'), 'y2');
});

test('gradedTermCount >= 2: enables cumulative CGPA default scope', () => {
  const pl = P.buildPlan(S, { programme: 'honours', dept: 'statistics', session: '2023-24' });
  const y1Code = C.resolveCourses(pl.terms[0].official.items).find(c => !c.nonCredit).code;
  const y2Code = C.resolveCourses(pl.terms[1].official.items).find(c => !c.nonCredit).code;
  const store = { y1: { g: { [y1Code]: 'A' } }, y2: { g: { [y2Code]: 'A-' } } };
  const o = P.planResult(pl, store);
  assert.equal(o.gradedTermCount, 2);
  assert.deepEqual(o.gradedTerms, ['y1', 'y2']);
  assert.equal(P.defaultResultScope(pl, store, 'y1'), 'all');
});

test('v4.3.0 academic English & Bangla tab labels and export strings are present', () => {
  assert.equal(I18N.t('en', 'tabCourses'), 'Grades');
  assert.equal(I18N.t('en', 'tabQuick'), 'Quick');
  assert.equal(I18N.t('en', 'tabPlan'), 'Planner');
  assert.equal(I18N.t('en', 'tabResult'), 'Result');
  assert.equal(I18N.t('en', 'exportResult'), 'Export');

  assert.equal(I18N.t('bn', 'tabCourses'), 'গ্রেড');
  assert.equal(I18N.t('bn', 'tabQuick'), 'কুইক');
  assert.equal(I18N.t('bn', 'tabPlan'), 'প্ল্যানার');
  assert.equal(I18N.t('bn', 'tabResult'), 'রেজাল্ট');
  assert.equal(I18N.t('bn', 'exportResult'), 'এক্সপোর্ট');
});

test('v4.3.0 cross-device responsive CSS & safe-area polish', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'css/style.css'), 'utf8');
  assert.ok(html.includes('viewport-fit=cover'));
  assert.ok(css.includes('env(safe-area-inset-top)'));
  assert.ok(css.includes('env(safe-area-inset-bottom)'));
  assert.ok(css.includes('font-size: 16px'));
  assert.ok(css.includes('touch-action: manipulation'));
  assert.ok(css.includes('overscroll-behavior-y: contain'));
  assert.ok(css.includes('@media (min-width: 768px)'));
  assert.ok(css.includes('@media (min-width: 1024px)'));
});
