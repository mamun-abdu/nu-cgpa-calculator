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
