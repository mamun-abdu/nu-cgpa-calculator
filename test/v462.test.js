const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../js/calc.js');
const P = require('../js/programs.js');
const S = require('../js/syllabus.js');
const I18N = require('../js/i18n.js');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('every department and programme track has a Bangla name', () => {
  assert.equal(P.localName('economics', 'Economics', 'bn'), 'অর্থনীতি');
  for (const d of S.departments) {
    assert.match(P.localName(d.id, d.name, 'bn'), /[\u0980-\u09FF]/, d.id);
    assert.equal(P.localName(d.id, d.name, 'en'), d.name);
  }
  for (const programme of ['degree', 'professional']) {
    for (const track of Object.keys(P.tracksFor(programme))) {
      const pl = P.buildPlan(S, { programme, track });
      assert.match(P.localName('', pl.title, 'bn'), /[\u0980-\u09FF]/, track);
    }
  }
});

test('course titles are tidied for display only', () => {
  assert.equal(C.displayName('Statistics for Economist -I'), 'Statistics for Economist-I');
  assert.equal(C.displayName('  Zoo   Practical –II '), 'Zoo Practical–II');
  assert.equal(C.displayName('Maternal - Child Health'), 'Maternal - Child Health');
  assert.equal(C.displayName('History (13th – 18th century)'), 'History (13th – 18th century)');
});

test('brand is written in Latin script in both languages', () => {
  assert.equal(I18N.t('en', 'appTitle'), 'NU CGPA');
  assert.equal(I18N.t('bn', 'appTitle'), 'NU CGPA');
  for (const f of ['js/i18n.js', 'index.html', 'manifest.webmanifest']) assert.ok(!read(f).includes('এনইউ সিজিপিএ'), f);
});
