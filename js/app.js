/* NU CGPA Calculator v4.3.1 */
(function () {
  'use strict';

  var S = window.NU_SYLLABUS, C = window.NUCalc, P = window.NUPrograms, I18N = window.NUI18n, CARD = window.NUCard;
  if (!S || !C || !P || !I18N) return;

  var STORAGE_KEY = 'nu-cgpa-v3';
  var THEME_KEY = 'nu-cgpa-theme';
  var TABS = ['courses', 'quick', 'plan', 'result'];
  var OLD_NAV = { year: 'courses', cumulative: 'result', target: 'plan', scale: 'courses' };
  var SITE = 'mamun-abdu.github.io/nu-cgpa-calculator';
  var REPO = 'https://github.com/mamun-abdu/nu-cgpa-calculator';
  var ICONS = {
    courses: 'M4 5h16M4 12h16M4 19h10',
    quick: 'M13 2 4 14h7l-1 8 9-12h-7z',
    plan: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-5a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0-4h.01',
    result: 'M6 3h9l4 4v14H6zM9 12h7M9 16h5',
    rules: 'M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2zm0 0v14',
    moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
    sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
    chevron: 'm6 9 6 6 6-6',
    plus: 'M12 5v14M5 12h14',
    x: 'M6 6l12 12M18 6 6 18',
    download: 'M12 4v11m-5-5 5 5 5-5M5 20h14',
    print: 'M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z',
    upload: 'M12 20V9m-5 5 5-5 5 5M5 4h14',
    menu: 'M4 7h16M4 12h16M4 17h16',
    reset: 'M4 12a8 8 0 1 0 2.4-5.7L4 8.5M4 4v4.5h4.5',
    paste: 'M9 4h6v3H9zM9 5H6v16h12V5h-3M9 12h6M9 16h4',
    next: 'm9 6 6 6-6 6',
    back: 'm15 6-6 6 6 6'
  };

  var storedAtLoad = readStored();
  var state = loadState(storedAtLoad);
  var setupOpen = isFirstVisit(storedAtLoad);
  var retakes = {};
  var deferredPrompt = null;
  var lastTab = null;
  var planMode = 'target';
  var scope = null;

  function readStored() { try { return C.safeJsonParse(localStorage.getItem(STORAGE_KEY)); } catch (e) { return null; } }
  function save() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {} }
  function tr(k, v) { return I18N.t(state.lang, k, v); }
  function $(id) { return document.getElementById(id); }

  function loadState(p) {
    var s = { lang: 'en', programme: 'honours', dept: 'statistics', track: {}, session: '2023-24', tab: 'courses',
      term: 'y1', plans: {}, quick: {}, planner: null };
    if (!p || typeof p !== 'object') return s;
    if (p.lang === 'bn') s.lang = 'bn';
    if (P.PROGRAMMES.indexOf(p.programme) >= 0) s.programme = p.programme;
    if (typeof p.dept === 'string' && (p.dept === '__custom__' || deptInfo(p.dept))) s.dept = p.dept;
    if (s.dept === '__custom__' && s.programme !== 'custom' && !P.tracksFor(s.programme)) s.dept = 'statistics';
    if (p.track && typeof p.track === 'object') s.track = p.track;
    if (C.NU_SESSIONS.indexOf(p.session) >= 0) s.session = p.session;
    var tab = p.tab || OLD_NAV[p.nav];
    if (TABS.indexOf(tab) >= 0) s.tab = tab;
    if (typeof (p.term || p.activeYear) === 'string') s.term = p.term || p.activeYear;
    if (p.plans && typeof p.plans === 'object' && !Array.isArray(p.plans)) s.plans = p.plans;
    if (p.quick && typeof p.quick === 'object' && !Array.isArray(p.quick)) s.quick = p.quick;
    if (p.planner && typeof p.planner === 'object') s.planner = p.planner;
    if (p.setupDone) s.setupDone = true;
    return s;
  }

  /* First visit: nothing saved yet, so show the programme picker open. */
  function isFirstVisit(p) {
    if (!p || typeof p !== 'object') return true;
    if (p.setupDone) return false;
    var blank = function (o) {
      if (!o || typeof o !== 'object') return true;
      return Object.keys(o).every(function (k) {
        var v = o[k];
        if (!v || typeof v !== 'object') return !v;
        if (Array.isArray(v)) return !v.some(function (r) { return r && (r.letter || r.marks || r.value || r.name); });
        if (v.g || v.m || v.custom || v.sel || 'typedGpa' in v || 'rows' in v) {
          return blank(v.g) && blank(v.m) && blank(v.sel) && blank(v.custom) && !v.typedGpa && blank(v.rows);
        }
        return blank(v);
      });
    };
    return blank(p.plans) && blank(p.quick);
  }
  function finishSetup() { setupOpen = false; state.setupDone = true; }

  function deptInfo(id) { for (var i = 0; i < S.departments.length; i++) if (S.departments[i].id === id) return S.departments[i]; return null; }

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v);
      else if (k === 'value') n.value = v;
      else n.setAttribute(k, v === true ? '' : String(v));
    });
    (Array.isArray(kids) ? kids : [kids]).forEach(function (c) {
      if (c == null || c === false) return;
      n.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
    });
    return n;
  }
  function icon(name) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('class', 'ic'); svg.setAttribute('aria-hidden', 'true');
    var path = document.createElementNS(ns, 'path'); path.setAttribute('d', ICONS[name]);
    svg.appendChild(path); return svg;
  }
  function btn(label, onclick, cls, ic) {
    return el('button', { type: 'button', class: 'btn ' + (cls || ''), onclick: onclick }, [ic ? icon(ic) : null, el('span', { text: label })]);
  }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); return n; }
  function fmt(n) { return n == null ? '–' : n.toFixed(2); }
  function num(n) { return String(Math.round(n * 100) / 100); }
  function classLabel(c) { return c ? (state.lang === 'bn' ? c.labelBn : c.label) : ''; }
  function link(href, text) { return el('a', { href: href, target: '_blank', rel: 'noopener noreferrer', text: text }); }
  function field(label, input) { return el('label', { class: 'field' }, [el('span', { class: 'field-label', text: label }), input]); }
  function numInput(value, oninput, attrs) {
    var a = { type: 'text', inputmode: 'decimal', class: 'input num', value: value == null ? '' : value, autocomplete: 'off', oninput: function (e) { oninput(e.target.value, e.target); } };
    if (attrs) Object.keys(attrs).forEach(function (k) { a[k] = attrs[k]; });
    return el('input', a);
  }

  /* ---------- model ---------- */
  function trackId() {
    var t = P.tracksFor(state.programme);
    if (!t) return null;
    var id = state.track[state.programme];
    return t[id] ? id : Object.keys(t)[0];
  }
  function plan() { return P.buildPlan(S, { programme: state.programme, dept: state.dept, track: trackId(), session: state.session }); }
  function store(pl, term) {
    var all = state.plans[pl.key] || (state.plans[pl.key] = {});
    var st = all[term.id] || (all[term.id] = {});
    st.g = st.g || {}; st.m = st.m || {}; st.sel = st.sel || {};
    if (!Array.isArray(st.custom)) st.custom = term.official ? [] : P.templateRows(term);
    if (term.official) { st.custom = []; st.v4 = 1; }
    return st;
  }
  function overall(pl) { return P.planResult(pl, state.plans[pl.key] || {}); }
  function progLabel(p) { return tr('prog' + p.charAt(0).toUpperCase() + p.slice(1)); }
  function planTitle(pl) {
    if (pl.title) return pl.title;
    var d = deptInfo(state.dept);
    return d ? d.name : tr('customDept');
  }
  function planSub(pl) {
    var bits = [progLabel(state.programme)];
    if (state.programme === 'honours' && pl.syl) bits.push(tr(C.syllabusEra(state.session) === '2024-25' ? 'sylNew' : 'sylOld'));
    return bits.join(', ');
  }
  function termLabel(t, short) {
    if (t.kind === 'year') return tr(t.id);
    if (t.kind === 'sem') return tr(short ? 'sem' : 'semester', { n: t.n });
    if (t.kind === 'part') return tr('part', { n: t.n });
    return state.programme === 'prelim' ? tr('prelimTerm') : tr('finalYear');
  }
  function activeTerm(pl) {
    for (var i = 0; i < pl.terms.length; i++) if (pl.terms[i].id === state.term) return pl.terms[i];
    state.term = pl.terms[0].id; return pl.terms[0];
  }
  function gradedCourses(pl) {
    var out = [];
    pl.terms.forEach(function (t) {
      var st = (state.plans[pl.key] || {})[t.id];
      if (!st) return;
      var base = { yearLabel: termLabel(t), group: t.group || t.id };
      if (t.official) C.resolveCourses(t.official.items, st.sel || {}).forEach(function (c) {
        var l = (st.g || {})[c.code];
        if (!c.nonCredit && l) out.push(Object.assign({ id: t.id + ':' + c.code, code: c.code, name: c.name, credits: c.credits, letter: l }, base));
      });
      (t.official ? [] : st.custom || []).forEach(function (r, i) {
        var cr = C.parseNum(r.credits);
        if (cr > 0 && r.letter) out.push(Object.assign({ id: t.id + ':c' + i, code: '', name: r.name || tr('courseName'), credits: cr, letter: r.letter }, base));
      });
    });
    return out;
  }

  function quickRows(pl) {
    var q = state.quick[pl.key];
    if (!Array.isArray(q) || !q.length) {
      q = state.quick[pl.key] = pl.terms.map(function (t) { return { id: t.id, credits: String(t.credits), value: '' }; });
      if (q.length === 1) q.push({ credits: '', value: '' });
    }
    return q;
  }
  function quickLabel(pl, r, i) {
    for (var k = 0; k < pl.terms.length; k++) if (pl.terms[k].id === r.id) return termLabel(pl.terms[k]);
    return tr('rowN', { n: i + 1 });
  }

  function effectiveScope(pl, o) {
    if (pl.terms.length <= 1) return pl.terms.length ? pl.terms[0].id : 'all';
    if (o.gradedTermCount <= 1) {
      if (scope && scope !== 'all' && pl.terms.some(function (t) { return t.id === scope; })) return scope;
      return P.defaultResultScope(pl, state.plans[pl.key] || {}, state.term);
    }
    if (!scope || scope === 'all') return 'all';
    return pl.terms.some(function (t) { return t.id === scope; }) ? scope : 'all';
  }

  function exportFromGrades() {
    var pl = plan(), o = overall(pl);
    var ti = pl.terms.map(function (x) { return x.id; }).indexOf(state.term);
    var activeHasGrades = ti >= 0 && o.terms[ti] && o.terms[ti].gpa != null;
    if (activeHasGrades) scope = state.term;
    else if (o.gradedTermCount === 1) scope = o.gradedTerms[0];
    else scope = 'all';
    go('result');
  }

  // What the score panel shows: quick mode on the Quick tab, otherwise course grades.
  function summary() {
    var pl = plan();
    if (state.tab === 'quick') {
      var rows = quickRows(pl), q = C.computeQuickCGPA(rows);
      var total = rows.reduce(function (s, r) { var c = C.parseNum(r.credits); return s + (c > 0 ? c : 0); }, 0);
      return { pl: pl, cgpa: q.cgpa, credits: q.credits, total: total, failed: 0, quick: true,
        rows: rows.map(function (r, i) { var v = C.quickValue(r.value); return { label: quickLabel(pl, r, i), credits: C.parseNum(r.credits) || 0, gpa: isNaN(v) ? null : C.round2(v) }; }) };
    }
    var o = overall(pl);
    var allRows = pl.terms.map(function (t, i) { var r = o.terms[i]; return { id: t.id, label: termLabel(t), credits: r.credits, total: r.total, gpa: r.gpa }; });
    if (state.tab === 'result') {
      var scId = effectiveScope(pl, o);
      if (scId !== 'all') {
        var sc = P.scopedResult(pl, state.plans[pl.key] || {}, scId);
        if (sc.scope !== 'all') {
          var t = sc.terms[0].term, r = sc.terms[0].r;
          return { pl: pl, cgpa: sc.score, credits: sc.credits, total: sc.total, failed: sc.failed, o: o, term: t,
            rows: [{ id: t.id, label: termLabel(t), credits: r.credits, total: r.total, gpa: r.gpa }] };
        }
      }
      return { pl: pl, cgpa: o.cgpa, credits: o.credits, total: o.total, failed: o.failed, o: o, rows: allRows };
    }
    if (state.tab === 'courses' && o.gradedTermCount <= 1) {
      var act = activeTerm(pl), ai = pl.terms.indexOf(act), ar = o.terms[ai >= 0 ? ai : 0];
      return { pl: pl, cgpa: ar.gpa, credits: ar.credits, total: ar.total, failed: ar.failed, o: o, term: act, rows: allRows };
    }
    return { pl: pl, cgpa: o.cgpa, credits: o.credits, total: o.total, failed: o.failed, o: o, rows: allRows };
  }

  /* ---------- chrome ---------- */
  function renderChrome() {
    document.documentElement.lang = state.lang;
    $('brand-title').textContent = tr('appTitle');
    var mb = clear($('menu-btn'));
    mb.appendChild(icon('menu'));
    mb.appendChild(el('span', { text: tr('menu') }));
    mb.setAttribute('aria-label', tr('menu'));
    var lb = $('lang-btn');
    if (lb) {
      var other = state.lang === 'bn' ? 'en' : 'bn';
      lb.textContent = other === 'bn' ? 'বাংলা' : 'EN';
      lb.setAttribute('lang', other);
      lb.setAttribute('aria-label', other === 'bn' ? 'বাংলায় দেখুন' : 'Switch to English');
    }
    var nav = clear($('tabs'));
    TABS.forEach(function (t) {
      nav.appendChild(el('button', { type: 'button', class: 'tab', 'data-tab': t, 'aria-current': state.tab === t ? 'page' : null,
        onclick: function () { go(t); } }, [icon(t), el('span', { text: tr('tab' + t.charAt(0).toUpperCase() + t.slice(1)) })]));
    });
  }
  function go(t) { state.tab = t; save(); render(); window.scrollTo(0, 0); }

  function ruler(score) {
    var r = el('div', { class: 'ruler', 'aria-hidden': 'true' });
    var fill = el('div', { class: 'ruler-fill' });
    fill.style.width = (score == null ? 0 : score / 4 * 100) + '%';
    r.appendChild(fill);
    [2, 2.25, 3, 3.75].forEach(function (v) { var tick = el('i'); tick.style.left = (v / 4 * 100) + '%'; r.appendChild(tick); });
    return r;
  }

  function scoreLabel(sm) {
    if (sm.quick) return tr('quickMode');
    if (sm.term) return tr('termGpa', { term: termLabel(sm.term) });
    if (sm.o && sm.o.gradedTermCount <= 1) return tr('gpa');
    return sm.pl.terms.length > 1 ? tr('cumulative') : tr('gpa');
  }

  function renderScore() {
    var sm = summary(), box = clear($('score'));
    var cls = C.nuClassFromCGPA(sm.cgpa);
    var showSplit = state.tab === 'courses' && sm.pl.terms.length > 1 && sm.o && sm.o.gradedTermCount >= 2;
    var term = showSplit ? sm.rows.filter(function (r) { return r.id === state.term; })[0] : null;
    var meta = num(sm.credits) + ' / ' + tr('cr', { n: num(sm.total) });
    var canExport = state.tab === 'courses' && (sm.cgpa != null || (sm.o && sm.o.cgpa != null));
    box.classList.toggle('split', !!term);
    if (term) {
      box.appendChild(el('div', { class: 'metrics' }, [
        el('div', { class: 'metric metric-term' }, [el('span', { class: 'score-label', text: tr('termGpa', { term: term.label }) }), el('strong', { text: fmt(term.gpa) }),
          el('span', { class: 'score-meta', text: num(term.credits) + ' / ' + tr('cr', { n: num(term.total) }) })]),
        el('div', { class: 'metric score-num' }, [el('span', { class: 'score-label', text: tr('cumulative') }), el('strong', { text: fmt(sm.cgpa) }),
          el('span', { class: 'score-meta', text: meta })])
      ]));
      box.appendChild(el('div', { class: 'metric-foot' }, [
        cls ? el('span', { class: 'class-tag cls-' + cls.id, text: classLabel(cls) }) : el('span', { class: 'score-hint', text: tr('emptyScore') }),
        ruler(sm.cgpa),
        canExport ? btn(tr('exportResult'), exportFromGrades, 'score-export', 'download') : null
      ]));
    } else {
      box.appendChild(el('div', { class: 'score-main' }, [
        el('div', { class: 'score-num' }, [el('span', { class: 'score-label', text: scoreLabel(sm) }), el('strong', { text: fmt(sm.cgpa) })]),
        el('div', { class: 'score-side' }, [
          el('div', { class: 'score-badges' }, [
            cls ? el('span', { class: 'class-tag cls-' + cls.id, text: classLabel(cls) }) : el('span', { class: 'score-hint', text: tr('emptyScore') }),
            el('span', { class: 'score-meta', text: meta })
          ]),
          canExport ? btn(tr('exportResult'), exportFromGrades, 'score-export', 'download') : null
        ])
      ]));
      box.appendChild(ruler(sm.cgpa));
      box.appendChild(el('div', { class: 'ruler-scale', 'aria-hidden': 'true' }, ['0', '2.00', '3.00', '4.00'].map(function (x) { return el('span', { text: x }); })));
    }
    if (sm.failed) box.appendChild(el('p', { class: 'score-warn', text: tr('failNote', { n: sm.failed }) }));
    if (!sm.term && sm.cgpa != null && sm.cgpa >= 3.75 && !sm.failed) box.appendChild(el('p', { class: 'score-note', text: tr('distinction') }));
    var list = el('ol', { class: 'score-list' });
    sm.rows.forEach(function (r) {
      list.appendChild(el('li', { class: r.id && r.id === state.term && state.tab === 'courses' ? 'on' : '' }, [el('span', { text: r.label }), el('span', { class: 'dim', text: tr('cr', { n: num(r.total || r.credits) }) }), el('b', { text: fmt(r.gpa) })]));
    });
    box.appendChild(list);
    box.appendChild(el('div', { class: 'score-actions' }, [
      btn(tr('saveCard'), saveCard, 'light', 'download'),
      btn(tr('printPdf'), printSheet, 'ghost-light', 'print')
    ]));
    if (!sm.quick && state.tab === 'courses') {
      var at = sm.o.terms[sm.pl.terms.map(function (x) { return x.id; }).indexOf(state.term)];
      var gc = $('graded-count');
      if (gc && at) gc.textContent = tr('gradedOf', { a: at.graded, b: at.count });
    }
    if (!sm.quick && state.tab === 'courses') {
      var activeRow = sm.rows.filter(function (r) { return r.id === state.term; })[0];
      if (activeRow) {
        var chip = document.querySelector('.term-chip[data-id="' + activeRow.id + '"] b');
        if (chip) chip.textContent = fmt(activeRow.gpa);
      }
    }
  }

  /* ---------- programme picker ---------- */
  function pickerBar(pl) {
    return el('button', { type: 'button', class: 'picker', onclick: openPicker, 'aria-haspopup': 'dialog' }, [
      el('span', { class: 'picker-text' }, [el('b', { text: planTitle(pl) }), el('small', { text: planSub(pl) })]),
      el('span', { class: 'picker-cta' }, [tr('change'), icon('chevron')])
    ]);
  }

  function openSheet(title, body, foot, kind, back) {
    var d = clear($('sheet'));
    d.className = 'sheet' + (kind ? ' ' + kind : '');
    d.setAttribute('aria-label', title);
    d.appendChild(el('div', { class: 'sheet-head' }, [back ? el('button', { type: 'button', class: 'icon-btn', 'aria-label': tr('back'), onclick: back }, icon('back')) : null, el('h2', { text: title }), el('button', { type: 'button', class: 'icon-btn', 'aria-label': tr('close'), onclick: closeSheet }, icon('x'))]));
    d.appendChild(el('div', { class: 'sheet-body' }, body));
    if (foot) d.appendChild(el('div', { class: 'sheet-foot' }, foot));
    if (!d.open) d.showModal();
    return d;
  }
  function closeSheet() { $('sheet').close(); }

  function setProgramme(p, inline) {
    state.programme = p; scope = null;
    if (p !== 'custom' && state.dept === '__custom__') state.dept = 'statistics';
    if (p === 'custom' && state.dept !== '__custom__' && !state.plans[state.dept + '|custom:custom']) state.dept = '__custom__';
    retakes = {}; state.planner = null; save(); render(); if (!inline) openPicker();
  }

  function pickerFields(inline) {
    var again = inline ? function () {} : openPicker;
    var chosen = function () { if (inline) finishSetup(); save(); render(); if (!inline) closeSheet(); };
    var body = [];
    body.push(el('div', { class: 'prog-grid', role: 'group', 'aria-label': tr('programme') }, P.PROGRAMMES.map(function (p) {
      return el('button', { type: 'button', class: 'prog', 'aria-pressed': String(state.programme === p), text: progLabel(p), onclick: function () { setProgramme(p, inline); } });
    })));
    var tracks = P.tracksFor(state.programme);
    if (tracks) {
      body.push(el('div', { class: 'opt-list' }, Object.keys(tracks).map(function (id) {
        var pl = P.buildPlan(S, { programme: state.programme, track: id });
        var tot = pl.terms.reduce(function (s, t) { return s + t.credits; }, 0);
        return el('button', { type: 'button', class: 'opt', 'aria-pressed': String(trackId() === id), onclick: function () {
          state.track[state.programme] = id; retakes = {}; state.planner = null; chosen();
        } }, [el('span', { text: tracks[id].name }), el('small', { text: tr('cr', { n: num(tot) }) })]);
      })));
    } else if (state.programme !== 'custom') {
      if (state.programme === 'honours') {
        var era = C.syllabusEra(state.session);
        body.push(el('div', { class: 'field' }, [el('span', { class: 'field-label', text: tr('syllabus') }),
          el('div', { class: 'seg full', role: 'group', 'aria-label': tr('syllabus') }, [['2023-24', 'sylOld'], ['2024-25', 'sylNew']].map(function (o) {
            return el('button', { type: 'button', 'aria-pressed': String(era === o[0]), text: tr(o[1]), onclick: function () {
              if (era === o[0]) return;
              state.session = o[0]; retakes = {}; state.planner = null; save(); render(); again();
            } });
          }))]));
      }
      var list = el('div', { class: 'opt-list' });
      var draw = function (q) {
        clear(list); q = q.trim().toLowerCase();
        var ds = S.departments.slice().sort(function (a, b) { return a.name.localeCompare(b.name); })
          .filter(function (d) { return !q || (d.name + ' ' + d.faculty).toLowerCase().indexOf(q) >= 0; });
        if (!ds.length) list.appendChild(el('p', { class: 'muted', text: tr('noDeptFound') }));
        ds.forEach(function (d) {
          var pl = P.buildPlan(S, { programme: state.programme, dept: d.id, session: state.session });
          var manual = !pl.terms.some(function (t) { return t.official; });
          list.appendChild(el('button', { type: 'button', class: 'opt', 'aria-pressed': String(state.dept === d.id), onclick: function () {
            state.dept = d.id; retakes = {}; state.planner = null; chosen();
          } }, [el('span', { text: d.name }), el('small', { text: manual ? tr('manualTag') : d.faculty })]));
        });
      };
      body.push(el('input', { type: 'search', class: 'input', placeholder: tr('searchDeptPh'), 'aria-label': tr('searchDeptTitle'), oninput: function (e) { draw(e.target.value); } }));
      draw('');
      body.push(list);
    }
    return body;
  }

  function openPicker() {
    openSheet(tr('programme'), pickerFields(false), btn(tr('done'), closeSheet, 'primary'));
  }

  function setupPanel() {
    var panel = el('section', { class: 'setup', 'aria-labelledby': 'setup-title' });
    panel.appendChild(el('div', { class: 'setup-head' }, [
      el('div', null, [el('h1', { id: 'setup-title', text: tr('setupTitle') }), el('p', { class: 'muted', text: tr('setupHint') })]),
      btn(tr('done'), function () { finishSetup(); save(); render(); }, 'outline')
    ]));
    pickerFields(true).forEach(function (n) { panel.appendChild(n); });
    return panel;
  }

  /* ---------- courses ---------- */
  function tier(l) { return !l ? 'none' : l.charAt(0) === 'A' ? 'a' : l.charAt(0) === 'B' ? 'b' : l.charAt(0) === 'C' ? 'c' : 'd'; }
  function gradeSelect(current, onpick, label, letters) {
    var wrap = el('span', { class: 'grade t-' + tier(current) });
    var opts = [el('option', { value: '', text: tr(letters ? 'keepGrade' : 'selectGrade') })];
    (letters || C.GRADES.map(function (g) { return g.letter; })).forEach(function (l) {
      opts.push(el('option', { value: l, text: l + ' · ' + C.gradeByLetter(l).point.toFixed(2) }));
    });
    var sel = el('select', { 'aria-label': tr('gradeMode') + ': ' + label, onchange: function () {
      wrap.className = 'grade t-' + tier(sel.value); onpick(sel.value);
    } }, opts);
    sel.value = current || '';
    wrap.appendChild(sel); wrap.appendChild(icon('chevron'));
    return wrap;
  }

  function courseRow(c, st) {
    var meta = [c.code, c.nonCredit ? tr('nonCredit') : tr('cr', { n: c.credits })].filter(Boolean).join(' · ');
    var row = el('li', { class: 'course' });
    row.appendChild(el('div', { class: 'course-head' }, [el('span', { class: 'course-name', text: c.name }), el('span', { class: 'course-meta', text: meta })]));
    if (c.nonCredit) return row;
    row.appendChild(gradeSelect(st.g[c.code] || '', function (l) {
      if (l) st.g[c.code] = l; else delete st.g[c.code];
      delete st.m[c.code];
      if (setupOpen) { finishSetup(); save(); render(); return; }
      save(); renderScore();
    }, c.name));
    return row;
  }
  function officialItems(root, items, st, prefix) {
    var list = el('ul', { class: 'courses' }), gi = 0;
    var flush = function () { if (list.childNodes.length) { root.appendChild(list); list = el('ul', { class: 'courses' }); } };
    items.forEach(function (it) {
      if (!it.group) { list.appendChild(courseRow(it, st)); return; }
      flush();
      var path = prefix + gi++, chosen = C.chosenOptions(it, path, st.sel);
      root.appendChild(el('div', { class: 'choice' }, [
        el('div', { class: 'choice-head' }, [el('span', { text: it.group }), el('small', { text: tr('choose', { n: it.pick }) })]),
        el('div', { class: 'chips' }, it.options.map(function (o, i) {
          return el('button', { type: 'button', class: 'chip', 'aria-pressed': String(chosen.indexOf(i) >= 0), text: o.label,
            onclick: function () { st.sel[path] = C.toggleOption(it, path, st.sel, i); save(); render(); } });
        }))
      ]));
      chosen.slice().sort(function (a, b) { return a - b; }).forEach(function (i) { officialItems(root, it.options[i].items, st, path + '.' + i + '.g'); });
    });
    flush();
  }

  function customRow(r, st, i) {
    return el('li', { class: 'course custom' }, [
      el('input', { type: 'text', class: 'input name', value: r.name || '', placeholder: tr('courseName'), 'aria-label': tr('courseName'), oninput: function (e) { r.name = e.target.value; save(); } }),
      el('button', { type: 'button', class: 'icon-btn', 'aria-label': tr('remove'), onclick: function () { st.custom.splice(i, 1); retakes = {}; save(); render(); } }, icon('x')),
      el('label', { class: 'cr-field' }, [numInput(r.credits, function (v) { r.credits = v; save(); renderScore(); }, { class: 'input num cr-in', placeholder: '0' }), el('span', { text: tr('credits') })]),
      gradeSelect(r.letter || '', function (l) { r.letter = l; r.marks = ''; save(); renderScore(); }, r.name || tr('courseName'))
    ]);
  }

  function viewCourses(root) {
    var pl = plan(), t = activeTerm(pl), st = store(pl, t), o = overall(pl);
    root.appendChild(setupOpen ? setupPanel() : pickerBar(pl));
    if (pl.terms.length > 1) {
      var strip = el('div', { class: 'terms' + (pl.terms.length <= 4 ? ' fit' : ''), role: 'group', 'aria-label': tr('term') });
      pl.terms.forEach(function (x, i) {
        strip.appendChild(el('button', { type: 'button', class: 'term-chip', 'data-id': x.id, 'aria-pressed': String(x.id === t.id),
          onclick: function () { state.term = x.id; save(); render(); } }, [el('span', { text: termLabel(x, true) }), el('b', { text: fmt(o.terms[i].gpa) })]));
      });
      root.appendChild(strip);
    }
    var idx = pl.terms.indexOf(t), res = o.terms[idx];
    root.appendChild(el('div', { class: 'view-head course-bar' }, [
      el('div', null, [el('h1', { text: termLabel(t) }), el('p', { class: 'muted' }, [tr('cr', { n: num(res.total) }) + ' · ', el('span', { id: 'graded-count', text: tr('gradedOf', { a: res.graded, b: res.count }) })])]),
      el('div', { class: 'course-actions' }, [
        btn(tr('pasteShort'), openPaste, 'quiet paste-btn', 'paste'),
        btn(tr('resetShort'), openReset, 'quiet subtle', 'reset')
      ])
    ]));

    if (t.official && t.official.note) root.appendChild(el('p', { class: 'notice', text: t.official.note }));
    if (!t.official) root.appendChild(el('p', { class: 'notice' }, [tr(pl.note || 'manualYear'), pl.src ? ' ' : '', pl.src ? link(pl.src, tr('source')) : null]));

    var sheet = el('div', { class: 'ledger' });
    if (t.official) officialItems(sheet, t.official.items, st, 'g');
    var editable = P.isEditable(t);
    if (editable && st.custom.length) sheet.appendChild(el('ul', { class: 'courses' }, st.custom.map(function (r, i) { return customRow(r, st, i); })));
    sheet.appendChild(el('div', { class: 'ledger-foot' }, [
      editable ? btn(tr('addCourse'), function () {
        st.custom.push({ name: '', credits: t.kind === 'sem' ? '3' : '4', letter: '', marks: '' }); save(); render();
        var names = document.querySelectorAll('.custom .name'); if (names.length) names[names.length - 1].focus();
      }, 'quiet', 'plus') : null,
      btn(tr('pasteResult'), openPaste, 'quiet', 'paste'),
      btn(tr('sample'), function () { sample(t, st); }, 'quiet subtle')
    ]));
    root.appendChild(sheet);
    var next = pl.terms[idx + 1];
    root.appendChild(el('div', { class: 'under' }, [
      t.official && t.official.source ? link(t.official.source, tr('officialPdf')) : el('span'),
      next ? btn(tr('next') + ': ' + termLabel(next), function () { state.term = next.id; save(); render(); window.scrollTo(0, 0); }, 'outline') : btn(tr('tabResult'), function () { go('result'); }, 'outline')
    ]));
  }

  function sample(t, st) {
    var s = ['A+', 'A', 'A-', 'B+', 'A', 'C', 'B', 'A-', 'D', 'A'];
    if (t.official) C.resolveCourses(t.official.items, st.sel).forEach(function (c, i) {
      if (c.nonCredit) return;
      st.g[c.code] = s[i % s.length];
    });
    st.custom.forEach(function (r, i) { r.letter = s[i % s.length]; r.marks = ''; });
    save(); render();
  }

  function openPaste() {
    var pl = plan(), t = activeTerm(pl);
    var ta = el('textarea', { class: 'input', rows: 9, placeholder: '213601  Introductory Statistics  4  A+', 'aria-label': tr('pasteTitle') });
    var msg = el('p', { class: 'muted', 'aria-live': 'polite', text: tr('pasteSub') });
    var body = [msg];
    if (P.isEditable(t)) body.push(el('p', { class: 'notice', text: tr('pasteTpl', { term: termLabel(t) }) }));
    body.push(ta);
    openSheet(tr('pasteTitle'), body, [btn(tr('cancel'), closeSheet, 'outline'), btn(tr('pasteApply'), function () {
      var parsed = C.parseNuResultText(ta.value);
      if (!parsed.matched) { msg.textContent = tr('pasteNone'); return; }
      var hits = P.matchPasted(pl, parsed.grades, t.id), done;
      if (hits.length) {
        var best = null;
        hits.forEach(function (h) {
          var term = pl.terms.filter(function (x) { return x.id === h.id; })[0];
          var r = P.applyPasted(term, store(pl, term), parsed.grades);
          if (!best && r.matched) best = { term: term, r: r };
        });
        if (!best) { msg.textContent = tr('pasteMiss', { n: parsed.matched }); return; }
        state.term = best.term.id;
        done = tr('pasteMatched', { a: best.r.matched, b: best.r.total, term: termLabel(best.term) });
      } else if (P.isEditable(t)) {
        var st = store(pl, t);
        st.custom = P.fillTemplate(st.custom, parsed.entries);
        done = tr('pasteFilled', { n: st.custom.length, term: termLabel(t) });
      } else { msg.textContent = tr('pasteMiss', { n: parsed.matched }); return; }
      if (setupOpen) finishSetup();
      retakes = {}; save(); closeSheet(); render(); window.scrollTo(0, 0); toast(done);
    }, 'primary')]);
    ta.focus();
  }

  /* ---------- quick ---------- */
  function viewQuick(root) {
    var pl = plan(), rows = quickRows(pl);
    root.appendChild(pickerBar(pl));
    root.appendChild(el('div', { class: 'view-head' }, el('div', null, [el('h1', { text: tr('quickTitle') }), el('p', { class: 'muted', text: tr('quickSub') })])));
    var warn = el('p', { class: 'notice warn', text: tr('quickInvalid'), hidden: true });
    var check = function () { warn.hidden = !C.computeQuickCGPA(rows).invalid; };
    var list = el('div', { class: 'ledger quick' });
    list.appendChild(el('div', { class: 'qrow qhead' }, [el('span', { text: tr('term') }), el('span', { text: tr('credits') }), el('span', { text: tr('gpa') }), el('span')]));
    rows.forEach(function (r, i) {
      var label = quickLabel(pl, r, i);
      var upd = function (inp) {
        var v = String(r.value).trim();
        row.classList.toggle('invalid', !!v && (isNaN(C.quickValue(v)) || !(C.parseNum(r.credits) > 0)));
        save(); check(); renderScore();
      };
      var row = el('div', { class: 'qrow' }, [
        el('span', { class: 'qlabel', text: label }),
        numInput(r.credits, function (v) { r.credits = v; upd(); }, { 'aria-label': label + ' ' + tr('credits') }),
        numInput(r.value, function (v) { r.value = v; upd(); }, { placeholder: '–', 'aria-label': label + ' ' + tr('gpa'), inputmode: 'text' }),
        el('button', { type: 'button', class: 'icon-btn', 'aria-label': tr('remove'), onclick: function () { rows.splice(i, 1); save(); render(); } }, icon('x'))
      ]);
      list.appendChild(row);
    });
    list.appendChild(el('div', { class: 'ledger-foot' }, [
      btn(tr('quickAdd'), function () { rows.push({ credits: rows.length ? rows[rows.length - 1].credits : '20', value: '' }); save(); render(); }, 'quiet', 'plus'),
      btn(tr('quickFill'), function () {
        var o = overall(pl);
        state.quick[pl.key] = pl.terms.map(function (t, i) { var r = o.terms[i]; return { id: t.id, credits: String(r.credits || r.total), value: r.gpa == null ? '' : r.gpa.toFixed(2) }; });
        save(); render();
      }, 'quiet'),
      btn(tr('clear'), function () { delete state.quick[pl.key]; save(); render(); }, 'quiet danger')
    ]));
    root.appendChild(list); root.appendChild(warn); check();
  }

  /* ---------- plan ---------- */
  function plannerFromGrades() {
    var pl = plan(), o = overall(pl);
    var cur = o.cgpa, done = o.credits, total = o.total;
    if (cur == null && state.quick[pl.key]) { var q = C.computeQuickCGPA(state.quick[pl.key]); if (q.cgpa != null) { cur = q.cgpa; done = q.credits; } }
    return { cur: cur == null ? '' : cur.toFixed(2), done: done ? num(done) : '', rem: num(Math.max(0, total - done)), goal: (state.planner && state.planner.goal) || '3.50' };
  }

  function viewPlan(root) {
    var pl = plan();
    var p = state.planner || plannerFromGrades();
    root.appendChild(el('div', { class: 'seg full', role: 'group', 'aria-label': tr('tabPlan') }, [['target', 'planModeTarget'], ['retake', 'planModeRetake']].map(function (m) {
      return el('button', { type: 'button', 'data-mode': m[0], 'aria-pressed': String(planMode === m[0]), text: tr(m[1]), onclick: function () { planMode = m[0]; render(); } });
    })));
    if (planMode === 'retake') { viewRetake(root, pl); return; }
    root.appendChild(el('div', { class: 'view-head' }, [el('h1', { text: tr('planTitle') }), btn(tr('useMine'), function () { state.planner = plannerFromGrades(); save(); render(); }, 'outline')]));
    var out = el('div', { class: 'plan-out', 'aria-live': 'polite' });
    var draw = function () {
      clear(out);
      var r = C.planTarget(p.cur, p.done === '' ? 0 : p.done, p.rem, p.goal);
      if (r.status === 'invalid') { out.appendChild(el('p', { class: 'muted', text: tr('planInvalid') })); return; }
      var head = r.status === 'unreachable' ? tr('outOfReach') : r.status === 'locked' ? tr('lockedIn') : fmt(r.needed);
      out.appendChild(el('div', { class: 'plan-big st-' + r.status }, [el('strong', { text: head }),
        r.status === 'achievable' ? el('span', { class: 'class-tag cls-first', text: tr('achievable') }) : null]));
      out.appendChild(el('p', { text: r.status === 'unreachable' ? tr('unreachMsg', { n: fmt(r.best) }) : r.status === 'locked' ? tr('lockedMsg') : tr('needAvg', { n: num(C.parseNum(p.rem)) }) }));
      var bar = el('div', { class: 'bar' }), f = el('div'); f.style.width = (r.progress * 100) + '%'; bar.appendChild(f);
      out.appendChild(bar);
      out.appendChild(el('p', { class: 'muted small', text: tr('progressLbl', { a: num(C.parseNum(p.done) || 0), b: num(r.total) }) }));
    };
    var inp = function (k) { return numInput(p[k], function (v) { p[k] = v; state.planner = p; save(); draw(); }); };
    var goalIn = inp('goal');
    root.appendChild(el('div', { class: 'panel plan' }, [
      el('div', { class: 'plan-in' }, [
        field(tr('currentCgpa'), inp('cur')), field(tr('doneCr'), inp('done')),
        field(tr('remCr'), inp('rem')), field(tr('goal'), goalIn),
        el('div', { class: 'chips wide' }, ['3.00', '3.25', '3.50', '3.75'].map(function (g) {
          return el('button', { type: 'button', class: 'chip', text: g, onclick: function () { p.goal = g; goalIn.value = g; state.planner = p; save(); draw(); } });
        }))
      ]),
      out
    ]));
    draw();
  }

  function viewRetake(root, pl) {
    var o = overall(pl);
    var extra = o.terms.filter(function (r) { return r.source === 'typed'; }).map(function (r) { return { credits: r.credits, points: r.points }; });
    var sim = C.simulateRetakes(gradedCourses(pl), retakes, pl.rule, extra);
    var ruleKey = pl.rule === 'bba' ? 'ruleBba' : pl.rule === 'ece' ? 'ruleEce' : 'ruleStandard';
    root.appendChild(el('div', { class: 'view-head' }, [el('div', null, [el('h1', { text: tr('retakeTitle') }), el('p', { class: 'muted', text: tr('retakeSub') })]),
      Object.keys(retakes).length ? btn(tr('retakeReset'), function () { retakes = {}; render(); }, 'quiet') : null]));
    root.appendChild(el('p', { class: 'notice', text: tr(ruleKey) }));
    if (!sim.candidates.length) { root.appendChild(el('p', { class: 'empty', text: tr('retakeEmpty') })); return; }
    root.appendChild(el('div', { class: 'sim' }, [
      el('div', null, [el('small', { text: tr('currentCgpa') }), el('strong', { text: fmt(sim.before) })]),
      el('div', null, [el('small', { text: tr('simulatedCgpa') }), el('strong', { text: fmt(sim.after) })]),
      el('span', { class: 'delta', text: '+' + sim.delta.toFixed(2) }),
      sim.crossedClass ? el('span', { class: 'class-tag cls-' + sim.afterClass.id, text: classLabel(sim.afterClass) }) : null
    ]));
    if (sim.overLimit.length) root.appendChild(el('p', { class: 'notice warn', text: tr('overLimit') }));
    root.appendChild(el('div', { class: 'ledger' }, el('ul', { class: 'courses' }, sim.candidates.map(function (c) {
      return el('li', { class: 'course' }, [
        el('div', { class: 'course-head' }, [el('span', { class: 'course-name', text: c.name }), el('span', { class: 'course-meta' }, [c.yearLabel + ' · ' + tr('cr', { n: c.credits }) + ' · ', el('b', { class: 'old-grade', text: c.letter })])]),
        gradeSelect(retakes[c.id] || '', function (l) { if (l) retakes[c.id] = l; else delete retakes[c.id]; render(); }, c.name, c.options)
      ]);
    }))));
  }

  /* ---------- result ---------- */
  function viewResult(root) {
    var sm = summary(), pl = sm.pl;
    var activeScope = sm.term ? sm.term.id : 'all';
    scope = activeScope;
    root.appendChild(pickerBar(pl));
    if (pl.terms.length > 1) {
      var opts = (sm.o && sm.o.gradedTermCount >= 2 ? [{ id: 'all', label: tr('scopeAll') }] : [])
        .concat(pl.terms.map(function (t) { return { id: t.id, label: termLabel(t, true) }; }));
      root.appendChild(el('div', { class: 'scopes' + (opts.length <= 5 ? ' wrap' : ''), role: 'group', 'aria-label': tr('scope') }, opts.map(function (o) {
        return el('button', { type: 'button', class: 'scope', 'data-scope': o.id, 'aria-pressed': String(activeScope === o.id), text: o.label, onclick: function () { scope = o.id; render(); } });
      })));
    }
    var hasCum = !!(sm.term && sm.o && sm.o.gradedTermCount >= 2 && sm.o.cgpa != null);
    root.appendChild(el('div', { class: 'view-head' }, [
      el('h1', { text: sm.term ? tr('termResult', { term: termLabel(sm.term) }) : tr('resultTitle') }),
      hasCum ? el('span', { class: 'cum-pill' }, [el('span', { text: tr('cumulative') + ':' }), el('b', { text: fmt(sm.o.cgpa) })]) : null
    ]));
    if (sm.term) {
      var cs = termCourses(pl, sm.term);
      if (!cs.length) {
        root.appendChild(el('div', { class: 'empty' }, [el('p', { text: tr('noGradesTerm', { term: termLabel(sm.term) }) }),
          btn(tr('addGrades'), function () { state.term = sm.term.id; go('courses'); }, 'outline')]));
        return;
      }
      root.appendChild(el('div', { class: 'ledger' }, el('table', { class: 'table' }, [
        el('thead', null, el('tr', null, [
          el('th', { text: tr('courseName') }),
          el('th', { class: 'r', text: tr('credits') }),
          el('th', { class: 'r', text: tr('gradeMode') }),
          el('th', { class: 'r', text: tr('point') })
        ])),
        el('tbody', null, cs.map(function (c) {
          var g = C.gradeByLetter(c.letter);
          return el('tr', null, [
            el('td', null, [el('span', { class: 'course-name', text: c.name }), c.code ? el('span', { class: 'course-meta block', text: c.code }) : null]),
            el('td', { class: 'r', text: num(c.credits) }),
            el('td', { class: 'r' }, el('span', { class: 'gbadge t-' + tier(c.letter), text: c.letter })),
            el('td', { class: 'r gp', text: g ? g.point.toFixed(2) : '–' })
          ]);
        }))
      ])));
    } else {
      root.appendChild(el('div', { class: 'ledger' }, el('table', { class: 'table' }, [
        el('thead', null, el('tr', null, [el('th', { text: tr('term') }), el('th', { class: 'r', text: tr('credits') }), el('th', { class: 'r', text: tr('gpa') }), el('th', { class: 'r', text: tr('gradeMode') })])),
        el('tbody', null, sm.rows.map(function (r) {
          return el('tr', null, [
            el('td', null, el('button', { type: 'button', class: 'linkish', text: r.label, onclick: function () { state.term = r.id; go('courses'); } })),
            el('td', { class: 'r', text: num(r.credits) + ' / ' + num(r.total) }), el('td', { class: 'r', text: fmt(r.gpa) }), el('td', { class: 'r', text: r.gpa == null ? '–' : C.letterFromGPA(r.gpa) })]);
        }))
      ])));
    }
    root.appendChild(el('div', { class: 'row-actions stack mobile-only' }, [btn(tr('saveCard'), saveCard, 'primary', 'download'), btn(tr('printPdf'), printSheet, 'outline', 'print')]));
    root.appendChild(el('p', { class: 'muted small', text: tr('disclaimer') }));
  }
  function termCourses(pl, t) { return gradedCourses(pl).filter(function (c) { return c.id.indexOf(t.id + ':') === 0; }); }

  /* ---------- rules ---------- */
  function viewRules(root) {
    root.appendChild(el('div', { class: 'rules-grid' }, [
      el('div', { class: 'ledger' }, el('table', { class: 'table' }, [
        el('thead', null, el('tr', null, [el('th', { text: tr('gradeMode') }), el('th', { text: tr('marks') }), el('th', { class: 'r', text: tr('point') })])),
        el('tbody', null, C.GRADES.map(function (g) { return el('tr', null, [el('td', null, el('b', { text: g.letter })), el('td', { text: state.lang === 'bn' ? g.rangeBn : g.range }), el('td', { class: 'r', text: g.point.toFixed(2) })]); }))
      ])),
      el('div', { class: 'rules-side' }, [
        el('h2', { text: tr('classEqTitle') }),
        el('dl', { class: 'classes' }, [['first', '3.00 – 4.00'], ['second', '2.25 – 2.99'], ['third', '2.00 – 2.24'], ['fail', '< 2.00']].map(function (x) {
          var c = C.NU_CLASSES.filter(function (k) { return k.id === x[0]; })[0];
          return el('div', null, [el('dt', null, el('span', { class: 'class-tag cls-' + x[0], text: classLabel(c) })), el('dd', { text: x[1] })]);
        })),
        ruleBlock('promoTitle', ['promo1', 'promo2', 'promo3', 'promo4', 'promo5']),
        ruleBlock('impTitle', ['imp1', 'imp2', 'imp3']),
        ruleBlock('degTitle', ['deg1', 'deg2']),
        el('p', { class: 'muted small' }, [tr('rulesFoot'), ' ', link('https://www.nu.ac.bd/uploads/2017/09/Bachelor-of-Honours-DegreeRevised-Regulation-2009-10.pdf', tr('source'))])
      ])
    ]));
  }
  function ruleBlock(h, keys) { return el('div', { class: 'rule' }, [el('h2', { text: tr(h) }), el('ul', null, keys.map(function (k) { return el('li', { text: tr(k) }); }))]); }

  /* ---------- menu ---------- */
  function setTheme(dark) {
    if (dark) document.documentElement.dataset.theme = 'dark'; else delete document.documentElement.dataset.theme;
    try { localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light'); } catch (e) {}
  }
  function toggleRow(label, options, current, pick) {
    return el('div', { class: 'menu-row' }, [el('span', { text: label }),
      el('div', { class: 'seg', role: 'group', 'aria-label': label }, options.map(function (o) {
        return el('button', { type: 'button', lang: o[2] || null, 'aria-pressed': String(current === o[0]), text: o[1], onclick: function () { pick(o[0]); openMenu(); } });
      }))]);
  }
  function openMenu() {
    var dark = document.documentElement.dataset.theme === 'dark';
    var body = [
      el('div', { class: 'menu-group' }, [
        toggleRow(tr('language'), [['en', 'English', 'en'], ['bn', 'বাংলা', 'bn']], state.lang, function (l) { state.lang = l; save(); render(); }),
        toggleRow(tr('themeLabel'), [['light', tr('light')], ['dark', tr('dark')]], dark ? 'dark' : 'light', function (t) { setTheme(t === 'dark'); })
      ]),
      el('button', { type: 'button', class: 'menu-link', onclick: openRules }, [
        icon('rules'), el('span', { class: 'menu-link-text' }, [el('b', { text: tr('rulesMenu') }), el('small', { text: tr('rulesMenuSub') })]), icon('next')
      ]),
      el('section', { class: 'menu-sec' }, [
        el('h3', { text: tr('backup') }), el('p', { class: 'muted', text: tr('backupSub') }),
        el('div', { class: 'row-actions' }, [
          btn(tr('exportJson'), exportJson, 'outline', 'download'),
          btn(tr('importJson'), function () { $('import-file').click(); }, 'outline', 'upload')
        ])
      ]),
      el('section', { class: 'menu-sec about' }, [
        el('h3', { text: tr('about') }),
        el('p', { text: tr('aboutBody') }),
        el('p', { text: tr('aboutBy') }),
        el('p', { text: tr('aboutFree') }),
        el('p', { class: 'muted', text: tr('aboutOff') }),
        el('div', { class: 'about-links' }, [link(REPO, tr('github')), el('button', { type: 'button', class: 'linkish', text: tr('install'), onclick: install })])
      ]),
      btn(tr('resetFresh'), openReset, 'outline danger', 'reset')
    ];
    openSheet(tr('menu'), body, null, 'drawer');
  }
  function openRules() {
    var box = el('div');
    viewRules(box);
    openSheet(tr('rulesMenu'), box, null, 'drawer', openMenu);
  }

  function openReset() {
    var pl = plan(), t = activeTerm(pl);
    var finish = function (fn) {
      var before = JSON.stringify(state);
      fn(); retakes = {}; state.planner = null; save(); closeSheet(); go('courses');
      toast(tr('resetDone'), function () { state = loadState(JSON.parse(before)); save(); render(); });
    };
    openSheet(tr('resetTitle'), [
      el('p', { class: 'muted', text: tr('resetAllSub') }),
      el('div', { class: 'row-actions stack' }, [
        btn(tr('resetTerm', { term: termLabel(t) }), function () { finish(function () { if (state.plans[pl.key]) delete state.plans[pl.key][t.id]; }); }, 'outline'),
        btn(tr('resetAll'), function () { finish(function () { state.plans = {}; state.quick = {}; }); }, 'outline danger')
      ])
    ], btn(tr('cancel'), closeSheet, 'quiet'));
  }

  /* ---------- export ---------- */
  function cardData() {
    var sm = summary();
    var isTerm = !!sm.term;
    var rows = isTerm
      ? termCourses(sm.pl, sm.term).map(function (c) {
          var g = C.gradeByLetter(c.letter);
          return { code: c.code || '', name: c.name, cr: num(c.credits), letter: c.letter, point: g ? g.point.toFixed(2) : '–', tier: tier(c.letter) };
        })
      : sm.rows.filter(function (r) { return r.gpa != null; }).map(function (r) {
          var ltr = C.letterFromGPA(r.gpa);
          return { label: r.label, cr: tr('cr', { n: num(r.credits) }), gpa: fmt(r.gpa), letter: ltr, tier: tier(ltr) };
        });
    var hasCum = !!(isTerm && sm.o && sm.o.gradedTermCount >= 2 && sm.o.cgpa != null);
    var slug = isTerm ? sm.term.id.replace(/[^a-z0-9]+/gi, '-').toLowerCase() : 'cumulative';
    return {
      mode: isTerm ? 'term' : 'all',
      title: planTitle(sm.pl),
      subtitle: sm.quick ? tr('quickMode') + ' · ' + progLabel(state.programme) : planSub(sm.pl) + (isTerm ? ' · ' + termLabel(sm.term) : ''),
      label: scoreLabel(sm),
      score: sm.cgpa,
      letter: sm.cgpa == null ? '' : C.letterFromGPA(sm.cgpa),
      classLabel: classLabel(C.nuClassFromCGPA(sm.cgpa)),
      credits: num(sm.credits) + ' / ' + tr('cr', { n: num(sm.total) }),
      cumulative: hasCum ? { label: tr('cumulative'), value: fmt(sm.o.cgpa) } : null,
      cols: isTerm
        ? [tr('code'), tr('courseName'), tr('credits'), tr('gradeMode'), tr('point')]
        : [tr('term'), tr('credits'), tr('gradeMode'), tr('gpa')],
      foot: tr('disclaimer'),
      site: SITE,
      lang: state.lang,
      filename: 'nu-cgpa-' + slug + '.png',
      rows: rows
    };
  }
  function saveCard() {
    var d = cardData(); if (d.score == null) { toast(tr('emptyScore')); return; }
    var ready = document.fonts ? (d.lang === 'bn'
      ? Promise.all([document.fonts.load('400 22px "SolaimanLipi"', 'অ'), document.fonts.load('700 32px "Tiro Bangla"', 'অ')])
      : Promise.all([document.fonts.load('600 22px "Hanken Grotesk"'), document.fonts.load('600 48px "Literata"')])) : Promise.resolve();
    ready.then(function () { CARD.download(d); }, function () { CARD.download(d); });
  }
  window.__exportCardDataUrl = function () { return CARD.render(cardData()); };

  function printSheet() {
    var sm = summary(), ps = clear($('print-sheet'));
    var hasCum = !!(sm.term && sm.o && sm.o.gradedTermCount >= 2 && sm.o.cgpa != null);
    ps.appendChild(el('div', { class: 'p-head' }, [el('span', { class: 'p-mark', text: 'NU' }), el('div', null, [
      el('h1', { text: sm.term ? tr('termResult', { term: termLabel(sm.term) }) : tr('printTitle') }),
      el('p', { text: planTitle(sm.pl) + ' · ' + planSub(sm.pl) + ' · ' + new Date().toLocaleDateString() })])]));
    ps.appendChild(el('p', { class: 'p-big', text: scoreLabel(sm) + ': ' + fmt(sm.cgpa) + ' / 4.00  ·  ' + classLabel(C.nuClassFromCGPA(sm.cgpa)) }));
    if (hasCum) ps.appendChild(el('p', { class: 'p-sub', text: tr('cumulative') + ': ' + fmt(sm.o.cgpa) + ' / 4.00  (' + num(sm.o.credits) + ' / ' + tr('cr', { n: num(sm.o.total) }) + ')' }));
    var table = function (head, rows) { return el('table', null, [el('thead', null, el('tr', null, head.map(function (h) { return el('th', { text: h }); }))), el('tbody', null, rows.map(function (r) { return el('tr', null, r.map(function (c) { return el('td', { text: c }); })); }))]); };
    if (!sm.term) ps.appendChild(table([tr('term'), tr('credits'), tr('gpa')], sm.rows.map(function (r) { return [r.label, num(r.credits), fmt(r.gpa)]; })));
    if (!sm.quick) {
      var all = gradedCourses(sm.pl);
      (sm.term ? [sm.term] : sm.pl.terms).forEach(function (t) {
        var lbl = termLabel(t), cs = all.filter(function (c) { return c.yearLabel === lbl; });
        if (!cs.length) return;
        ps.appendChild(el('h2', { text: lbl }));
        ps.appendChild(table([tr('code'), tr('courseName'), tr('credits'), tr('gradeMode'), tr('point')], cs.map(function (c) { return [c.code, c.name, num(c.credits), c.letter, C.gradeByLetter(c.letter).point.toFixed(2)]; })));
      });
    }
    ps.appendChild(el('div', { class: 'p-foot' }, [el('p', null, el('b', { text: SITE })), el('p', { text: tr('disclaimer') })]));
    window.print();
  }

  function exportJson() {
    var blob = new Blob([JSON.stringify({ app: 'nu-cgpa-calculator', version: '4.3.1', exportedAt: new Date().toISOString(), state: state }, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob), a = el('a', { href: url, download: 'nu-cgpa-backup.json' });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }
  $('import-file').addEventListener('change', function (e) {
    var f = e.target.files[0]; if (!f) return;
    f.text().then(function (txt) {
      var p = C.safeJsonParse(txt);
      if (p && p.state && typeof p.state === 'object') { state = loadState(p.state); retakes = {}; save(); closeSheet(); render(); toast(tr('imported')); }
      else { closeSheet(); toast(tr('importBad')); }
      e.target.value = '';
    });
  });

  function install() {
    if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt = null; return; }
    openSheet(tr('installTitle'), el('p', { text: tr('installHow') }), btn(tr('gotIt'), closeSheet, 'primary'));
  }

  var toastT;
  function toast(msg, undo) {
    var t = clear($('toast'));
    t.appendChild(el('span', { text: msg }));
    if (undo) t.appendChild(el('button', { type: 'button', class: 'toast-undo', text: tr('undo'), onclick: function () { t.hidden = true; undo(); } }));
    t.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, undo ? 6000 : 3600);
  }

  function render() {
    renderChrome();
    var root = clear($('view'));
    document.body.dataset.tab = state.tab;
    ({ courses: viewCourses, quick: viewQuick, plan: viewPlan, result: viewResult })[state.tab](root);
    if (lastTab !== state.tab) { root.classList.remove('enter'); void root.offsetWidth; root.classList.add('enter'); lastTab = state.tab; }
    renderScore();
    var on = root.querySelector('.term-chip[aria-pressed="true"], .scope[aria-pressed="true"]');
    if (on && on.parentNode.scrollWidth > on.parentNode.clientWidth) on.parentNode.scrollLeft = on.offsetLeft - 12;
  }

  $('menu-btn').addEventListener('click', openMenu);
  $('lang-btn').addEventListener('click', function () { state.lang = state.lang === 'bn' ? 'en' : 'bn'; save(); render(); });
  $('sheet').addEventListener('click', function (e) { if (e.target === $('sheet')) closeSheet(); });
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferredPrompt = e; });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () {}); });

  render();
})();
