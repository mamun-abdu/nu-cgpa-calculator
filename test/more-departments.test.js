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
