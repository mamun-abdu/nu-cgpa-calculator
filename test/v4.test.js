const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/calc.js');
const P = require('../js/programs.js');
const S = require('../js/syllabus.js');
const I18N = require('../js/i18n.js');

function gradeAll(plan, letter) {
  const store = {};
  for (const t of plan.terms) {
    const st = { g: {}, sel: {}, custom: [], v4: 1 };
    if (t.official) C.resolveCourses(t.official.items).forEach(c => { if (!c.nonCredit) st.g[c.code] = letter; });
    else st.custom = P.templateRows(t).map(r => ({ ...r, letter }));
    store[t.id] = st;
  }
  return store;
}
const credits = plan => plan.terms.map(t => t.credits);

test('Honours plan uses official credits for both syllabi', () => {
  const old = P.buildPlan(S, { programme: 'honours', dept: 'statistics', session: '2023-24' });
  assert.deepEqual(credits(old), [28, 28, 32, 40]);
  assert.equal(old.key, 'statistics|honours:2013');
  const r = P.planResult(old, gradeAll(old, 'A+'));
  assert.equal(r.cgpa, 4);
  assert.equal(r.credits, 128);
  assert.equal(r.remaining, 0);
  const neu = P.buildPlan(S, { programme: 'honours', dept: 'statistics', session: '2024-25' });
  assert.equal(neu.terms[0].official, S.honours2024.statistics.y1);
  assert.equal(neu.terms[3].official, null);
});

test('every department builds a plan in every official programme', () => {
  for (const d of S.departments) for (const programme of ['honours', 'masters', 'prelim']) {
    const pl = P.buildPlan(S, { programme, dept: d.id, session: '2022-23' });
    const r = P.planResult(pl, gradeAll(pl, 'B'));
    assert.equal(r.cgpa, 3, d.id + ' ' + programme);
  }
});

test('Masters and Preliminary load their official course lists', () => {
  const m = P.buildPlan(S, { programme: 'masters', dept: 'statistics' });
  assert.equal(m.terms[0].credits, 36);
  const p = P.buildPlan(S, { programme: 'prelim', dept: 'accounting' });
  assert.ok(p.terms[0].official, 'prelim courses are found under the prelim key');
  assert.equal(p.terms[0].credits, 40);
  assert.equal(P.planResult(p, gradeAll(p, 'A-')).cgpa, 3.5);
});

test('Degree (Pass) follows the 2013-14 regulation', () => {
  for (const t of ['ba', 'bss', 'bbs']) assert.deepEqual(credits(P.buildPlan(S, { programme: 'degree', track: t })), [28, 28, 28]);
  const bsc = P.buildPlan(S, { programme: 'degree', track: 'bsc' });
  assert.deepEqual(credits(bsc), [28, 28, 40]);
  const store = gradeAll(bsc, 'B');
  store.y3.custom.forEach(r => { r.letter = 'A+'; });
  // (56*3 + 40*4) / 96 = 3.4167
  assert.equal(P.planResult(bsc, store).cgpa, 3.42);
});

test('professional templates add up to their verified totals', () => {
  const totals = { bba: 126, cse: 138, ece: 144, bed: 48, mba: 36, llb: 60, other: 120 };
  for (const [track, total] of Object.entries(totals)) {
    const pl = P.buildPlan(S, { programme: 'professional', track });
    assert.equal(credits(pl).reduce((a, b) => a + b, 0), total, track);
    const r = P.planResult(pl, gradeAll(pl, 'A'));
    assert.equal(r.credits, total, track);
    assert.equal(r.cgpa, 3.75, track);
  }
  assert.deepEqual(credits(P.buildPlan(S, { programme: 'professional', track: 'cse' })), [18, 16.5, 18, 16.5, 16.5, 16.5, 18, 18]);
  assert.deepEqual(credits(P.buildPlan(S, { programme: 'professional', track: 'bed' })), [22, 26]);
});

test('templates never carry course codes and have translated notes', () => {
  for (const programme of ['degree', 'professional']) for (const track of Object.keys(P.tracksFor(programme))) {
    const pl = P.buildPlan(S, { programme, track });
    if (pl.note) assert.ok(I18N.STRINGS.en[pl.note] && I18N.STRINGS.bn[pl.note], pl.note);
    for (const t of pl.terms) if (!t.official) P.templateRows(t).forEach(r => assert.equal(r.code, undefined));
  }
});

test('custom courses count alongside official ones', () => {
  const pl = P.buildPlan(S, { programme: 'honours', dept: 'statistics', session: '2023-24' });
  const st = { g: { 213601: 'A+' }, sel: {}, v4: 1, custom: [{ name: 'Extra', credits: '4', letter: 'B' }] };
  const r = P.termResult(pl.terms[0], st);
  assert.equal(r.gpa, 3.5);
  assert.equal(r.total, 32);
  assert.equal(P.termResult(pl.terms[0], { ...st, v4: undefined }).gpa, 4);
});

