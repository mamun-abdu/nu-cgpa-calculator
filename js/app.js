/* NU CGPA Calculator v4.0.0 */
(function () {
  'use strict';

  var S = window.NU_SYLLABUS, C = window.NUCalc, P = window.NUPrograms, I18N = window.NUI18n, CARD = window.NUCard;
  if (!S || !C || !P || !I18N) return;

  var STORAGE_KEY = 'nu-cgpa-v3';
  var THEME_KEY = 'nu-cgpa-theme';
  var TABS = ['courses', 'quick', 'plan', 'result', 'rules'];
  var OLD_NAV = { year: 'courses', cumulative: 'result', target: 'plan', scale: 'rules' };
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
    upload: 'M12 20V9m-5 5 5-5 5 5M5 4h14'
  };

  var state = loadState(readStored());
  var retakes = {};
  var deferredPrompt = null;
  var lastTab = null;

  function readStored() { try { return C.safeJsonParse(localStorage.getItem(STORAGE_KEY)); } catch (e) { return null; } }
  function save() { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {} }
  function tr(k, v) { return I18N.t(state.lang, k, v); }
  function $(id) { return document.getElementById(id); }

  function loadState(p) {
    var s = { lang: 'en', programme: 'honours', dept: 'statistics', track: {}, session: '2023-24', tab: 'courses',
      term: 'y1', inputMode: 'grade', plans: {}, quick: {}, planner: null };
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
    if (p.inputMode === 'marks') s.inputMode = 'marks';
    if (p.plans && typeof p.plans === 'object' && !Array.isArray(p.plans)) s.plans = p.plans;
    if (p.quick && typeof p.quick === 'object' && !Array.isArray(p.quick)) s.quick = p.quick;
    if (p.planner && typeof p.planner === 'object') s.planner = p.planner;
    return s;
  }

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
    if (term.official && !st.v4) { st.custom = []; st.v4 = 1; }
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
    if (state.programme === 'honours' && pl.syl) bits.push(state.session.replace('-', '–'), pl.syl.badge);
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
      (t.official && !st.v4 ? [] : st.custom || []).forEach(function (r, i) {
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
    return { pl: pl, cgpa: o.cgpa, credits: o.credits, total: o.total, failed: o.failed, o: o,
      rows: pl.terms.map(function (t, i) { var r = o.terms[i]; return { id: t.id, label: termLabel(t), credits: r.credits, total: r.total, gpa: r.gpa }; }) };
  }

  /* ---------- chrome ---------- */
  function renderChrome() {
    document.documentElement.lang = state.lang;
    $('brand-title').textContent = tr('appTitle');
    $('lang-btn').textContent = state.lang === 'en' ? 'বাংলা' : 'EN';
    $('lang-btn').setAttribute('aria-label', state.lang === 'en' ? 'বাংলায় দেখুন' : 'Switch to English');
    var tb = clear($('theme-btn'));
    tb.appendChild(icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon'));
    tb.setAttribute('aria-label', tr('theme'));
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

  function renderScore() {
    var sm = summary(), box = clear($('score'));
    var cls = C.nuClassFromCGPA(sm.cgpa);
    var term = null;
    if (state.tab === 'courses' && sm.pl.terms.length > 1) term = sm.rows.filter(function (r) { return r.id === state.term; })[0];
    box.appendChild(el('div', { class: 'score-main' }, [
      el('div', { class: 'score-num' }, [el('span', { class: 'score-label', text: sm.quick ? tr('quickMode') : tr('cgpa') }), el('strong', { text: fmt(sm.cgpa) })]),
      el('div', { class: 'score-side' }, [
        cls ? el('span', { class: 'class-tag cls-' + cls.id, text: classLabel(cls) }) : el('span', { class: 'score-hint', text: tr('emptyScore') }),
        el('span', { class: 'score-meta', text: num(sm.credits) + ' / ' + tr('cr', { n: num(sm.total) }) })
      ])
    ]));
    box.appendChild(ruler(sm.cgpa));
    box.appendChild(el('div', { class: 'ruler-scale', 'aria-hidden': 'true' }, ['0', '2.00', '3.00', '4.00'].map(function (x) { return el('span', { text: x }); })));
    if (term) box.appendChild(el('div', { class: 'score-term' }, [el('span', { text: term.label + ' ' + tr('gpa') }), el('b', { text: fmt(term.gpa) })]));
    if (sm.failed) box.appendChild(el('p', { class: 'score-warn', text: tr('failNote', { n: sm.failed }) }));
    if (sm.cgpa != null && sm.cgpa >= 3.75 && !sm.failed) box.appendChild(el('p', { class: 'score-note', text: tr('distinction') }));
    var list = el('ol', { class: 'score-list' });
    sm.rows.forEach(function (r) {
      list.appendChild(el('li', { class: r.id && r.id === state.term && state.tab === 'courses' ? 'on' : '' }, [el('span', { text: r.label }), el('span', { class: 'dim', text: tr('cr', { n: num(r.total || r.credits) }) }), el('b', { text: fmt(r.gpa) })]));
    });
    box.appendChild(list);
    box.appendChild(el('div', { class: 'score-actions' }, [
      btn(tr('saveCard'), saveCard, 'light', 'download'),
      btn(tr('printPdf'), printSheet, 'ghost-light', 'print')
    ]));
    if (term) {
      var chip = document.querySelector('.term-chip[data-id="' + term.id + '"] b');
      if (chip) chip.textContent = fmt(term.gpa);
      var idx = sm.pl.terms.map(function (t) { return t.id; }).indexOf(term.id);
      var cnt = $('graded-count');
      if (cnt) cnt.textContent = tr('gradedOf', { a: sm.o.terms[idx].graded, b: sm.o.terms[idx].count });
    }
  }

  /* ---------- programme picker ---------- */
  function pickerBar(pl) {
    return el('button', { type: 'button', class: 'picker', onclick: openPicker, 'aria-haspopup': 'dialog' }, [
      el('span', { class: 'picker-text' }, [el('b', { text: planTitle(pl) }), el('small', { text: planSub(pl) })]),
      el('span', { class: 'picker-cta' }, [tr('change'), icon('chevron')])
    ]);
  }

  function openSheet(title, body, foot) {
    var d = clear($('sheet'));
    d.appendChild(el('div', { class: 'sheet-head' }, [el('h2', { text: title }), el('button', { type: 'button', class: 'icon-btn', 'aria-label': tr('close'), onclick: closeSheet }, icon('x'))]));
    d.appendChild(el('div', { class: 'sheet-body' }, body));
    if (foot) d.appendChild(el('div', { class: 'sheet-foot' }, foot));
    if (!d.open) d.showModal();
    return d;
  }
  function closeSheet() { $('sheet').close(); }

  function setProgramme(p) {
    state.programme = p;
    if (p !== 'custom' && state.dept === '__custom__') state.dept = 'statistics';
    if (p === 'custom' && state.dept !== '__custom__' && !state.plans[state.dept + '|custom:custom']) state.dept = '__custom__';
    retakes = {}; state.planner = null; save(); render(); openPicker();
  }

  function openPicker() {
    var body = [];
    body.push(el('div', { class: 'prog-grid', role: 'group', 'aria-label': tr('programme') }, P.PROGRAMMES.map(function (p) {
      return el('button', { type: 'button', class: 'prog', 'aria-pressed': String(state.programme === p), text: progLabel(p), onclick: function () { setProgramme(p); } });
    })));
    var tracks = P.tracksFor(state.programme);
    if (tracks) {
      body.push(el('div', { class: 'opt-list' }, Object.keys(tracks).map(function (id) {
        var pl = P.buildPlan(S, { programme: state.programme, track: id });
        var tot = pl.terms.reduce(function (s, t) { return s + t.credits; }, 0);
        return el('button', { type: 'button', class: 'opt', 'aria-pressed': String(trackId() === id), onclick: function () {
          state.track[state.programme] = id; retakes = {}; state.planner = null; save(); render(); closeSheet();
        } }, [el('span', { text: tracks[id].name }), el('small', { text: tr('cr', { n: num(tot) }) })]);
      })));
    } else if (state.programme !== 'custom') {
      if (state.programme === 'honours') {
        var sel = el('select', { class: 'input', onchange: function (e) { state.session = e.target.value; retakes = {}; state.planner = null; save(); render(); openPicker(); } },
          C.NU_SESSIONS.map(function (s) { return el('option', { value: s, text: s.replace('-', '–') + ' (' + C.resolveSyllabusForSession('honours', state.dept, s).badge + ')' }); }));
        sel.value = state.session;
        body.push(field(tr('sessionLabel'), sel));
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
            state.dept = d.id; retakes = {}; state.planner = null; save(); render(); closeSheet();
          } }, [el('span', { text: d.name }), el('small', { text: manual ? tr('manualTag') : d.faculty })]));
        });
      };
      body.push(el('input', { type: 'search', class: 'input', placeholder: tr('searchDeptPh'), 'aria-label': tr('searchDeptTitle'), oninput: function (e) { draw(e.target.value); } }));
      draw('');
      body.push(list);
    }
    openSheet(tr('programme'), body, btn(tr('done'), closeSheet, 'primary'));
  }

  /* ---------- courses ---------- */
  function gradePills(current, onpick, label, letters) {
    var wrap = el('div', { class: 'pills' + (letters ? ' pills-auto' : ''), role: 'group', 'aria-label': label });
    (letters || C.GRADES.map(function (g) { return g.letter; })).forEach(function (l) {
      var b = el('button', { type: 'button', class: 'pill' + (l === 'F' ? ' pill-f' : ''), 'aria-pressed': String(current === l), text: l,
        onclick: function () {
          var next = b.getAttribute('aria-pressed') === 'true' ? '' : l;
          Array.prototype.forEach.call(wrap.children, function (c) { c.setAttribute('aria-pressed', String(c.textContent === next)); });
          onpick(next);
        } });
      wrap.appendChild(b);
    });
    return wrap;
  }

  function marksInput(value, full, onchange, label) {
    var out = el('output', { class: 'marks-out' });
    var show = function (v) { var g = C.gradeFromMarks(v, full); out.textContent = g ? g.letter : (v ? '!' : '–'); out.classList.toggle('bad', !!v && (!g || g.letter === 'F')); return g; };
    show(value);
    return el('div', { class: 'marks' }, [numInput(value, function (v) { var g = show(v); onchange(v, g ? g.letter : ''); }, { placeholder: '0–' + full, 'aria-label': label }), out]);
  }

  function courseRow(c, st) {
    var meta = [c.code, c.nonCredit ? tr('nonCredit') : tr('cr', { n: c.credits })].filter(Boolean).join('  ');
    var row = el('li', { class: 'course' + (st.g[c.code] ? ' graded' : '') });
    row.appendChild(el('div', { class: 'course-head' }, [el('span', { class: 'course-name', text: c.name }), el('span', { class: 'course-meta', text: meta })]));
    if (c.nonCredit) return row;
    var set = function (l) { if (l) st.g[c.code] = l; else delete st.g[c.code]; row.classList.toggle('graded', !!l); save(); renderScore(); };
    if (state.inputMode === 'marks') row.appendChild(marksInput(st.m[c.code] || '', c.marks || 100, function (v, l) { st.m[c.code] = v; set(l); }, c.name));
    else row.appendChild(gradePills(st.g[c.code] || '', function (l) { delete st.m[c.code]; set(l); }, c.name));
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
    var row = el('li', { class: 'course custom' + (r.letter ? ' graded' : '') });
    var set = function (l) { r.letter = l; row.classList.toggle('graded', !!l); save(); renderScore(); };
    row.appendChild(el('div', { class: 'custom-head' }, [
      el('input', { type: 'text', class: 'input name', value: r.name || '', placeholder: tr('courseName'), 'aria-label': tr('courseName'), oninput: function (e) { r.name = e.target.value; save(); } }),
      numInput(r.credits, function (v) { r.credits = v; save(); renderScore(); }, { class: 'input num cr-in', 'aria-label': tr('credits'), placeholder: 'cr' }),
      el('button', { type: 'button', class: 'icon-btn', 'aria-label': tr('remove'), onclick: function () { st.custom.splice(i, 1); retakes = {}; save(); render(); } }, icon('x'))
    ]));
    if (state.inputMode === 'marks') row.appendChild(marksInput(r.marks || '', 100, function (v, l) { r.marks = v; set(l); }, r.name || tr('courseName')));
    else row.appendChild(gradePills(r.letter || '', function (l) { r.marks = ''; set(l); }, r.name || tr('courseName')));
    return row;
  }

  function viewCourses(root) {
    var pl = plan(), t = activeTerm(pl), st = store(pl, t), o = overall(pl);
    root.appendChild(pickerBar(pl));
    if (pl.terms.length > 1) {
      var strip = el('div', { class: 'terms' + (pl.terms.length <= 4 ? ' fit' : ''), role: 'group', 'aria-label': tr('term') });
      pl.terms.forEach(function (x, i) {
        strip.appendChild(el('button', { type: 'button', class: 'term-chip', 'data-id': x.id, 'aria-pressed': String(x.id === t.id),
          onclick: function () { state.term = x.id; save(); render(); } }, [el('span', { text: termLabel(x, true) }), el('b', { text: fmt(o.terms[i].gpa) })]));
      });
      root.appendChild(strip);
    }
    var idx = pl.terms.indexOf(t), res = o.terms[idx];
    root.appendChild(el('div', { class: 'view-head' }, [
      el('div', null, [el('h1', { text: termLabel(t) }), el('p', { class: 'muted' }, [tr('cr', { n: num(res.total) }) + ', ', el('span', { id: 'graded-count', text: tr('gradedOf', { a: res.graded, b: res.count }) })])]),
      el('div', { class: 'seg', role: 'group' }, ['grade', 'marks'].map(function (m) {
        return el('button', { type: 'button', 'aria-pressed': String(state.inputMode === m), text: tr(m + 'Mode'), onclick: function () { state.inputMode = m; save(); render(); } });
      }))
    ]));

    if (t.official && t.official.note) root.appendChild(el('p', { class: 'notice', text: t.official.note }));
    if (!t.official) root.appendChild(el('p', { class: 'notice' }, [tr(pl.note || 'manualYear'), pl.src ? ' ' : '', pl.src ? link(pl.src, tr('source')) : null]));

    var sheet = el('div', { class: 'ledger' });
    if (t.official) officialItems(sheet, t.official.items, st, 'g');
    if (st.custom.length) sheet.appendChild(el('ul', { class: 'courses' }, st.custom.map(function (r, i) { return customRow(r, st, i); })));
    sheet.appendChild(el('div', { class: 'ledger-foot' }, [
      btn(tr('addCourse'), function () {
        st.custom.push({ name: '', credits: t.kind === 'sem' ? '3' : '4', letter: '', marks: '' }); save(); render();
        var names = document.querySelectorAll('.custom .name'); if (names.length) names[names.length - 1].focus();
      }, 'quiet', 'plus'),
      t.official ? btn(tr('pasteResult'), openPaste, 'quiet') : null,
      btn(tr('sample'), function () { sample(t, st); }, 'quiet'),
      btn(tr('clear'), function () { delete state.plans[pl.key][t.id]; retakes = {}; save(); render(); }, 'quiet danger')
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
      st.m[c.code] = String(Math.round((C.gradeByLetter(st.g[c.code]).min + 2) / 100 * (c.marks || 100)));
    });
    st.custom.forEach(function (r, i) { r.letter = s[i % s.length]; r.marks = String(C.gradeByLetter(r.letter).min + 2); });
    save(); render();
  }

  function openPaste() {
    var ta = el('textarea', { class: 'input', rows: 8, placeholder: '213601  Introductory Statistics  4  A+', 'aria-label': tr('pasteTitle') });
    var msg = el('p', { class: 'muted', text: tr('pasteSub') });
    openSheet(tr('pasteTitle'), [msg, ta], [btn(tr('cancel'), closeSheet, 'outline'), btn(tr('pasteApply'), function () {
      var parsed = C.parseNuResultText(ta.value);
      if (!parsed.matched) { msg.textContent = tr('pasteNone'); return; }
      var pl = plan(), t = activeTerm(pl), st = store(pl, t), n = 0;
      C.resolveCourses(t.official.items, st.sel).forEach(function (c) { if (!c.nonCredit && parsed.grades[c.code]) { st.g[c.code] = parsed.grades[c.code]; delete st.m[c.code]; n++; } });
      if (!n) { msg.textContent = tr('pasteMiss', { n: parsed.matched }); return; }
      save(); closeSheet(); render(); toast(tr('pasteDone', { n: n }));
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

    var o = overall(pl);
    var extra = o.terms.filter(function (r) { return r.source === 'typed'; }).map(function (r) { return { credits: r.credits, points: r.points }; });
    var sim = C.simulateRetakes(gradedCourses(pl), retakes, pl.rule, extra);
    var ruleKey = pl.rule === 'bba' ? 'ruleBba' : pl.rule === 'ece' ? 'ruleEce' : 'ruleStandard';
    root.appendChild(el('div', { class: 'view-head gap' }, [el('div', null, [el('h2', { text: tr('retakeTitle') }), el('p', { class: 'muted', text: tr('retakeSub') })]),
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
        el('div', { class: 'course-head' }, [el('span', { class: 'course-name', text: c.name }), el('span', { class: 'course-meta' }, [c.yearLabel + ', ' + tr('cr', { n: c.credits }) + '  ', el('b', { class: 'old-grade', text: c.letter })])]),
        gradePills(retakes[c.id] || '', function (l) { if (l) retakes[c.id] = l; else delete retakes[c.id]; render(); }, c.name, c.options)
      ]);
    }))));
  }

  /* ---------- result ---------- */
  function viewResult(root) {
    var sm = summary();
    root.appendChild(pickerBar(sm.pl));
    root.appendChild(el('div', { class: 'view-head' }, el('h1', { text: tr('resultTitle') })));
    root.appendChild(el('div', { class: 'ledger' }, el('table', { class: 'table' }, [
      el('thead', null, el('tr', null, [el('th', { text: tr('term') }), el('th', { class: 'r', text: tr('credits') }), el('th', { class: 'r', text: tr('gpa') }), el('th', { class: 'r', text: tr('gradeMode') })])),
      el('tbody', null, sm.rows.map(function (r) {
        return el('tr', null, [
          el('td', null, el('button', { type: 'button', class: 'linkish', text: r.label, onclick: function () { state.term = r.id; go('courses'); } })),
          el('td', { class: 'r', text: num(r.credits) + ' / ' + num(r.total) }), el('td', { class: 'r', text: fmt(r.gpa) }), el('td', { class: 'r', text: r.gpa == null ? '–' : C.letterFromGPA(r.gpa) })]);
      }))
    ])));
    root.appendChild(el('div', { class: 'row-actions stack mobile-only' }, [btn(tr('saveCard'), saveCard, 'primary', 'download'), btn(tr('printPdf'), printSheet, 'outline', 'print')]));
    root.appendChild(el('div', { class: 'view-head gap' }, el('div', null, [el('h2', { text: tr('backup') }), el('p', { class: 'muted', text: tr('backupSub') })])));
    root.appendChild(el('div', { class: 'row-actions' }, [
      btn(tr('exportJson'), exportJson, 'outline', 'download'),
      btn(tr('importJson'), function () { $('import-file').click(); }, 'outline', 'upload'),
      btn(tr('install'), install, 'outline'),
      btn(tr('resetPlan'), function () { if (window.confirm(tr('resetAsk'))) { delete state.plans[sm.pl.key]; delete state.quick[sm.pl.key]; retakes = {}; state.planner = null; save(); render(); } }, 'quiet danger')
    ]));
  }

  /* ---------- rules ---------- */
  function viewRules(root) {
    root.appendChild(el('div', { class: 'view-head' }, el('h1', { text: tr('rulesTitle') })));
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

  /* ---------- export ---------- */
  function cardData() {
    var sm = summary();
    return { title: planTitle(sm.pl), subtitle: sm.quick ? tr('quickMode') + ', ' + progLabel(state.programme) : planSub(sm.pl),
      label: tr('cgpa'), score: sm.cgpa, letter: sm.cgpa == null ? '' : C.letterFromGPA(sm.cgpa), classLabel: classLabel(C.nuClassFromCGPA(sm.cgpa)),
      credits: num(sm.credits) + ' / ' + tr('cr', { n: num(sm.total) }), foot: tr('unofficial'),
      rows: sm.rows.filter(function (r) { return r.gpa != null; }).map(function (r) { return { label: r.label, cr: tr('cr', { n: num(r.credits) }), gpa: fmt(r.gpa) }; }) };
  }
  function saveCard() { var d = cardData(); if (d.score == null) { toast(tr('emptyScore')); return; } CARD.download(d); }
  window.__exportCardDataUrl = function () { return CARD.render(cardData()); };

  function printSheet() {
    var sm = summary(), ps = clear($('print-sheet'));
    ps.appendChild(el('h1', { text: tr('printTitle') }));
    ps.appendChild(el('p', { text: planTitle(sm.pl) + ', ' + planSub(sm.pl) + ', ' + new Date().toLocaleDateString() }));
    ps.appendChild(el('p', { class: 'p-big', text: tr('cgpa') + ' ' + fmt(sm.cgpa) + ' / 4.00   ' + classLabel(C.nuClassFromCGPA(sm.cgpa)) }));
    var table = function (head, rows) { return el('table', null, [el('thead', null, el('tr', null, head.map(function (h) { return el('th', { text: h }); }))), el('tbody', null, rows.map(function (r) { return el('tr', null, r.map(function (c) { return el('td', { text: c }); })); }))]); };
    ps.appendChild(table([tr('term'), tr('credits'), tr('gpa')], sm.rows.map(function (r) { return [r.label, num(r.credits), fmt(r.gpa)]; })));
    if (!sm.quick) {
      var all = gradedCourses(sm.pl);
      sm.pl.terms.forEach(function (t) {
        var lbl = termLabel(t), cs = all.filter(function (c) { return c.yearLabel === lbl; });
        if (!cs.length) return;
        ps.appendChild(el('h2', { text: lbl }));
        ps.appendChild(table(['Code', tr('courseName'), tr('credits'), tr('gradeMode'), tr('point')], cs.map(function (c) { return [c.code, c.name, num(c.credits), c.letter, C.gradeByLetter(c.letter).point.toFixed(2)]; })));
      });
    }
    ps.appendChild(el('p', { class: 'p-foot', text: tr('printFoot') }));
    window.print();
  }

  function exportJson() {
    var blob = new Blob([JSON.stringify({ app: 'nu-cgpa-calculator', version: '4.0.0', exportedAt: new Date().toISOString(), state: state }, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob), a = el('a', { href: url, download: 'nu-cgpa-backup.json' });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }
  $('import-file').addEventListener('change', function (e) {
    var f = e.target.files[0]; if (!f) return;
    f.text().then(function (txt) {
      var p = C.safeJsonParse(txt);
      if (p && p.state && typeof p.state === 'object') { state = loadState(p.state); retakes = {}; save(); render(); toast(tr('imported')); }
      else toast(tr('importBad'));
      e.target.value = '';
    });
  });

  function install() {
    if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt = null; return; }
    openSheet(tr('installTitle'), el('p', { text: tr('installHow') }), btn(tr('gotIt'), closeSheet, 'primary'));
  }

  var toastT;
  function toast(msg) { var t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 2600); }

  function render() {
    renderChrome();
    var root = clear($('view'));
    document.body.dataset.tab = state.tab;
    ({ courses: viewCourses, quick: viewQuick, plan: viewPlan, result: viewResult, rules: viewRules })[state.tab](root);
    if (lastTab !== state.tab) { root.classList.remove('enter'); void root.offsetWidth; root.classList.add('enter'); lastTab = state.tab; }
    renderScore();
    var on = root.querySelector('.term-chip[aria-pressed="true"]');
    if (on && on.parentNode.scrollWidth > on.parentNode.clientWidth) on.parentNode.scrollLeft = on.offsetLeft - 12;
  }

  $('lang-btn').addEventListener('click', function () { state.lang = state.lang === 'en' ? 'bn' : 'en'; save(); render(); });
  $('theme-btn').addEventListener('click', function () {
    var dark = document.documentElement.dataset.theme !== 'dark';
    if (dark) document.documentElement.dataset.theme = 'dark'; else delete document.documentElement.dataset.theme;
    try { localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light'); } catch (e) {}
    renderChrome();
  });
  $('sheet').addEventListener('click', function (e) { if (e.target === $('sheet')) closeSheet(); });
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferredPrompt = e; });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () {}); });

  render();
})();
