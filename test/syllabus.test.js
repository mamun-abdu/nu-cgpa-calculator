// from test/more-departments.test.js
(function () {
/* Data added in the "more-departments" pass. Every expectation here was read off the official nu.ac.bd file
   named in SOURCES.md. Run with: npm test */
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/calc.js');
const S = require('../js/syllabus.js');

const codes = (items, sel = {}) => C.resolveCourses(items, sel).map(c => c.code);
const credits = (items, sel = {}) => C.yearCredits(items, sel);
const marks = (items, sel = {}) => C.resolveCourses(items, sel).reduce((s, c) => s + (c.nonCredit ? 0 : c.marks), 0);

/* ---------- Masters Final (2013-14 syllabus) ---------- */

test('Masters Chemistry: General group and Thesis group are both 36 credits', () => {
  const m = S.masters.chemistry.final, items = m.items;
  assert.equal(m.totalCredits, 36);
  const a = codes(items, { g0: [0] });
  assert.deepEqual(a, ['312801', '312803', '312805', '312807', '312809', '312811', '312813', '312814', '312816']);
  assert.equal(credits(items, { g0: [0] }), 36);
  for (const sixth of [0, 1]) {
    const sel = { g0: [1], 'g0.1.g0': [sixth] };
    const b = codes(items, sel);
    assert.equal(credits(items, sel), 36);
    assert.ok(b.includes('312818') && b.includes('312820') && !b.includes('312814'), 'thesis route has thesis + defence, no practical');
    assert.equal(b.filter(c => ['312801', '312803', '312805', '312809', '312811'].includes(c)).length, 5); // the 5 compulsory papers
    assert.ok(b.includes(sixth ? '312813' : '312807'));
  }
});

test('Masters Geography: any seven papers + Practical/Research or Thesis/Defence = 36 credits, 900 marks', () => {
  const m = S.masters.geography.final;
  assert.equal(m.totalCredits, 36); assert.equal(m.totalMarks, 900);
  assert.equal(m.items[0].options.length, 13); assert.equal(m.items[0].pick, 7);
  for (const route of [0, 1]) {
    const sel = { g1: [route] };
    assert.equal(credits(m.items, sel), 36); assert.equal(marks(m.items, sel), 900);
    const cs = codes(m.items, sel);
    assert.ok(cs.includes('313234')); // general viva in both groups
    assert.ok(route ? cs.includes('313230') && cs.includes('313232') && !cs.includes('313228') : cs.includes('313228') && cs.includes('313226'));
  }
});

test('Masters Zoology: three branches, each Practical or Thesis, always 36 credits', () => {
  const m = S.masters.zoology.final, g = m.items[0];
  assert.deepEqual(g.options.map(o => o.label), ['Wildlife Biology', 'Fisheries', 'Entomology']);
  const firstPaper = { 0: '313103', 1: '313115', 2: '313127' };
  for (const b of [0, 1, 2]) for (const r of [0, 1]) {
    const sel = { g0: [b], [`g0.${b}.g0`]: [r] };
    assert.equal(credits(m.items, sel), 36, `branch ${b} route ${r}`);
    const cs = codes(m.items, sel);
    assert.ok(cs.includes('313101') && cs.includes(firstPaper[b]));
    assert.equal(cs.length, 9); // 7 papers + practical-or-thesis + its viva
  }
});

test('Masters Botany stays manual entry (practical, thesis and viva add to 42, not 36)', () => {
  assert.equal(S.masters.botany, undefined);
});

/* ---------- Honours 2024-25 ---------- */

test('2024-25 Chemistry 1st year matches the official table (900 marks, 36 credits)', () => {
  const y = S.honours2024.chemistry.y1;
  assert.deepEqual(codes(y.items), ['8212851', '8212853', '8212855', '8212856', '8212860', '8213759', '8213761', '8212757', '8212759', '8211571', '8216651', '8216652']);
  assert.equal(y.totalCredits, 36); assert.equal(marks(y.items), 900);
});

test('2024-25 Chemistry 2nd year: 38 credits; the printed 900-mark total is not used because its rows add to 950', () => {
  const y = S.honours2024.chemistry.y2;
  assert.equal(y.totalCredits, 38); assert.equal(y.totalMarks, null);
  assert.equal(marks(y.items), 950);
  assert.match(y.note, /950/);
});

test('2024-25 Mathematics: any two allied sets of theory + lab', () => {
  for (const [yr, tot, mk] of [['y1', 36, 900], ['y2', 38, 950]]) {
    const y = S.honours2024.mathematics[yr], g = y.items.find(i => i.group);
    assert.equal(g.pick, 2); assert.deepEqual(g.options.map(o => o.label), ['Physics', 'Statistics', 'Economics', 'Chemistry']);
    for (const pick of [[0, 1], [2, 3], [1, 3]]) {
      assert.equal(credits(y.items, { g0: pick }), tot); assert.equal(marks(y.items, { g0: pick }), mk);
    }
  }
  assert.ok(codes(S.honours2024.mathematics.y1.items, { g0: [2, 3] }).includes('8212261')); // Bangladesh Agricultural Economics
});

test('2024-25 Psychology: any three allied subjects, Sociology "or" Social Work inside', () => {
  const y1 = S.honours2024.psychology.y1, g = y1.items.find(i => i.group);
  assert.equal(g.pick, 3); assert.equal(g.options.length, 5);
  assert.equal(credits(y1.items, { g0: [2, 3, 4] }), 36);
  assert.ok(codes(y1.items, { g0: [0, 1, 2], 'g0.0.g0': [1] }).includes('8212159'));
  const y2 = S.honours2024.psychology.y2;
  assert.equal(y2.totalCredits, 38); assert.equal(marks(y2.items, { g0: [1, 3, 4] }), 950);
});

test('2024-25 Geography: Group A (any two science sets) or Group B (social-science papers)', () => {
  const y1 = S.honours2024.geography.y1;
  assert.equal(credits(y1.items, { g0: [0], 'g0.0.g0': [3, 4] }), 36);
  assert.equal(credits(y1.items, { g0: [1], 'g0.1.g0': [0, 3, 4] }), 36);
  assert.ok(codes(y1.items, { g0: [1], 'g0.1.g0': [0, 3, 4] }).includes('8213457'));
  const y2 = S.honours2024.geography.y2;
  for (const sel of [{ g0: [0] }, { g0: [1] }, { g0: [1], 'g0.1.g0': [1] }]) {
    assert.equal(credits(y2.items, sel), 38); assert.equal(marks(y2.items, sel), 950);
  }
});

test('2024-25 Social Work: 1st year (700/28) and 2nd year (850/34), Bangla allied title decoded', () => {
  const y1 = S.honours2024['social-work'].y1, y2 = S.honours2024['social-work'].y2;
  assert.equal(y1.totalCredits, 28); assert.equal(marks(y1.items), 700);
  assert.ok(codes(y1.items, { g0: [1] }).includes('8212059'));
  assert.equal(y2.totalCredits, 34); assert.equal(marks(y2.items), 850);
  const bn = C.resolveCourses(y2.items, {}).find(c => c.code === '8221061');
  assert.match(bn.name, /History of Bangla Language and Functional Bangla/);
});

test('no 2024-25 data for CSE (NU has not published one)', () => {
  assert.equal(S.honours2024.cse, undefined);
});

/* ---------- Preliminary to Masters (2016-17 syllabus) ---------- */

test('Preliminary: 30 departments, each matching its file\'s Total row', () => {
  const P = S.prelim, want = { BA: 36, BSS: 36, BBA: 36, BSc: 32 };
  assert.equal(Object.keys(P).length, 30);
  for (const d of S.departments) {
    if (!P[d.id]) continue;
    const y = P[d.id].prelim, expect = d.id === 'cse' ? 39 : want[d.faculty];
    assert.equal(y.totalCredits, expect, d.id);
    assert.equal(credits(y.items), expect, d.id);
  }
  assert.equal(P.anthropology, undefined); assert.equal(P['environmental-science'], undefined); // no file in the ZIP
});

test('Preliminary choices: Philosophy one-of-two, Mathematics any two optional, Statistics any one, Accounting Marketing-or-Economics', () => {
  const ph = S.prelim.philosophy.prelim.items;
  assert.ok(codes(ph, { g0: [1] }).includes('411709') && !codes(ph, { g0: [1] }).includes('411707'));
  const m = S.prelim.mathematics.prelim.items;
  assert.deepEqual(codes(m, { g0: [1, 3] }), ['413701', '413703', '413705', '413707', '413709', '413720', '413713', '413717']);
  assert.equal(credits(S.prelim.statistics.prelim.items, { g0: [1] }), 32);
  assert.ok(codes(S.prelim.accounting.prelim.items, { g0: [1] }).includes('412219'));
  const lis = C.resolveCourses(S.prelim.lis.prelim.items, {});
  assert.deepEqual(lis.filter(c => c.credits === 2).map(c => c.code), ['413814', '413816']);
  assert.equal(C.resolveCourses(S.prelim.cse.prelim.items, {}).find(c => c.code === '410216').credits, 7);
});

test('Preliminary Bangla uses the English titles printed under the Bijoy-font ones', () => {
  const b = C.resolveCourses(S.prelim.bangla.prelim.items, {});
  assert.equal(b[0].name, 'History of Bengali Literature (Ancient & Medieval Era)');
  assert.ok(b.every(c => /^[\x20-\x7E]+$/.test(c.name)), 'no legacy-font mojibake');
});

/* ---------- CSE Honours 2017-18 ---------- */

test('CSE 2017-18 syllabus: semester totals match the official PDFs', () => {
  const want = { y1: [18, 16.5], y2: [18, 16.5], y3: [16.5, 16.5], y4: [18, 18] };
  for (const [y, [s1, s2]] of Object.entries(want)) {
    const cs = C.resolveCourses(S.honours2017.cse[y].items, {});
    const sems = [...new Set(cs.map(c => c.semester))].sort();
    const sum = s => cs.filter(c => c.semester === s).reduce((t, c) => t + c.credits, 0);
    assert.deepEqual([sum(sems[0]), sum(sems[1])], [s1, s2], y);
    assert.equal(S.honours2017.cse[y].totalCredits, s1 + s2);
  }
  assert.equal(S.honours2017.cse.y4.items.find(i => i.group).options.length, 14);
});

test('the 2013-14 CSE data points students from 2017-18 on to the newer syllabus', () => {
  assert.match(S.honours.cse.y1.note, /2017-18/);
  assert.deepEqual(Object.keys(S.honours2017), ['cse']);
});

test('Pali stays manual in the 2013-14 syllabus (only a 2009-10 Pali syllabus is published)', () => {
  assert.equal(S.honours.pali, undefined);
  assert.ok(S.honours2024.pali.y1); // the new syllabus 1st year is there
});
})();

