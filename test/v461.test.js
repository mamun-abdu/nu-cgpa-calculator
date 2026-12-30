const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const C = require('../js/calc.js');
const P = require('../js/programs.js');
const S = require('../js/syllabus.js');
const I18N = require('../js/i18n.js');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('every programme and department builds a usable plan', () => {
  let n = 0;
  for (const programme of P.PROGRAMMES) {
    const tracks = P.tracksFor(programme);
    const opts = tracks ? Object.keys(tracks).map((track) => ({ track }))
      : programme === 'custom' ? [{ dept: '__custom__' }]
      : S.departments.flatMap((d) => ['2023-24', '2024-25'].map((session) => ({ dept: d.id, session })));
    for (const o of opts) {
      const pl = P.buildPlan(S, { programme, ...o });
      assert.ok(pl.terms.length > 0, programme + JSON.stringify(o));
      if (programme !== 'custom') assert.ok(pl.terms.every((t) => t.credits > 0), programme + JSON.stringify(o));
      assert.equal(P.planResult(pl, {}).gradedTermCount, 0);
      n++;
    }
  }
  assert.ok(n > 100);
});

test('hand-checked GPA for one year', () => {
  const pl = P.buildPlan(S, { programme: 'honours', dept: 'economics', session: '2024-25' });
  const cs = C.resolveCourses(pl.terms[0].official.items, {}).filter((c) => !c.nonCredit);
  const g = {}, pts = { 'A+': 4, B: 3, C: 2.25 }, L = Object.keys(pts);
  let sum = 0, cr = 0;
  cs.forEach((c, i) => { const l = L[i % 3]; g[c.code] = l; sum += pts[l] * c.credits; cr += c.credits; });
  const r = P.planResult(pl, { y1: { g, m: {}, sel: {}, custom: [], v4: 1 } });
  assert.equal(r.terms[0].gpa, Math.round(sum / cr * 100) / 100);
});

test('sample grades and quick fill no longer overwrite entries', () => {
  const app = read('js/app.js');
  assert.ok(app.includes('sb.hidden = at.graded > 0'));
  assert.ok(app.includes("if (!o.gradedTermCount) { toast(tr('noCourseGrades')); return; }"));
  assert.ok(app.includes("'reachedMsg'"));
  for (const l of ['en', 'bn']) for (const k of ['sampleDone', 'noCourseGrades', 'reachedMsg', 'emptyQuick']) assert.ok(I18N.STRINGS[l][k]);
});

test('service worker only clears its own caches', async () => {
  const on = {}, gone = [];
  vm.runInNewContext(read('sw.js'), { self: { addEventListener: (e, f) => { on[e] = f; }, clients: { claim() {} } },
    caches: { keys: async () => ['nu-cgpa-v4.6.0', read('sw.js').match(/const CACHE = '([^']+)'/)[1], 'termwise-v6'], delete: async (k) => { gone.push(k); } } });
  let done; on.activate({ waitUntil: (p) => { done = p; } }); await done;
  assert.deepEqual(gone, ['nu-cgpa-v4.6.0']);
});
