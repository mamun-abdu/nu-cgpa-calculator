// from test/v41.test.js
(function () {
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/calc.js');
const P = require('../js/programs.js');
const S = require('../js/syllabus.js');

const stats = () => P.buildPlan(S, { programme: 'honours', dept: 'statistics', session: '2023-24' });
const y3 = () => C.resolveCourses(stats().terms[2].official.items).filter(c => !c.nonCredit);
const LETTERS = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'D', 'F'];

const header = [
  'National University, Bangladesh', 'Home  About  Notices  Contact Us',
  'Honours 3rd Year Examination - 2023', 'Name : MD. RAHIM UDDIN', 'Roll No : 234567',
  'Registration No: 20191234567', 'Session : 2019-20', 'College : Cumilla Victoria Govt. College',
  'Published: 12/05/2024', 'Course Code\tCourse Title\tCredit\tLetter Grade'
].join('\n');
const footer = '\nGPA: 3.45\nResult: Promoted\nCGPA 3.21\nCopyright © 2024 National University. All rights reserved.\nPhone: 492123';

function expected(list) { return Object.fromEntries(list.map((c, i) => [c.code, LETTERS[i % 10]])); }

test('full-page copy with headers, roll numbers and footer', () => {
  const list = y3();
  const body = list.map((c, i) => c.code + '\t' + c.name + '\t' + c.credits + '\t' + LETTERS[i % 10]).join('\n');
  const r = C.parseNuResultText(header + '\n' + body + footer);
  assert.deepEqual(r.grades, expected(list));
});

test('broken lines from a mobile browser copy', () => {
  const list = y3();
  const body = list.map((c, i) => [c.code, ...c.name.split(' ').reduce((a, w, k) => (k % 2 ? a[a.length - 1] += ' ' + w : a.push(w), a), []), String(c.credits), LETTERS[i % 10]].join('\n\n')).join('\n');
  assert.deepEqual(C.parseNuResultText(header + '\n' + body + footer).grades, expected(list));
});

test('single flattened line', () => {
  const list = y3();
  const flat = (header + ' ' + list.map((c, i) => c.code + ' ' + c.name + ' ' + c.credits + ' ' + LETTERS[i % 10]).join(' ') + footer).replace(/\s+/g, ' ');
  assert.deepEqual(C.parseNuResultText(flat).grades, expected(list));
});

test('A+, A and A- stay distinct, including unicode dashes and spacing', () => {
  const r = C.parseNuResultText('213601 Intro 4 A+\n213603 Prob 4 A\n213604 Lab 2 A-\n213606 Lab 2 A−\n213709 Math 4 A –\n213711 Calc 4 A +');
  assert.deepEqual(r.grades, { 213601: 'A+', 213603: 'A', 213604: 'A-', 213606: 'A-', 213709: 'A-', 213711: 'A+' });
});

test('merged columns, pipes and grade points after the letter', () => {
  const r = C.parseNuResultText('| 213601 | Introductory Statistics | 4 | B+ | 3.25 |\n213603Introductory Probability 4A-\n213604: C+\n213606 Grade: D');
  assert.deepEqual(r.grades, { 213601: 'B+', 213603: 'A-', 213604: 'C+', 213606: 'D' });
});

test('Absent counts as F and letters inside titles are ignored', () => {
  const r = C.parseNuResultText('510809 C Programming 3 B\n213601 A study of samples 4 A-\n213603 Probability 4 Absent\n213604 Lab 2 F');
  assert.deepEqual(r.grades, { 510809: 'B', 213601: 'A-', 213603: 'F', 213604: 'F' });
});

test('a code right after a roll number and Part A in titles', () => {
  assert.deepEqual(C.parseNuResultText('Roll No: 123456 243601 Multivariate Analysis 4 A-').grades, { 243601: 'A-' });
  assert.deepEqual(C.parseNuResultText('212806 Chemistry Practical (Part A: Qualitative Analysis; Part B: Purification) 4 B+').grades, { 212806: 'B+' });
});

test('every official course list survives a pasted copy', () => {
  const plans = [];
  for (const d of S.departments) {
    for (const session of ['2023-24', '2024-25']) plans.push(P.buildPlan(S, { programme: 'honours', dept: d.id, session }));
    for (const programme of ['masters', 'prelim']) plans.push(P.buildPlan(S, { programme, dept: d.id }));
  }
  for (const track of ['cse', 'ece']) plans.push(P.buildPlan(S, { programme: 'professional', track }));
  for (const pl of plans) for (const t of pl.terms) {
    if (!t.official) continue;
    const cs = C.resolveCourses(t.official.items).filter(c => !c.nonCredit);
    for (const sep of [' ', '\n']) {
      const r = C.parseNuResultText(cs.map((c, i) => [c.code, c.name, c.credits, LETTERS[i % 10]].join(sep)).join(sep));
      cs.forEach((c, i) => assert.equal(r.grades[c.code], LETTERS[i % 10], pl.key + ' ' + c.code + ' ' + c.name));
    }
  }
});

test('ids, dates and GPAs are not read as courses', () => {
  assert.equal(C.parseNuResultText('Roll No: 234567\nReg. No. 123456\nDate 12-05-2024\nGPA 3.45\nPromoted').matched, 0);
  assert.equal(C.parseNuResultText('Roll 234567 Result A').matched, 0);
  assert.equal(C.parseNuResultText('213601 Introductory Statistics 4\nGPA: 3.45\nA').matched, 0);
  assert.equal(C.parseNuResultText(null).matched, 0);
});

test('seven-digit Preliminary codes still work', () => {
  assert.deepEqual(C.parseNuResultText('8222551\nIntermediate Accounting (In English)\n4\nB-').grades, { 8222551: 'B-' });
});

test('pasted codes switch to the matching year', () => {
  const pl = stats(), list = y3();
  const grades = expected(list);
  const hits = P.matchPasted(pl, grades, 'y1');
  assert.equal(hits[0].id, 'y3');
  const st = { g: {}, m: {}, sel: {} };
  assert.deepEqual(P.applyPasted(pl.terms[2], st, grades), { matched: list.length, total: list.length });
  assert.deepEqual(st.g, grades);
  assert.deepEqual(P.matchPasted(pl, { 999999: 'A' }, 'y1'), []);
});

test('pasting an elective code selects that elective', () => {
  const pl = P.buildPlan(S, { programme: 'professional', track: 'ece' });
  const term = pl.terms[7], st = { g: {}, sel: {} };
  const r = P.applyPasted(term, st, { 540837: 'A', 540839: 'B+' });
  assert.equal(r.matched, 2);
  assert.deepEqual(st.sel.g0, [6, 7]);
});

test('only template programmes are editable', () => {
  for (const programme of ['honours', 'masters']) assert.ok(P.buildPlan(S, { programme, dept: 'statistics', session: '2023-24' }).terms.every(t => !P.isEditable(t)));
  assert.equal(P.isEditable(P.buildPlan(S, { programme: 'prelim', dept: 'accounting' }).terms[0]), false);
  for (const track of ['cse', 'ece']) assert.ok(P.buildPlan(S, { programme: 'professional', track }).terms.every(t => !P.isEditable(t)));
  for (const track of ['bba', 'bed', 'mba', 'llb']) assert.ok(P.buildPlan(S, { programme: 'professional', track }).terms.every(P.isEditable));
  assert.ok(P.buildPlan(S, { programme: 'degree', track: 'ba' }).terms.every(P.isEditable));
  const rows = P.fillTemplate([{ credits: '3' }], C.parseNuResultText('110101 Principles of Management 3 A+\n110103 Accounting B').entries);
  assert.deepEqual(rows.map(r => [r.name, r.credits, r.letter]), [['Principles of Management', '3', 'A+'], ['Accounting', '3', 'B']]);
});

test('result scope isolates a single year', () => {
  const pl = stats();
  const store = { y1: { g: { 213601: 'A+' }, sel: {} }, y2: { g: { 223601: 'C' }, sel: {} } };
  const all = P.scopedResult(pl, store, 'all');
  assert.equal(all.score, 3.13);
  assert.equal(all.terms.length, 4);
  const one = P.scopedResult(pl, store, 'y2');
  assert.equal(one.score, 2.25);
  assert.equal(one.credits, 4);
  assert.equal(one.total, 28);
  assert.deepEqual(one.terms.map(x => x.term.id), ['y2']);
  assert.equal(P.scopedResult(pl, store, 'y4').score, null);
  assert.equal(P.scopedResult(pl, store, 'nope').scope, 'all');
});

test('saved sessions map onto the two syllabus options', () => {
  for (const s of C.NU_SESSIONS) {
    const era = C.syllabusEra(s);
    assert.equal(era, s >= '2024-25' ? '2024-25' : '2023-24');
    assert.equal(C.resolveSyllabusForSession('honours', 'statistics', era).syl, C.resolveSyllabusForSession('honours', 'statistics', s).syl);
  }
  assert.equal(C.syllabusEra(undefined), '2023-24');
});
})();
