/* NU CGPA Calculator v3.0.0 — Guided Mobile-First PWA Controller */
(function () {
  'use strict';

  var S = window.NU_SYLLABUS;
  var C = window.NUCalc;
  if (!S || !C) return;

  var STORAGE_KEY = 'nu-cgpa-v3';
  var THEME_KEY = 'nu-cgpa-theme';
  var RING_CIRC = 2 * Math.PI * 26; // ~163.36
  var deferredPrompt = null;

  var FACULTY_NAMES = {
    BSc: 'Science (B.Sc.)',
    BA: 'Arts (B.A.)',
    BSS: 'Social Science (B.S.S.)',
    BBA: 'Business Studies (B.B.A.)'
  };

  var HONOURS_YEARS = [
    { id: 'y1', label: '1st Year', defaultCr: 28 },
    { id: 'y2', label: '2nd Year', defaultCr: 28 },
    { id: 'y3', label: '3rd Year', defaultCr: 32 },
    { id: 'y4', label: '4th Year', defaultCr: 40 }
  ];

  var SINGLE_YEARS = [
    { id: 'final', label: 'Final Year', defaultCr: 36 }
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
      programme: 'honours',   // 'honours' | 'masters' | 'prelim' | 'custom'
      dept: 'statistics',     // official dept id or '__custom__'
      session: '2023-24',     // real NU session string e.g. '2024-25'
      nav: 'year',            // 'year' | 'cumulative' | 'target' | 'scale'
      activeYear: 'y1',       // 'y1'..'y4' | 'final'
      inputMode: 'grade',     // 'grade' | 'marks'
      knowYearlyGpa: false,   // Cumulative toggle: true = fast yearly GPA input, false = from courses
      customTarget: '3.50',
      plans: {}
    };
  }

  function loadState() {
    var base = defaultState();
    try {
      var parsed = C.safeJsonParse(localStorage.getItem(STORAGE_KEY));
      if (parsed) {
        if (['honours', 'masters', 'prelim', 'custom'].indexOf(parsed.programme) >= 0) base.programme = parsed.programme;
        if (typeof parsed.dept === 'string') base.dept = parsed.dept;
        if (typeof parsed.session === 'string') base.session = parsed.session;
        if (['year', 'cumulative', 'target', 'scale'].indexOf(parsed.nav) >= 0) base.nav = parsed.nav;
        if (typeof parsed.activeYear === 'string') base.activeYear = parsed.activeYear;
        if (parsed.inputMode === 'marks' || parsed.inputMode === 'grade') base.inputMode = parsed.inputMode;
        if (typeof parsed.knowYearlyGpa === 'boolean') base.knowYearlyGpa = parsed.knowYearlyGpa;
        if (typeof parsed.customTarget === 'string') base.customTarget = parsed.customTarget;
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

  function clearNode(node) { while (node.firstChild) node.removeChild(node.firstChild); }

  /* ---------- Syllabus Resolution ---------- */
  function resolvedSyl() {
    return C.resolveSyllabusForSession(state.programme, state.dept, state.session);
  }

  function currentYears() {
    var r = resolvedSyl();
    return (r.level === 'honours' || r.level === 'custom') ? HONOURS_YEARS : SINGLE_YEARS;
  }

  function deptInfo(id) {
    for (var i = 0; i < S.departments.length; i++) if (S.departments[i].id === id) return S.departments[i];
    return null;
  }

  function officialYear(yId) {
    if (state.dept === '__custom__' || state.programme === 'custom') return null;
    var r = resolvedSyl();
    if (r.level === 'honours') {
      var src = r.syl === '2024' ? (S.honours2024 || {})
              : r.syl === '2017' ? (S.honours2017 || {})
              : (S.honours || {});
      return (src[state.dept] && src[state.dept][yId]) || null;
    }
    if (r.level === 'masters') return (S.masters && S.masters[state.dept] && S.masters[state.dept].final) || null;
    if (r.level === 'prelim') return (S.prelim && S.prelim[state.dept] && S.prelim[state.dept].final) || null;
    return null;
  }

  function planKey() {
    var r = resolvedSyl();
    return state.dept + '|' + r.level + ':' + r.syl;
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
    var off = officialYear(yMeta.id);
    var st = yearStore(yMeta.id);
    var defaultCr = off ? off.totalCredits : (C.parseNum(st.typedCr) > 0 ? C.parseNum(st.typedCr) : yMeta.defaultCr);

    // If user explicitly chose "Yes, enter yearly GPAs" in Cumulative view, prioritize typed GPA when present
    if (state.knowYearlyGpa && st.typedGpa) {
      var yg = C.parseNum(st.typedGpa);
      if (!isNaN(yg) && yg >= 0 && yg <= 4 && defaultCr > 0) {
        return {
          id: yMeta.id, label: yMeta.label, gpa: C.round2(yg), credits: defaultCr,
          points: yg * defaultCr, total: defaultCr, graded: 1, failed: 0, source: 'typed', official: off
        };
      }
    }

    var entries = [];
    if (off) {
      C.resolveCourses(off.items, st.sel).forEach(function (c) {
        if (!c.nonCredit) entries.push({ credits: c.credits, letter: st.g[c.code] || '' });
      });
    } else {
      st.custom.forEach(function (r) {
        var cr = C.parseNum(r.credits);
        if (cr > 0) entries.push({ credits: cr, letter: r.letter || '' });
      });
    }

    var r = C.computeGPA(entries);
    var customSum = entries.reduce(function (s, e) { return s + e.credits; }, 0);
    r.id = yMeta.id;
    r.label = yMeta.label;
    r.total = off ? off.totalCredits : (customSum > 0 ? customSum : defaultCr);
    r.official = off;
    r.source = r.graded > 0 ? 'courses' : null;

    if (!r.graded && st.typedGpa) {
      var tg = C.parseNum(st.typedGpa);
      if (!isNaN(tg) && tg >= 0 && tg <= 4 && r.total > 0) {
        r.gpa = C.round2(tg);
        r.credits = r.total;
        r.points = tg * r.total;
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
    return {
      years: results,
      cgpa: cg.cgpa,
      credits: cg.credits,
      points: cg.points,
      failed: cg.failed,
      totalCredits: totalProgramCredits,
      remainingCredits: Math.max(0, totalProgramCredits - cg.credits)
    };
  }

  /* ---------- Controls ---------- */
  function populateSelectors() {
    // Programme pills
    document.querySelectorAll('#prog-pills .prog-pill').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(btn.dataset.prog === state.programme));
    });

    // Departments
    var dSel = $('dept-select');
    clearNode(dSel);
    dSel.appendChild(el('option', { value: '__custom__', text: 'Custom Department (Manual Courses)' }));
    var byFac = { BSc: [], BA: [], BSS: [], BBA: [] };
    S.departments.forEach(function (d) { (byFac[d.faculty] || (byFac[d.faculty] = [])).push(d); });
    ['BSc', 'BA', 'BSS', 'BBA'].forEach(function (fk) {
      if (!byFac[fk] || !byFac[fk].length) return;
      var grp = el('optgroup', { label: FACULTY_NAMES[fk] || fk });
      byFac[fk].slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).forEach(function (d) {
        grp.appendChild(el('option', { value: d.id, text: d.name }));
      });
      dSel.appendChild(grp);
    });
    if (state.programme === 'custom') dSel.value = '__custom__';
    else dSel.value = state.dept;

    // Sessions
    var sSel = $('session-select');
    clearNode(sSel);
    C.NU_SESSIONS.forEach(function (ses) {
      var tag = parseInt(ses.slice(0, 4), 10) >= 2024 ? ' (New Syllabus)' : '';
      sSel.appendChild(el('option', { value: ses, text: 'Session ' + ses + tag }));
    });
    sSel.value = state.session;
    $('session-field').style.opacity = state.programme === 'honours' ? '1' : '0.6';
    sSel.disabled = state.programme !== 'honours';

    // Update active syllabus badge in top appbar
    $('syl-pill').textContent = resolvedSyl().badge;
  }

  function ensureValidYear() {
    var ys = currentYears().map(function (y) { return y.id; });
    if (ys.indexOf(state.activeYear) < 0) state.activeYear = ys[0];
  }

  /* ---------- Hero & Nav ---------- */
  function renderHero(ov) {
    var activeYr = null;
    for (var i = 0; i < ov.years.length; i++) if (ov.years[i].id === state.activeYear) activeYr = ov.years[i];

    var showYearFocus = state.nav === 'year' && activeYr && ov.years.length > 1;
    var score = showYearFocus ? activeYr.gpa : ov.cgpa;
    var earnedCr = showYearFocus ? activeYr.credits : ov.credits;
    var totalCr = showYearFocus ? activeYr.total : ov.totalCredits;
    var dInfo = deptInfo(state.dept);
    var deptName = dInfo ? dInfo.name : 'Custom';

    $('hero-kicker').textContent = showYearFocus
      ? activeYr.label + ' GPA · ' + deptName + ' (' + state.session + ')'
      : 'Cumulative CGPA · ' + deptName + ' (' + resolvedSyl().badge + ')';

    var pct = totalCr > 0 ? Math.min(100, Math.round((earnedCr / totalCr) * 100)) : 0;
    $('ring-fill').setAttribute('stroke-dashoffset', (RING_CIRC * (1 - pct / 100)).toFixed(2));
    $('ring-pct').textContent = pct + '%';

    var valEl = $('sum-cgpa');
    var letEl = $('sum-letter');
    var clsEl = $('sum-class');
    if (score != null) {
      valEl.textContent = score.toFixed(2);
      letEl.textContent = C.letterFromGPA(score);
      letEl.hidden = false;
      var cls = C.nuClassFromCGPA(score);
      if (cls) {
        clsEl.textContent = cls.label;
        clsEl.className = 'hero-pill pill-class cls-' + cls.id;
        clsEl.hidden = false;
      }
    } else {
      valEl.textContent = '0.00';
      letEl.hidden = true;
      clsEl.hidden = true;
    }

    var extra = showYearFocus && ov.cgpa != null ? ' · Overall CGPA ' + ov.cgpa.toFixed(2) : '';
    $('sum-meta').textContent = earnedCr + ' / ' + totalCr + ' credits counted' + extra;
  }

  function renderNavState() {
    document.querySelectorAll('[data-nav]').forEach(function (btn) {
      if (btn.dataset.nav === state.nav) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
  }

  /* ---------- Views ---------- */
  function renderYearView(root, ov) {
    // Year selector chips for Honours / Custom
    if (ov.years.length > 1) {
      var strip = el('div', { className: 'year-strip', role: 'group', 'aria-label': 'Select academic year' });
      ov.years.forEach(function (yr) {
        var children = [yr.label];
        if (yr.gpa != null) children.push(el('span', { className: 'chip-gpa', text: yr.gpa.toFixed(2) }));
        strip.appendChild(el('button', {
          type: 'button',
          className: 'year-chip',
          'aria-pressed': String(state.activeYear === yr.id),
          onClick: function () { state.activeYear = yr.id; saveState(); renderAll(); }
        }, children));
      });
      root.appendChild(strip);
    }

    var ys = currentYears();
    var yMeta = ys[0];
    for (var i = 0; i < ys.length; i++) if (ys[i].id === state.activeYear) yMeta = ys[i];

    var off = officialYear(yMeta.id);
    var st = yearStore(yMeta.id);
    var dInfo = deptInfo(state.dept);
    var syl = resolvedSyl();

    var sheet = el('section', { className: 'sheet' });

    var subParts = [dInfo ? dInfo.name : 'Custom'];
    if (off) {
      subParts.push(off.totalCredits + ' credits');
      if (off.totalMarks) subParts.push(off.totalMarks + ' marks');
    } else if (syl.syl === '2024') {
      subParts.push('2024–25 syllabus not yet published for this year');
    } else {
      subParts.push('Manual course entry');
    }
    var subEl = el('p', { className: 'sheet-sub' }, [subParts.join(' · ')]);
    if (off && off.source) {
      subEl.appendChild(document.createTextNode(' · '));
      subEl.appendChild(el('a', { href: off.source, target: '_blank', rel: 'noopener noreferrer', text: 'Official PDF' }));
    }

    var seg = el('div', { className: 'seg', role: 'group', 'aria-label': 'Input mode' }, [
      el('button', {
        type: 'button', className: 'seg-btn', 'aria-pressed': String(state.inputMode === 'grade'), text: 'Grade',
        onClick: function () { state.inputMode = 'grade'; saveState(); renderAll(); }
      }),
      el('button', {
        type: 'button', className: 'seg-btn', 'aria-pressed': String(state.inputMode === 'marks'), text: 'Marks',
        onClick: function () { state.inputMode = 'marks'; saveState(); renderAll(); }
      })
    ]);

    var actions = [seg];
    if (off) {
      actions.push(el('button', {
        type: 'button', className: 'btn-outline btn-sm', text: 'Paste Result',
        onClick: openPasteModal
      }));
    }
    actions.push(el('button', {
      type: 'button', className: 'btn-ghost btn-sm', text: 'Sample',
      onClick: function () { fillYearDemo(yMeta); }
    }));
    actions.push(el('button', {
      type: 'button', className: 'btn-danger-ghost btn-sm', text: 'Clear',
      onClick: function () { clearYear(yMeta.id); }
    }));

    sheet.appendChild(el('div', { className: 'sheet-head' }, [
      el('div', null, [
        el('h2', { className: 'sheet-title', text: yMeta.label + ' Courses' }),
        subEl
      ]),
      el('div', { className: 'sheet-actions' }, actions)
    ]));

    if (off && off.note) {
      sheet.appendChild(el('div', { className: 'notice' }, el('span', { text: off.note })));
    } else if (!off && state.programme === 'honours' && syl.syl === '2024') {
      sheet.appendChild(el('div', { className: 'notice' }, [
        el('span', { text: 'NU has not published this year’s 2024–25+ syllabus yet. Add courses below or switch to 2023–24.' }),
        el('button', {
          type: 'button', className: 'notice-link', text: 'Use 2023–24',
          onClick: function () { state.session = '2023-24'; saveState(); renderAll(); }
        })
      ]));
    }

    if (off) renderOfficialItems(sheet, off.items, st, 'g');
    else renderCustomCourses(sheet, st);

    root.appendChild(sheet);
  }

  function renderOfficialItems(container, items, st, prefix) {
    var list = el('ul', { className: 'course-list' });
    var gi = 0;
    function flush() {
      if (list.childNodes.length) {
        container.appendChild(list);
        list = el('ul', { className: 'course-list' });
      }
    }
    (items || []).forEach(function (it) {
      if (it && it.group) {
        flush();
        var path = prefix + gi++;
        var chosen = C.chosenOptions(it, path, st.sel);
        var pills = el('div', { className: 'choice-pills' });
        it.options.forEach(function (opt, oi) {
          pills.appendChild(el('button', {
            type: 'button', className: 'choice-pill', 'aria-pressed': String(chosen.indexOf(oi) >= 0), text: opt.label,
            onClick: function () { st.sel[path] = C.toggleOption(it, path, st.sel, oi); saveState(); renderAll(); }
          }));
        });
        container.appendChild(el('div', { className: 'choice-block' }, [
          el('div', { className: 'choice-head' }, [
            el('span', { className: 'choice-title', text: it.label || 'Optional papers' }),
            el('span', { className: 'choice-hint', text: 'Choose ' + it.pick })
          ]),
          pills
        ]));
        chosen.slice().sort(function (a, b) { return a - b; }).forEach(function (oi) {
          renderOfficialItems(container, it.options[oi].items, st, path + '.' + oi + '.g');
        });
      } else if (it) {
        list.appendChild(buildCourseRow(it, st));
      }
    });
    flush();
  }

  function buildCourseRow(c, st) {
    var meta = [];
    if (c.code) meta.push(c.code);
    meta.push(c.nonCredit ? 'Non-credit' : c.credits + ' cr');
    if (c.marks) meta.push(c.marks + ' marks');

    var right;
    if (c.nonCredit) {
      right = el('span', { className: 'noncredit-tag', text: 'Non-credit' });
    } else if (state.inputMode === 'marks') {
      var full = c.marks || 100;
      var curM = st.m[c.code] || '';
      var curL = st.g[c.code] || '';
      var badge = el('span', { className: 'marks-grade' + (curL === 'F' ? ' is-fail' : ''), text: curL || '—' });
      var inp = el('input', {
        type: 'text', inputmode: 'decimal', className: 'marks-input', placeholder: '/' + full, value: curM,
        'aria-label': 'Marks for ' + c.name + ' out of ' + full,
        onInput: function (e) {
          var v = e.target.value;
          st.m[c.code] = v;
          if (!v.trim()) { delete st.g[c.code]; badge.textContent = '—'; badge.className = 'marks-grade'; }
          else {
            var gr = C.gradeFromMarks(v, full);
            if (gr) { st.g[c.code] = gr.letter; badge.textContent = gr.letter; badge.className = 'marks-grade' + (gr.letter === 'F' ? ' is-fail' : ''); }
            else { delete st.g[c.code]; badge.textContent = '!'; badge.className = 'marks-grade is-fail'; }
          }
          saveState();
          renderHero(computeOverall());
        }
      });
      right = el('div', { className: 'marks-wrap' }, [inp, badge]);
    } else {
      var cur = st.g[c.code] || '';
      var sel = el('select', {
        className: 'grade-select' + (cur ? (cur === 'F' ? ' is-fail' : ' has-val') : ''),
        'aria-label': 'Grade for ' + c.name,
        onChange: function (e) {
          var val = e.target.value;
          if (val) st.g[c.code] = val; else delete st.g[c.code];
          delete st.m[c.code];
          sel.className = 'grade-select' + (val ? (val === 'F' ? ' is-fail' : ' has-val') : '');
          saveState();
          renderHero(computeOverall());
        }
      }, [el('option', { value: '', text: 'Grade' })].concat(C.GRADES.map(function (g) {
        return el('option', { value: g.letter, text: g.letter + ' (' + g.point.toFixed(2) + ')' });
      })));
      sel.value = cur;
      right = sel;
    }

    return el('li', { className: 'course-row' + (c.nonCredit ? ' is-noncredit' : '') }, [
      el('div', { className: 'course-info' }, [
        el('div', { className: 'course-name', text: c.name }),
        el('div', { className: 'course-meta', text: meta.join(' · ') })
      ]),
      right
    ]);
  }

  function renderCustomCourses(sheet, st) {
    if (!st.custom.length) {
      for (var i = 0; i < 4; i++) st.custom.push({ name: '', credits: '4', letter: '', marks: '' });
    }
    var wrap = el('div');
    st.custom.forEach(function (row, idx) {
      var nameIn = el('input', {
        type: 'text', className: 'input', placeholder: 'Course ' + (idx + 1), value: row.name || '', 'aria-label': 'Course title',
        onInput: function (e) { row.name = e.target.value; saveState(); }
      });
      var crIn = el('input', {
        type: 'text', inputmode: 'decimal', className: 'input', placeholder: '4', value: row.credits || '', 'aria-label': 'Credits',
        onInput: function (e) { row.credits = e.target.value; saveState(); renderHero(computeOverall()); }
      });
      var gCtrl;
      if (state.inputMode === 'marks') {
        gCtrl = el('input', {
          type: 'text', inputmode: 'decimal', className: 'input', placeholder: '/100', value: row.marks || '', 'aria-label': 'Marks',
          onInput: function (e) {
            row.marks = e.target.value;
            var gr = C.gradeFromMarks(row.marks, 100);
            row.letter = gr ? gr.letter : '';
            saveState();
            renderHero(computeOverall());
          }
        });
      } else {
        gCtrl = el('select', {
          className: 'select', 'aria-label': 'Grade',
          onChange: function (e) { row.letter = e.target.value; saveState(); renderHero(computeOverall()); }
        }, [el('option', { value: '', text: 'Grade' })].concat(C.GRADES.map(function (g) {
          return el('option', { value: g.letter, text: g.letter });
        })));
        gCtrl.value = row.letter || '';
      }
      var rmBtn = el('button', {
        type: 'button', className: 'btn-ghost btn-sm', 'aria-label': 'Remove course', text: '×',
        onClick: function () { st.custom.splice(idx, 1); saveState(); renderAll(); }
      });
      wrap.appendChild(el('div', { className: 'custom-row' }, [nameIn, crIn, gCtrl, rmBtn]));
    });
    sheet.appendChild(wrap);
    sheet.appendChild(el('div', { className: 'custom-add-bar' }, [
      el('button', {
        type: 'button', className: 'btn-outline btn-sm', text: '+ Add Course',
        onClick: function () { st.custom.push({ name: '', credits: '4', letter: '', marks: '' }); saveState(); renderAll(); }
      }),
      el('span', { className: 'sheet-sub', text: 'Default 4 credits · Marks /100' })
    ]));
  }

  /* ---------- Cumulative CGPA View ---------- */
  function renderCumulativeView(root, ov) {
    var sheet = el('section', { className: 'sheet' });
    sheet.appendChild(el('div', { className: 'sheet-head' }, [
      el('div', null, [
        el('h2', { className: 'sheet-title', text: 'Cumulative CGPA' }),
        el('p', { className: 'sheet-sub', text: 'Weighted by each year’s official credits — not a plain average.' })
      ]),
      el('button', { type: 'button', className: 'btn-primary btn-sm', text: 'Save Cumulative PDF', onClick: function () { triggerPrint('cumulative'); } })
    ]));

    // Clear "Already know your yearly GPAs?" Yes / No toggle
    sheet.appendChild(el('div', { className: 'cum-toggle-wrap' }, [
      el('div', { className: 'cum-question', text: 'Already know your yearly GPAs?' }),
      el('div', { className: 'cum-toggle', role: 'group', 'aria-label': 'Cumulative input mode' }, [
        el('button', {
          type: 'button', className: 'cum-opt', 'aria-pressed': String(state.knowYearlyGpa),
          text: 'Yes — Enter Yearly GPAs',
          onClick: function () { state.knowYearlyGpa = true; saveState(); renderAll(); }
        }),
        el('button', {
          type: 'button', className: 'cum-opt', 'aria-pressed': String(!state.knowYearlyGpa),
          text: 'No — Use Course Grades',
          onClick: function () { state.knowYearlyGpa = false; saveState(); renderAll(); }
        })
      ])
    ]));

    var tbody = el('tbody');
    if (state.knowYearlyGpa) {
      ov.years.forEach(function (yr) {
        var st = yearStore(yr.id);
        var crInp = el('input', {
          type: 'text', inputmode: 'numeric', className: 'gpa-mini-input',
          value: yr.official ? String(yr.official.totalCredits) : (st.typedCr || String(yr.total)),
          disabled: !!yr.official,
          'aria-label': yr.label + ' credits',
          onInput: function (e) { st.typedCr = e.target.value; saveState(); renderHero(computeOverall()); }
        });
        var gpaInp = el('input', {
          type: 'text', inputmode: 'decimal', className: 'gpa-mini-input',
          placeholder: '0.00', value: st.typedGpa || '',
          'aria-label': yr.label + ' GPA',
          onInput: function (e) { st.typedGpa = e.target.value; saveState(); renderHero(computeOverall()); }
        });
        tbody.appendChild(el('tr', null, [
          el('td', { text: yr.label }),
          el('td', { className: 'num' }, crInp),
          el('td', { className: 'num' }, gpaInp)
        ]));
      });
      sheet.appendChild(el('table', { className: 'ledger-table' }, [
        el('thead', null, el('tr', null, [
          el('th', { text: 'Year' }),
          el('th', { className: 'num', text: 'Credits' }),
          el('th', { className: 'num', text: 'Year GPA (0–4)' })
        ])),
        tbody
      ]));
    } else {
      ov.years.forEach(function (yr) {
        tbody.appendChild(el('tr', null, [
          el('td', { text: yr.label }),
          el('td', { className: 'num', text: yr.credits + ' / ' + yr.total }),
          el('td', { className: 'num', text: yr.gpa != null ? yr.gpa.toFixed(2) : '—' }),
          el('td', { className: 'num' }, el('button', {
            type: 'button', className: 'year-jump', text: 'Edit →',
            onClick: function () { state.activeYear = yr.id; state.nav = 'year'; saveState(); renderAll(); }
          }))
        ]));
      });
      sheet.appendChild(el('table', { className: 'ledger-table' }, [
        el('thead', null, el('tr', null, [
          el('th', { text: 'Year' }),
          el('th', { className: 'num', text: 'Credits' }),
          el('th', { className: 'num', text: 'GPA' }),
          el('th', { className: 'num', text: 'Courses' })
        ])),
        tbody
      ]));
    }
    root.appendChild(sheet);

    // Backup & Reset tools
    root.appendChild(el('section', { className: 'sheet' }, el('div', { className: 'tools-bar' }, [
      el('div', { className: 'tools-group' }, [
        el('button', { type: 'button', className: 'btn-outline btn-sm', text: 'Export JSON', onClick: exportJson }),
        el('button', { type: 'button', className: 'btn-outline btn-sm', text: 'Import JSON', onClick: function () { $('import-file').click(); } })
      ]),
      el('button', { type: 'button', className: 'btn-danger-ghost btn-sm', text: 'Reset Plan', onClick: resetPlan })
    ])));
  }

  /* ---------- Target CGPA Solver View ---------- */
  function renderTargetView(root, ov) {
    var sheet = el('section', { className: 'sheet' });
    var rem = ov.remainingCredits > 0
      ? 'Average GPA needed across your remaining ' + ov.remainingCredits + ' credits.'
      : (ov.credits > 0 ? 'All credits for this programme are graded.' : 'Add grades for at least one year to solve targets.');

    sheet.appendChild(el('div', { className: 'sheet-head' }, [
      el('div', null, [
        el('h2', { className: 'sheet-title', text: 'Target CGPA Solver' }),
        el('p', { className: 'sheet-sub', text: rem })
      ])
    ]));

    var body = el('div', { className: 'solver-body' });
    var solved = C.solveTargetCGPA(ov.points, ov.credits, ov.remainingCredits, TARGET_PRESETS);
    var grid = el('div', { className: 'solver-grid' });
    solved.forEach(function (item) {
      var resText, subText, cls;
      if (item.status === 'locked') { resText = 'Locked in'; subText = 'Already secured'; cls = 'st-locked'; }
      else if (item.status === 'unreachable') { resText = 'Out of reach'; subText = item.needed ? 'Needs ' + item.needed.toFixed(2) : 'Below target'; cls = 'st-unreachable'; }
      else if (item.status === 'achievable') { resText = item.needed.toFixed(2) + ' needed'; subText = item.letter ? 'Avg ' + item.letter + ' remaining' : 'Achievable'; cls = ''; }
      else { resText = '—'; subText = 'Enter grades'; cls = ''; }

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

    var out = el('span', { className: 'custom-target-output' });
    function updateOut() {
      var t = C.parseNum(state.customTarget);
      if (isNaN(t) || t < 0 || t > 4) { out.textContent = 'Enter a value between 0.00 and 4.00'; return; }
      var r = C.solveTargetCGPA(ov.points, ov.credits, ov.remainingCredits, [t])[0];
      if (r.status === 'locked') out.textContent = 'Locked in — already meets ' + t.toFixed(2) + '.';
      else if (r.status === 'unreachable') out.textContent = 'Out of reach (would require ' + (r.needed ? r.needed.toFixed(2) : '> 4.00') + ').';
      else if (r.status === 'achievable') out.textContent = 'Need ' + r.needed.toFixed(2) + ' (' + r.letter + ') across remaining ' + ov.remainingCredits + ' credits.';
      else out.textContent = 'Add grades to calculate.';
    }
    updateOut();

    body.appendChild(el('div', { className: 'custom-target-row' }, [
      el('label', { for: 'custom-target-in', text: 'Custom Target:' }),
      el('input', {
        id: 'custom-target-in', type: 'text', inputmode: 'decimal', className: 'gpa-mini-input',
        value: state.customTarget, placeholder: '3.50',
        onInput: function (e) { state.customTarget = e.target.value; saveState(); updateOut(); }
      }),
      out
    ]));
    sheet.appendChild(body);
    root.appendChild(sheet);
  }

  /* ---------- Official Grade Scale View ---------- */
  function renderScaleView(root) {
    var sheet = el('section', { className: 'sheet' });
    sheet.appendChild(el('div', { className: 'sheet-head' }, [
      el('div', null, [
        el('h2', { className: 'sheet-title', text: 'NU Official Grading Scale' }),
        el('p', { className: 'sheet-sub', lang: 'bn', text: 'জাতীয় বিশ্ববিদ্যালয়ের গ্রেডিং ও শ্রেণি মানদণ্ড' })
      ])
    ]));

    var tbody = el('tbody');
    C.GRADES.forEach(function (g) {
      tbody.appendChild(el('tr', null, [
        el('td', { text: g.range }),
        el('td', { className: 'num', text: g.letter }),
        el('td', { className: 'num', text: g.point.toFixed(2) }),
        el('td', { lang: 'bn', text: g.rangeBn })
      ]));
    });
    sheet.appendChild(el('table', { className: 'ledger-table' }, [
      el('thead', null, el('tr', null, [
        el('th', { text: 'Marks' }),
        el('th', { className: 'num', text: 'Grade' }),
        el('th', { className: 'num', text: 'Point' }),
        el('th', { lang: 'bn', text: 'নম্বর সীমা' })
      ])),
      tbody
    ]));
    root.appendChild(sheet);

    var clsSheet = el('section', { className: 'sheet' });
    clsSheet.appendChild(el('div', { className: 'scale-body' }, [
      el('h3', { className: 'sheet-title', text: 'Honours Class Equivalence' }),
      el('div', { className: 'class-rule-grid' }, [
        el('div', { className: 'rule-item' }, [el('span', { className: 'rule-tag rule-first', text: 'First Class' }), el('span', { text: '3.00 – 4.00' })]),
        el('div', { className: 'rule-item' }, [el('span', { className: 'rule-tag rule-second', text: 'Second Class' }), el('span', { text: '2.25 – 2.99' })]),
        el('div', { className: 'rule-item' }, [el('span', { className: 'rule-tag', text: 'Third Class' }), el('span', { text: '2.00 – 2.24' })]),
        el('div', { className: 'rule-item' }, [el('span', { className: 'rule-tag rule-fail', text: 'Below Pass' }), el('span', { text: '< 2.00' })])
      ]),
      el('p', { className: 'sheet-sub', text: 'Course lists & credit totals verified against official nu.ac.bd syllabi. Runs 100% offline in your browser — your official NU marksheet is always final.' })
    ]));
    root.appendChild(clsSheet);
  }

  /* ---------- Actions: Paste Result, Demo, Clear, Export, Import, PDF ---------- */
  function openPasteModal() {
    $('paste-input').value = '';
    $('paste-status').textContent = 'Runs 100% locally in your browser — nothing is uploaded.';
    var m = $('paste-modal');
    if (typeof m.showModal === 'function') m.showModal(); else m.setAttribute('open', '');
  }

  function applyPastedResult() {
    var parsed = C.parseNuResultText($('paste-input').value);
    if (!parsed.matched) {
      $('paste-status').textContent = 'No course codes + grades found. Make sure each line has a 6-digit NU code and grade (e.g. 213601 A+).';
      return;
    }
    var off = officialYear(state.activeYear);
    var st = yearStore(state.activeYear);
    var applied = 0;
    if (off) {
      C.resolveCourses(off.items, st.sel).forEach(function (c) {
        if (!c.nonCredit && parsed.grades[c.code]) {
          st.g[c.code] = parsed.grades[c.code];
          applied++;
        }
      });
    }
    if (applied > 0) {
      saveState();
      var m = $('paste-modal');
      if (typeof m.close === 'function') m.close(); else m.removeAttribute('open');
      renderAll();
    } else {
      $('paste-status').textContent = 'Found ' + parsed.matched + ' grade(s), but none matched the active year’s course codes. Check your selected year or session.';
    }
  }

  function fillYearDemo(yMeta) {
    var sample = ['A+', 'A', 'A-', 'B+', 'A', 'A+', 'B+', 'A-', 'A'];
    var off = officialYear(yMeta.id);
    var st = yearStore(yMeta.id);
    if (off) {
      C.resolveCourses(off.items, st.sel).forEach(function (c, i) {
        if (c.nonCredit) return;
        var l = sample[i % sample.length];
        st.g[c.code] = l;
        var gObj = C.gradeByLetter(l);
        st.m[c.code] = String(Math.round(((gObj.min + 2) / 100) * (c.marks || 100)));
      });
    } else {
      st.custom.forEach(function (r, i) {
        r.letter = sample[i % sample.length];
        if (!r.credits) r.credits = '4';
      });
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

  function resetPlan() {
    delete state.plans[planKey()];
    saveState();
    renderAll();
  }

  function exportJson() {
    var payload = JSON.stringify({ app: 'nu-cgpa-calculator', version: 3, exportedAt: new Date().toISOString(), state: state }, null, 2);
    var url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
    var a = el('a', { href: url, download: 'nu-cgpa-backup.json' });
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function handleImport(e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    var reader = new FileReader();
    reader.onload = function () {
      var parsed = C.safeJsonParse(String(reader.result || ''));
      if (parsed && parsed.state && typeof parsed.state === 'object') {
        var next = defaultState();
        if (parsed.state.programme) next.programme = parsed.state.programme;
        if (parsed.state.dept) next.dept = parsed.state.dept;
        if (parsed.state.session) next.session = parsed.state.session;
        if (parsed.state.plans) next.plans = parsed.state.plans;
        state = next;
        saveState();
        renderAll();
      }
      e.target.value = '';
    };
    reader.readAsText(f);
  }

  function triggerPrint(scope) {
    var ov = computeOverall();
    var ps = $('print-sheet');
    clearNode(ps);

    var dInfo = deptInfo(state.dept);
    var deptName = dInfo ? dInfo.name : 'Custom Department';
    var syl = resolvedSyl();
    var isSingleYear = scope === 'year' && ov.years.length > 1;
    var activeYr = ov.years[0];
    for (var i = 0; i < ov.years.length; i++) if (ov.years[i].id === state.activeYear) activeYr = ov.years[i];

    var score = isSingleYear ? activeYr.gpa : ov.cgpa;
    var earnedCr = isSingleYear ? activeYr.credits : ov.credits;
    var totalCr = isSingleYear ? activeYr.total : ov.totalCredits;
    var cls = score != null ? C.nuClassFromCGPA(score) : null;

    ps.appendChild(el('div', { className: 'p-header' }, [
      el('div', null, [
        el('h1', { text: 'National University Bangladesh — Academic Transcript Summary' }),
        el('p', { text: deptName + ' · ' + state.programme.toUpperCase() + ' · Session ' + state.session + ' (' + syl.label + ')' })
      ]),
      el('p', { text: new Date().toLocaleDateString() })
    ]));

    ps.appendChild(el('div', { className: 'p-meta-grid' }, [
      el('div', null, [el('span', { text: isSingleYear ? activeYr.label + ' GPA' : 'Cumulative CGPA' }), el('strong', { text: score != null ? score.toFixed(2) + ' / 4.00' : '—' })]),
      el('div', null, [el('span', { text: 'Letter Grade' }), el('strong', { text: score != null ? C.letterFromGPA(score) : '—' })]),
      el('div', null, [el('span', { text: 'Class Standing' }), el('strong', { text: cls ? cls.label : '—' })]),
      el('div', null, [el('span', { text: 'Credits Counted' }), el('strong', { text: earnedCr + ' / ' + totalCr })])
    ]));

    var tbody = el('tbody');
    if (isSingleYear && activeYr.official) {
      var st = yearStore(activeYr.id);
      C.resolveCourses(activeYr.official.items, st.sel).forEach(function (c) {
        var l = st.g[c.code] || '—';
        var gObj = C.gradeByLetter(l);
        tbody.appendChild(el('tr', null, [
          el('td', { className: 'num', text: c.code || '' }),
          el('td', { text: c.name }),
          el('td', { className: 'num', text: c.nonCredit ? 'NC' : String(c.credits) }),
          el('td', { className: 'num', text: l }),
          el('td', { className: 'num', text: gObj ? gObj.point.toFixed(2) : '—' })
        ]));
      });
      ps.appendChild(el('table', { className: 'p-table' }, [
        el('thead', null, el('tr', null, [
          el('th', { className: 'num', text: 'Code' }),
          el('th', { text: 'Course Title' }),
          el('th', { className: 'num', text: 'Credits' }),
          el('th', { className: 'num', text: 'Grade' }),
          el('th', { className: 'num', text: 'Point' })
        ])),
        tbody
      ]));
    } else {
      ov.years.forEach(function (yr) {
        tbody.appendChild(el('tr', null, [
          el('td', { text: yr.label }),
          el('td', { className: 'num', text: yr.credits + ' / ' + yr.total }),
          el('td', { className: 'num', text: yr.gpa != null ? yr.gpa.toFixed(2) : '—' }),
          el('td', { className: 'num', text: yr.gpa != null ? C.letterFromGPA(yr.gpa) : '—' })
        ]));
      });
      ps.appendChild(el('table', { className: 'p-table' }, [
        el('thead', null, el('tr', null, [
          el('th', { text: 'Academic Year' }),
          el('th', { className: 'num', text: 'Credits' }),
          el('th', { className: 'num', text: 'GPA' }),
          el('th', { className: 'num', text: 'Letter' })
        ])),
        tbody
      ]));
    }

    ps.appendChild(el('p', {
      className: 'p-foot',
      text: 'Generated locally with NU CGPA Calculator (https://mamun-abdu.github.io/nu-cgpa-calculator/). Unofficial student summary — your official National University marksheet is always final.'
    }));
    window.print();
  }

  /* ---------- Render All ---------- */
  function renderAll() {
    populateSelectors();
    ensureValidYear();
    var ov = computeOverall();
    renderHero(ov);
    renderNavState();

    var root = $('view-root');
    clearNode(root);
    if (state.nav === 'year') renderYearView(root, ov);
    else if (state.nav === 'cumulative') renderCumulativeView(root, ov);
    else if (state.nav === 'target') renderTargetView(root, ov);
    else renderScaleView(root);
  }

  /* ---------- Event Wiring & PWA ---------- */
  document.querySelectorAll('#prog-pills .prog-pill').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.programme = btn.dataset.prog;
      if (state.programme === 'custom') state.dept = '__custom__';
      else if (state.dept === '__custom__') state.dept = 'statistics';
      saveState();
      renderAll();
    });
  });

  $('dept-select').addEventListener('change', function (e) {
    state.dept = e.target.value;
    if (state.dept === '__custom__' && state.programme !== 'custom') state.programme = 'custom';
    else if (state.dept !== '__custom__' && state.programme === 'custom') state.programme = 'honours';
    saveState();
    renderAll();
  });

  $('session-select').addEventListener('change', function (e) {
    state.session = e.target.value;
    saveState();
    renderAll();
  });

  document.querySelectorAll('[data-nav]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.nav = btn.dataset.nav;
      saveState();
      renderAll();
    });
  });

  $('theme-btn').addEventListener('click', function () {
    var dark = document.documentElement.dataset.theme === 'dark';
    if (dark) { delete document.documentElement.dataset.theme; try { localStorage.setItem(THEME_KEY, 'light'); } catch (e) {} }
    else { document.documentElement.dataset.theme = 'dark'; try { localStorage.setItem(THEME_KEY, 'dark'); } catch (e) {} }
  });

  $('pdf-quick-btn').addEventListener('click', function () {
    triggerPrint(state.nav === 'year' ? 'year' : 'cumulative');
  });

  $('paste-apply').addEventListener('click', applyPastedResult);
  $('paste-close').addEventListener('click', function () { $('paste-modal').close(); });
  $('paste-cancel').addEventListener('click', function () { $('paste-modal').close(); });
  $('import-file').addEventListener('change', handleImport);

  // PWA Install button + Service Worker registration
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferredPrompt = e;
  });

  $('install-btn').addEventListener('click', function () {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function () { deferredPrompt = null; });
    } else {
      var m = $('install-modal');
      if (typeof m.showModal === 'function') m.showModal(); else m.setAttribute('open', '');
    }
  });
  $('install-close').addEventListener('click', function () { $('install-modal').close(); });
  $('install-ok').addEventListener('click', function () { $('install-modal').close(); });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    });
  }

  renderAll();
})();
