// from test/v42.test.js
(function () {
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const CARD = require('../js/card.js');
const C = require('../js/calc.js');
const P = require('../js/programs.js');
const S = require('../js/syllabus.js');

const ROOT = path.resolve(__dirname, '..');

test('single-term card layout scales dynamically with course count and wrapped titles', () => {
  const pl = P.buildPlan(S, { programme: 'honours', dept: 'statistics', session: '2023-24' });
  const y1Courses = C.resolveCourses(pl.terms[0].official.items).filter(c => !c.nonCredit);
  const rows7 = y1Courses.map((c, i) => ({
    code: c.code,
    name: c.name,
    cr: String(c.credits),
    letter: 'A+',
    point: '4.00',
    tier: 'a'
  }));
  const rows14 = rows7.concat(rows7);

  const l7 = CARD.computeLayout({ mode: 'term', rows: rows7 }, (txt) => txt.length > 34 ? [txt.slice(0, 34), txt.slice(34)] : [txt]);
  const l14 = CARD.computeLayout({ mode: 'term', rows: rows14 }, (txt) => txt.length > 34 ? [txt.slice(0, 34), txt.slice(34)] : [txt]);
  const lCum = CARD.computeLayout({ mode: 'term', rows: rows7, cumulative: { label: 'Cumulative', value: '3.75' } });

  assert.equal(l7.isTerm, true);
  assert.equal(l7.rowLayouts.length, rows7.length);
  assert.equal(l14.rowLayouts.length, rows14.length);
  assert.ok(l14.H > l7.H + 300, '14-course card must expand dynamically without truncating');
  assert.ok(lCum.headerH > l7.headerH, 'header expands when cumulative pill is shown');
});

test('cumulative card layout handles all terms cleanly', () => {
  const rows = [
    { label: '1st Year', cr: '24 cr', gpa: '3.75', letter: 'A', tier: 'a' },
    { label: '2nd Year', cr: '28 cr', gpa: '3.50', letter: 'A-', tier: 'a' },
    { label: '3rd Year', cr: '32 cr', gpa: '3.25', letter: 'B+', tier: 'b' },
    { label: '4th Year', cr: '40 cr', gpa: '3.80', letter: 'A+', tier: 'a' }
  ];
  const l = CARD.computeLayout({ mode: 'all', rows });
  assert.equal(l.isTerm, false);
  assert.equal(l.rowLayouts.length, 4);
  assert.ok(l.H > l.headerH + l.theadH + l.footH);
});

test('bundles Bangladeshi editorial Bangla fonts and removes Hind Siliguri', () => {
  assert.ok(fs.existsSync(path.join(ROOT, 'fonts/solaimanlipi.woff2')));
  assert.ok(fs.existsSync(path.join(ROOT, 'fonts/tiro-bangla.woff2')));
  assert.ok(!fs.existsSync(path.join(ROOT, 'fonts/hind-siliguri-400.woff2')));
  const css = fs.readFileSync(path.join(ROOT, 'css/style.css'), 'utf8');
  assert.ok(css.includes("'SolaimanLipi'") && css.includes("'Tiro Bangla'"));
  assert.ok(!css.includes('Hind Siliguri'));
  assert.ok(css.includes('#F6F8FB') && css.includes('#0F2544'));
});
})();

