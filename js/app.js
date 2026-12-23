/* NU CGPA Calculator — Main UI Controller (vanilla ES5/ES6, zero external deps, strict CSP safe) */
(function () {
  'use strict';

  var S = window.NU_SYLLABUS;
  var C = window.NUCalc;
  if (!S || !C) return;

  var STORAGE_KEY = 'nu-cgpa-v2';
  var THEME_KEY = 'nu-cgpa-theme';
  var RING_CIRC = 2 * Math.PI * 19.5; // ~122.52

  var FACULTY_NAMES = {
    BSc: 'Science (B.Sc.)',
    BA: 'Arts (B.A.)',
    BSS: 'Social Science (B.S.S.)',
    BBA: 'Business Studies (B.B.A.)'
  };

  var HONOURS_YEARS = [
    { id: 'y1', label: '1st Year', short: '1st Yr', defaultCr: 28 },
    { id: 'y2', label: '2nd Year', short: '2nd Yr', defaultCr: 28 },
    { id: 'y3', label: '3rd Year', short: '3rd Yr', defaultCr: 32 },
    { id: 'y4', label: '4th Year', short: '4th Yr', defaultCr: 40 }
  ];

  var SINGLE_YEARS = [
    { id: 'final', label: 'Courses', short: 'Courses', defaultCr: 36 }
  ];

  var TARGET_PRESETS = [
    { target: 3.00, label: 'First Class' },
    { target: 3.25, label: 'B+ Standing' },
    { target: 3.50, label: 'A- Standing' },
    { target: 3.75, label: 'A Standing' }
  ];

  var state = loadState();

  function defaultState() {
    return {
      dept: 'statistics',       // dept id, '__quick__', or '__custom__'
      session: 'honours:2013',  // 'honours:2013' | 'honours:2024' | 'honours:2017' | 'masters:final' | 'prelim:final'
      tab: 'y1',                // 'y1'..'y4' | 'final' | 'overview'
      inputMode: 'grade',       // 'grade' | 'marks'
      customTarget: '3.50',
      quick: {
        y1: { gpa: '', credits: '28' },
        y2: { gpa: '', credits: '28' },
        y3: { gpa: '', credits: '32' },
        y4: { gpa: '', credits: '40' }
      },
      plans: {}
    };
  }

  function loadState() {
    var base = defaultState();
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      var parsed = C.safeJsonParse(raw);
      if (parsed) {
        if (typeof parsed.dept === 'string') base.dept = parsed.dept;
        if (typeof parsed.session === 'string') base.session = parsed.session;
        if (typeof parsed.tab === 'string') base.tab = parsed.tab;
        if (parsed.inputMode === 'marks' || parsed.inputMode === 'grade') base.inputMode = parsed.inputMode;
        if (typeof parsed.customTarget === 'string') base.customTarget = parsed.customTarget;
        if (parsed.quick && typeof parsed.quick === 'object') {
          HONOURS_YEARS.forEach(function (y) {
            if (parsed.quick[y.id]) {
              base.quick[y.id] = {
                gpa: String(parsed.quick[y.id].gpa || ''),
                credits: String(parsed.quick[y.id].credits || y.defaultCr)
              };
            }
          });
        }
        if (parsed.plans && typeof parsed.plans === 'object') base.plans = parsed.plans;
      }
    } catch (e) {}
    return base;
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  /* ---------- DOM helpers (XSS-safe) ---------- */
  function $(id) { return document.getElementById(id); }

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v == null || v === false) return;
        if (k === 'className') node.className = v;
        else if (k === 'text') node.textContent = v;
        else if (k === 'dataset') Object.keys(v).forEach(function (dk) { node.dataset[dk] = v[dk]; });
        else if (k.indexOf('on') === 0 && typeof v === 'function') node.addEventListener(k.slice(2).toLowerCase(), v);
        else if (v === true) node.setAttribute(k, '');
        else node.setAttribute(k, String(v));
      });
    }
    if (children != null) {
      (Array.isArray(children) ? children : [children]).forEach(function (c) {
        if (c == null || c === false) return;
        node.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
      });
    }
    return node;
  }

  function clearNode(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  /* ---------- Session & Syllabus helpers ---------- */
  function parseSession() {
    var parts = String(state.session || 'honours:2013').split(':');
    return { level: parts[0] || 'honours', syl: parts[1] || '2013' };
  }

  function currentYears() {
    if (state.dept === '__quick__' || state.dept === '__custom__') return HONOURS_YEARS;
    var ps = parseSession();
    return ps.level === 'honours' ? HONOURS_YEARS : SINGLE_YEARS;
  }

  function deptInfo(id) {
    for (var i = 0; i < S.departments.length; i++) {
      if (S.departments[i].id === id) return S.departments[i];
    }
    return null;
  }

  function officialYear(dept, sessionStr, yId) {
    if (!dept || dept === '__quick__' || dept === '__custom__') return null;
    var parts = String(sessionStr || 'honours:2013').split(':');
    var lv = parts[0], syl = parts[1];
    if (lv === 'honours') {
      var src = syl === '2024' ? (S.honours2024 || {})
              : syl === '2017' ? (S.honours2017 || {})
              : (S.honours || {});
      return (src[dept] && src[dept][yId]) || null;
    }
    if (lv === 'masters') return (S.masters && S.masters[dept] && S.masters[dept].final) || null;
    if (lv === 'prelim') return (S.prelim && S.prelim[dept] && S.prelim[dept].final) || null;
    return null;
  }

  function planKey() {
    return state.dept + '|' + state.session;
  }

  function yearStore(yId) {
    var pk = planKey();
    var p = state.plans[pk] || (state.plans[pk] = {});
    var st = p[yId] || (p[yId] = {});
    st.g = st.g || {};
    st.m = st.m || {};
    st.sel = st.sel || {};
    st.custom = Array.isArray(st.custom) ? st.custom : [];
    return st;
  }

  /* ---------- Calculations ---------- */
  function computeYearResult(yMeta) {
    if (state.dept === '__quick__') {
      var q = state.quick[yMeta.id] || { gpa: '', credits: String(yMeta.defaultCr) };
      var g = C.parseNum(q.gpa);
      var cr = C.parseNum(q.credits);
      var valid = !isNaN(g) && g >= 0 && g <= 4 && !isNaN(cr) && cr > 0;
      return {
        id: yMeta.id,
        label: yMeta.label,
        gpa: valid ? C.round2(g) : null,
        credits: valid ? cr : 0,
        points: valid ? g * cr : 0,
        total: !isNaN(cr) && cr > 0 ? cr : yMeta.defaultCr,
        graded: valid ? 1 : 0,
        failed: 0,
        source: valid ? 'quick' : null,
        official: null
      };
    }

    var off = officialYear(state.dept, state.session, yMeta.id);
    var st = yearStore(yMeta.id);
    var entries = [];
    var totalCr = null;

    if (off) {
      C.resolveCourses(off.items, st.sel).forEach(function (c) {
        if (!c.nonCredit) entries.push({ credits: c.credits, letter: st.g[c.code] || '' });
      });
      totalCr = off.totalCredits;
    } else {
      st.custom.forEach(function (r) {
        var cr = C.parseNum(r.credits);
        if (cr > 0) entries.push({ credits: cr, letter: r.letter || '' });
      });
      var sumCustom = entries.reduce(function (s, e) { return s + e.credits; }, 0);
      totalCr = sumCustom > 0 ? sumCustom : (C.parseNum(st.typedCr) > 0 ? C.parseNum(st.typedCr) : yMeta.defaultCr);
    }

    var r = C.computeGPA(entries);
    r.id = yMeta.id;
    r.label = yMeta.label;
    r.total = totalCr;
    r.official = off;
    r.source = r.graded > 0 ? 'courses' : null;

    if (!r.graded && st.typedGpa) {
      var tg = C.parseNum(st.typedGpa);
      var tcr = off ? off.totalCredits : (C.parseNum(st.typedCr) > 0 ? C.parseNum(st.typedCr) : totalCr);
      if (!isNaN(tg) && tg >= 0 && tg <= 4 && tcr > 0) {
        r.gpa = C.round2(tg);
        r.credits = tcr;
        r.points = tg * tcr;
        r.source = 'typed';
      }
    }
    return r;
  }

  function computeOverall() {
    var ys = currentYears();
    var results = ys.map(computeYearResult);
    var cg = C.computeCGPA(results.map(function (r) {
      return { credits: r.credits, points: r.points, failed: r.failed };
    }));
    var totalProgramCredits = results.reduce(function (s, r) { return s + (r.total || 0); }, 0);
    var remainingCredits = Math.max(0, totalProgramCredits - cg.credits);
    return {
      years: results,
      cgpa: cg.cgpa,
      credits: cg.credits,
      points: cg.points,
      failed: cg.failed,
      totalCredits: totalProgramCredits,
      remainingCredits: remainingCredits
    };
  }

  /* ---------- Controls Population ---------- */
  function populateDeptSelect() {
    var sel = $('dept-select');
    clearNode(sel);

    var modeGroup = el('optgroup', { label: 'Any Department Modes' }, [
      el('option', { value: '__quick__', text: 'Quick Year-by-Year GPA (Any Department)' }),
      el('option', { value: '__custom__', text: 'Custom Courses (Any Department)' })
    ]);
    sel.appendChild(modeGroup);

    var byFac = { BSc: [], BA: [], BSS: [], BBA: [] };
    S.departments.forEach(function (d) {
      (byFac[d.faculty] || (byFac[d.faculty] = [])).push(d);
    });

    ['BSc', 'BA', 'BSS', 'BBA'].forEach(function (fk) {
      if (!byFac[fk] || !byFac[fk].length) return;
      var grp = el('optgroup', { label: FACULTY_NAMES[fk] || fk });
      byFac[fk].slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).forEach(function (d) {
        grp.appendChild(el('option', { value: d.id, text: d.name }));
      });
      sel.appendChild(grp);
    });

    sel.value = state.dept;
  }

  function populateSessionSelect() {
    var field = $('session-field');
    var sel = $('session-select');
    clearNode(sel);

    if (state.dept === '__quick__') {
      field.style.opacity = '0.55';
      sel.disabled = true;
      sel.appendChild(el('option', { value: 'honours:2013', text: 'All Sessions · Weighted 4-Year CGPA' }));
      return;
    }

    field.style.opacity = '1';
    sel.disabled = false;

    var opts = [
      { value: 'honours:2013', text: 'Honours · 2013–14 to 2023–24 (Old Syllabus)' },
      { value: 'honours:2024', text: 'Honours · 2024–25+ (New Syllabus)' }
    ];
    if (state.dept === 'cse') {
      opts.splice(1, 0, { value: 'honours:2017', text: 'Honours · 2017–18+ (CSE Syllabus)' });
    }
    if (state.dept !== '__custom__') {
      opts.push({ value: 'masters:final', text: 'Masters (Final Year)' });
      opts.push({ value: 'prelim:final', text: 'Preliminary to Masters' });
    }

    opts.forEach(function (o) {
      sel.appendChild(el('option', { value: o.value, text: o.text }));
    });

    var validVals = opts.map(function (o) { return o.value; });
    if (validVals.indexOf(state.session) < 0) state.session = 'honours:2013';
    sel.value = state.session;
  }

  function ensureValidTab() {
    if (state.dept === '__quick__') {
      if (state.tab !== 'quick' && state.tab !== 'overview') state.tab = 'quick';
      return;
    }
    var valid = currentYears().map(function (y) { return y.id; }).concat(['overview']);
    if (valid.indexOf(state.tab) < 0) state.tab = valid[0];
  }

  /* ---------- Summary Bar & Tabs ---------- */
  function renderSummary(ov) {
    var cgpaEl = $('sum-cgpa');
    var letterEl = $('sum-letter');
    var classEl = $('sum-class');
    var metaEl = $('sum-meta');
    var ringFill = $('ring-fill');
    var ringPct = $('ring-pct');

    var pct = ov.totalCredits > 0 ? Math.min(100, Math.round((ov.credits / ov.totalCredits) * 100)) : 0;
    ringFill.setAttribute('stroke-dashoffset', (RING_CIRC * (1 - pct / 100)).toFixed(2));
    ringPct.textContent = pct + '%';

    if (ov.cgpa != null) {
      cgpaEl.textContent = ov.cgpa.toFixed(2);
      var letter = C.letterFromGPA(ov.cgpa);
      letterEl.textContent = letter;
      letterEl.hidden = false;

      var cls = C.nuClassFromCGPA(ov.cgpa);
      if (cls) {
        classEl.textContent = cls.label;
        classEl.className = 'class-badge cls-' + cls.id;
        classEl.hidden = false;
      }
      var failNote = ov.failed > 0 ? ' · ' + ov.failed + ' F grade' + (ov.failed > 1 ? 's' : '') : '';
      metaEl.textContent = ov.credits + ' / ' + ov.totalCredits + ' credits counted' + failNote;
    } else {
      cgpaEl.textContent = '0.00';
      letterEl.hidden = true;
      classEl.hidden = true;
      metaEl.textContent = '0 / ' + ov.totalCredits + ' credits graded · Select grades or enter yearly GPA';
    }

    // Active year mini stat
    var statWrap = $('active-year-stat');
    var activeYear = null;
    for (var i = 0; i < ov.years.length; i++) {
      if (ov.years[i].id === state.tab) { activeYear = ov.years[i]; break; }
    }
    if (activeYear) {
      statWrap.hidden = false;
      $('sum-year-label').textContent = activeYear.label + ' GPA';
      $('sum-year-gpa').textContent = activeYear.gpa != null ? activeYear.gpa.toFixed(2) : '—';
    } else {
      statWrap.hidden = true;
    }
  }

  function renderTabs(ov) {
    var nav = $('year-tabs');
    clearNode(nav);

    if (state.dept === '__quick__') {
      [
        { id: 'quick', label: 'Yearly GPAs' },
        { id: 'overview', label: 'Target & Print' }
      ].forEach(function (t) {
        nav.appendChild(el('button', {
          type: 'button',
          role: 'tab',
          className: 'tab-btn',
          'aria-selected': String(state.tab === t.id),
          onClick: function () { state.tab = t.id; saveState(); renderAll(); }
        }, t.label));
      });
      return;
    }

    ov.years.forEach(function (yr) {
      var children = [yr.label];
      if (yr.gpa != null) children.push(el('span', { className: 'tab-gpa', text: yr.gpa.toFixed(2) }));
      nav.appendChild(el('button', {
        type: 'button',
        role: 'tab',
        className: 'tab-btn',
        'aria-selected': String(state.tab === yr.id),
        onClick: function () { state.tab = yr.id; saveState(); renderAll(); }
      }, children));
    });

    nav.appendChild(el('button', {
      type: 'button',
      role: 'tab',
      className: 'tab-btn',
      'aria-selected': String(state.tab === 'overview'),
      onClick: function () { state.tab = 'overview'; saveState(); renderAll(); }
    }, 'Overview & Target'));
  }

  /* ---------- Views ---------- */
  function renderQuickView(root, ov) {
    var sheet = el('section', { className: 'sheet' });
    sheet.appendChild(el('div', { className: 'sheet-head' }, [
      el('div', { className: 'sheet-title-group' }, [
        el('h2', { className: 'sheet-title', text: 'Quick Year-by-Year GPA' }),
        el('p', { className: 'sheet-sub', text: 'Works for any National University department. Enter each year’s GPA and credits.' })
      ]),
      el('div', { className: 'sheet-controls' }, [
        el('button', { type: 'button', className: 'btn-ghost btn-sm', text: 'Sample', onClick: fillQuickDemo }),
        el('button', { type: 'button', className: 'btn-danger-ghost btn-sm', text: 'Clear', onClick: clearQuick })
      ])
    ]));

    var tbody = el('tbody');
    HONOURS_YEARS.forEach(function (ym) {
      var q = state.quick[ym.id];
      var gpaIn = el('input', {
        type: 'text',
        inputmode: 'decimal',
        className: 'gpa-mini-input',
        placeholder: '0.00',
        value: q.gpa,
        'aria-label': ym.label + ' GPA',
        onInput: function (e) {
          state.quick[ym.id].gpa = e.target.value;
          saveState();
          updateLiveChrome();
        }
      });
      var crIn = el('input', {
        type: 'text',
        inputmode: 'numeric',
        className: 'gpa-mini-input',
        placeholder: String(ym.defaultCr),
        value: q.credits,
        'aria-label': ym.label + ' Credits',
        onInput: function (e) {
          state.quick[ym.id].credits = e.target.value;
          saveState();
          updateLiveChrome();
        }
      });
      tbody.appendChild(el('tr', null, [
        el('td', { text: ym.label }),
        el('td', { className: 'num' }, crIn),
        el('td', { className: 'num' }, gpaIn)
      ]));
    });

    sheet.appendChild(el('table', { className: 'ledger-table' }, [
      el('thead', null, el('tr', null, [
        el('th', { text: 'Academic Year' }),
        el('th', { className: 'num', text: 'Credits' }),
        el('th', { className: 'num', text: 'Year GPA (0–4)' })
      ])),
      tbody
    ]));
    root.appendChild(sheet);

    // Also include Target Solver right below in Quick mode for immediate utility
    root.appendChild(buildTargetSolverSheet(ov));
  }

  function renderCourseView(root, yMeta) {
    var off = officialYear(state.dept, state.session, yMeta.id);
    var st = yearStore(yMeta.id);
    var dInfo = deptInfo(state.dept);
    var ps = parseSession();

    var sheet = el('section', { className: 'sheet' });

    // Header
    var subParts = [];
    if (dInfo) subParts.push(dInfo.name);
    else if (state.dept === '__custom__') subParts.push('Custom Courses');
    if (off) {
      subParts.push(off.totalCredits + ' credits');
      if (off.totalMarks) subParts.push(off.totalMarks + ' marks');
    } else if (ps.syl === '2024') {
      subParts.push('Manual entry (2024–25 syllabus not yet published for this year)');
    } else {
      subParts.push('Manual course entry');
    }

    var subEl = el('p', { className: 'sheet-sub' }, [subParts.join(' · ')]);
    if (off && off.source) {
      subEl.appendChild(document.createTextNode(' · '));
      subEl.appendChild(el('a', {
        href: off.source,
        target: '_blank',
        rel: 'noopener noreferrer',
        text: 'Official syllabus'
      }));
    }

    var seg = el('div', { className: 'seg', role: 'group', 'aria-label': 'Input mode' }, [
      el('button', {
        type: 'button',
        className: 'seg-btn',
        'aria-pressed': String(state.inputMode === 'grade'),
        text: 'Grade',
        onClick: function () { state.inputMode = 'grade'; saveState(); renderAll(); }
      }),
      el('button', {
        type: 'button',
        className: 'seg-btn',
        'aria-pressed': String(state.inputMode === 'marks'),
        text: 'Marks',
        onClick: function () { state.inputMode = 'marks'; saveState(); renderAll(); }
      })
    ]);

    sheet.appendChild(el('div', { className: 'sheet-head' }, [
      el('div', { className: 'sheet-title-group' }, [
        el('h2', { className: 'sheet-title', text: yMeta.label }),
        subEl
      ]),
      el('div', { className: 'sheet-controls' }, [
        seg,
        el('button', { type: 'button', className: 'btn-ghost btn-sm', text: 'Sample', onClick: function () { fillYearDemo(yMeta); } }),
        el('button', { type: 'button', className: 'btn-danger-ghost btn-sm', text: 'Clear', onClick: function () { clearYear(yMeta.id); } })
      ])
    ]));

    // Syllabus notice if official year has a note (e.g. CSE 2017-18 hint)
    if (off && off.note) {
      sheet.appendChild(el('div', { className: 'notice' }, el('span', { text: off.note })));
    } else if (!off && state.dept !== '__custom__' && ps.syl === '2024') {
      sheet.appendChild(el('div', { className: 'notice' }, [
        el('span', { text: 'National University has not published this year’s 2024–25+ syllabus yet. Add courses below or enter your yearly GPA.' }),
        el('button', {
          type: 'button',
          className: 'notice-link',
          text: 'Switch to 2013–24 syllabus',
          onClick: function () { state.session = 'honours:2013'; saveState(); renderAll(); }
        })
      ]));
    }

    if (off) {
      renderOfficialItems(sheet, off.items, st, 'g');
    } else {
      renderCustomCourses(sheet, st);
    }

    // Subtle 1-line direct yearly GPA override at bottom of year sheet
    var directBar = el('div', { className: 'direct-gpa-bar' }, [
      el('span', { className: 'direct-gpa-label', text: 'Know only this year’s GPA? Enter it directly (used when no courses above are graded):' }),
      el('div', { className: 'direct-gpa-inputs' }, [
        !off ? el('input', {
          type: 'text',
          inputmode: 'numeric',
          className: 'gpa-mini-input',
          placeholder: (yMeta.defaultCr || 28) + ' cr',
          value: st.typedCr || '',
          'aria-label': 'Year total credits',
          onInput: function (e) {
            st.typedCr = e.target.value;
            saveState();
            updateLiveChrome();
          }
        }) : null,
        el('input', {
          type: 'text',
          inputmode: 'decimal',
          className: 'gpa-mini-input',
          placeholder: 'Year GPA',
          value: st.typedGpa || '',
          'aria-label': yMeta.label + ' direct GPA',
          onInput: function (e) {
            st.typedGpa = e.target.value;
            saveState();
            updateLiveChrome();
          }
        })
      ])
    ]);
    sheet.appendChild(directBar);
    root.appendChild(sheet);
  }

  function renderOfficialItems(container, items, st, prefix) {
    var list = el('ul', { className: 'course-list' });
    var gi = 0;

    function flushList() {
      if (list.childNodes.length) {
        container.appendChild(list);
        list = el('ul', { className: 'course-list' });
      }
    }

    (items || []).forEach(function (it) {
      if (it && it.group) {
        flushList();
        var path = prefix + gi++;
        var chosen = C.chosenOptions(it, path, st.sel);
        var block = el('div', { className: 'choice-block' }, [
          el('div', { className: 'choice-head' }, [
            el('span', { className: 'choice-title', text: it.label || 'Optional papers' }),
            el('span', { className: 'choice-hint', text: 'Choose ' + it.pick })
          ])
        ]);
        var pills = el('div', { className: 'choice-pills' });
        it.options.forEach(function (opt, oi) {
          var isSelected = chosen.indexOf(oi) >= 0;
          pills.appendChild(el('button', {
            type: 'button',
            className: 'choice-pill',
            'aria-pressed': String(isSelected),
            text: opt.label,
            onClick: function () {
              st.sel[path] = C.toggleOption(it, path, st.sel, oi);
              saveState();
              renderAll();
            }
          }));
        });
        block.appendChild(pills);
        container.appendChild(block);

        chosen.slice().sort(function (a, b) { return a - b; }).forEach(function (oi) {
          renderOfficialItems(container, it.options[oi].items, st, path + '.' + oi + '.g');
        });
      } else if (it) {
        list.appendChild(buildCourseRow(it, st));
      }
    });
    flushList();
  }

  function buildCourseRow(c, st) {
    var metaParts = [];
    if (c.code) metaParts.push(c.code);
    metaParts.push(c.nonCredit ? 'Non-credit' : c.credits + ' cr');
    if (c.marks) metaParts.push(c.marks + ' marks');

    var right;
    if (c.nonCredit) {
      right = el('span', { className: 'noncredit-tag', text: 'Non-credit' });
    } else if (state.inputMode === 'marks') {
      var fullMarks = c.marks || 100;
      var curMark = st.m[c.code] || '';
      var curLetter = st.g[c.code] || '';
      var badge = el('span', {
        className: 'marks-grade' + (curLetter === 'F' ? ' is-fail' : ''),
        text: curLetter || '—'
      });
      var mInput = el('input', {
        type: 'text',
        inputmode: 'decimal',
        className: 'marks-input',
        placeholder: '/' + fullMarks,
        value: curMark,
        'aria-label': 'Marks for ' + c.name + ' out of ' + fullMarks,
        onInput: function (e) {
          var v = e.target.value;
          st.m[c.code] = v;
          if (!v.trim()) {
            delete st.g[c.code];
            badge.textContent = '—';
            badge.className = 'marks-grade';
          } else {
            var gr = C.gradeFromMarks(v, fullMarks);
            if (gr) {
              st.g[c.code] = gr.letter;
              badge.textContent = gr.letter;
              badge.className = 'marks-grade' + (gr.letter === 'F' ? ' is-fail' : '');
            } else {
              delete st.g[c.code];
              badge.textContent = '!';
              badge.className = 'marks-grade is-fail';
            }
          }
          saveState();
          updateLiveChrome();
        }
      });
      right = el('div', { className: 'marks-wrap' }, [mInput, badge]);
    } else {
      var cur = st.g[c.code] || '';
      var gSel = el('select', {
        className: 'grade-select' + (cur ? (cur === 'F' ? ' is-fail' : ' has-val') : ''),
        'aria-label': 'Grade for ' + c.name,
        onChange: function (e) {
          var val = e.target.value;
          if (val) st.g[c.code] = val;
          else delete st.g[c.code];
          delete st.m[c.code];
          gSel.className = 'grade-select' + (val ? (val === 'F' ? ' is-fail' : ' has-val') : '');
          saveState();
          updateLiveChrome();
        }
      }, [el('option', { value: '', text: '—' })].concat(C.GRADES.map(function (g) {
        return el('option', { value: g.letter, text: g.letter + ' (' + g.point.toFixed(2) + ')' });
      })));
      gSel.value = cur;
      right = gSel;
    }

    return el('li', { className: 'course-row' + (c.nonCredit ? ' is-noncredit' : '') }, [
      el('div', { className: 'course-info' }, [
        el('div', { className: 'course-name', text: c.name }),
        el('div', { className: 'course-meta', text: metaParts.join(' · ') })
      ]),
      el('div', { className: 'course-input' }, right)
    ]);
  }

  function renderCustomCourses(sheet, st) {
    if (!st.custom.length) {
      for (var i = 0; i < 4; i++) {
        st.custom.push({ name: '', credits: '4', letter: '', marks: '' });
      }
    }

    var wrap = el('div');
    st.custom.forEach(function (row, idx) {
      var nameIn = el('input', {
        type: 'text',
        className: 'input',
        placeholder: 'Course ' + (idx + 1) + ' title',
        value: row.name || '',
        'aria-label': 'Course title',
        onInput: function (e) { row.name = e.target.value; saveState(); }
      });
      var crIn = el('input', {
        type: 'text',
        inputmode: 'decimal',
        className: 'input',
        placeholder: '4',
        value: row.credits || '',
        'aria-label': 'Course credits',
        onInput: function (e) { row.credits = e.target.value; saveState(); updateLiveChrome(); }
      });

      var gradeControl;
      if (state.inputMode === 'marks') {
        gradeControl = el('input', {
          type: 'text',
          inputmode: 'decimal',
          className: 'input',
          placeholder: '/100',
          value: row.marks || '',
          'aria-label': 'Marks out of 100',
          onInput: function (e) {
            row.marks = e.target.value;
            var gr = C.gradeFromMarks(row.marks, 100);
            row.letter = gr ? gr.letter : '';
            saveState();
            updateLiveChrome();
          }
        });
      } else {
        gradeControl = el('select', {
          className: 'select',
          'aria-label': 'Course grade',
          onChange: function (e) { row.letter = e.target.value; saveState(); updateLiveChrome(); }
        }, [el('option', { value: '', text: 'Grade' })].concat(C.GRADES.map(function (g) {
          return el('option', { value: g.letter, text: g.letter });
        })));
        gradeControl.value = row.letter || '';
      }

      var rmBtn = el('button', {
        type: 'button',
        className: 'btn-ghost btn-sm',
        'aria-label': 'Remove course',
        text: '×',
        onClick: function () {
          st.custom.splice(idx, 1);
          saveState();
          renderAll();
        }
      });

      wrap.appendChild(el('div', { className: 'custom-row' }, [nameIn, crIn, gradeControl, rmBtn]));
    });
    sheet.appendChild(wrap);

    sheet.appendChild(el('div', { className: 'custom-add-bar' }, [
      el('button', {
        type: 'button',
        className: 'btn-outline btn-sm',
        text: '+ Add course',
        onClick: function () {
          st.custom.push({ name: '', credits: '4', letter: '', marks: '' });
          saveState();
          renderAll();
        }
      }),
      el('span', { className: 'sheet-sub', text: 'Credits default to 4 · Marks out of 100' })
    ]));
  }

  /* ---------- Overview & Target Solver ---------- */
  function buildTargetSolverSheet(ov) {
    var sheet = el('section', { className: 'sheet' });
    var remText = ov.remainingCredits > 0
      ? 'Average GPA needed across your remaining ' + ov.remainingCredits + ' credits.'
      : (ov.credits > 0 ? 'All programme credits are graded.' : 'Add grades for at least one year to calculate targets.');

    sheet.appendChild(el('div', { className: 'sheet-head' }, [
      el('div', { className: 'sheet-title-group' }, [
        el('h2', { className: 'sheet-title', text: 'Target CGPA Solver — What GPA do I need?' }),
        el('p', { className: 'sheet-sub', text: remText })
      ])
    ]));

    var body = el('div', { className: 'solver-body' });
    var solved = C.solveTargetCGPA(ov.points, ov.credits, ov.remainingCredits, TARGET_PRESETS);

    var grid = el('div', { className: 'solver-grid' });
    solved.forEach(function (item) {
      var resText, subText, cls;
      if (item.status === 'locked') {
        resText = 'Locked in';
        subText = 'Already secured';
        cls = 'st-locked';
      } else if (item.status === 'unreachable') {
        resText = 'Out of reach';
        subText = item.needed ? 'Would need ' + item.needed.toFixed(2) : 'Below target';
        cls = 'st-unreachable';
      } else if (item.status === 'achievable') {
        resText = item.needed.toFixed(2) + ' needed';
        subText = item.letter ? 'Avg ' + item.letter + ' in remaining' : 'Achievable';
        cls = 'st-achievable';
      } else {
        resText = '—';
        subText = 'Enter grades';
        cls = 'st-achievable';
      }

      grid.appendChild(el('div', { className: 'target-tile' }, [
        el('div', { className: 'target-tile-top' }, [
          el('span', { className: 'target-goal', text: item.target.toFixed(2) }),
          el('span', { className: 'target-name', text: item.label })
        ]),
        el('div', { className: 'target-result ' + cls, text: resText }),
        el('div', { className: 'target-sub', text: subText })
      ]));
    });
    body.appendChild(grid);

    // Custom Target row
    var customOut = el('span', { className: 'custom-target-output' });
    function updateCustomTargetText() {
      var t = C.parseNum(state.customTarget);
      if (isNaN(t) || t < 0 || t > 4) {
        customOut.textContent = 'Enter a target between 0.00 and 4.00';
        return;
      }
      var res = C.solveTargetCGPA(ov.points, ov.credits, ov.remainingCredits, [t])[0];
      if (res.status === 'locked') customOut.textContent = 'Locked in — you already meet ' + t.toFixed(2) + '.';
      else if (res.status === 'unreachable') customOut.textContent = 'Out of reach — would require ' + (res.needed ? res.needed.toFixed(2) : '> 4.00') + ' in remaining credits.';
      else if (res.status === 'achievable') customOut.textContent = 'You need ' + res.needed.toFixed(2) + ' (' + res.letter + ') across remaining ' + ov.remainingCredits + ' credits.';
      else customOut.textContent = 'Add grades to calculate.';
    }
    updateCustomTargetText();

    var customIn = el('input', {
      id: 'custom-target-input',
      type: 'text',
      inputmode: 'decimal',
      className: 'gpa-mini-input',
      value: state.customTarget,
      placeholder: '3.50',
      onInput: function (e) {
        state.customTarget = e.target.value;
        saveState();
        updateCustomTargetText();
      }
    });

    body.appendChild(el('div', { className: 'custom-target-row' }, [
      el('label', { for: 'custom-target-input', text: 'Custom target CGPA:' }),
      customIn,
      customOut
    ]));

    sheet.appendChild(body);
    return sheet;
  }

  function renderOverview(root, ov) {
    // 1. Transcript summary table
    var summarySheet = el('section', { className: 'sheet' });
    summarySheet.appendChild(el('div', { className: 'sheet-head' }, [
      el('div', { className: 'sheet-title-group' }, [
        el('h2', { className: 'sheet-title', text: 'Degree Overview' }),
        el('p', { className: 'sheet-sub', text: 'Weighted CGPA = total grade points ÷ total credits counted across all years.' })
      ]),
      el('button', { type: 'button', className: 'btn-primary btn-sm', text: 'Print Transcript', onClick: triggerPrint })
    ]));

    var tbody = el('tbody');
    ov.years.forEach(function (yr) {
      var letter = yr.gpa != null ? C.letterFromGPA(yr.gpa) : '—';
      var statusLabel = yr.source === 'courses' ? (yr.graded + ' graded')
                      : yr.source === 'typed' ? 'typed GPA'
                      : yr.source === 'quick' ? 'entered'
                      : 'not started';
      tbody.appendChild(el('tr', null, [
        el('td', null, state.dept === '__quick__' ? yr.label : el('button', {
          type: 'button',
          className: 'year-jump',
          text: yr.label,
          onClick: function () { state.tab = yr.id; saveState(); renderAll(); }
        })),
        el('td', { className: 'num', text: (yr.credits || 0) + ' / ' + (yr.total || 0) }),
        el('td', { className: 'num', text: yr.gpa != null ? yr.gpa.toFixed(2) : '—' }),
        el('td', { className: 'num', text: letter }),
        el('td', null, el('span', { className: 'status-pill' + (yr.gpa != null ? ' is-done' : ''), text: statusLabel }))
      ]));
    });

    summarySheet.appendChild(el('table', { className: 'ledger-table' }, [
      el('thead', null, el('tr', null, [
        el('th', { text: 'Year' }),
        el('th', { className: 'num', text: 'Credits' }),
        el('th', { className: 'num', text: 'GPA' }),
        el('th', { className: 'num', text: 'Grade' }),
        el('th', { text: 'Status' })
      ])),
      tbody
    ]));
    root.appendChild(summarySheet);

    // 2. Target CGPA Solver
    root.appendChild(buildTargetSolverSheet(ov));

    // 3. Backup & Reset Tools
    var toolsSheet = el('section', { className: 'sheet' });
    toolsSheet.appendChild(el('div', { className: 'tools-bar' }, [
      el('div', { className: 'tools-group' }, [
        el('button', { type: 'button', className: 'btn-outline btn-sm', text: 'Export JSON Backup', onClick: exportJson }),
        el('button', { type: 'button', className: 'btn-outline btn-sm', text: 'Import JSON', onClick: function () { $('import-file').click(); } })
      ]),
      el('div', { className: 'tools-group' }, [
        el('button', { type: 'button', className: 'btn-danger-ghost btn-sm', text: 'Reset Current Plan', onClick: resetCurrentPlan })
      ])
    ]));
    root.appendChild(toolsSheet);
  }

  /* ---------- Actions: Demo, Clear, Export, Import, Print ---------- */
  function fillQuickDemo() {
    state.quick.y1 = { gpa: '3.63', credits: '28' };
    state.quick.y2 = { gpa: '3.50', credits: '28' };
    state.quick.y3 = { gpa: '3.72', credits: '32' };
    state.quick.y4 = { gpa: '', credits: '40' };
    saveState();
    renderAll();
  }

  function clearQuick() {
    HONOURS_YEARS.forEach(function (y) {
      state.quick[y.id] = { gpa: '', credits: String(y.defaultCr) };
    });
    saveState();
    renderAll();
  }

  function fillYearDemo(yMeta) {
    var sampleGrades = ['A+', 'A', 'A-', 'B+', 'A', 'A+', 'B+', 'A-', 'A'];
    var off = officialYear(state.dept, state.session, yMeta.id);
    var st = yearStore(yMeta.id);
    if (off) {
      var courses = C.resolveCourses(off.items, st.sel);
      courses.forEach(function (c, i) {
        if (c.nonCredit) return;
        var letter = sampleGrades[i % sampleGrades.length];
        st.g[c.code] = letter;
        var gObj = C.gradeByLetter(letter);
        var full = c.marks || 100;
        st.m[c.code] = String(Math.round(((gObj.min + 2) / 100) * full));
      });
    } else {
      if (!st.custom.length) {
        st.custom = [
          { name: 'Core Course I', credits: '4', letter: 'A', marks: '77' },
          { name: 'Core Course II', credits: '4', letter: 'A+', marks: '84' },
          { name: 'Applied Methods', credits: '4', letter: 'A-', marks: '72' },
          { name: 'Lab / Viva', credits: '2', letter: 'A+', marks: '88' }
        ];
      } else {
        st.custom.forEach(function (r, i) {
          r.letter = sampleGrades[i % sampleGrades.length];
          if (!r.credits) r.credits = '4';
        });
      }
    }
    saveState();
    renderAll();
  }

  function clearYear(yId) {
    var pk = planKey();
    if (state.plans[pk]) delete state.plans[pk][yId];
    saveState();
    renderAll();
  }

  function resetCurrentPlan() {
    if (state.dept === '__quick__') { clearQuick(); return; }
    delete state.plans[planKey()];
    saveState();
    renderAll();
  }

  function exportJson() {
    var payload = JSON.stringify({ app: 'nu-cgpa-calculator', version: 2, exportedAt: new Date().toISOString(), state: state }, null, 2);
    var blob = new Blob([payload], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = el('a', { href: url, download: 'nu-cgpa-backup.json' });
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function handleImportFile(e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var parsed = C.safeJsonParse(String(reader.result || ''));
      if (parsed && parsed.state && typeof parsed.state === 'object') {
        var next = defaultState();
        if (typeof parsed.state.dept === 'string') next.dept = parsed.state.dept;
        if (typeof parsed.state.session === 'string') next.session = parsed.state.session;
        if (parsed.state.plans && typeof parsed.state.plans === 'object') next.plans = parsed.state.plans;
        if (parsed.state.quick && typeof parsed.state.quick === 'object') next.quick = Object.assign(next.quick, parsed.state.quick);
        state = next;
        saveState();
        renderAll();
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  }

  function triggerPrint() {
    var ov = computeOverall();
    var sheet = $('print-sheet');
    clearNode(sheet);

    var dInfo = deptInfo(state.dept);
    var title = state.dept === '__quick__' ? 'Quick Year-by-Year GPA Summary'
              : state.dept === '__custom__' ? 'Custom Courses Transcript Summary'
              : (dInfo ? dInfo.name : state.dept) + ' · ' + $('session-select').options[$('session-select').selectedIndex].text;

    sheet.appendChild(el('div', { className: 'print-head' }, [
      el('div', null, [
        el('h1', { text: 'National University Bangladesh — CGPA Summary' }),
        el('p', { text: title })
      ]),
      el('p', { text: new Date().toLocaleDateString() })
    ]));

    var cls = ov.cgpa != null ? C.nuClassFromCGPA(ov.cgpa) : null;
    sheet.appendChild(el('div', { className: 'print-kpi' }, [
      el('div', null, [el('span', { text: 'CGPA' }), el('strong', { text: ov.cgpa != null ? ov.cgpa.toFixed(2) + ' / 4.00' : '—' })]),
      el('div', null, [el('span', { text: 'Letter Grade' }), el('strong', { text: ov.cgpa != null ? C.letterFromGPA(ov.cgpa) : '—' })]),
      el('div', null, [el('span', { text: 'Class' }), el('strong', { text: cls ? cls.label : '—' })]),
      el('div', null, [el('span', { text: 'Credits Counted' }), el('strong', { text: ov.credits + ' / ' + ov.totalCredits })])
    ]));

    var tbody = el('tbody');
    ov.years.forEach(function (yr) {
      tbody.appendChild(el('tr', null, [
        el('td', { text: yr.label }),
        el('td', { className: 'num', text: yr.credits + ' / ' + yr.total }),
        el('td', { className: 'num', text: yr.gpa != null ? yr.gpa.toFixed(2) : '—' }),
        el('td', { className: 'num', text: yr.gpa != null ? C.letterFromGPA(yr.gpa) : '—' })
      ]));
    });
    sheet.appendChild(el('table', { className: 'print-table' }, [
      el('thead', null, el('tr', null, [
        el('th', { text: 'Year' }),
        el('th', { className: 'num', text: 'Credits' }),
        el('th', { className: 'num', text: 'GPA' }),
        el('th', { className: 'num', text: 'Letter' })
      ])),
      tbody
    ]));

    sheet.appendChild(el('p', {
      className: 'print-foot',
      text: 'Generated with NU CGPA Calculator. Unofficial student calculation — your official National University marksheet is always final.'
    }));

    window.print();
  }

  /* ---------- Modal & Theme ---------- */
  function populateScaleModal() {
    var tbody = $('scale-tbody');
    clearNode(tbody);
    C.GRADES.forEach(function (g) {
      tbody.appendChild(el('tr', null, [
        el('td', { text: g.range }),
        el('td', { text: g.letter }),
        el('td', { text: g.point.toFixed(2) }),
        el('td', { lang: 'bn', text: g.rangeBn })
      ]));
    });
  }

  function toggleTheme() {
    var isDark = document.documentElement.dataset.theme === 'dark';
    var next = isDark ? 'light' : 'dark';
    if (next === 'dark') document.documentElement.dataset.theme = 'dark';
    else delete document.documentElement.dataset.theme;
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
  }

  /* ---------- Render Orchestration ---------- */
  function updateLiveChrome() {
    var ov = computeOverall();
    renderSummary(ov);
    renderTabs(ov);
  }

  function renderAll() {
    populateSessionSelect();
    ensureValidTab();
    var ov = computeOverall();
    renderSummary(ov);
    renderTabs(ov);

    var root = $('view-root');
    clearNode(root);

    if (state.dept === '__quick__') {
      if (state.tab === 'overview') renderOverview(root, ov);
      else renderQuickView(root, ov);
      return;
    }

    if (state.tab === 'overview') {
      renderOverview(root, ov);
      return;
    }

    var ys = currentYears();
    var active = ys[0];
    for (var i = 0; i < ys.length; i++) {
      if (ys[i].id === state.tab) { active = ys[i]; break; }
    }
    renderCourseView(root, active);
  }

  /* ---------- Boot ---------- */
  populateDeptSelect();
  populateScaleModal();

  $('dept-select').addEventListener('change', function (e) {
    state.dept = e.target.value;
    state.tab = state.dept === '__quick__' ? 'quick' : currentYears()[0].id;
    saveState();
    renderAll();
  });

  $('session-select').addEventListener('change', function (e) {
    state.session = e.target.value;
    state.tab = currentYears()[0].id;
    saveState();
    renderAll();
  });

  $('theme-btn').addEventListener('click', toggleTheme);
  $('print-quick-btn').addEventListener('click', triggerPrint);
  $('import-file').addEventListener('change', handleImportFile);

  var modal = $('scale-modal');
  $('scale-btn').addEventListener('click', function () {
    if (typeof modal.showModal === 'function') modal.showModal();
    else modal.setAttribute('open', '');
  });
  $('scale-close').addEventListener('click', function () {
    if (typeof modal.close === 'function') modal.close();
    else modal.removeAttribute('open');
  });
  modal.addEventListener('click', function (e) {
    if (e.target === modal && typeof modal.close === 'function') modal.close();
  });

  renderAll();
})();