// from test/v3.test.js
(function () {
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/calc.js');

test('resolveSyllabusForSession maps real NU sessions to 2013-24 vs 2024-25+ and CSE 2017-18+', () => {
  assert.equal(C.resolveSyllabusForSession('honours', 'statistics', '2024-25').syl, '2024');
  assert.equal(C.resolveSyllabusForSession('honours', 'statistics', '2025-26').syl, '2024');
  assert.equal(C.resolveSyllabusForSession('honours', 'statistics', '2023-24').syl, '2013');
  assert.equal(C.resolveSyllabusForSession('honours', 'statistics', '2013-14').syl, '2013');
  assert.equal(C.resolveSyllabusForSession('honours', 'cse', '2024-25').syl, '2017');
  assert.equal(C.resolveSyllabusForSession('honours', 'cse', '2017-18').syl, '2017');
  assert.equal(C.resolveSyllabusForSession('honours', 'cse', '2016-17').syl, '2013');
  assert.equal(C.resolveSyllabusForSession('masters', 'statistics', '2023-24').level, 'masters');
  assert.equal(C.resolveSyllabusForSession('prelim', 'statistics', '2023-24').level, 'prelim');
  assert.equal(C.resolveSyllabusForSession('custom', 'statistics', '2024-25').level, 'custom');
});

test('parseNuResultText extracts course codes and grades from pasted results.nu.ac.bd tables', () => {
  const sample = [
    'Paper Code\tPaper Title\tCredit\tGrade',
    '213601\tIntroductory Statistics\t4\tA+',
    '213603  Introductory Probability  4  A-',
    '২১৩৬০৪  Lab 1: Descriptive Statistics  2  B+',
    '213606: C+',
    '213709 - F',
    'Random header line without code A+'
  ].join('\n');

  const res = C.parseNuResultText(sample);
  assert.equal(res.matched, 5);
  assert.deepEqual(res.grades, {
    '213601': 'A+',
    '213603': 'A-',
    '213604': 'B+',
    '213606': 'C+',
    '213709': 'F'
  });
  assert.equal(C.parseNuResultText('').matched, 0);
});
})();

// from test/v4.test.js
(function () {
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
  assert.equal(p.terms[0].credits, 36);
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

test('official syllabi ignore custom courses', () => {
  const pl = P.buildPlan(S, { programme: 'honours', dept: 'statistics', session: '2023-24' });
  const st = { g: { 213601: 'A+' }, sel: {}, v4: 1, custom: [{ name: 'Extra', credits: '4', letter: 'B' }] };
  const r = P.termResult(pl.terms[0], st);
  assert.equal(r.gpa, 4);
  assert.equal(r.total, 28);
  assert.equal(P.isEditable(pl.terms[0]), false);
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
})();

// from test/v45.test.js
(function () {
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
  assert.match(read('sw.js'), /nu-cgpa-v4\.6\.2/);
  const base = { rows: [], mode: 'all' }, card = require('../js/card.js');
  assert.ok(card.computeLayout({ ...base, student: 'A' }).H > card.computeLayout(base).H);
});
})();

// from test/v461.test.js
(function () {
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
})();
