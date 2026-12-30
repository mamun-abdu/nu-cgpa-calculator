/* Programme structures: which terms exist, their credits, and where the courses come from. */
(function (root) {
  'use strict';
  var C = typeof module !== 'undefined' && module.exports ? require('./calc.js') : root.NUCalc;

  var SRC = {
    degree: 'https://www.nu.ac.bd/uploads/2018/01/Bachelor-of-Pass-Degree-Regulation-2013-2014.pdf',
    bba: 'https://www.aift.edu.bd/syllabus/BBA%20Syllabus%20%26%20Regulation%202017-2018_pub_date_20032018.pdf',
    ece: 'https://www.nu.ac.bd/uploads/2018/syllabus_2019/BSc%20(Honours)%20in%20Electronics%20and%20Communication%20Engineering%20(ECE)_pub_date_03072019.pdf',
    bed: 'https://www.nu.ac.bd/uploads/notices/Bachelor_of_Education_Regulation-10_July_2024.pdf',
    mba: 'https://www.nu.ac.bd/uploads/2018/syllabus_2019/MBA%20Regulations%20%26%20Syllabus%20(Final)_pub_date_03072019.pdf',
    llb: 'https://www.nlcdhaka.com/academic/pastquestions',
    honours: 'https://www.nu.ac.bd/syllabus-honours.php',
    masters: 'https://www.nu.ac.bd/syllabus-masters.php',
    prelim: 'https://www.nu.ac.bd/preliminary-to-masters.php',
    professional: 'https://www.nu.ac.bd/syllabus-professionals.php',
    codes2026: 'https://www.nu.ac.bd/uploads/notices/notice_6229_pub_date_30112026.pdf'
  };

  // Full list shown under About. [i18n key, [[label, url], ...]]
  var SOURCES = [
    ['srcRules', [
      ['Honours consolidated result rule', 'https://results.nu.ac.bd/Hon_consolidated_result_rule.pdf'],
      ['Honours Degree (Revised) Regulation', 'https://www.nu.ac.bd/uploads/2017/09/Bachelor-of-Honours-DegreeRevised-Regulation-2009-10.pdf'],
      ['Masters Programme Regulation', 'https://www.nu.ac.bd/uploads/2018/01/1The-Masters-Program-Regulation_pub_date_05042016.pdf'],
      ['Preliminary to Masters Regulation', 'https://www.nu.ac.bd/uploads/2018/01/1-Preliminary-to-Masters-Program-Regulation.pdf']
    ]],
    ['progHonours', [
      ['NU Honours syllabus index (2024–25 onward)', SRC.honours],
      ['Revised 7-digit course codes, 1st Year (30 Nov 2026)', SRC.codes2026],
      ['Revised compulsory course codes (25 Feb 2026)', 'https://www.nu.ac.bd/uploads/notices/notice_1858_pub_date_25022026.pdf'],
      ['2013–14 syllabus, 1st Year (ZIP)', 'https://www.nu.ac.bd/uploads/Honours%20Syllabus%202013-2014/1st%20Year%20Honours%20Syllabus%202013-2014.zip'],
      ['2013–14 syllabus, 2nd Year (ZIP)', 'https://www.nu.ac.bd/uploads/Honours%20Syllabus%202013-2014/2nd%20Year%20Honours%20Syllabus%202013-2014.zip'],
      ['2013–14 syllabus, 3rd Year (ZIP)', 'https://www.nu.ac.bd/uploads/Honours%20Syllabus%202013-2014/3rd%20Year%20Honours%20Syllabus%202013-2014.zip'],
      ['2013–14 syllabus, 4th Year (ZIP)', 'https://www.nu.ac.bd/uploads/Honours%20Syllabus%202013-2014/4th%20Year%20Honours%20Syllabus%202013-2014.zip']
    ]],
    ['srcMasters', [
      ['Masters Final syllabus 2013–14 (ZIP)', 'https://www.nu.ac.bd/uploads/2018/01/2-Masters-Final-2013-14pub_date_14122015.zip'],
      ['Preliminary to Masters revised syllabus, 2021 (RAR)', 'https://www.nu.ac.bd/uploads/2018/Masters%20Syllabus%20%28Preliminary%29%202016-17%2023.032021.rar'],
      ['Revised Islamic History and Culture codes, 2019', 'https://www.nu.ac.bd/uploads/2018/syllabus_pub_date_29102019.pdf']
    ]],
    ['progDegree', [
      ['Bachelor (Pass) Regulation 2013–14', SRC.degree],
      ['Degree (Pass) syllabus index', 'https://www.nu.ac.bd/syllabus-degree-pass.php']
    ]],
    ['progProfessional', [
      ['CSE syllabus 2017–18 (ZIP)', 'https://www.nu.ac.bd/uploads/2018/Computer%20Science%20and%20Engineering,%20CSE%20%28Hon%27s%29%20Syllabus%202017-2018.zip'],
      ['ECE syllabus 2019–20', SRC.ece],
      ['BBA regulation 2017–18 (college copy)', SRC.bba],
      ['B.Ed regulation 2024', SRC.bed],
      ['MBA (Professional) 2017–18', SRC.mba],
      ['LL.B subject list (National Law College)', SRC.llb],
      ['NU professional syllabus index', SRC.professional]
    ]]
  ];

  var RESULT_PAGES = { honours: 'honours', masters: 'masters', prelim: 'masters', degree: 'degree', professional: 'professional' };
  function resultUrl(programme) { return 'https://results.nu.ac.bd/' + (RESULT_PAGES[programme] || ''); }

  // Source link for one term: the official file, a department fallback, or the NU index.
  function termSource(plan, term, programme) {
    if (term.official && term.official.source) {
      var ext = (String(term.official.source).match(/\.(pdf|zip|rar|docx?)$/i) || [])[1];
      var kind = /nu\.ac\.bd/.test(term.official.source) ? (ext && ext.toLowerCase() === 'pdf' ? 'pdf' : 'file') : 'ref';
      return { url: term.official.source, kind: kind };
    }
    if (plan.src) return { url: plan.src, kind: /nu\.ac\.bd/.test(plan.src) ? 'pdf' : 'ref' };
    var page = SRC[programme];
    return page ? { url: page, kind: 'index' } : null;
  }

  function rows(spec) {
    var out = [];
    spec.forEach(function (s) {
      for (var i = 0; i < (s.n || 1); i++) out.push({ name: s.name + (s.n > 1 ? ' ' + (i + 1) : ''), credits: String(s.cr), letter: '', marks: '' });
    });
    return out;
  }

  var COMPULSORY = ['History of the Emergence of Independent Bangladesh', 'Bangla National Language', 'English (Compulsory)'];
  function degreeTerms(science) {
    return [0, 1, 2].map(function (y) {
      var list = [{ name: COMPULSORY[y], cr: 4 }];
      for (var s = 1; s <= 3; s++) {
        list.push({ name: 'Subject ' + s + ', paper ' + (y * 2 + 1), cr: 4 });
        list.push({ name: 'Subject ' + s + ', paper ' + (y * 2 + 2), cr: 4 });
      }
      if (science && y === 2) for (var p = 1; p <= 3; p++) list.push({ name: 'Subject ' + p + ', practical', cr: 4 });
      return { id: 'y' + (y + 1), kind: 'year', n: y + 1, credits: science && y === 2 ? 40 : 28, template: list };
    });
  }

  function semesters(list) {
    return list.map(function (s, i) {
      return { id: 's' + (i + 1), kind: 'sem', n: i + 1, credits: s.credits, template: s.rows, group: 'year' + Math.ceil((i + 1) / 2) };
    });
  }
  function generic(cr, each, extra) {
    var n = Math.floor(cr / each), rest = cr - n * each;
    var spec = [{ name: 'Course', cr: each, n: n }];
    if (rest > 0) spec.push({ name: 'Course ' + (n + 1), cr: rest });
    return { credits: cr, rows: spec.concat(extra || []) };
  }

  var DEGREE = {
    ba: { name: 'B.A. (Pass)', terms: degreeTerms(false) },
    bss: { name: 'B.S.S. (Pass)', terms: degreeTerms(false) },
    bbs: { name: 'B.B.S. (Pass)', terms: degreeTerms(false) },
    bsc: { name: 'B.Sc. (Pass)', terms: degreeTerms(true) }
  };

  var bbaBase = { name: 'Course', cr: 3, n: 5 };
  var PRO = {
    bba: { name: 'BBA (Professional)', src: SRC.bba, rule: 'bba', note: 'tplBba', terms: semesters([1, 2, 3, 4, 5, 6, 7, 8].map(function (i) {
      if (i === 6) return { credits: 18, rows: [bbaBase, { name: 'Viva voce', cr: 3 }] };
      if (i === 8) return { credits: 18, rows: [bbaBase, { name: 'Project report', cr: 2 }, { name: 'Defense', cr: 1 }] };
      return { credits: 15, rows: [bbaBase] };
    })) },
    cse: { name: 'CSE (Professional)', rule: 'standard', official: 'cse' },
    ece: { name: 'ECE', src: SRC.ece, rule: 'ece', official: 'ece' },
    bed: { name: 'B.Ed', src: SRC.bed, rule: 'standard', note: 'tplBed', terms: semesters([
      { credits: 22, rows: [{ name: 'Core course', cr: 4, n: 3 }, { name: 'Teaching subject', cr: 4, n: 2 }, { name: 'Teaching Practice-1', cr: 2 }] },
      { credits: 26, rows: [{ name: 'Core course', cr: 4, n: 3 }, { name: 'Elective subject', cr: 4 }, { name: 'Teaching Practice-2', cr: 4 }, { name: 'Comprehensive exam', cr: 2 }, { name: 'Final teaching practice', cr: 2 }, { name: 'Viva voce', cr: 2 }] }
    ]) },
    mba: { name: 'MBA (Professional)', src: SRC.mba, rule: 'standard', note: 'tplMba', terms: semesters([
      { credits: 15, rows: [{ name: 'Common course', cr: 3, n: 5 }] },
      { credits: 21, rows: [{ name: 'Major course', cr: 3, n: 5 }, { name: 'Project report', cr: 3 }, { name: 'Viva voce with defense', cr: 3 }] }
    ]) },
    llb: { name: 'LL.B', src: SRC.llb, rule: 'standard', note: 'tplLlb', terms: [
      { id: 'p1', kind: 'part', n: 1, credits: 28, template: [{ name: 'Paper', cr: 4, n: 7 }] },
      { id: 'p2', kind: 'part', n: 2, credits: 32, template: [{ name: 'Paper', cr: 4, n: 8 }] }
    ] },
    other: { name: 'Other professional course', rule: 'standard', note: 'tplOther', terms: semesters([1, 2, 3, 4, 5, 6, 7, 8].map(function () { return generic(15, 3); })) }
  };

  var ECE = [[["510801","English",3],["510803","Physics(Electricity, Magnetism and Optics)",3],["510804","Physics Lab",1.5],["510805","Differential and Integral Calculus",3],["510807","Electrical Circuits",3],["510808","Electrical Circuits Lab",1.5],["510809","Structured Programming Language",3],["510810","Structured Programming Language Lab",1.5]],
    [["510821","Linear Algebra",3],["510823","History of the Emergence of Independent Bangladesh",3],["510825","Modern Physics, Heat and Thermodynamics",3],["510827","Electronic Circuits-I",3],["510828","Electronic Circuits-I Lab",1.5],["510829","Digital Electronics",3],["510830","Digital Electronics Lab",1.5]],
    [["520801","Differential Equations and Complex Variables",3],["520803","Electrical Circuits-II",3],["520804","Electrical Circuits-II Lab",1.5],["520805","Electronic Circuits-II",3],["520806","Electronic Circuits-II Lab",1.5],["520807","Instrumentation and Measurements",3],["520809","Statistics and Probability",3]],
    [["520821","Engineering Mathematics (Fourier, Laplace and Vector Analysis)",3],["520823","Fundamentals of Communications",3],["520824","Fundamentals of Communications Lab",1.5],["520825","Signals and Systems",3],["520827","Computer Organization and Architecture",3],["520828","Engineering Design using AutoCAD",1.5],["520829","Numerical Analysis",3]],
    [["530801","Electromagnetic Fields and Waves",3],["530803","Digital Signal Processing",3],["530805","Microprocessors and Assembly Language",3],["530806","Microprocessors and Assembly Language Lab",1.5],["530807","Data Communications",3],["530808","Data Communications Lab",1.5],["530809","Electronic Materials",3]],
    [["530821","Optical Fiber Communication",3],["530823","Microwave Engineering",3],["530825","Power Electronics",3],["530826","Power Electronics Lab",1.5],["530827","Antenna and Propagation",3],["530829","Computer Peripherals and Interfacing",3],["530830","Computer Peripherals and Interfacing Lab",1.5]],
    [["540801","Multimedia Communication",3],["540803","Mobile and Wireless Communication Systems",3],["540805","Control Systems",3],["540806","Control Systems Lab",1.5],["540807","Computer Networks",3],["540808","Computer Networks Lab",1.5],["540809","Industrial Management and Professionalism",3],["540810","Project (to be started)",1.5]],
    [["540821","Computer Network Security",3],["540823","Information Systems Management",3],["540825","Neural Networks and Deep Learning",3],["540827","Digital Image Processing",3],["540829","Information Theory and Coding",3],["540831","Biomedical Instrumentation",3],["540833","Radar and Navigation",3],["540835","Radio and Television Engineering",3],["540837","VLSI Technology",3],["540839","Bioinformatics",3],["540840","Project",3]]];

  function eceSemesters() {
    return ECE.map(function (list, i) {
      var items = list.map(function (c) { return { code: c[0], name: c[1], credits: c[2], marks: null }; });
      if (i === 7) {
        var opt = items.slice(2, 10).map(function (c) { return { label: c.name, items: [c] }; });
        items = items.slice(0, 2).concat([{ group: 'Optional courses (any two)', pick: 2, options: opt }, items[10]]);
      }
      var total = C.yearCredits(items);
      return { id: 's' + (i + 1), kind: 'sem', n: i + 1, credits: total, group: 'year' + Math.ceil((i + 1) / 2),
        official: { source: SRC.ece, totalCredits: total, items: items } };
    });
  }

  var PROGRAMMES = ['honours', 'masters', 'prelim', 'degree', 'professional', 'custom'];

  function tracksFor(programme) {
    if (programme === 'degree') return DEGREE;
    if (programme === 'professional') return PRO;
    return null;
  }

  function honoursSource(S, syl) {
    return (syl === '2024' ? S.honours2024 : syl === '2017' ? S.honours2017 : S.honours) || {};
  }

  function cseSemesters(S) {
    var src = S.honours2017.cse, out = [];
    for (var y = 1; y <= 4; y++) {
      var yr = src['y' + y];
      for (var k = 0; k < 2; k++) {
        var sem = (y - 1) * 2 + k + 1;
        var items = yr.items.filter(function (it) {
          return (it.group ? it.options[0].items[0].semester : it.semester) === sem;
        });
        var total = C.yearCredits(items);
        out.push({ id: 's' + sem, kind: 'sem', n: sem, credits: total, group: 'year' + y,
          official: { source: yr.source, file: yr.file, totalCredits: total, items: items } });
      }
    }
    return out;
  }

  // Returns the plan for a selection: { key, terms: [{id, kind, n, credits, official?, template?}], rule, note, src }.
  function buildPlan(S, sel) {
    var prog = sel.programme, dept = sel.dept;
    if (prog === 'degree') {
      var d = DEGREE[sel.track] || DEGREE.ba;
      return { key: (DEGREE[sel.track] ? sel.track : 'ba') + '|degree:2013', terms: d.terms, rule: 'standard', note: 'tplDegree', src: SRC.degree, title: d.name };
    }
    if (prog === 'professional') {
      var tid = PRO[sel.track] ? sel.track : 'bba', p = PRO[tid];
      var terms = p.official === 'cse' ? cseSemesters(S) : p.official === 'ece' ? eceSemesters() : p.terms;
      return { key: tid + '|pro:tpl', terms: terms, rule: p.rule, note: p.note || null, src: p.src || (terms[0].official && terms[0].official.source), title: p.name };
    }
    if (prog === 'custom' || dept === '__custom__') {
      return { key: dept + '|custom:custom', rule: 'standard', note: 'tplCustom', terms: [28, 28, 32, 40].map(function (c, i) {
        return { id: 'y' + (i + 1), kind: 'year', n: i + 1, credits: c };
      }) };
    }
    var r = C.resolveSyllabusForSession(prog, dept, sel.session);
    var key = dept + '|' + r.level + ':' + r.syl;
    if (r.level === 'masters' || r.level === 'prelim') {
      var table = r.level === 'masters' ? S.masters : S.prelim;
      var entry = table && table[dept];
      var off = entry ? (entry.final || entry.prelim) : null;
      return { key: key, rule: 'standard', syl: r, terms: [{ id: 'final', kind: 'single', n: 1, credits: off ? off.totalCredits : (r.level === 'masters' ? 32 : 36), official: off || null }] };
    }
    var src = honoursSource(S, r.syl)[dept] || {};
    var fallback = r.syl === '2024' ? [32, 34, 32, 40] : [28, 28, 32, 40];
    return { key: key, rule: 'standard', syl: r, terms: fallback.map(function (c, i) {
      var o = src['y' + (i + 1)] || null;
      return { id: 'y' + (i + 1), kind: 'year', n: i + 1, credits: o ? o.totalCredits : c, official: o };
    }) };
  }

  function templateRows(term) {
    // Manual terms start with enough 4-credit rows to cover the expected credits.
    return term.template ? rows(term.template) : rows([{ name: 'Course', cr: 4, n: Math.max(4, Math.round((term.credits || 16) / 4)) }]);
  }

  // One term's result from stored state { g, sel, custom }.
  function termResult(term, st) {
    st = st || {};
    var entries = [];
    if (term.official) {
      C.resolveCourses(term.official.items, st.sel || {}).forEach(function (c) {
        if (!c.nonCredit) entries.push({ credits: c.credits, letter: (st.g || {})[c.code] || '' });
      });
    }
    // Official syllabi are closed-credit: only their own courses count.
    var custom = term.official ? [] : (Array.isArray(st.custom) ? st.custom : templateRows(term));
    custom.forEach(function (r) {
      var cr = C.parseNum(r.credits);
      if (cr > 0) entries.push({ credits: cr, letter: r.letter || '' });
    });
    var res = C.computeGPA(entries);
    res.count = entries.length;
    res.total = res.totalCredits > 0 ? res.totalCredits : term.credits;
    res.source = res.graded ? 'courses' : null;
    // Older saves could hold a typed yearly GPA.
    if (!res.graded && st.typedGpa) {
      var tg = C.parseNum(st.typedGpa), tc = C.parseNum(st.typedCr) > 0 ? C.parseNum(st.typedCr) : term.credits;
      if (!isNaN(tg) && tg >= 0 && tg <= 4) {
        res.gpa = C.round2(tg); res.credits = tc; res.points = tg * tc; res.total = tc; res.source = 'typed';
      }
    }
    return res;
  }

  function planResult(plan, store) {
    var terms = plan.terms.map(function (t) { return termResult(t, store && store[t.id]); });
    var cg = C.computeCGPA(terms.map(function (r) { return { credits: r.credits, points: r.points, failed: r.failed }; }));
    var total = terms.reduce(function (s, r) { return s + r.total; }, 0);
    var gradedTerms = [];
    terms.forEach(function (r, idx) { if (r.gpa != null || r.graded > 0) gradedTerms.push(plan.terms[idx].id); });
    return {
      terms: terms, cgpa: cg.cgpa, credits: cg.credits, points: cg.points, failed: cg.failed,
      total: total, remaining: Math.max(0, total - cg.credits),
      gradedTerms: gradedTerms, gradedTermCount: gradedTerms.length
    };
  }

  // Pick the right default Result scope: single graded term when only 1 term has grades, else active term or cumulative.
  function defaultResultScope(plan, store, activeTermId) {
    var o = planResult(plan, store);
    if (plan.terms.length <= 1) return plan.terms.length ? plan.terms[0].id : 'all';
    if (o.gradedTermCount === 1) return o.gradedTerms[0];
    if (o.gradedTermCount >= 2) return 'all';
    if (activeTermId && plan.terms.some(function (t) { return t.id === activeTermId; })) return activeTermId;
    return plan.terms[0].id;
  }

  // True for a term whose course list became official after the student typed their own rows.
  function hasLegacyRows(term, st) {
    return !!(term.official && st && !st.v4 && Array.isArray(st.custom) && st.custom.some(function (r) { return r && r.letter; })
      && !Object.keys(st.g || {}).length);
  }

  function flatCourses(items, out) {
    out = out || [];
    (items || []).forEach(function (it) {
      if (it && it.group) it.options.forEach(function (o) { flatCourses(o.items, out); });
      else if (it && it.code) out.push(it);
    });
    return out;
  }
  function courseCodes(c) { return [String(c.code)].concat(c.also || []); }
  function allCodes(items) {
    var out = [];
    flatCourses(items).forEach(function (c) { out.push.apply(out, courseCodes(c)); });
    return out;
  }
  function codeLabel(c) { return courseCodes(c).join(', '); }
  // Courses that share one credit cell can carry several codes; the first graded one counts.
  function pastedGrade(c, grades) {
    var hit = courseCodes(c).filter(function (k) { return grades[k]; })[0];
    return hit ? grades[hit] : '';
  }
  // Move grades saved under a superseded course code to its replacement.
  function migrateCodes(items, st) {
    if (!st || !st.g) return 0;
    var moved = 0;
    flatCourses(items).forEach(function (c) {
      (c.prev || []).forEach(function (old) {
        if (!st.g[old]) return;
        if (!st.g[c.code]) st.g[c.code] = st.g[old];
        delete st.g[old];
        if (st.m) delete st.m[old];
        moved++;
      });
    });
    return moved;
  }
  function migrateStore(S, plans) {
    Object.keys(plans || {}).forEach(function (key) {
      var m = key.match(/^([^|]+)\|(honours|prelim):(.+)$/), st = plans[key];
      if (!m || !st || typeof st !== 'object') return;
      var tbl = m[2] === 'prelim' ? S.prelim[m[1]] : m[3] === '2024' ? S.honours2024[m[1]] : null;
      if (!tbl) return;
      Object.keys(st).forEach(function (id) {
        var off = m[2] === 'prelim' ? tbl.prelim : tbl[id];
        if (off && st[id]) migrateCodes(off.items, st[id]);
      });
    });
    return plans;
  }

  // Pick the elective options that contain pasted course codes.
  function pickElectives(items, sel, grades, prefix) {
    var gi = 0;
    (items || []).forEach(function (it) {
      if (!it || !it.group) return;
      var path = prefix + gi++;
      var n = Math.min(it.pick, it.options.length);
      var hits = [];
      it.options.forEach(function (o, i) { if (allCodes(o.items).some(function (c) { return grades[c]; })) hits.push(i); });
      if (hits.length) {
        var next = hits.slice(0, n);
        C.chosenOptions(it, path, sel).forEach(function (i) { if (next.length < n && next.indexOf(i) < 0) next.push(i); });
        sel[path] = next;
      }
      C.chosenOptions(it, path, sel).forEach(function (i) { pickElectives(it.options[i].items, sel, grades, path + '.' + i + '.g'); });
    });
  }

  // Finds which official terms of a plan a pasted result belongs to.
  function matchPasted(plan, grades, activeId) {
    var hits = [];
    plan.terms.forEach(function (t) {
      if (!t.official) return;
      var n = allCodes(t.official.items).filter(function (c) { return grades[c]; }).length;
      if (n) hits.push({ id: t.id, n: n });
    });
    hits.sort(function (a, b) { return b.n - a.n || (b.id === activeId) - (a.id === activeId); });
    return hits;
  }

  function applyPasted(term, st, grades) {
    st.g = st.g || {}; st.m = st.m || {}; st.sel = st.sel || {};
    pickElectives(term.official.items, st.sel, grades, 'g');
    var courses = C.resolveCourses(term.official.items, st.sel).filter(function (c) { return !c.nonCredit; });
    var n = 0;
    courses.forEach(function (c) { var g = pastedGrade(c, grades); if (g) { st.g[c.code] = g; delete st.m[c.code]; n++; } });
    return { matched: n, total: courses.length };
  }

  // Template programmes have no course codes, so pasted rows fill the term in order.
  function fillTemplate(rows, entries) {
    return entries.map(function (e, i) {
      var old = rows[i] || rows[rows.length - 1] || { credits: '4' };
      return { name: e.title || e.code, credits: String(e.credits || old.credits || '4'), letter: e.letter, marks: '' };
    });
  }

  function isEditable(term) { return !term.official; }

  // Result view scope: 'all' for the cumulative CGPA, or one term id for that term alone.
  function scopedResult(plan, store, scope) {
    var o = planResult(plan, store);
    var i = -1;
    plan.terms.forEach(function (t, k) { if (t.id === scope) i = k; });
    if (i < 0) return { scope: 'all', score: o.cgpa, credits: o.credits, total: o.total, failed: o.failed, terms: plan.terms.map(function (t, k) { return { term: t, r: o.terms[k] }; }) };
    var r = o.terms[i];
    return { scope: plan.terms[i].id, score: r.gpa, credits: r.credits, total: r.total, failed: r.failed, terms: [{ term: plan.terms[i], r: r }] };
  }

  var DEPT_BN = {"bangla":"বাংলা","english":"ইংরেজি","history":"ইতিহাস","ihc":"ইসলামের ইতিহাস ও সংস্কৃতি","islamic-studies":"ইসলামিক স্টাডিজ","philosophy":"দর্শন","arabic":"আরবি","sanskrit":"সংস্কৃত","lis":"গ্রন্থাগার ও তথ্যবিজ্ঞান","economics":"অর্থনীতি","political-science":"রাষ্ট্রবিজ্ঞান","sociology":"সমাজবিজ্ঞান","social-work":"সমাজকর্ম","anthropology":"নৃবিজ্ঞান","accounting":"হিসাববিজ্ঞান","management":"ব্যবস্থাপনা","marketing":"বিপণন","finance":"অর্থ ও ব্যাংকিং","physics":"পদার্থবিজ্ঞান","chemistry":"রসায়ন","mathematics":"গণিত","statistics":"পরিসংখ্যান","botany":"উদ্ভিদবিজ্ঞান","zoology":"প্রাণিবিজ্ঞান","geography":"ভূগোল ও পরিবেশ","psychology":"মনোবিজ্ঞান","soil-science":"মৃত্তিকা বিজ্ঞান","home-economics":"গার্হস্থ্য অর্থনীতি","biochemistry":"প্রাণরসায়ন ও অণুপ্রাণ বিজ্ঞান","environmental-science":"পরিবেশ বিজ্ঞান","cse":"কম্পিউটার বিজ্ঞান ও প্রকৌশল","pali":"পালি"};
  var TRACK_BN = {
      "B.A. (Pass)": "বিএ (পাস)",
      "B.S.S. (Pass)": "বিএসএস (পাস)",
      "B.B.S. (Pass)": "বিবিএস (পাস)",
      "B.Sc. (Pass)": "বিএসসি (পাস)",
      "BBA (Professional)": "বিবিএ (প্রফেশনাল)",
      "CSE (Professional)": "সিএসই (প্রফেশনাল)",
      "ECE": "ইসিই",
      "B.Ed": "বিএড",
      "MBA (Professional)": "এমবিএ (প্রফেশনাল)",
      "LL.B": "এলএলবি",
      "Other professional course": "অন্যান্য প্রফেশনাল কোর্স"
  };
  function localName(id, name, lang) {
    if (lang !== 'bn') return name;
    return (id && Object.prototype.hasOwnProperty.call(DEPT_BN, id) && DEPT_BN[id]) || TRACK_BN[name] || name;
  }

  var api = { localName: localName, PROGRAMMES: PROGRAMMES, DEGREE: DEGREE, PRO: PRO, tracksFor: tracksFor, buildPlan: buildPlan,
    templateRows: templateRows, termResult: termResult, planResult: planResult, SRC: SRC,
    matchPasted: matchPasted, applyPasted: applyPasted, fillTemplate: fillTemplate, isEditable: isEditable, scopedResult: scopedResult, defaultResultScope: defaultResultScope,
    SOURCES: SOURCES, resultUrl: resultUrl, termSource: termSource, codeLabel: codeLabel, migrateStore: migrateStore, hasLegacyRows: hasLegacyRows };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NUPrograms = api;
})(this);
