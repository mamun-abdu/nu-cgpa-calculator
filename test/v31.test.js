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
