// from test/calc.test.js
(function () {
/* Run with: npm test   (Node 18+, no dependencies) */
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/calc.js');
const S = require('../js/syllabus.js');

test('grade scale matches NU (80+ = A+ 4.00 ... below 40 = F)', () => {
  const cases = [[100, 'A+'], [80, 'A+'], [79.99, 'A'], [75, 'A'], [70, 'A-'], [65, 'B+'], [60, 'B'], [55, 'B-'], [50, 'C+'], [45, 'C'], [40, 'D'], [39.9, 'F'], [0, 'F']];
  for (const [p, l] of cases) assert.equal(C.gradeFromPercent(p).letter, l, `${p}%`);
  assert.equal(C.gradeFromPercent(101), null);
  assert.equal(C.gradeFromPercent(-1), null);
  assert.deepEqual(C.GRADES.map(g => g.point), [4, 3.75, 3.5, 3.25, 3, 2.75, 2.5, 2.25, 2, 0]);
});

test('marks use the paper\'s own full marks (50, 75 or 100)', () => {
  assert.equal(C.gradeFromMarks(40, 50).letter, 'A+');  // 80%
  assert.equal(C.gradeFromMarks(56, 75).letter, 'A-');  // 74.67%
  assert.equal(C.gradeFromMarks(60, 75).letter, 'A+');  // 80%
  assert.equal(C.gradeFromMarks('৭৫', null).letter, 'A'); // Bangla digits, out of 100
  assert.equal(C.gradeFromMarks(51, 50), null);
  assert.equal(C.gradeFromMarks('abc', 100), null);
});

// The worked example NU publishes at results.nu.ac.bd/Hon_consolidated_result_rule.pdf
const nuExample = {
  y1: [[4, 'A'], [4, 'B-'], [2, 'A-'], [4, 'A+'], [4, 'A-'], [2, 'A-'], [2, 'A+'], [4, 'C+'], [2, 'C+']],
  y2: [[4, 'A'], [2, 'A-'], [4, 'A+'], [4, 'A'], [4, 'C+'], [2, 'A+'], [2, 'A+'], [4, 'A'], [2, 'B+']],
  y3: [[4, 'B+'], [4, 'B+'], [4, 'A-'], [4, 'A'], [4, 'A+'], [4, 'A-'], [2, 'A+'], [2, 'A+'], [2, 'A+'], [2, 'A+']],
  y4: [[4, 'A-'], [4, 'A-'], [4, 'A-'], [4, 'A+'], [4, 'A+'], [4, 'A+'], [4, 'A+'], [2, 'A+'], [2, 'A+'], [2, 'A+'], [2, 'A+'], [4, 'A+']]
};
const toEntries = rows => rows.map(([credits, letter]) => ({ credits, letter }));

test('reproduces NU\'s official worked example year by year', () => {
  const r1 = C.computeGPA(toEntries(nuExample.y1));
  assert.equal(r1.points, 93); assert.equal(r1.credits, 28); assert.equal(r1.gpa, 3.32);
  const r2 = C.computeGPA(toEntries(nuExample.y2));
  assert.equal(r2.points, 100.5); assert.equal(r2.gpa, 3.59);
  const r3 = C.computeGPA(toEntries(nuExample.y3));
  assert.equal(r3.points, 117); assert.equal(r3.credits, 32); assert.equal(r3.gpa, 3.66);
  const r4 = C.computeGPA(toEntries(nuExample.y4));
  assert.equal(r4.points, 154); assert.equal(r4.credits, 40); assert.equal(r4.gpa, 3.85);
});

test('CGPA is total points / total credits (464.5 / 128 = 3.63), not an average of GPAs', () => {
  const years = ['y1', 'y2', 'y3', 'y4'].map(y => C.computeGPA(toEntries(nuExample[y])));
  const r = C.computeCGPA(years);
  assert.equal(r.points, 464.5); assert.equal(r.credits, 128); assert.equal(r.cgpa, 3.63);
  const plainAverage = C.round2(years.reduce((s, y) => s + y.gpa, 0) / 4);
  assert.notEqual(plainAverage, r.cgpa); // 3.61 would be wrong
  assert.equal(r.letter, 'A-');
});

test('a typed GPA for a year counts as gpa x credits', () => {
  const r = C.computeCGPA([{ gpa: 3.5, credits: 28 }, { points: 100.5, credits: 28 }]);
  assert.equal(r.points, 198.5); assert.equal(r.cgpa, 3.54);
  assert.equal(C.computeCGPA([{ gpa: 5, credits: 28 }]).cgpa, null);
});

test('ungraded rows are skipped, F counts with 0 points and is reported', () => {
  const r = C.computeGPA([{ credits: 4, letter: 'A+' }, { credits: 4, letter: '' }, { credits: 2, letter: 'F' }]);
  assert.equal(r.credits, 6); assert.equal(r.totalCredits, 10); assert.equal(r.gpa, 2.67); assert.equal(r.fails, 1);
  assert.equal(C.computeGPA([]).gpa, null);
});

test('letter for a GPA uses the grade-point cut-offs', () => {
  assert.equal(C.letterFromGPA(4), 'A+'); assert.equal(C.letterFromGPA(3.749), 'A'); assert.equal(C.letterFromGPA(3.74), 'A-');
  assert.equal(C.letterFromGPA(2), 'D'); assert.equal(C.letterFromGPA(1.99), 'F'); assert.equal(C.letterFromGPA(4.2), null);
});

test('target helper: GPA needed in the remaining credits (rounded up)', () => {
  const r = C.requiredGpa(3.2, 56, 72, 3.5);
  assert.equal(r.required, 3.74); assert.equal(r.possible, true); // (3.5*128 - 3.2*56)/72 = 3.7333
  assert.equal(C.requiredGpa(2.0, 96, 32, 3.75).possible, false);
  assert.equal(C.requiredGpa(3.9, 96, 32, 3.5).required, 2.3);
  assert.equal(C.requiredGpa(3.9, 120, 8, 3.5).alreadyMet, true);
  assert.equal(C.requiredGpa(3, 10, 0, 3).ok, false);
});

test('parseNum understands Bangla digits and comma decimals', () => {
  assert.equal(C.parseNum('৩.৫০'), 3.5); assert.equal(C.parseNum('3,75'), 3.75); assert.ok(Number.isNaN(C.parseNum('3.5.1')));
});

/* ---------- syllabus data ---------- */

function walk(items, fn) { for (const it of items) { if (it.group) it.options.forEach(o => walk(o.items, fn)); else fn(it); } }
function everyYear(fn) {
  for (const lv of ['honours', 'honours2024', 'honours2017', 'masters', 'prelim']) for (const d of Object.keys(S[lv])) for (const y of Object.keys(S[lv][d])) fn(lv, d, y, S[lv][d][y]);
}

test('every year adds up to the official total credits whatever options you choose', () => {
  // try the default choice and the last-options choice for every group
  everyYear((lv, d, y, yr) => {
    assert.equal(C.yearCredits(yr.items, {}), yr.totalCredits, `${lv} ${d} ${y} default`);
    const sel = {};
    (function lastOptions(items, prefix) {
      let gi = 0;
      for (const it of items) if (it.group) {
        const path = prefix + gi++;
        const n = Math.min(it.pick, it.options.length);
        sel[path] = Array.from({ length: n }, (_, k) => it.options.length - n + k);
        it.options.forEach((o, oi) => lastOptions(o.items, path + '.' + oi + '.g'));
      }
    })(yr.items, 'g');
    assert.equal(C.yearCredits(yr.items, sel), yr.totalCredits, `${lv} ${d} ${y} last options`);
  });
});

test('marks also add up to the official total where the syllabus prints marks', () => {
  everyYear((lv, d, y, yr) => {
    if (yr.totalMarks == null) return;
    const marks = C.resolveCourses(yr.items, {}).reduce((s, c) => s + (c.nonCredit ? 0 : c.marks), 0);
    assert.equal(marks, yr.totalMarks, `${lv} ${d} ${y}`);
  });
});

test('course records are well formed and every year points at an nu.ac.bd source', () => {
  everyYear((lv, d, y, yr) => {
    assert.match(yr.source, /^https:\/\/www\.nu\.ac\.bd\//);
    walk(yr.items, c => {
      assert.match(c.code, /^\d{6,7}$/, `${d} ${y} ${c.code}`);
      assert.ok(c.name && c.name.length > 2);
      assert.ok(c.nonCredit ? c.credits === 0 : c.credits > 0);
    });
  });
});

test('known Statistics rows match the official 2013-14 tables used by the Statistics app', () => {
  const y1 = C.resolveCourses(S.honours.statistics.y1.items, {});
  assert.deepEqual(y1.map(c => c.code), ['213601', '213603', '213604', '213606', '213709', '213711', '212209', '212211', '211501']);
  assert.equal(S.honours.statistics.y4.totalCredits, 40);
  const y4 = C.resolveCourses(S.honours.statistics.y4.items, {});
  assert.equal(y4.length, 12); // 5 core + 2 optional + 2 labs + 2 optional labs + viva
  const y2 = C.resolveCourses(S.honours.statistics.y2.items, {});
  assert.ok(y2.find(c => c.code === '221109').nonCredit);
});

test('choosing options swaps the right courses in', () => {
  const phy = S.honours.physics.y1.items;
  const def = C.resolveCourses(phy, {}).map(c => c.code);
  assert.ok(def.includes('212807') && !def.includes('213607'));
  const stat = C.resolveCourses(phy, { g0: [1] }).map(c => c.code);
  assert.ok(stat.includes('213607') && stat.includes('213608') && !stat.includes('212807'));
});

test('toggleOption keeps exactly N picks and drops the oldest', () => {
  const g = { pick: 2, options: [{}, {}, {}] };
  assert.deepEqual(C.toggleOption(g, 'g0', {}, 2), [1, 2]);
  assert.deepEqual(C.toggleOption(g, 'g0', { g0: [1, 2] }, 0), [2, 0]);
  assert.deepEqual(C.toggleOption(g, 'g0', { g0: [1, 2] }, 1), [1, 2]);
  assert.deepEqual(C.toggleOption({ pick: 1, options: [{}, {}] }, 'g0', {}, 1), [1]);
});

test('2024-25 Statistics matches the official new-syllabus tables (36 + 38 credits)', () => {
  const y1 = C.resolveCourses(S.honours2024.statistics.y1.items, {});
  assert.deepEqual(y1.map(c => c.code), ['8213651', '8213653', '8213655', '8213656', '8213658', '8213759', '8213761', '8212259', '8212261', '8211571', '8216651', '8216652']);
  assert.equal(S.honours2024.statistics.y1.totalCredits, 36);
  const y2 = C.resolveCourses(S.honours2024.statistics.y2.items, {});
  assert.equal(S.honours2024.statistics.y2.totalCredits, 38);
  assert.ok(y2.some(c => c.code === '8221171' && c.credits === 4)); // Functional English counts now
  assert.equal(S.honours2024.statistics.y3, undefined); // not published by NU yet
});

test('every department has a name and faculty, and data only uses known department ids', () => {
  const ids = new Set(S.departments.map(d => d.id));
  for (const lv of ['honours', 'honours2024', 'honours2017', 'masters', 'prelim']) for (const d of Object.keys(S[lv])) assert.ok(ids.has(d), d);
  for (const d of S.departments) assert.ok(['BA', 'BSS', 'BSc', 'BBA'].includes(d.faculty));
});
})();

// from test/redesign.test.js
(function () {
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/calc.js');

test('nuClassFromCGPA matches official National University Honours class thresholds', () => {
  assert.equal(C.nuClassFromCGPA(4.00).id, 'first');
  assert.equal(C.nuClassFromCGPA(3.00).id, 'first');
  assert.equal(C.nuClassFromCGPA(2.99).id, 'second');
  assert.equal(C.nuClassFromCGPA(2.25).id, 'second');
  assert.equal(C.nuClassFromCGPA(2.24).id, 'third');
  assert.equal(C.nuClassFromCGPA(2.00).id, 'third');
  assert.equal(C.nuClassFromCGPA(1.99).id, 'fail');
  assert.equal(C.nuClassFromCGPA(0).id, 'fail');
  assert.equal(C.nuClassFromCGPA(null), null);
});

test('solveTargetCGPA flags locked, achievable, and unreachable targets accurately', () => {
  // 88 credits earned at 3.80 (= 334.4 pts), 40 credits remaining (total 128)
  const solved = C.solveTargetCGPA(334.4, 88, 40, [
    { target: 3.00, label: 'First Class' },
    { target: 3.50, label: 'A-' },
    { target: 3.95, label: 'Near perfect' }
  ]);
  // 3.00*128 = 384 -> needs 49.6 / 40 = 1.24 <= 2.00 (locked in with minimum pass)
  assert.equal(solved[0].status, 'locked');
  // 3.50*128 = 448 -> needs 113.6 / 40 = 2.84
  assert.equal(solved[1].status, 'achievable');
  assert.equal(solved[1].needed, 2.84);
  // 3.95*128 = 505.6 -> needs 171.2 / 40 = 4.28 > 4.00
  assert.equal(solved[2].status, 'unreachable');
  assert.equal(solved[2].needed, 4.28);
});

test('solveTargetCGPA handles zero remaining credits cleanly', () => {
  const done = C.solveTargetCGPA(448, 128, 0, [3.00, 3.50, 3.75]);
  assert.equal(done[0].status, 'locked');
  assert.equal(done[1].status, 'locked');
  assert.equal(done[2].status, 'unreachable');
});

test('safeJsonParse strips prototype pollution keys and rejects invalid payloads', () => {
  const malicious = '{"dept":"statistics","__proto__":{"polluted":true},"constructor":{"bad":1},"nested":{"prototype":{"x":1},"ok":42}}';
  const clean = C.safeJsonParse(malicious);
  assert.equal(clean.dept, 'statistics');
  assert.equal(clean.nested.ok, 42);
  assert.equal(({}).polluted, undefined);
  assert.equal(Object.prototype.hasOwnProperty.call(clean, '__proto__'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(clean, 'constructor'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(clean.nested, 'prototype'), false);

  assert.equal(C.safeJsonParse('not json'), null);
  assert.equal(C.safeJsonParse('[1,2,3]'), null);
  assert.equal(C.safeJsonParse('x'.repeat(600000)), null);
});
})();

// from test/v31.test.js
(function () {
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/calc.js');
const I18N = require('../js/i18n.js');

test('simulateImprovements computes exact CGPA delta and detects NU class boundary crossing', () => {
  const entries = [
    { id: 'y1:213601', code: '213601', name: 'Intro Stats', yearLabel: '1st Year', credits: 4, letter: 'B' },
    { id: 'y1:213603', code: '213603', name: 'Probability', yearLabel: '1st Year', credits: 4, letter: 'D' },
    { id: 'y1:213604', code: '213604', name: 'Lab 1', yearLabel: '1st Year', credits: 2, letter: 'A' },
    { id: 'y1:213606', code: '213606', name: 'Lab 2', yearLabel: '1st Year', credits: 2, letter: 'F' }
  ];
  // Before: (12 + 8 + 7.5 + 0) / 12 = 27.5 / 12 = 2.29 (Second Class)
  // Upgrade F -> A (7.5) and D -> B+ (13): (12 + 13 + 7.5 + 7.5) / 12 = 40 / 12 = 3.33 (First Class!)
  const sim = C.simulateImprovements(entries, { 'y1:213606': 'A', 'y1:213603': 'B+' });
  assert.equal(sim.before.cgpa, 2.29);
  assert.equal(sim.before.classInfo.id, 'second');
  assert.equal(sim.after.cgpa, 3.33);
  assert.equal(sim.after.classInfo.id, 'first');
  assert.equal(sim.delta, 1.04);
  assert.equal(sim.crossedClass, true);
  // Candidates sorted worst-grade first: F before D
  assert.deepEqual(sim.candidates.map(c => c.letter), ['F', 'D']);
});

test('i18n EN and BN dictionaries have identical keys and clean interpolation', () => {
  const enKeys = Object.keys(I18N.STRINGS.en).sort();
  const bnKeys = Object.keys(I18N.STRINGS.bn).sort();
  assert.deepEqual(bnKeys, enKeys);
  assert.equal(I18N.t('en', 'creditsCounted', { earned: 28, total: 128 }), '28 / 128 credits counted');
  assert.equal(I18N.t('bn', 'creditsCounted', { earned: 28, total: 128 }), '28 / 128 ক্রেডিট গণনা হয়েছে');
});
})();