test('F grades, zero credits and empty plans', () => {
  const pl = P.buildPlan(S, { programme: 'degree', track: 'ba' });
  const empty = P.planResult(pl, {});
  assert.equal(empty.cgpa, null);
  assert.equal(empty.remaining, 84);
  const st = { custom: [{ credits: '4', letter: 'F' }, { credits: '4', letter: 'A+' }, { credits: '0', letter: 'A' }, { credits: '', letter: 'A' }] };
  const r = P.termResult(pl.terms[0], st);
  assert.equal(r.gpa, 2);
  assert.equal(r.failed, 1);
  assert.equal(r.credits, 8);
  assert.equal(P.termResult(pl.terms[0], { custom: [], typedGpa: '3.2' }).gpa, 3.2);
});

test('quick CGPA accepts numbers, Bangla digits and letters', () => {
  const r = C.computeQuickCGPA([{ credits: '28', value: '3.00' }, { credits: '28', value: '৩.৫০' }, { credits: '40', value: 'a+' }, { credits: '32', value: '' }]);
  assert.equal(r.credits, 96);
  assert.equal(r.cgpa, 3.56); // (84 + 98 + 160) / 96 = 3.5625
  assert.equal(r.classInfo.id, 'first');
  assert.equal(r.terms, 3);
});

test('quick CGPA rejects out-of-range values and zero credits', () => {
  const r = C.computeQuickCGPA([{ credits: '20', value: '4.5' }, { credits: '0', value: '3' }, { credits: '20', value: 'x' }]);
  assert.equal(r.cgpa, null);
  assert.equal(r.invalid, 3);
  assert.equal(C.computeQuickCGPA([{ credits: 10, value: 4 }]).cgpa, 4);
  assert.equal(C.computeQuickCGPA([{ credits: 10, value: 'F' }]).cgpa, 0);
});

test('target planner', () => {
  const ok = C.planTarget('3.00', '64', '64', '3.25');
  assert.equal(ok.status, 'achievable');
  assert.equal(ok.needed, 3.5);
  assert.equal(ok.best, 3.5);
  assert.equal(ok.progress, 0.5);
  const no = C.planTarget(3, 64, 64, 3.75);
  assert.equal(no.status, 'unreachable');
  assert.equal(no.needed, 4.5);
  assert.equal(C.planTarget(3.8, 100, 28, 3).status, 'locked');
  assert.equal(C.planTarget(3.5, 128, 0, 3.5).status, 'locked');
  assert.equal(C.planTarget('', 0, 128, 3.5).needed, 3.5);
  assert.equal(C.planTarget(3, 0, 0, 3).status, 'invalid');
  assert.equal(C.planTarget(4.2, 20, 20, 3).status, 'invalid');
  assert.equal(C.planTarget(3, 20, 20, 4.5).status, 'invalid');
  assert.equal(C.planTarget(4, 64, 64, 4).needed, 4);
});

test('retake simulator follows NU improvement rules', () => {
  const e = [
    { id: 'a', credits: 4, letter: 'F', group: 'y1' },
    { id: 'b', credits: 4, letter: 'C', group: 'y1' },
    { id: 'c', credits: 4, letter: 'C+', group: 'y1' },
    { id: 'd', credits: 4, letter: 'D', group: 'y1' },
    { id: 'e', credits: 4, letter: 'D', group: 'y1' }
  ];
  const s = C.simulateRetakes(e, { a: 'A+', c: 'A' }, 'standard');
  assert.deepEqual(s.candidates.map(c => c.id), ['a', 'd', 'e', 'b']);
  assert.equal(s.candidates[0].simLetter, 'B+');
  assert.equal(s.before, 1.75);
  assert.equal(s.after, 2.4);
  assert.equal(s.delta, 0.65);
  assert.equal(s.crossedClass, true);
  assert.deepEqual(C.simulateRetakes(e, { b: 'A', d: 'A', e: 'A' }, 'standard').overLimit, ['y1']);
  assert.equal(C.simulateRetakes(e, { b: 'D' }, 'standard').delta, 0);
  assert.ok(C.retakeOptions('B-', 'bba').includes('A+'));
  assert.deepEqual(C.retakeOptions('C+', 'standard'), []);
  assert.equal(C.retakeOptions('F', 'ece')[0], 'A+');
  assert.equal(C.simulateRetakes([], {}).before, null);
  assert.equal(C.simulateRetakes([{ id: 'x', credits: 4, letter: 'F' }], { x: 'B' }, 'standard', [{ credits: 4, points: 16 }]).after, 3.5);
});