// from test/v43.test.js
(function () {
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../js/calc.js');
const P = require('../js/programs.js');
const S = require('../js/syllabus.js');
const I18N = require('../js/i18n.js');

const ROOT = path.resolve(__dirname, '..');

test('gradedTermCount === 0: defaults Result scope to active term, not cumulative', () => {
  const pl = P.buildPlan(S, { programme: 'honours', dept: 'statistics', session: '2023-24' });
  const o = P.planResult(pl, {});
  assert.equal(o.gradedTermCount, 0);
  assert.deepEqual(o.gradedTerms, []);
  assert.equal(P.defaultResultScope(pl, {}, 'y1'), 'y1');
  assert.equal(P.defaultResultScope(pl, {}, 'y2'), 'y2');
});

test('gradedTermCount === 1: isolates single graded term and never defaults to cumulative', () => {
  const pl = P.buildPlan(S, { programme: 'honours', dept: 'statistics', session: '2023-24' });
  const y1Code = C.resolveCourses(pl.terms[0].official.items).find(c => !c.nonCredit).code;
  const storeY1 = { y1: { g: { [y1Code]: 'A+' } } };
  const o1 = P.planResult(pl, storeY1);
  assert.equal(o1.gradedTermCount, 1);
  assert.deepEqual(o1.gradedTerms, ['y1']);
  assert.equal(P.defaultResultScope(pl, storeY1, 'y2'), 'y1');

  // Even a single F grade counts the term as graded
  const y2Code = C.resolveCourses(pl.terms[1].official.items).find(c => !c.nonCredit).code;
  const storeY2Fail = { y2: { g: { [y2Code]: 'F' } } };
  const o2 = P.planResult(pl, storeY2Fail);
  assert.equal(o2.gradedTermCount, 1);
  assert.deepEqual(o2.gradedTerms, ['y2']);
  assert.equal(P.defaultResultScope(pl, storeY2Fail, 'y1'), 'y2');
});

test('gradedTermCount >= 2: enables cumulative CGPA default scope', () => {
  const pl = P.buildPlan(S, { programme: 'honours', dept: 'statistics', session: '2023-24' });
  const y1Code = C.resolveCourses(pl.terms[0].official.items).find(c => !c.nonCredit).code;
  const y2Code = C.resolveCourses(pl.terms[1].official.items).find(c => !c.nonCredit).code;
  const store = { y1: { g: { [y1Code]: 'A' } }, y2: { g: { [y2Code]: 'A-' } } };
  const o = P.planResult(pl, store);
  assert.equal(o.gradedTermCount, 2);
  assert.deepEqual(o.gradedTerms, ['y1', 'y2']);
  assert.equal(P.defaultResultScope(pl, store, 'y1'), 'all');
});

test('academic English & Bangla tab labels and export strings are present', () => {
  assert.equal(I18N.t('en', 'tabCourses'), 'Grades');
  assert.equal(I18N.t('en', 'tabQuick'), 'Quick');
  assert.equal(I18N.t('en', 'tabPlan'), 'Planner');
  assert.equal(I18N.t('en', 'tabResult'), 'Result');
  assert.equal(I18N.t('en', 'exportResult'), 'Export');

  assert.equal(I18N.t('bn', 'tabCourses'), 'গ্রেড');
  assert.equal(I18N.t('bn', 'tabQuick'), 'কুইক');
  assert.equal(I18N.t('bn', 'tabPlan'), 'প্ল্যানার');
  assert.equal(I18N.t('bn', 'tabResult'), 'রেজাল্ট');
  assert.equal(I18N.t('bn', 'exportResult'), 'এক্সপোর্ট');
});

test('cross-device responsive CSS & safe-area polish', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'css/style.css'), 'utf8');
  assert.ok(html.includes('viewport-fit=cover'));
  assert.ok(css.includes('env(safe-area-inset-top)'));
  assert.ok(css.includes('env(safe-area-inset-bottom)'));
  assert.ok(css.includes('font-size: 16px'));
  assert.ok(css.includes('touch-action: manipulation'));
  assert.ok(css.includes('overscroll-behavior-y: contain'));
  assert.ok(css.includes('@media (min-width: 768px)'));
  assert.ok(css.includes('@media (min-width: 1024px)'));
});
})();

