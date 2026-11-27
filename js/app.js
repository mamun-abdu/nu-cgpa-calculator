/* UI for the NU CGPA calculator. Maths lives in calc.js, course data in syllabus.js. */
(function () {
  'use strict';
  var C = window.NUCalc, S = window.NU_SYLLABUS;
  var KEY = 'nu-cgpa-v1';
  var $ = function (id) { return document.getElementById(id); };

  var LEVELS = [
    { id: 'honours', label: 'Honours', years: [['y1', '1st Year'], ['y2', '2nd Year'], ['y3', '3rd Year'], ['y4', '4th Year']] },
    { id: 'masters', label: 'Masters', years: [['final', 'Masters (1 year)']] },
    { id: 'prelim', label: 'Preliminary', years: [['prelim', 'Preliminary to Masters']] }
  ];
  var FACULTIES = [['BA', 'Arts (BA)'], ['BSS', 'Social Science (BSS)'], ['BSc', 'Science (BSc)'], ['BBA', 'Business Studies (BBA)']];
  var NEW_SYLLABUS_PAGE = 'https://www.nu.ac.bd/syllabus-honours.php';

  /* ---------- state ---------- */
  var state = load();
  function load() {
    var d = { level: 'honours', dept: '', syl: '2013', year: 'y1', useMarks: false, plans: {} };
    try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') for (var k in d) if (k in s) d[k] = s[k]; } catch (e) {}
    if (!d.plans || typeof d.plans !== 'object') d.plans = {};
    return d;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  function level() { for (var i = 0; i < LEVELS.length; i++) if (LEVELS[i].id === state.level) return LEVELS[i]; return LEVELS[0]; }
  function planKey(lv, dept, syl) { return lv + '|' + dept + '|' + (lv === 'honours' ? syl : '-'); }
  function yearStore(y, lv, dept, syl) {
    var pk = planKey(lv || state.level, dept || state.dept, syl || state.syl);
    var p = state.plans[pk] || (state.plans[pk] = {});
    var s = p[y] || (p[y] = {});
    s.g = s.g || {}; s.m = s.m || {}; s.sel = s.sel || {}; s.custom = s.custom || [];
    return s;
  }
  function deptInfo(id) { for (var i = 0; i < S.departments.length; i++) if (S.departments[i].id === id) return S.departments[i]; return null; }

  // Official year data or null (= manual entry)
  function officialYear(lv, dept, syl, y) {
    if (!dept) return null;
    if (lv === 'honours') {
      var src = syl === '2024' ? (S.honours2024 || {}) : syl === '2017' ? (S.honours2017 || {}) : S.honours;
      return (src[dept] && src[dept][y]) || null;
    }
    if (lv === 'masters') return (S.masters[dept] && S.masters[dept].final) || null;
    if (lv === 'prelim') return (S.prelim && S.prelim[dept] && S.prelim[dept].prelim) || null;
    return null;
  }
  // Session choices. Only CSE has a syllabus between 2013-14 and 2024-25 (its 2017-18 syllabus).
  function hasSyl2017(dept) { return !!(S.honours2017 && S.honours2017[dept]); }
  function sylOptions(dept) {
    if (hasSyl2017(dept)) return [['2013', '2013-14 to 2016-17 (2013-14 syllabus)'], ['2017', '2017-18 to 2023-24 (CSE 2017-18 syllabus)'], ['2024', '2024-25 or later (new syllabus)']];
    return [['2013', '2013-14 to 2023-24 (2013-14 syllabus)'], ['2024', '2024-25 or later (new syllabus)']];
  }
  function sylLabel(syl) { return syl === '2024' ? 'new syllabus (2024-25 on)' : syl === '2017' ? 'CSE 2017-18 syllabus' : '2013-14 syllabus'; }
  function hasAnyOfficial(lv, dept, syl) {
    var ys = LEVELS.filter(function (l) { return l.id === lv; })[0].years;
    return ys.some(function (y) { return !!officialYear(lv, dept, syl, y[0]); });
  }

  /* ---------- results ---------- */
  function yearResult(y, lv, dept, syl) {
    lv = lv || state.level; dept = dept || state.dept; syl = syl || state.syl;
    var off = officialYear(lv, dept, syl, y), st = yearStore(y, lv, dept, syl);
    var entries = [], total = null;
    if (off) {
      C.resolveCourses(off.items, st.sel).forEach(function (c) { if (!c.nonCredit) entries.push({ credits: c.credits, letter: st.g[c.code] || '' }); });
      total = off.totalCredits;
    } else {
      st.custom.forEach(function (r) { var cr = C.parseNum(r.credits); if (cr > 0) entries.push({ credits: cr, letter: r.letter || '' }); });
      total = entries.reduce(function (s, e) { return s + e.credits; }, 0) || null;
    }
    var r = C.computeGPA(entries);
    r.total = total;
    r.source = r.graded ? 'courses' : null;
    if (!r.graded && st.typedGpa) {
      var g = C.parseNum(st.typedGpa), cr = off ? off.totalCredits : C.parseNum(st.typedCredits);
      if (g >= 0 && g <= 4 && cr > 0) { r = { gpa: C.round2(g), letter: C.letterFromGPA(g), credits: cr, points: g * cr, graded: 0, fails: 0, total: cr, source: 'typed' }; }
    }
    return r;
  }
  function overall() {
    var ys = level().years.map(function (y) { return yearResult(y[0]); });
    return C.computeCGPA(ys.filter(function (r) { return r.gpa !== null; }));
  }
  function fmt(x) { return x === null || x === undefined ? '–' : x.toFixed(2); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; }); }

  /* ---------- setup controls ---------- */
  function renderSetup() {
    if (state.syl === '2017' && !hasSyl2017(state.dept)) state.syl = '2013';
    $('levelSeg').innerHTML = LEVELS.map(function (l) {
      return '<button type="button" role="radio" data-level="' + l.id + '" aria-checked="' + (l.id === state.level) + '">' + l.label + '</button>';
    }).join('');
    var html = '<option value="">Choose your department…</option>';
    FACULTIES.forEach(function (f) {
      var ds = S.departments.filter(function (d) { return d.faculty === f[0]; }).sort(function (a, b) { return a.name.localeCompare(b.name); });
      html += '<optgroup label="' + esc(f[1]) + '">' + ds.map(function (d) {
        var manual = !hasAnyOfficial(state.level, d.id, state.syl);
        return '<option value="' + d.id + '"' + (d.id === state.dept ? ' selected' : '') + '>' + esc(d.name) + (manual ? ' (manual entry)' : '') + '</option>';
      }).join('') + '</optgroup>';
    });
    $('deptSel').innerHTML = html;
    $('sylSel').innerHTML = sylOptions(state.dept).map(function (o) { return '<option value="' + o[0] + '">' + esc(o[1]) + '</option>'; }).join('');
    $('sylSel').value = state.syl;
    $('sylField').style.display = state.level === 'honours' ? '' : 'none';
    $('marksToggle').checked = !!state.useMarks;
  }

  function renderTabs() {
    var lv = level();
    if (!lv.years.some(function (y) { return y[0] === state.year; })) state.year = lv.years[0][0];
    $('yearTabs').style.display = lv.years.length > 1 ? '' : 'none';
    $('yearTabs').innerHTML = lv.years.map(function (y) {
      var r = state.dept ? yearResult(y[0]) : { gpa: null };
      return '<button type="button" role="tab" data-year="' + y[0] + '" aria-selected="' + (y[0] === state.year) + '">' + y[1] +
        (r.gpa !== null ? '<span class="tab-gpa">' + fmt(r.gpa) + '</span>' : '') + '</button>';
    }).join('');
  }

  /* ---------- year card ---------- */
  function gradeSelect(code, letter) {
    var cls = 'grade' + (letter ? (letter === 'F' ? ' fail' : ' set') : '');
    return '<select class="' + cls + '" data-code="' + esc(code) + '" aria-label="Grade">' +
      '<option value="">Grade</option>' + C.GRADES.map(function (g) { return '<option' + (g.letter === letter ? ' selected' : '') + '>' + g.letter + '</option>'; }).join('') + '</select>';
  }
  function marksInput(code, full, val, letter) {
    return '<span class="mark-wrap"><input class="mark" data-code="' + esc(code) + '" data-full="' + (full || '') + '" inputmode="decimal" value="' + esc(val || '') + '" placeholder="/' + (full || 100) + '" aria-label="Marks out of ' + (full || 100) + '">' +
      '<span class="mark-out" data-out="' + esc(code) + '">' + esc(letter || '') + '</span></span>';
  }
  function courseRow(c, st) {
    var meta = esc(c.code) + ' · ' + c.credits + ' credit' + (c.credits === 1 ? '' : 's') + (c.marks ? ' · ' + c.marks + ' marks' : '');
    if (c.nonCredit) meta = esc(c.code) + (c.marks ? ' · ' + c.marks + ' marks' : '') + ' · pass needed, not in GPA';
    var input = c.nonCredit ? '' : (state.useMarks ? marksInput(c.code, c.marks, st.m[c.code], st.g[c.code]) : gradeSelect(c.code, st.g[c.code]));
    return '<li class="course' + (c.nonCredit ? ' nc' : '') + '"><div><div class="c-name">' + esc(c.name) + '</div><div class="c-meta">' + meta +
      (c.creditNote ? ' · <abbr title="' + esc(c.creditNote) + '">note</abbr>' : '') + '</div></div>' + input + '</li>';
  }
  function renderItems(items, prefix, st) {
    var html = '', list = [], gi = 0, lastSem = null;
    function flush() { if (list.length) { html += '<ul class="courses">' + list.join('') + '</ul>'; list = []; } }
    items.forEach(function (it) {
      if (it.group) {
        flush();
        var path = prefix + gi++, chosen = C.chosenOptions(it, path, st.sel), n = Math.min(it.pick, it.options.length);
        html += '<div class="group"><div class="group-title"><span>' + esc(it.group) + '</span><span class="group-hint">' + (n === 1 ? 'tap yours' : 'tap ' + n + ' that you take') + '</span></div>' +
          (it.note ? '<div class="c-meta">' + esc(it.note) + '</div>' : '') +
          '<div class="opts">' + it.options.map(function (o, oi) {
            return '<button type="button" class="opt" data-path="' + path + '" data-idx="' + oi + '" aria-pressed="' + (chosen.indexOf(oi) >= 0) + '">' + esc(o.label) + '</button>';
          }).join('') + '</div>';
        chosen.slice().sort(function (a, b) { return a - b; }).forEach(function (oi) { html += renderItems(it.options[oi].items, path + '.' + oi + '.g', st); });
        html += '</div>';
      } else {
        if (it.semester && it.semester !== lastSem) { flush(); html += '<div class="sem-head">Semester ' + it.semester + '</div>'; lastSem = it.semester; }
        list.push(courseRow(it, st));
      }
    });
    flush();
    return html;
  }
  function manualRows(st) {
    if (!st.custom.length) st.custom.push({ id: 1, name: '', credits: '', letter: '' }, { id: 2, name: '', credits: '', letter: '' }, { id: 3, name: '', credits: '', letter: '' });
    return st.custom.map(function (r) {
      return '<div class="manual-row" data-id="' + r.id + '">' +
        '<input class="m-name" placeholder="Course name or code" value="' + esc(r.name) + '" aria-label="Course name">' +
        '<input class="m-cr" placeholder="Credits" inputmode="decimal" value="' + esc(r.credits) + '" aria-label="Credits">' +
        gradeSelect('custom-' + r.id, r.letter).replace('class="grade', 'class="grade m-grade') +
        '<button type="button" class="x-btn" data-remove="' + r.id + '" aria-label="Remove row">×</button></div>';
    }).join('') + '<div class="btn-row"><button type="button" class="btn ghost" id="addRow">+ Add course</button></div>';
  }

  function renderYear() {
    var card = $('yearCard');
    if (!state.dept) {
      card.innerHTML = '<h2>Pick your department to start</h2><p class="muted">Choose Honours, Masters or Preliminary above, then your department. The official courses and credits load for you. All you add is your grades.</p>';
      return;
    }
    var d = deptInfo(state.dept), lv = level(), yl = lv.years.filter(function (y) { return y[0] === state.year; })[0];
    var off = officialYear(state.level, state.dept, state.syl, state.year), st = yearStore(state.year);
    var head = '<div class="card-head"><div><h2>' + esc(yl[1]) + '</h2><div class="muted small">' + esc(d.name) +
      (state.level === 'honours' ? ' · ' + sylLabel(state.syl) : '') + '</div></div>' +
      (off ? '<span class="pill">Official courses</span>' : '<span class="pill manual">Manual entry</span>') + '</div>';
    var body = '';
    if (off) {
      body += '<p class="muted small">' + off.totalCredits + ' credits this year' + (off.totalMarks ? ' · ' + off.totalMarks + ' marks' : '') +
        ' · <a href="' + esc(off.source) + '" target="_blank" rel="noopener">official source</a>' + (off.file ? ' (' + esc(off.file) + ')' : '') + '</p>';
      if (off.note) body += '<div class="note">' + esc(off.note) + '</div>';
      body += renderItems(off.items, 'g', st);
    } else {
      var why;
      if (state.level === 'prelim') why = 'NU\'s Preliminary to Masters syllabus (2016-17) has no course list for this department, so add your own courses and credits from your marksheet.';
      else if (state.level === 'masters') why = 'We could not confirm an official Masters course list for this department from NU\'s files, so add your courses and credits yourself.';
      else if (state.syl === '2024') why = 'NU has not published this year of the new syllabus yet, or we have not checked it. Add your courses and credits from your marksheet.';
      else why = 'We could not confirm the official course list for this year from NU\'s files, so add your courses and credits yourself.';
      body += '<div class="note warn">' + why + ' <a href="' + NEW_SYLLABUS_PAGE + '" target="_blank" rel="noopener">NU syllabus page</a></div>';
      body += manualRows(st);
    }
    card.innerHTML = head + body;
  }

  /* ---------- result + sticky ---------- */
  function renderResult() {
    var card = $('resultCard'), sticky = $('sticky');
    if (!state.dept) { card.style.display = 'none'; sticky.style.display = 'none'; return; }
    card.style.display = ''; sticky.style.display = '';
    var lv = level(), ov = overall(), cur = yearResult(state.year);
    var isHons = state.level === 'honours';
    var rows = lv.years.map(function (y) {
      var r = yearResult(y[0]), st = yearStore(y[0]), off = officialYear(state.level, state.dept, state.syl, y[0]);
      var gpaCell;
      if (r.source === 'courses') gpaCell = '<b>' + fmt(r.gpa) + '</b> <span class="muted small">' + (r.letter || '') + '</span>';
      else gpaCell = '<input class="gpa-in" data-typed="' + y[0] + '" inputmode="decimal" placeholder="GPA" value="' + esc(st.typedGpa || '') + '" aria-label="Type your ' + esc(y[1]) + ' GPA">';
      var crCell = off ? String(off.totalCredits) : (r.source === 'courses' ? String(r.credits) :
        '<input class="gpa-in" data-typedcr="' + y[0] + '" inputmode="decimal" placeholder="credits" value="' + esc(st.typedCredits || '') + '" aria-label="Credits">');
      var status = r.source === 'courses' ? (r.graded + ' graded' + (r.fails ? ', <b style="color:var(--bad)">' + r.fails + ' F</b>' : '')) : (r.source === 'typed' ? 'typed GPA' : '<span class="muted">not started</span>');
      return '<tr><td>' + esc(y[1]) + '</td><td class="num">' + crCell + '</td><td class="num">' + gpaCell + '</td><td class="small">' + status + '</td></tr>';
    }).join('');
    var fails = lv.years.reduce(function (s, y) { return s + (yearResult(y[0]).fails || 0); }, 0);
    var notes = '';
    if (fails) notes += '<div class="note bad">You have an F. NU does not give a GPA or CGPA until every F is cleared, so treat these numbers as "if I pass".</div>';
    if (ov.cgpa !== null && ov.cgpa < 2) notes += '<div class="note warn">NU needs a CGPA of at least 2.00 for the degree.</div>';
    if (isHons && ov.cgpa !== null && ov.cgpa >= 3.75 && !fails) notes += '<div class="note">3.75 or more is a first with distinction under NU\'s Honours regulation.</div>';
    card.innerHTML = '<div class="card-head"><div><h2>' + (isHons ? 'Your CGPA' : 'Your result') + '</h2><div class="muted small">' + esc(deptInfo(state.dept).name) + ' · ' + lv.label + '</div></div>' +
      '<button type="button" class="btn ghost" id="printBtn">Print</button></div>' +
      '<div class="big"><div class="stat"><div class="label">' + (isHons ? 'CGPA' : 'CGPA') + '</div><div class="value">' + fmt(ov.cgpa) + (ov.letter ? '<small>' + ov.letter + '</small>' : '') + '</div></div>' +
      '<div class="stat"><div class="label">Credits counted</div><div class="value">' + (ov.credits || 0) + '</div></div></div>' +
      '<table class="years-table"><thead><tr><th>Year</th><th class="num">Credits</th><th class="num">GPA</th><th>Status</th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<p class="muted small">Know a year\'s GPA but not the grades? Type it in the GPA box and it counts with that year\'s credits. ' +
      (isHons ? 'CGPA = all earned points ÷ all credits, the way NU does it, not an average of the yearly GPAs.' : 'Masters and Preliminary are separate one-year programmes, each with its own CGPA.') + '</p>' + notes;

    var yl = lv.years.filter(function (y) { return y[0] === state.year; })[0][1];
    sticky.innerHTML = '<div class="wrap">' +
      '<div class="s-item"><span class="s-label">' + esc(yl) + ' GPA</span><span class="s-val">' + fmt(cur.gpa) + (cur.letter ? '<small>' + cur.letter + '</small>' : '') + '</span></div>' +
      (isHons ? '<div class="s-item"><span class="s-label">CGPA</span><span class="s-val">' + fmt(ov.cgpa) + (ov.letter ? '<small>' + ov.letter + '</small>' : '') + '</span></div>' : '') +
      '<div class="s-credits">' + (cur.source === 'typed' ? 'typed GPA' : (cur.credits || 0) + ' / ' + (cur.total || cur.totalCredits || 0) + ' credits<br>graded') + '</div></div>';
    renderTarget();
  }

  function renderTarget() {
    var out = $('targetOut');
    if (state.level !== 'honours' || !state.dept) { out.innerHTML = '<span class="muted">Open an Honours department first.</span>'; return; }
    var t = C.parseNum($('targetIn').value);
    if (isNaN(t)) { out.innerHTML = '<span class="muted">Type a target like 3.50.</span>'; return; }
    var ov = overall(), left = 0, unknown = false;
    level().years.forEach(function (y) {
      var r = yearResult(y[0]), off = officialYear(state.level, state.dept, state.syl, y[0]);
      if (r.source === 'typed') return;
      if (r.source === 'courses') { left += Math.max(0, (r.total || 0) - r.credits); return; }
      if (off) left += off.totalCredits; else unknown = true;
    });
    if (unknown) { out.innerHTML = '<span class="muted">Some years have no official credit total yet, so I can\'t count the credits left. Add those years\' courses first.</span>'; return; }
    if (!left) { out.innerHTML = 'Nothing left to count. Your CGPA is <b>' + fmt(ov.cgpa) + '</b>.'; return; }
    var r = C.requiredGpa(ov.cgpa === null ? 0 : ov.cgpa, ov.credits, left, t);
    if (!r.ok) { out.innerHTML = '<span class="muted">Target must be between 0 and 4.</span>'; return; }
    if (r.alreadyMet) out.innerHTML = 'You are already there. Any pass in the last ' + left + ' credits keeps you at ' + t.toFixed(2) + ' or above.';
    else if (!r.possible) out.innerHTML = 'You would need <b>' + r.required.toFixed(2) + '</b> in the last ' + left + ' credits, which is above 4.00. Not reachable this time.';
    else out.innerHTML = 'You need about <b>' + r.required.toFixed(2) + '</b> (' + C.letterFromGPA(r.required) + ') across the remaining ' + left + ' credits.';
  }

  function renderScale() {
    $('scaleTable').innerHTML = '<tr><th>Marks</th><th>Grade</th><th>Point</th></tr>' + C.GRADES.map(function (g, i) {
      var hi = i === 0 ? 100 : C.GRADES[i - 1].min - 1;
      return '<tr><td>' + (g.min === 0 ? 'below 40' : g.min + (i === 0 ? ' and above' : '–' + hi)) + '</td><td><b>' + g.letter + '</b></td><td>' + g.point.toFixed(2) + '</td></tr>';
    }).join('');
  }

  /* ---------- print ---------- */
  function buildPrint() {
    var d = deptInfo(state.dept), lv = level(), ov = overall();
    var h = '<h1>' + esc(d.name) + ' · ' + esc(lv.label) + '</h1><div>National University, Bangladesh' + (state.level === 'honours' ? ' · ' + sylLabel(state.syl) : '') + ' · printed ' + new Date().toLocaleDateString('en-GB') + '</div>';
    h += '<div class="p-sum">CGPA ' + fmt(ov.cgpa) + (ov.letter ? ' (' + ov.letter + ')' : '') + ' · ' + (ov.credits || 0) + ' credits counted</div>';
    lv.years.forEach(function (y) {
      var r = yearResult(y[0]); if (r.gpa === null) return;
      var off = officialYear(state.level, state.dept, state.syl, y[0]), st = yearStore(y[0]);
      h += '<h2>' + esc(y[1]) + ': GPA ' + fmt(r.gpa) + (r.source === 'typed' ? ' (typed)' : '') + '</h2>';
      if (r.source !== 'courses') return;
      var list = off ? C.resolveCourses(off.items, st.sel).filter(function (c) { return !c.nonCredit; }).map(function (c) { return [c.code, c.name, c.credits, st.g[c.code] || ''] })
        : st.custom.filter(function (x) { return C.parseNum(x.credits) > 0; }).map(function (x) { return ['', x.name, x.credits, x.letter || ''] });
      h += '<table><tr><th>Code</th><th>Course</th><th class="num">Credits</th><th>Grade</th><th class="num">Points</th></tr>' + list.map(function (c) {
        var g = C.gradeByLetter(c[3]); return '<tr><td>' + esc(c[0]) + '</td><td>' + esc(c[1]) + '</td><td class="num">' + esc(c[2]) + '</td><td>' + esc(c[3]) + '</td><td class="num">' + (g ? (g.point * C.parseNum(c[2])).toFixed(2) : '') + '</td></tr>';
      }).join('') + '</table>';
    });
    h += '<p style="font-size:10px">Worked out with NU CGPA Calculator. Not an official document; your NU marksheet is final.</p>';
    $('printArea').innerHTML = h;
  }

  /* ---------- render all ---------- */
  function renderAll() { renderSetup(); renderTabs(); renderYear(); renderResult(); save(); }
  function refreshNumbers() { renderTabs(); renderResult(); save(); }

  /* ---------- events ---------- */
  $('levelSeg').addEventListener('click', function (e) {
    var b = e.target.closest('[data-level]'); if (!b) return;
    state.level = b.dataset.level; state.year = level().years[0][0]; renderAll();
  });
  $('deptSel').addEventListener('change', function () { state.dept = this.value; renderAll(); });
  $('sylSel').addEventListener('change', function () { state.syl = this.value; renderAll(); });
  $('yearTabs').addEventListener('click', function (e) {
    var b = e.target.closest('[data-year]'); if (!b) return;
    state.year = b.dataset.year; renderTabs(); renderYear(); renderResult(); save();
  });
  $('marksToggle').addEventListener('change', function () { state.useMarks = this.checked; renderYear(); save(); });

  var yc = $('yearCard');
  yc.addEventListener('change', function (e) {
    var t = e.target, st = yearStore(state.year);
    if (t.classList.contains('m-grade')) {
      var row = st.custom.filter(function (r) { return 'custom-' + r.id === t.dataset.code; })[0]; if (row) row.letter = t.value;
    } else if (t.classList.contains('grade')) {
      st.g[t.dataset.code] = t.value; if (!t.value) delete st.g[t.dataset.code];
      delete st.m[t.dataset.code];
    } else return;
    t.className = 'grade' + (t.classList.contains('m-grade') ? ' m-grade' : '') + (t.value ? (t.value === 'F' ? ' fail' : ' set') : '');
    refreshNumbers();
  });
  yc.addEventListener('input', function (e) {
    var t = e.target, st = yearStore(state.year);
    if (t.classList.contains('mark')) {
      var code = t.dataset.code, g = C.gradeFromMarks(t.value, Number(t.dataset.full) || null);
      st.m[code] = t.value;
      if (g) st.g[code] = g.letter; else delete st.g[code];
      var out = yc.querySelector('[data-out="' + code + '"]'); if (out) out.textContent = g ? g.letter : (t.value ? '?' : '');
      refreshNumbers();
    } else if (t.classList.contains('m-name') || t.classList.contains('m-cr')) {
      var id = Number(t.closest('.manual-row').dataset.id);
      var row = st.custom.filter(function (r) { return r.id === id; })[0]; if (!row) return;
      if (t.classList.contains('m-name')) row.name = t.value; else row.credits = t.value;
      refreshNumbers();
    }
  });
  yc.addEventListener('click', function (e) {
    var st = yearStore(state.year);
    var o = e.target.closest('.opt');
    if (o) {
      var off = officialYear(state.level, state.dept, state.syl, state.year);
      var grp = findGroup(off.items, o.dataset.path);
      if (grp) { st.sel[o.dataset.path] = C.toggleOption(grp, o.dataset.path, st.sel, Number(o.dataset.idx)); renderYear(); refreshNumbers(); }
      return;
    }
    var rm = e.target.closest('[data-remove]');
    if (rm) { st.custom = st.custom.filter(function (r) { return r.id !== Number(rm.dataset.remove); }); renderYear(); refreshNumbers(); return; }
    if (e.target.id === 'addRow') {
      var next = st.custom.reduce(function (m, r) { return Math.max(m, r.id); }, 0) + 1;
      st.custom.push({ id: next, name: '', credits: '', letter: '' }); renderYear(); save();
      var rows = yc.querySelectorAll('.m-name'); if (rows.length) rows[rows.length - 1].focus();
    }
  });
  function findGroup(items, path) {
    // path like g0 or g1.0.g0
    var parts = path.split('.'), list = items, grp = null;
    for (var i = 0; i < parts.length; i += 2) {
      var gi = Number(parts[i].slice(1)), k = -1;
      grp = null;
      for (var j = 0; j < list.length; j++) if (list[j].group && ++k === gi) { grp = list[j]; break; }
      if (!grp) return null;
      if (i + 1 < parts.length) list = grp.options[Number(parts[i + 1])].items;
    }
    return grp;
  }

  $('resultCard').addEventListener('input', function (e) {
    var t = e.target;
    if (t.dataset.typed) { yearStore(t.dataset.typed).typedGpa = t.value; }
    else if (t.dataset.typedcr) { yearStore(t.dataset.typedcr).typedCredits = t.value; }
    else return;
    // keep focus: only refresh the numbers outside this card
    renderTabs(); save(); updateResultStatsOnly();
  });
  $('resultCard').addEventListener('change', function (e) { if (e.target.classList.contains('gpa-in')) renderResult(); });
  $('resultCard').addEventListener('click', function (e) { if (e.target.id === 'printBtn') { buildPrint(); window.print(); } });
  function updateResultStatsOnly() {
    var ov = overall(), v = $('resultCard').querySelectorAll('.stat .value');
    if (v[0]) v[0].innerHTML = fmt(ov.cgpa) + (ov.letter ? '<small>' + ov.letter + '</small>' : '');
    if (v[1]) v[1].textContent = ov.credits || 0;
  }
  window.addEventListener('beforeprint', function () { if (state.dept) buildPrint(); });

  $('targetIn').addEventListener('input', renderTarget);
  $('resetBtn').addEventListener('click', function () {
    if (!state.dept) return;
    if (!confirm('Clear all grades saved for ' + deptInfo(state.dept).name + ' (' + level().label + ')?')) return;
    delete state.plans[planKey(state.level, state.dept, state.syl)]; renderAll();
  });
  $('themeBtn').addEventListener('click', function () {
    var dark = document.documentElement.dataset.theme !== 'dark';
    if (dark) document.documentElement.dataset.theme = 'dark'; else delete document.documentElement.dataset.theme;
    try { localStorage.setItem('nu-cgpa-theme', dark ? 'dark' : 'light'); } catch (e) {}
  });

  renderScale();
  renderAll();
})();
