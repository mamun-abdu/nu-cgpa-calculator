/* NU CGPA Calculator v3.1.0 — Bilingual Mobile-First PWA with Retake Simulator & Shareable Result Card */
(function () {
  'use strict';

  var S = window.NU_SYLLABUS;
  var C = window.NUCalc;
  var I18N = window.NUI18n;
  var CARD = window.NUCard;
  if (!S || !C || !I18N) return;

  var STORAGE_KEY = 'nu-cgpa-v3';
  var THEME_KEY = 'nu-cgpa-theme';
  var RING_CIRC = 2 * Math.PI * 26;
  var deferredPrompt = null;
  var simUpgrades = {}; // ephemeral retake simulation map { [courseKey]: newLetter }

  var FAC_SHORT = { BSc: 'B.Sc.', BA: 'B.A.', BSS: 'B.S.S.', BBA: 'B.B.A.' };
  var HONOURS_YEARS = [
    { id: 'y1', key: 'y1', defaultCr: 28 },
    { id: 'y2', key: 'y2', defaultCr: 28 },
    { id: 'y3', key: 'y3', defaultCr: 32 },
    { id: 'y4', key: 'y4', defaultCr: 40 }
  ];
  var SINGLE_YEARS = [{ id: 'final', key: 'finalYear', defaultCr: 36 }];
  var TARGET_PRESETS = [
    { target: 3.00, key: 'firstClass' },
    { target: 3.25, label: 'B+' },
    { target: 3.50, label: 'A-' },
    { target: 3.75, label: 'A' }
  ];

  var state = loadState();
  function tr(key, vars) { return I18N.t(state.lang, key, vars); }

  function defaultState() {
    return {
      lang: 'en',
      programme: 'honours',
      dept: 'statistics',
      session: '2023-24',
      nav: 'year',
      activeYear: 'y1',
      inputMode: 'grade',
      knowYearlyGpa: false,
      customTarget: '3.50',
      plans: {}
    };
  }

  function loadState() {
    var base = defaultState();
    try {
      var parsed = C.safeJsonParse(localStorage.getItem(STORAGE_KEY));
      if (parsed) {
        if (parsed.lang === 'bn' || parsed.lang === 'en') base.lang = parsed.lang;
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

  function saveState() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {} }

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
  function clearNode(n) { while (n.firstChild) n.removeChild(n.firstChild); }

  function resolvedSyl() { return C.resolveSyllabusForSession(state.programme, state.dept, state.session); }
  function currentYears() {
    var r = resolvedSyl();
    return (r.level === 'honours' || r.level === 'custom') ? HONOURS_YEARS : SINGLE_YEARS;
  }
  function deptInfo(id) {
    for (var i = 0; i < S.departments.length; i++) if (S.departments[i].id === id) return S.departments[i];
    return null;
  }
  function classLabel(cls) {
    if (!cls) return '';
    return state.lang === 'bn' ? cls.labelBn : cls.label;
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

  function planKey() { var r = resolvedSyl(); return state.dept + '|' + r.level + ':' + r.syl; }
  function yearStore(yId) {
    var pk = planKey();
    var p = state.plans[pk] || (state.plans[pk] = {});
    var st = p[yId] || (p[yId] = {});
    st.g = st.g || {}; st.m = st.m || {}; st.sel = st.sel || {};
    st.custom = Array.isArray(st.custom) ? st.custom : [];
    return st;
  }

  /* ---------- Calculations ---------- */
  function computeYearResult(yMeta) {
    var off = officialYear(yMeta.id);
    var st = yearStore(yMeta.id);
    var label = tr(yMeta.key);
    var defaultCr = off ? off.totalCredits : (C.parseNum(st.typedCr) > 0 ? C.parseNum(st.typedCr) : yMeta.defaultCr);

    if (state.knowYearlyGpa && st.typedGpa) {
      var yg = C.parseNum(st.typedGpa);
      if (!isNaN(yg) && yg >= 0 && yg <= 4 && defaultCr > 0) {
        return { id: yMeta.id, label: label, gpa: C.round2(yg), credits: defaultCr, points: yg * defaultCr, total: defaultCr, graded: 1, failed: 0, source: 'typed', official: off };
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
    r.id = yMeta.id; r.label = label;
    r.total = off ? off.totalCredits : (customSum > 0 ? customSum : defaultCr);
    r.official = off;
    r.source = r.graded > 0 ? 'courses' : null;

    if (!r.graded && st.typedGpa) {
      var tg = C.parseNum(st.typedGpa);
      if (!isNaN(tg) && tg >= 0 && tg <= 4 && r.total > 0) {
        r.gpa = C.round2(tg); r.credits = r.total; r.points = tg * r.total; r.source = 'typed';
      }
    }
    return r;
  }

  function computeOverall() {
    var ys = currentYears();
    var results = ys.map(computeYearResult);
    var cg = C.computeCGPA(results.map(function (r) { return { credits: r.credits, points: r.points, failed: r.failed }; }));
    var totalProgramCredits = results.reduce(function (s, r) { return s + (r.total || 0); }, 0);
    return {
      years: results, cgpa: cg.cgpa, credits: cg.credits, points: cg.points,
      failed: cg.failed, totalCredits: totalProgramCredits,
      remainingCredits: Math.max(0, totalProgramCredits - cg.credits)
    };
  }

  function collectAllGradedCourses() {
    var out = [];
    currentYears().forEach(function (ym) {
      var off = officialYear(ym.id);
      var st = yearStore(ym.id);
      var yLbl = tr(ym.key);
      if (off) {
        C.resolveCourses(off.items, st.sel).forEach(function (c) {
          if (!c.nonCredit && st.g[c.code]) {
            out.push({ id: ym.id + ':' + c.code, code: c.code, name: c.name, yearLabel: yLbl, credits: c.credits, letter: st.g[c.code] });
          }
        });
      } else {
        st.custom.forEach(function (r, idx) {
          var cr = C.parseNum(r.credits);
          if (cr > 0 && r.letter) {
            out.push({ id: ym.id + ':c' + idx, code: '', name: r.name || ('Course ' + (idx + 1)), yearLabel: yLbl, credits: cr, letter: r.letter });
          }
        });
      }
    });
    return out;
  }

  /* ---------- Chrome & Localization ---------- */
  function applyStaticI18n() {
    document.documentElement.lang = state.lang;
    $('brand-title').textContent = tr('appTitle');
    $('brand-sub').textContent = tr('appSub');
    $('lang-btn').textContent = state.lang === 'en' ? 'বাংলা' : 'EN';
    $('install-label').textContent = tr('install');
    $('card-quick-label').textContent = tr('resultCard');
    $('pdf-quick-label').textContent = tr('savePdf');
    $('dept-field-label').textContent = tr('deptLabel');
    $('session-field-label').textContent = tr('sessionLabel');
    $('dept-modal-title').textContent = tr('searchDeptTitle');
    $('dept-search').placeholder = tr('searchDeptPh');
    $('paste-modal-title').textContent = tr('pasteTitle');
    $('paste-apply').textContent = tr('pasteApply');
    $('paste-cancel').textContent = tr('cancel');
    $('install-modal-title').textContent = tr('installTitle');
    $('install-modal-sub').textContent = tr('installSub');
    $('install-ok').textContent = tr('gotIt');

    var progKeys = { honours: 'progHonours', masters: 'progMasters', prelim: 'progPrelim', custom: 'progCustom' };
    document.querySelectorAll('#prog-pills .prog-pill').forEach(function (btn) {
      btn.textContent = tr(progKeys[btn.dataset.prog]);
      btn.setAttribute('aria-pressed', String(btn.dataset.prog === state.programme));
    });
    document.querySelectorAll('[data-i18n]').forEach(function (node) {
      node.textContent = tr(node.getAttribute('data-i18n'));
    });
  }

  function populateSelectors() {
    var dInfo = deptInfo(state.dept);
    $('dept-picker-text').textContent = (state.programme === 'custom' || !dInfo) ? tr('customDept') : dInfo.name;
    var facEl = $('dept-picker-fac');
    if (dInfo && state.programme !== 'custom') {
      facEl.textContent = FAC_SHORT[dInfo.faculty] || dInfo.faculty;
      facEl.hidden = false;
    } else {
      facEl.hidden = true;
    }

    var sSel = $('session-select');
    clearNode(sSel);
    C.NU_SESSIONS.forEach(function (ses) {
      var tag = parseInt(ses.slice(0, 4), 10) >= 2024 ? (state.lang === 'bn' ? ' (নতুন সিলেবাস)' : ' (New Syllabus)') : '';
      sSel.appendChild(el('option', { value: ses, text: (state.lang === 'bn' ? 'সেশন ' : 'Session ') + ses + tag }));
    });
    sSel.value = state.session;
    $('session-field').style.opacity = state.programme === 'honours' ? '1' : '0.6';
    sSel.disabled = state.programme !== 'honours';
    $('syl-pill').textContent = resolvedSyl().badge;
  }

  function renderDeptList(query) {
    var list = $('dept-list');
    clearNode(list);
    var q = String(query || '').trim().toLowerCase();
    var matches = S.departments.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).filter(function (d) {
      if (!q) return true;
      return d.name.toLowerCase().indexOf(q) >= 0 || d.faculty.toLowerCase().indexOf(q) >= 0 || (FAC_SHORT[d.faculty] || '').toLowerCase().indexOf(q) >= 0;
    });

    matches.forEach(function (d) {
      list.appendChild(el('button', {
        type: 'button', className: 'dept-item', role: 'option',
        'aria-selected': String(state.dept === d.id && state.programme !== 'custom'),
        onClick: function () {
          state.dept = d.id;
          if (state.programme === 'custom') state.programme = 'honours';
          simUpgrades = {};
          saveState();
          $('dept-modal').close();
          renderAll();
        }
      }, [el('span', { text: d.name }), el('span', { className: 'fac-tag', text: FAC_SHORT[d.faculty] || d.faculty })]));
    });

    if (!q || 'custom manual degree pass'.indexOf(q) >= 0) {
      list.appendChild(el('button', {
        type: 'button', className: 'dept-item', role: 'option',
        'aria-selected': String(state.dept === '__custom__' || state.programme === 'custom'),
        onClick: function () {
          state.dept = '__custom__';
          state.programme = 'custom';
          simUpgrades = {};
          saveState();
          $('dept-modal').close();
          renderAll();
        }
      }, [el('span', { text: tr('customDept') }), el('span', { className: 'fac-tag', text: 'Any' })]));
    }

    if (!list.childNodes.length) {
      list.appendChild(el('div', { className: 'empty-pad', text: tr('noDeptFound') }));
    }
  }

  function ensureValidYear() {
    var ys = currentYears().map(function (y) { return y.id; });
    if (ys.indexOf(state.activeYear) < 0) state.activeYear = ys[0];
  }

  function renderHero(ov) {
    var activeYr = null;
    for (var i = 0; i < ov.years.length; i++) if (ov.years[i].id === state.activeYear) activeYr = ov.years[i];

    var showYearFocus = state.nav === 'year' && activeYr && ov.years.length > 1;
    var score = showYearFocus ? activeYr.gpa : ov.cgpa;
    var earnedCr = showYearFocus ? activeYr.credits : ov.credits;
    var totalCr = showYearFocus ? activeYr.total : ov.totalCredits;
    var dInfo = deptInfo(state.dept);
    var deptName = dInfo ? dInfo.name : tr('customDept');

    $('hero-kicker').textContent = showYearFocus
      ? activeYr.label + ' GPA · ' + deptName + ' (' + state.session + ')'
      : tr('cumTitle') + ' · ' + deptName + ' (' + resolvedSyl().badge + ')';

    var pct = totalCr > 0 ? Math.min(100, Math.round((earnedCr / totalCr) * 100)) : 0;
    $('ring-fill').setAttribute('stroke-dashoffset', (RING_CIRC * (1 - pct / 100)).toFixed(2));
    $('ring-pct').textContent = pct + '%';

    var valEl = $('sum-cgpa'), letEl = $('sum-letter'), clsEl = $('sum-class');
    if (score != null) {
      valEl.textContent = score.toFixed(2);
      letEl.textContent = C.letterFromGPA(score);
      letEl.hidden = false;
      var cls = C.nuClassFromCGPA(score);
      if (cls) {
        clsEl.textContent = classLabel(cls);
        clsEl.className = 'hero-pill pill-class cls-' + cls.id;
        clsEl.hidden = false;
      }
    } else {
      valEl.textContent = '0.00';
      letEl.hidden = true;
      clsEl.hidden = true;
    }

    var extra = showYearFocus && ov.cgpa != null ? ' · ' + tr('overallCgpaShort', { cgpa: ov.cgpa.toFixed(2) }) : '';
    $('sum-meta').textContent = tr('creditsCounted', { earned: earnedCr, total: totalCr }) + extra;
  }

  function renderNavState() {
    document.querySelectorAll('[data-nav]').forEach(function (btn) {
      if (btn.dataset.nav === state.nav) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });
  }

  /* ---------- Views ---------- */
  function renderYearView(root, ov) {
    if (ov.years.length > 1) {
      var strip = el('div', { className: 'year-strip', role: 'group', 'aria-label': 'Academic year' });
      ov.years.forEach(function (yr) {
        var children = [yr.label];
        if (yr.gpa != null) children.push(el('span', { className: 'chip-gpa', text: yr.gpa.toFixed(2) }));
        strip.appendChild(el('button', {
          type: 'button', className: 'year-chip', 'aria-pressed': String(state.activeYear === yr.id),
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
    var subParts = [dInfo ? dInfo.name : tr('customDept')];
    if (off) {
      subParts.push(off.totalCredits + ' cr');
      if (off.totalMarks) subParts.push(off.totalMarks + ' marks');
    } else {
      subParts.push(syl.syl === '2024' ? '2024–25+ manual entry' : 'Manual entry');
    }
    var subEl = el('p', { className: 'sheet-sub' }, [subParts.join(' · ')]);
    if (off && off.source) {
      subEl.appendChild(document.createTextNode(' · '));
      subEl.appendChild(el('a', { href: off.source, target: '_blank', rel: 'noopener noreferrer', text: tr('officialPdf') }));
    }

    var seg = el('div', { className: 'seg', role: 'group', 'aria-label': 'Input mode' }, [
      el('button', { type: 'button', className: 'seg-btn', 'aria-pressed': String(state.inputMode === 'grade'), text: tr('gradeMode'), onClick: function () { state.inputMode = 'grade'; saveState(); renderAll(); } }),
      el('button', { type: 'button', className: 'seg-btn', 'aria-pressed': String(state.inputMode === 'marks'), text: tr('marksMode'), onClick: function () { state.inputMode = 'marks'; saveState(); renderAll(); } })
    ]);

    var actions = [seg];
    if (off) actions.push(el('button', { type: 'button', className: 'btn-outline btn-sm', text: tr('pasteResult'), onClick: openPasteModal }));
    actions.push(el('button', { type: 'button', className: 'btn-ghost btn-sm', text: tr('sample'), onClick: function () { fillYearDemo(yMeta); } }));
    actions.push(el('button', { type: 'button', className: 'btn-danger-ghost btn-sm', text: tr('clear'), onClick: function () { clearYear(yMeta.id); } }));

    sheet.appendChild(el('div', { className: 'sheet-head' }, [
      el('div', null, [el('h2', { className: 'sheet-title', text: tr('coursesTitle', { year: tr(yMeta.key) }) }), subEl]),
      el('div', { className: 'sheet-actions' }, actions)
    ]));

    if (off && off.note) {
      sheet.appendChild(el('div', { className: 'notice' }, el('span', { text: off.note })));
    } else if (!off && state.programme === 'honours' && syl.syl === '2024') {
      sheet.appendChild(el('div', { className: 'notice' }, [
        el('span', { text: 'NU has not published this year’s 2024–25+ syllabus yet. Add courses below or switch to 2023–24.' }),
        el('button', { type: 'button', className: 'notice-link', text: '2023–24', onClick: function () { state.session = '2023-24'; saveState(); renderAll(); } })
      ]));
    }

    if (off) renderOfficialItems(sheet, off.items, st, 'g');
    else renderCustomCourses(sheet, st);

    root.appendChild(sheet);
  }

  function renderOfficialItems(container, items, st, prefix) {
    var list = el('ul', { className: 'course-list' });
    var gi = 0;
    function flush() { if (list.childNodes.length) { container.appendChild(list); list = el('ul', { className: 'course-list' }); } }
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
      var full = c.marks || 100, curM = st.m[c.code] || '', curL = st.g[c.code] || '';
      var badge = el('span', { className: 'marks-grade' + (curL === 'F' ? ' is-fail' : ''), text: curL || '—' });
      var inp = el('input', {
        type: 'text', inputmode: 'decimal', className: 'marks-input', placeholder: '/' + full, value: curM,
        'aria-label': 'Marks for ' + c.name,
        onInput: function (e) {
          var v = e.target.value; st.m[c.code] = v;
          if (!v.trim()) { delete st.g[c.code]; badge.textContent = '—'; badge.className = 'marks-grade'; }
          else {
            var gr = C.gradeFromMarks(v, full);
            if (gr) { st.g[c.code] = gr.letter; badge.textContent = gr.letter; badge.className = 'marks-grade' + (gr.letter === 'F' ? ' is-fail' : ''); }
            else { delete st.g[c.code]; badge.textContent = '!'; badge.className = 'marks-grade is-fail'; }
          }
          saveState(); renderHero(computeOverall());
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
          saveState(); renderHero(computeOverall());
        }
      }, [el('option', { value: '', text: tr('gradeMode') })].concat(C.GRADES.map(function (g) {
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
    if (!st.custom.length) for (var i = 0; i < 4; i++) st.custom.push({ name: '', credits: '4', letter: '', marks: '' });
    var wrap = el('div');
    st.custom.forEach(function (row, idx) {
      var nameIn = el('input', { type: 'text', className: 'input', placeholder: 'Course ' + (idx + 1), value: row.name || '', 'aria-label': 'Course title', onInput: function (e) { row.name = e.target.value; saveState(); } });
      var crIn = el('input', { type: 'text', inputmode: 'decimal', className: 'input', placeholder: '4', value: row.credits || '', 'aria-label': 'Credits', onInput: function (e) { row.credits = e.target.value; saveState(); renderHero(computeOverall()); } });
      var gCtrl;
      if (state.inputMode === 'marks') {
        gCtrl = el('input', { type: 'text', inputmode: 'decimal', className: 'input', placeholder: '/100', value: row.marks || '', 'aria-label': 'Marks', onInput: function (e) { row.marks = e.target.value; var gr = C.gradeFromMarks(row.marks, 100); row.letter = gr ? gr.letter : ''; saveState(); renderHero(computeOverall()); } });
      } else {
        gCtrl = el('select', { className: 'select', 'aria-label': 'Grade', onChange: function (e) { row.letter = e.target.value; saveState(); renderHero(computeOverall()); } }, [el('option', { value: '', text: tr('gradeMode') })].concat(C.GRADES.map(function (g) { return el('option', { value: g.letter, text: g.letter }); })));
        gCtrl.value = row.letter || '';
      }
      var rmBtn = el('button', { type: 'button', className: 'btn-ghost btn-sm', 'aria-label': 'Remove', text: '×', onClick: function () { st.custom.splice(idx, 1); saveState(); renderAll(); } });
      wrap.appendChild(el('div', { className: 'custom-row' }, [nameIn, crIn, gCtrl, rmBtn]));
    });
    sheet.appendChild(wrap);
    sheet.appendChild(el('div', { className: 'custom-add-bar' }, [
      el('button', { type: 'button', className: 'btn-outline btn-sm', text: '+ Add Course', onClick: function () { st.custom.push({ name: '', credits: '4', letter: '', marks: '' }); saveState(); renderAll(); } }),
      el('span', { className: 'sheet-sub', text: 'Default 4 cr · Marks /100' })
    ]));
  }

  /* ---------- Cumulative View ---------- */
  function renderCumulativeView(root, ov) {
    var sheet = el('section', { className: 'sheet' });
    sheet.appendChild(el('div', { className: 'sheet-head' }, [
      el('div', null, [el('h2', { className: 'sheet-title', text: tr('cumTitle') }), el('p', { className: 'sheet-sub', text: tr('cumSub') })]),
      el('div', { className: 'sheet-actions' }, [
        el('button', { type: 'button', className: 'btn-outline btn-sm', text: tr('resultCard') + ' (PNG)', onClick: function () { triggerResultCard('cumulative'); } }),
        el('button', { type: 'button', className: 'btn-primary btn-sm', text: tr('saveCumPdf'), onClick: function () { triggerPrint('cumulative'); } })
      ])
    ]));

    sheet.appendChild(el('div', { className: 'cum-toggle-wrap' }, [
      el('div', { className: 'cum-question', text: tr('cumQuestion') }),
      el('div', { className: 'cum-toggle', role: 'group' }, [
        el('button', { type: 'button', className: 'cum-opt', 'aria-pressed': String(state.knowYearlyGpa), text: tr('cumYes'), onClick: function () { state.knowYearlyGpa = true; saveState(); renderAll(); } }),
        el('button', { type: 'button', className: 'cum-opt', 'aria-pressed': String(!state.knowYearlyGpa), text: tr('cumNo'), onClick: function () { state.knowYearlyGpa = false; saveState(); renderAll(); } })
      ])
    ]));

    var tbody = el('tbody');
    if (state.knowYearlyGpa) {
      ov.years.forEach(function (yr) {
        var st = yearStore(yr.id);
        tbody.appendChild(el('tr', null, [
          el('td', { text: yr.label }),
          el('td', { className: 'num' }, el('input', { type: 'text', inputmode: 'numeric', className: 'gpa-mini-input', value: yr.official ? String(yr.official.totalCredits) : (st.typedCr || String(yr.total)), disabled: !!yr.official, 'aria-label': yr.label + ' credits', onInput: function (e) { st.typedCr = e.target.value; saveState(); renderHero(computeOverall()); } })),
          el('td', { className: 'num' }, el('input', { type: 'text', inputmode: 'decimal', className: 'gpa-mini-input', placeholder: '0.00', value: st.typedGpa || '', 'aria-label': yr.label + ' GPA', onInput: function (e) { st.typedGpa = e.target.value; saveState(); renderHero(computeOverall()); } }))
        ]));
      });
      sheet.appendChild(el('table', { className: 'ledger-table' }, [
        el('thead', null, el('tr', null, [el('th', { text: 'Year' }), el('th', { className: 'num', text: 'Credits' }), el('th', { className: 'num', text: 'GPA (0–4)' })])),
        tbody
      ]));
    } else {
      ov.years.forEach(function (yr) {
        tbody.appendChild(el('tr', null, [
          el('td', { text: yr.label }),
          el('td', { className: 'num', text: yr.credits + ' / ' + yr.total }),
          el('td', { className: 'num', text: yr.gpa != null ? yr.gpa.toFixed(2) : '—' }),
          el('td', { className: 'num' }, el('button', { type: 'button', className: 'year-jump', text: tr('editBtn'), onClick: function () { state.activeYear = yr.id; state.nav = 'year'; saveState(); renderAll(); } }))
        ]));
      });
      sheet.appendChild(el('table', { className: 'ledger-table' }, [
        el('thead', null, el('tr', null, [el('th', { text: 'Year' }), el('th', { className: 'num', text: 'Credits' }), el('th', { className: 'num', text: 'GPA' }), el('th', { className: 'num', text: '' })])),
        tbody
      ]));
    }
    root.appendChild(sheet);

    root.appendChild(el('section', { className: 'sheet' }, el('div', { className: 'tools-bar' }, [
      el('div', { className: 'tools-group' }, [
        el('button', { type: 'button', className: 'btn-outline btn-sm', text: tr('exportJson'), onClick: exportJson }),
        el('button', { type: 'button', className: 'btn-outline btn-sm', text: tr('importJson'), onClick: function () { $('import-file').click(); } })
      ]),
      el('button', { type: 'button', className: 'btn-danger-ghost btn-sm', text: tr('resetPlan'), onClick: resetPlan })
    ])));
  }

  /* ---------- Target Solver + Retake / Improvement Simulator ---------- */
  function renderTargetView(root, ov) {
    // 1. Target CGPA Solver
    var sheet = el('section', { className: 'sheet' });
    var rem = ov.remainingCredits > 0 ? tr('targetRem', { rem: ov.remainingCredits })
            : (ov.credits > 0 ? tr('targetAllDone') : tr('targetEmpty'));
    sheet.appendChild(el('div', { className: 'sheet-head' }, [
      el('div', null, [el('h2', { className: 'sheet-title', text: tr('targetTitle') }), el('p', { className: 'sheet-sub', text: rem })])
    ]));

    var body = el('div', { className: 'solver-body' });
    var presets = TARGET_PRESETS.map(function (p) { return { target: p.target, label: p.key ? tr(p.key) : p.label }; });
    var solved = C.solveTargetCGPA(ov.points, ov.credits, ov.remainingCredits, presets);
    var grid = el('div', { className: 'solver-grid' });
    solved.forEach(function (item) {
      var resText, subText, cls;
      if (item.status === 'locked') { resText = tr('lockedIn'); subText = tr('alreadySecured'); cls = 'st-locked'; }
      else if (item.status === 'unreachable') { resText = tr('outOfReach'); subText = item.needed ? tr('neededWord', { gpa: item.needed.toFixed(2) }) : '—'; cls = 'st-unreachable'; }
      else if (item.status === 'achievable') { resText = tr('neededWord', { gpa: item.needed.toFixed(2) }); subText = item.letter ? tr('avgRemaining', { letter: item.letter }) : ''; cls = ''; }
      else { resText = '—'; subText = ''; cls = ''; }

      grid.appendChild(el('div', { className: 'target-tile' }, [
        el('div', { className: 'target-tile-top' }, [el('span', { className: 'target-goal', text: item.target.toFixed(2) }), el('span', { className: 'target-name', text: item.label })]),
        el('div', { className: 'target-result ' + cls, text: resText }),
        el('div', { className: 'target-sub', text: subText })
      ]));
    });
    body.appendChild(grid);

    var out = el('span', { className: 'custom-target-output' });
    function updateOut() {
      var t = C.parseNum(state.customTarget);
      if (isNaN(t) || t < 0 || t > 4) { out.textContent = '0.00 – 4.00'; return; }
      var r = C.solveTargetCGPA(ov.points, ov.credits, ov.remainingCredits, [t])[0];
      if (r.status === 'locked') out.textContent = tr('lockedIn') + ' (' + t.toFixed(2) + ')';
      else if (r.status === 'unreachable') out.textContent = tr('outOfReach') + (r.needed ? ' (' + r.needed.toFixed(2) + ')' : '');
      else if (r.status === 'achievable') out.textContent = tr('neededWord', { gpa: r.needed.toFixed(2) }) + ' (' + r.letter + ')';
      else out.textContent = tr('targetEmpty');
    }
    updateOut();

    body.appendChild(el('div', { className: 'custom-target-row' }, [
      el('label', { for: 'custom-target-in', text: tr('customTargetLabel') }),
      el('input', { id: 'custom-target-in', type: 'text', inputmode: 'decimal', className: 'gpa-mini-input', value: state.customTarget, placeholder: '3.50', onInput: function (e) { state.customTarget = e.target.value; saveState(); updateOut(); } }),
      out
    ]));
    sheet.appendChild(body);
    root.appendChild(sheet);

    // 2. Retake / Improvement Simulator
    var allEntries = collectAllGradedCourses();
    var sim = C.simulateImprovements(allEntries, simUpgrades);
    var simSheet = el('section', { className: 'sheet' });
    var hasUpgrades = Object.keys(simUpgrades).length > 0;
    simSheet.appendChild(el('div', { className: 'sheet-head' }, [
      el('div', null, [el('h2', { className: 'sheet-title', text: tr('retakeTitle') }), el('p', { className: 'sheet-sub', text: tr('retakeSub') })]),
      hasUpgrades ? el('button', { type: 'button', className: 'btn-ghost btn-sm', text: tr('retakeReset'), onClick: function () { simUpgrades = {}; renderAll(); } }) : null
    ]));

    if (!sim.candidates.length) {
      simSheet.appendChild(el('div', { className: 'empty-pad', text: tr('retakeEmpty') }));
    } else {
      var deltaStr = (sim.delta >= 0 ? '+' : '') + sim.delta.toFixed(2);
      var kpis = [
        el('div', null, [el('span', { className: 'field-label', text: tr('currentCgpa') }), el('div', { className: 'sim-val', text: sim.before.cgpa != null ? sim.before.cgpa.toFixed(2) : '—' })]),
        el('span', { className: 'sim-arrow', text: '→' }),
        el('div', null, [el('span', { className: 'field-label', text: tr('simulatedCgpa') }), el('div', { className: 'sim-val', text: sim.after.cgpa != null ? sim.after.cgpa.toFixed(2) : '—' })]),
        el('span', { className: 'sim-delta', text: deltaStr })
      ];
      if (sim.crossedClass && sim.after.classInfo) {
        kpis.push(el('span', { className: 'sim-upgrade', text: tr('classUpgrade') + ' ' + classLabel(sim.after.classInfo) }));
      }
      simSheet.appendChild(el('div', { className: 'sim-banner' }, el('div', { className: 'sim-kpis' }, kpis)));

      var upOptions = ['B', 'B+', 'A-', 'A', 'A+'];
      sim.candidates.forEach(function (cand) {
        var curSim = simUpgrades[cand.id] || '';
        var sel = el('select', {
          className: 'sim-select' + (curSim ? ' is-up' : ''),
          'aria-label': 'Simulated grade for ' + cand.name,
          onChange: function (e) {
            if (e.target.value) simUpgrades[cand.id] = e.target.value;
            else delete simUpgrades[cand.id];
            renderAll();
          }
        }, [el('option', { value: '', text: cand.letter + ' (keep)' })].concat(upOptions.map(function (l) {
          return el('option', { value: l, text: '→ ' + l });
        })));
        sel.value = curSim;

        simSheet.appendChild(el('div', { className: 'sim-row' }, [
          el('div', { className: 'course-info' }, [
            el('div', { className: 'course-name', text: cand.name }),
            el('div', { className: 'course-meta', text: (cand.code ? cand.code + ' · ' : '') + cand.yearLabel + ' · ' + cand.credits + ' cr' })
          ]),
          el('div', { className: 'sim-controls' }, [
            el('span', { className: 'sim-badge-old', text: cand.letter }),
            sel
          ])
        ]));
      });
    }
    root.appendChild(simSheet);
  }

  /* ---------- Official Grade Scale View ---------- */
  function renderScaleView(root) {
    var sheet = el('section', { className: 'sheet' });
    sheet.appendChild(el('div', { className: 'sheet-head' }, [
      el('div', null, [el('h2', { className: 'sheet-title', text: tr('scaleTitle') }), el('p', { className: 'sheet-sub', text: tr('scaleSub') })])
    ]));

    var tbody = el('tbody');
    C.GRADES.forEach(function (g) {
      tbody.appendChild(el('tr', null, [
        el('td', { text: state.lang === 'bn' ? g.rangeBn : g.range }),
        el('td', { className: 'num', text: g.letter }),
        el('td', { className: 'num', text: g.point.toFixed(2) })
      ]));
    });
    sheet.appendChild(el('table', { className: 'ledger-table' }, [
      el('thead', null, el('tr', null, [el('th', { text: state.lang === 'bn' ? 'নম্বর সীমা' : 'Marks' }), el('th', { className: 'num', text: tr('gradeMode') }), el('th', { className: 'num', text: 'Point' })])),
      tbody
    ]));
    root.appendChild(sheet);

    var clsSheet = el('section', { className: 'sheet' });
    clsSheet.appendChild(el('div', { className: 'scale-body' }, [
      el('h3', { className: 'sheet-title', text: tr('classEqTitle') }),
      el('div', { className: 'class-rule-grid' }, [
        el('div', { className: 'rule-item' }, [el('span', { className: 'rule-tag rule-first', text: tr('firstClass') }), el('span', { text: '3.00 – 4.00' })]),
        el('div', { className: 'rule-item' }, [el('span', { className: 'rule-tag rule-second', text: tr('secondClass') }), el('span', { text: '2.25 – 2.99' })]),
        el('div', { className: 'rule-item' }, [el('span', { className: 'rule-tag', text: tr('thirdClass') }), el('span', { text: '2.00 – 2.24' })]),
        el('div', { className: 'rule-item' }, [el('span', { className: 'rule-tag rule-fail', text: tr('belowPass') }), el('span', { text: '< 2.00' })])
      ])
    ]));
    root.appendChild(clsSheet);
  }

  /* ---------- Actions: Result Card PNG, Paste, Demo, Clear, Print ---------- */
  function buildResultCardData(scope) {
    var ov = computeOverall();
    var dInfo = deptInfo(state.dept);
    var syl = resolvedSyl();
    var isSingle = scope === 'year' && ov.years.length > 1;
    var activeYr = ov.years[0];
    for (var i = 0; i < ov.years.length; i++) if (ov.years[i].id === state.activeYear) activeYr = ov.years[i];
    var score = isSingle ? activeYr.gpa : ov.cgpa;
    var cls = score != null ? C.nuClassFromCGPA(score) : null;
    return {
      deptName: dInfo ? dInfo.name : tr('customDept'),
      subtitle: tr('prog' + state.programme.charAt(0).toUpperCase() + state.programme.slice(1)) + ' · Session ' + state.session + ' · ' + syl.badge,
      scoreLabel: isSingle ? (activeYr.label + ' GPA') : tr('cumTitle'),
      score: score,
      letter: score != null ? C.letterFromGPA(score) : null,
      classLabel: cls ? classLabel(cls) : null,
      earnedCredits: isSingle ? activeYr.credits : ov.credits,
      totalCredits: isSingle ? activeYr.total : ov.totalCredits,
      rows: ov.years.map(function (y) {
        return { label: y.label, creditsText: y.credits + ' / ' + y.total + ' cr', gpaText: y.gpa != null ? y.gpa.toFixed(2) : '—' };
      })
    };
  }

  function triggerResultCard(scope) {
    if (!CARD) return null;
    return CARD.downloadResultCard(buildResultCardData(scope));
  }

  // Expose helper for clean automated QA export verification
  window.__exportCardDataUrl = function (scope) {
    return CARD ? CARD.renderCardDataUrl(buildResultCardData(scope || 'cumulative')) : null;
  };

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
        if (!c.nonCredit && parsed.grades[c.code]) { st.g[c.code] = parsed.grades[c.code]; applied++; }
      });
    }
    if (applied > 0) { saveState(); $('paste-modal').close(); renderAll(); }
    else $('paste-status').textContent = 'Found ' + parsed.matched + ' grade(s), but none matched this year’s course codes.';
  }

  function fillYearDemo(yMeta) {
    var sample = ['A+', 'A', 'B-', 'C+', 'A', 'D', 'B+', 'A-', 'A'];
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
      st.custom.forEach(function (r, i) { r.letter = sample[i % sample.length]; if (!r.credits) r.credits = '4'; });
    }
    saveState(); renderAll();
  }

  function clearYear(yId) { var pk = planKey(); if (state.plans[pk]) delete state.plans[pk][yId]; simUpgrades = {}; saveState(); renderAll(); }
  function resetPlan() { delete state.plans[planKey()]; simUpgrades = {}; saveState(); renderAll(); }

  function exportJson() {
    var payload = JSON.stringify({ app: 'nu-cgpa-calculator', version: 3.1, exportedAt: new Date().toISOString(), state: state }, null, 2);
    var url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
    var a = el('a', { href: url, download: 'nu-cgpa-backup.json' });
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function handleImport(e) {
    var f = e.target.files && e.target.files[0]; if (!f) return;
    var reader = new FileReader();
    reader.onload = function () {
      var parsed = C.safeJsonParse(String(reader.result || ''));
      if (parsed && parsed.state && typeof parsed.state === 'object') {
        var next = defaultState();
        if (parsed.state.lang) next.lang = parsed.state.lang;
        if (parsed.state.programme) next.programme = parsed.state.programme;
        if (parsed.state.dept) next.dept = parsed.state.dept;
        if (parsed.state.session) next.session = parsed.state.session;
        if (parsed.state.plans) next.plans = parsed.state.plans;
        state = next; saveState(); renderAll();
      }
      e.target.value = '';
    };
    reader.readAsText(f);
  }

  function triggerPrint(scope) {
    var ov = computeOverall();
    var ps = $('print-sheet'); clearNode(ps);
    var dInfo = deptInfo(state.dept);
    var deptName = dInfo ? dInfo.name : tr('customDept');
    var syl = resolvedSyl();
    var isSingle = scope === 'year' && ov.years.length > 1;
    var activeYr = ov.years[0];
    for (var i = 0; i < ov.years.length; i++) if (ov.years[i].id === state.activeYear) activeYr = ov.years[i];
    var score = isSingle ? activeYr.gpa : ov.cgpa;
    var cls = score != null ? C.nuClassFromCGPA(score) : null;

    ps.appendChild(el('div', { className: 'p-header' }, [
      el('div', null, [el('h1', { text: tr('printTitle') }), el('p', { text: deptName + ' · ' + state.programme.toUpperCase() + ' · Session ' + state.session + ' (' + syl.label + ')' })]),
      el('p', { text: new Date().toLocaleDateString() })
    ]));
    ps.appendChild(el('div', { className: 'p-meta-grid' }, [
      el('div', null, [el('span', { text: isSingle ? activeYr.label + ' GPA' : tr('cumTitle') }), el('strong', { text: score != null ? score.toFixed(2) + ' / 4.00' : '—' })]),
      el('div', null, [el('span', { text: tr('gradeMode') }), el('strong', { text: score != null ? C.letterFromGPA(score) : '—' })]),
      el('div', null, [el('span', { text: 'Class' }), el('strong', { text: cls ? classLabel(cls) : '—' })]),
      el('div', null, [el('span', { text: 'Credits' }), el('strong', { text: (isSingle ? activeYr.credits : ov.credits) + ' / ' + (isSingle ? activeYr.total : ov.totalCredits) })])
    ]));

    var tbody = el('tbody');
    if (isSingle && activeYr.official) {
      var st = yearStore(activeYr.id);
      C.resolveCourses(activeYr.official.items, st.sel).forEach(function (c) {
        var l = st.g[c.code] || '—', gObj = C.gradeByLetter(l);
        tbody.appendChild(el('tr', null, [
          el('td', { className: 'num', text: c.code || '' }), el('td', { text: c.name }),
          el('td', { className: 'num', text: c.nonCredit ? 'NC' : String(c.credits) }),
          el('td', { className: 'num', text: l }), el('td', { className: 'num', text: gObj ? gObj.point.toFixed(2) : '—' })
        ]));
      });
      ps.appendChild(el('table', { className: 'p-table' }, [
        el('thead', null, el('tr', null, [el('th', { className: 'num', text: 'Code' }), el('th', { text: 'Course' }), el('th', { className: 'num', text: 'Cr' }), el('th', { className: 'num', text: 'Grade' }), el('th', { className: 'num', text: 'Point' })])),
        tbody
      ]));
    } else {
      ov.years.forEach(function (yr) {
        tbody.appendChild(el('tr', null, [el('td', { text: yr.label }), el('td', { className: 'num', text: yr.credits + ' / ' + yr.total }), el('td', { className: 'num', text: yr.gpa != null ? yr.gpa.toFixed(2) : '—' }), el('td', { className: 'num', text: yr.gpa != null ? C.letterFromGPA(yr.gpa) : '—' })]));
      });
      ps.appendChild(el('table', { className: 'p-table' }, [
        el('thead', null, el('tr', null, [el('th', { text: 'Year' }), el('th', { className: 'num', text: 'Credits' }), el('th', { className: 'num', text: 'GPA' }), el('th', { className: 'num', text: 'Letter' })])),
        tbody
      ]));
    }
    ps.appendChild(el('p', { className: 'p-foot', text: tr('printFoot') }));
    window.print();
  }

  function renderAll() {
    applyStaticI18n();
    populateSelectors();
    ensureValidYear();
    var ov = computeOverall();
    renderHero(ov);
    renderNavState();
    var root = $('view-root'); clearNode(root);
    if (state.nav === 'year') renderYearView(root, ov);
    else if (state.nav === 'cumulative') renderCumulativeView(root, ov);
    else if (state.nav === 'target') renderTargetView(root, ov);
    else renderScaleView(root);
  }

  /* ---------- Event Wiring ---------- */
  $('lang-btn').addEventListener('click', function () {
    state.lang = state.lang === 'en' ? 'bn' : 'en';
    saveState();
    renderAll();
  });

  document.querySelectorAll('#prog-pills .prog-pill').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.programme = btn.dataset.prog;
      if (state.programme === 'custom') state.dept = '__custom__';
      else if (state.dept === '__custom__') state.dept = 'statistics';
      simUpgrades = {};
      saveState(); renderAll();
    });
  });

  $('dept-picker-btn').addEventListener('click', function () {
    $('dept-search').value = '';
    renderDeptList('');
    var m = $('dept-modal');
    if (typeof m.showModal === 'function') m.showModal(); else m.setAttribute('open', '');
    $('dept-search').focus();
  });
  $('dept-search').addEventListener('input', function (e) { renderDeptList(e.target.value); });
  $('dept-close').addEventListener('click', function () { $('dept-modal').close(); });
  $('dept-modal').addEventListener('click', function (e) { if (e.target === $('dept-modal')) $('dept-modal').close(); });

  $('session-select').addEventListener('change', function (e) { state.session = e.target.value; simUpgrades = {}; saveState(); renderAll(); });

  document.querySelectorAll('[data-nav]').forEach(function (btn) {
    btn.addEventListener('click', function () { state.nav = btn.dataset.nav; saveState(); renderAll(); });
  });

  $('theme-btn').addEventListener('click', function () {
    var dark = document.documentElement.dataset.theme === 'dark';
    if (dark) { delete document.documentElement.dataset.theme; try { localStorage.setItem(THEME_KEY, 'light'); } catch (e) {} }
    else { document.documentElement.dataset.theme = 'dark'; try { localStorage.setItem(THEME_KEY, 'dark'); } catch (e) {} }
  });

  $('card-quick-btn').addEventListener('click', function () { triggerResultCard(state.nav === 'year' ? 'year' : 'cumulative'); });
  $('pdf-quick-btn').addEventListener('click', function () { triggerPrint(state.nav === 'year' ? 'year' : 'cumulative'); });
  $('paste-apply').addEventListener('click', applyPastedResult);
  $('paste-close').addEventListener('click', function () { $('paste-modal').close(); });
  $('paste-cancel').addEventListener('click', function () { $('paste-modal').close(); });
  $('import-file').addEventListener('change', handleImport);

  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferredPrompt = e; });
  $('install-btn').addEventListener('click', function () {
    if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt.userChoice.then(function () { deferredPrompt = null; }); }
    else { var m = $('install-modal'); if (typeof m.showModal === 'function') m.showModal(); else m.setAttribute('open', ''); }
  });
  $('install-close').addEventListener('click', function () { $('install-modal').close(); });
  $('install-ok').addEventListener('click', function () { $('install-modal').close(); });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () {}); });
  }

  renderAll();
})();