// from test/v431.test.js
(function () {
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I18N = require('../js/i18n.js');

const ROOT = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

test('first visit opens the programme picker inline and remembers Done or a choice', () => {
  const app = read('js/app.js');
  assert.match(app, /var setupOpen = isFirstVisit\(storedAtLoad\)/);
  assert.match(app, /setupOpen \? setupPanel\(\) : pickerBar\(pl\)/);
  assert.match(app, /function finishSetup\(\) \{ setupOpen = false; state\.setupDone = true; \}/);
  assert.match(app, /if \(p\.setupDone\) s\.setupDone = true;/);
  assert.match(read('css/style.css'), /\.setup \.opt-list \{[^}]*overflow-y: auto/);
});

test('Paste Result sits beside Reset and language pill sits beside Menu', () => {
  const app = read('js/app.js');
  const html = read('index.html');
  assert.match(app, /class: 'course-actions'/);
  assert.match(app, /btn\(tr\('pasteShort'\), openPaste/);
  assert.ok(html.indexOf('id="lang-btn"') > 0 && html.indexOf('id="lang-btn"') < html.indexOf('id="menu-btn"'));
  assert.equal(I18N.t('en', 'pasteShort'), 'Paste Result');
  assert.equal(I18N.t('bn', 'pasteShort'), 'পেস্ট করুন');
  assert.ok(I18N.t('en', 'setupHint').length > 10);
  assert.ok(I18N.t('bn', 'setupTitle').length > 4);
});

test('service worker cache is bumped', () => {
  assert.match(read('sw.js'), /nu-cgpa-v4\.\d+\.\d+/);
  assert.match(JSON.parse(read('package.json')).version, /^4\.\d+\.\d+$/);
});
})();

// from test/v44.test.js
(function () {
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I18N = require('../js/i18n.js');

const ROOT = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

test('natural Bangladeshi student Bangla terminology & English polish', () => {
  assert.equal(I18N.t('bn', 'deptLabel'), 'ডিপার্টমেন্ট');
  assert.equal(I18N.t('bn', 'planModeRetake'), 'ইমপ্রুভমেন্ট');
  assert.equal(I18N.t('bn', 'retakeTitle'), 'ইমপ্রুভমেন্ট সিমুলেটর');
  assert.equal(I18N.t('bn', 'quickTitle'), 'কুইক সিজিপিএ');
  assert.equal(I18N.t('bn', 'resultTitle'), 'রেজাল্ট সামারি');
  assert.equal(I18N.t('bn', 'printPdf'), 'প্রিন্ট / পিডিএফ');
  assert.equal(I18N.t('bn', 'about'), 'অ্যাবাউট');
  assert.match(I18N.t('bn', 'printFoot'), /nucgpa\.pages\.dev/);
  assert.match(I18N.t('en', 'printFoot'), /nucgpa\.pages\.dev/);
});

test('custom NU CGPA SVG logo & Cloudflare Pages URL wired everywhere', () => {
  const svg = read('icon.svg');
  assert.match(svg, /#F59E0B/);
  assert.match(svg, /#1D4ED8/);
  assert.match(svg, /<path /);
  assert.match(read('js/app.js'), /var SITE = 'nucgpa\.pages\.dev'/);
  assert.match(read('js/card.js'), /nucgpa\.pages\.dev/);
  assert.match(read('index.html'), /https:\/\/nucgpa\.pages\.dev\/og\.png/);
  assert.match(read('README.md'), /https:\/\/nucgpa\.pages\.dev/);
});

test('service worker cache and package version bumped', () => {
  assert.match(read('sw.js'), /nu-cgpa-v4\.6\.2/);
  assert.equal(JSON.parse(read('package.json')).version, '4.6.2');
});
})();

// from test/v46.test.js
(function () {
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const M = require('../js/motion.js');
const I18N = require('../js/i18n.js');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

test('count-up eases forward and lands exactly on the score', () => {
  assert.equal(M.between(0, 3.66, 0), 0);
  assert.ok(M.between(0, 3.66, 0.5) > 1.83 && M.between(0, 3.66, 0.5) < 3.66);
  assert.equal(M.between(3.9, 3.25, 1), 3.25);
  assert.equal(M.between(0, 3.25, 4), 3.25);
  const node = { textContent: '3.66' };
  M.count(node, 0, 3.66);
  assert.equal(node.textContent, '3.66');
});

test('tilt stays within its limit', () => {
  assert.deepEqual(M.tilt(0.5, 0.5), { rx: 0, ry: 0 });
  assert.deepEqual(M.tilt(1, 0, 4), { rx: 4, ry: 4 });
  assert.deepEqual(M.tilt(-3, 9, 3), { rx: -3, ry: -3 });
});

test('install banner is replaced by a header shortcut and the menu entry remains', () => {
  const app = read('js/app.js');
  assert.ok(!app.includes('install-promo') && !read('css/style.css').includes('install-promo'));
  assert.ok(app.includes("menuLink('phone', 'installCta'"));
  assert.match(read('index.html'), /id="install-btn"[^>]*hidden/);
  assert.ok(read('sw.js').includes("'./js/motion.js'"));
  for (const l of ['en', 'bn']) for (const k of ['installShort', 'guide1', 'guide2', 'guide3']) assert.ok(I18N.STRINGS[l][k], l + k);
});

test('exported card draws the same mark as icon.svg', () => {
  const card = read('js/card.js');
  for (const [, d] of read('icon.svg').matchAll(/ d="([^"]+)"/g)) assert.ok(card.includes(d), d);
});
})();

// from test/v462.test.js
(function () {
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
})();
