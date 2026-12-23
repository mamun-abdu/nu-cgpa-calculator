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
