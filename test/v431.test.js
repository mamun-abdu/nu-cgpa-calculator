const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I18N = require('../js/i18n.js');

const ROOT = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

test('v4.3.1 first visit opens the programme picker inline and remembers Done or a choice', () => {
  const app = read('js/app.js');
  assert.match(app, /var setupOpen = isFirstVisit\(storedAtLoad\)/);
  assert.match(app, /setupOpen \? setupPanel\(\) : pickerBar\(pl\)/);
  assert.match(app, /function finishSetup\(\) \{ setupOpen = false; state\.setupDone = true; \}/);
  assert.match(app, /if \(p\.setupDone\) s\.setupDone = true;/);
  assert.match(read('css/style.css'), /\.setup \.opt-list \{[^}]*overflow-y: auto/);
});

test('v4.3.1 Paste Result sits beside Reset and language pill sits beside Menu', () => {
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

test('v4.3.1 service worker cache is bumped', () => {
  assert.match(read('sw.js'), /nu-cgpa-v4\.\d+\.\d+/);
  assert.match(JSON.parse(read('package.json')).version, /^4\.\d+\.\d+$/);
});
