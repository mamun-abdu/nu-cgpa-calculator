/* NU grading and CGPA maths. Pure functions, no DOM, tested by node --test. */
(function (root) {
  'use strict';

  var GRADES = [
    { letter: 'A+', point: 4.00, min: 80, range: '80% and above', rangeBn: '৮০% বা তার বেশি' },
    { letter: 'A',  point: 3.75, min: 75, range: '75% to 79%',    rangeBn: '৭৫% – ৭৯%' },
    { letter: 'A-', point: 3.50, min: 70, range: '70% to 74%',    rangeBn: '৭০% – ৭৪%' },
    { letter: 'B+', point: 3.25, min: 65, range: '65% to 69%',    rangeBn: '৬৫% – ৬৯%' },
    { letter: 'B',  point: 3.00, min: 60, range: '60% to 64%',    rangeBn: '৬০% – ৬৪%' },
    { letter: 'B-', point: 2.75, min: 55, range: '55% to 59%',    rangeBn: '৫৫% – ৫৯%' },
    { letter: 'C+', point: 2.50, min: 50, range: '50% to 54%',    rangeBn: '৫০% – ৫৪%' },
    { letter: 'C',  point: 2.25, min: 45, range: '45% to 49%',    rangeBn: '৪৫% – ৪৯%' },
    { letter: 'D',  point: 2.00, min: 40, range: '40% to 44%',    rangeBn: '৪০% – ৪৪%' },
    { letter: 'F',  point: 0.00, min: 0,  range: 'Below 40%',     rangeBn: '৪০%-এর নিচে' }
  ];

  var NU_CLASSES = [
    { id: 'first',  min: 3.00, label: 'First Class',  labelBn: 'প্রথম শ্রেণি' },
    { id: 'second', min: 2.25, label: 'Second Class', labelBn: 'দ্বিতীয় শ্রেণি' },
    { id: 'third',  min: 2.00, label: 'Third Class',  labelBn: 'তৃতীয় শ্রেণি' },
    { id: 'fail',   min: 0.00, label: 'Below Pass',   labelBn: 'অকৃতকার্য' }
  ];

  var BY_LETTER = {};
  GRADES.forEach(function (g) { BY_LETTER[g.letter] = g; });

  function round2(n) { return Math.round((n + 1e-9) * 100) / 100; }

  // Accepts English or Bangla digits (০-৯) and comma decimals.
  function parseNum(raw) {
    if (typeof raw === 'number') return isFinite(raw) ? raw : NaN;
    if (raw == null) return NaN;
    var s = String(raw).trim().replace(/[০-৯]/g, function (c) { return String(c.charCodeAt(0) - 0x09e6); }).replace(',', '.');
    if (!s || !/^-?\d*(\.\d+)?$/.test(s)) return NaN;
    return Number(s);
  }

  function gradeByLetter(letter) { return BY_LETTER[letter] || null; }

  function gradeFromPercent(pct) {
    if (pct == null || isNaN(pct) || pct < 0 || pct > 100) return null;
    for (var i = 0; i < GRADES.length; i++) if (pct >= GRADES[i].min) return GRADES[i];
    return GRADES[GRADES.length - 1];
  }

  function gradeFromMarks(marks, fullMarks) {
    var m = parseNum(marks);
    var f = fullMarks == null ? 100 : parseNum(fullMarks);
    if (isNaN(m) || isNaN(f) || f <= 0 || m < 0 || m > f) return null;
    return gradeFromPercent((m / f) * 100);
  }

  function letterFromGPA(gpa) {
    if (gpa == null || isNaN(gpa) || gpa < 0 || gpa > 4) return null;
    var g = round2(gpa);
    for (var i = 0; i < GRADES.length; i++) if (g >= GRADES[i].point) return GRADES[i].letter;
    return 'F';
  }

  function nuClassFromCGPA(cgpa) {
    if (cgpa == null || isNaN(cgpa) || cgpa < 0 || cgpa > 4) return null;
    var g = round2(cgpa);
    for (var i = 0; i < NU_CLASSES.length; i++) {
      if (g >= NU_CLASSES[i].min) return NU_CLASSES[i];
    }
    return NU_CLASSES[NU_CLASSES.length - 1];
  }

  // entries: [{ credits, letter, nonCredit? }]. Ungraded rows are skipped; F counts as 0.
  function computeGPA(entries) {
    var credits = 0, totalCredits = 0, points = 0, graded = 0, failed = 0;
    (entries || []).forEach(function (e) {
      if (!e || e.nonCredit || !(e.credits > 0)) return;
      totalCredits += e.credits;
      var g = gradeByLetter(e.letter);
      if (!g) return;
      credits += e.credits;
      points += g.point * e.credits;
      graded++;
      if (g.letter === 'F') failed++;
    });
    var gpa = credits > 0 ? round2(points / credits) : null;
    return {
      credits: credits,
      totalCredits: totalCredits,
      points: points,
      graded: graded,
      failed: failed,
      fails: failed,
      gpa: gpa,
      letter: gpa != null ? letterFromGPA(gpa) : null
    };
  }

  // NU CGPA = sum(points) / sum(credits) across all years (NOT average of GPAs).
  // A year can carry { credits, points } from courses, or { credits, gpa } from a typed GPA.
  function computeCGPA(years) {
    var credits = 0, points = 0, failed = 0;
    (years || []).forEach(function (y) {
      if (!y || !(y.credits > 0)) return;
      if (typeof y.points === 'number' && !isNaN(y.points)) {
        credits += y.credits; points += y.points; failed += (y.failed || y.fails || 0);
      } else if (typeof y.gpa === 'number' && !isNaN(y.gpa) && y.gpa >= 0 && y.gpa <= 4) {
        credits += y.credits; points += y.gpa * y.credits;
      }
    });
    var cgpa = credits > 0 ? round2(points / credits) : null;
    return {
      credits: credits,
      points: points,
      failed: failed,
      fails: failed,
      cgpa: cgpa,
      letter: cgpa != null ? letterFromGPA(cgpa) : null
    };
  }

  // Legacy helper: GPA needed in remainingCredits given currentCgpa (rounded UP to 2dp).
  function requiredGpa(currentCgpa, earnedCredits, remainingCredits, target) {
    if (!(remainingCredits > 0) || isNaN(currentCgpa) || isNaN(target) || target < 0 || target > 4) {
      return { ok: false };
    }
    var needed = (target * (earnedCredits + remainingCredits) - currentCgpa * earnedCredits) / remainingCredits;
    if (needed <= 0) return { ok: true, required: 0, possible: true, alreadyMet: true };
    if (needed > 4 + 1e-9) return { ok: true, required: round2(needed), possible: false, alreadyMet: false };
    var up = Math.min(4, Math.ceil((needed - 1e-9) * 100) / 100);
    return { ok: true, required: up, possible: true, alreadyMet: false, letter: letterFromGPA(up) };
  }

  // Solve a list of target CGPAs (e.g. First Class 3.00, 3.25, 3.50, 3.75, or custom).
  function solveTargetCGPA(earnedPoints, earnedCredits, remainingCredits, targets) {
    var totalCredits = earnedCredits + Math.max(0, remainingCredits || 0);
    var currentCgpa = earnedCredits > 0 ? round2(earnedPoints / earnedCredits) : null;
    return (targets || []).map(function (t) {
      var target = typeof t === 'number' ? t : t.target;
      var label = typeof t === 'number' ? target.toFixed(2) : t.label;
      if (!(totalCredits > 0) || isNaN(target) || target < 0 || target > 4) {
        return { target: target, label: label, status: 'invalid', needed: null };
      }
      if (!(remainingCredits > 0)) {
        if (currentCgpa == null) return { target: target, label: label, status: 'empty', needed: null };
        return {
          target: target,
          label: label,
          status: currentCgpa + 1e-9 >= target ? 'locked' : 'unreachable',
          needed: currentCgpa + 1e-9 >= target ? 0 : null
        };
      }
      var raw = (target * totalCredits - earnedPoints) / remainingCredits;
      if (raw <= 0) {
        return { target: target, label: label, status: 'locked', needed: 0, letter: 'D' };
      }
      var minPassCgpa = (earnedPoints + 2.0 * remainingCredits) / totalCredits;
      if (earnedCredits > 0 && minPassCgpa + 1e-9 >= target && raw <= 2.0) {
        return { target: target, label: label, status: 'locked', needed: Math.max(0, Math.ceil((raw - 1e-9) * 100) / 100), letter: 'D' };
      }
      if (raw > 4 + 1e-9) {
        return { target: target, label: label, status: 'unreachable', needed: round2(raw), letter: null };
      }
      var up = Math.min(4, Math.ceil((raw - 1e-9) * 100) / 100);
      return { target: target, label: label, status: 'achievable', needed: up, letter: letterFromGPA(up) };
    });
  }

  // Prototype-pollution-safe recursive sanitizer for imported/stored JSON state.
  var FORBIDDEN_KEYS = { '__proto__': true, 'constructor': true, 'prototype': true };
  function sanitizeObject(val, depth) {
    if (depth == null) depth = 0;
    if (depth > 8 || val == null || typeof val !== 'object') return val;
    if (Array.isArray(val)) {
      return val.slice(0, 200).map(function (item) { return sanitizeObject(item, depth + 1); });
    }
    var clean = {};
    Object.keys(val).forEach(function (k) {
      if (FORBIDDEN_KEYS[k] || !Object.prototype.hasOwnProperty.call(val, k)) return;
      clean[k] = sanitizeObject(val[k], depth + 1);
    });
    return clean;
  }

  function safeJsonParse(raw) {
    if (typeof raw !== 'string' || raw.length > 500000) return null;
    try {
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
      return sanitizeObject(parsed, 0);
    } catch (e) {
      return null;
    }
  }

  function chosenOptions(group, path, selections) {
    var n = Math.min(group.pick, group.options.length);
    var saved = selections && selections[path];
    if (Array.isArray(saved)) {
      var valid = [];
      saved.forEach(function (i) { if (Number.isInteger(i) && i >= 0 && i < group.options.length && valid.indexOf(i) < 0) valid.push(i); });
      if (valid.length === n) return valid;
    }
    var out = []; for (var i = 0; i < n; i++) out.push(i); return out;
  }

  function resolveCourses(items, selections, prefix) {
    var out = [];
    prefix = prefix || 'g';
    var gi = 0;
    (items || []).forEach(function (it) {
      if (it && it.group) {
        var path = prefix + gi++;
        chosenOptions(it, path, selections).slice().sort(function (a, b) { return a - b; }).forEach(function (oi) {
          resolveCourses(it.options[oi].items, selections, path + '.' + oi + '.g').forEach(function (c) { out.push(c); });
        });
      } else if (it) {
        out.push(it);
      }
    });
    return out;
  }

  function yearCredits(items, selections) {
    return resolveCourses(items, selections).reduce(function (s, c) { return s + (c.nonCredit ? 0 : c.credits); }, 0);
  }

  function toggleOption(group, path, selections, index) {
    var n = Math.min(group.pick, group.options.length);
    if (n === 1) return [index];
    var cur = chosenOptions(group, path, selections);
    if (cur.indexOf(index) >= 0) return cur;
    var next = cur.concat([index]);
    while (next.length > n) next.shift();
    return next;
  }


  var NU_SESSIONS = [
    '2025-26', '2024-25', '2023-24', '2022-23', '2021-22', '2020-21',
    '2019-20', '2018-19', '2017-18', '2016-17', '2015-16', '2014-15', '2013-14'
  ];

  // Two syllabus eras shown in the picker. Older saved sessions map onto one of them.
  function syllabusEra(sessionStr) {
    var m = String(sessionStr || '').match(/(20\d{2})/);
    return m && parseInt(m[1], 10) >= 2024 ? '2024-25' : '2023-24';
  }

  // Maps Programme + Department + real NU Session (e.g. "2024-25") to the exact official syllabus key.
  function resolveSyllabusForSession(programme, deptId, sessionStr) {
    if (programme === 'masters') {
      return { level: 'masters', syl: 'final', label: 'Masters Final Syllabus', badge: 'Masters' };
    }
    if (programme === 'prelim') {
      return { level: 'prelim', syl: 'final', label: 'Preliminary to Masters', badge: 'Preliminary' };
    }
    if (programme === 'custom' || deptId === '__custom__') {
      return { level: 'custom', syl: 'custom', label: 'Custom / Degree Pass', badge: 'Custom' };
    }
    var m = String(sessionStr || '2023-24').match(/(20\d{2})/);
    var startYear = m ? parseInt(m[1], 10) : 2023;
    if (deptId === 'cse' && startYear >= 2017) {
      return {
        level: 'honours',
        syl: '2017',
        label: 'CSE 2017–18+ Syllabus',
        badge: 'CSE 2017+'
      };
    }
    if (startYear >= 2024) {
      return {
        level: 'honours',
        syl: '2024',
        label: '2024–25+ New Syllabus',
        badge: '2024–25+ New'
      };
    }
    return {
      level: 'honours',
      syl: '2013',
      label: '2013–14 to 2023–24 Syllabus',
      badge: '2013–24 Old'
    };
  }

  // Reads course codes and letter grades out of a pasted results.nu.ac.bd page,
  // whether it arrives as a table, broken lines or one flattened string.
  // Returns { grades: { [code]: letter }, matched, entries: [{ code, letter, title, credits }] }.
  var STOP_RE = /^(?:GPA|CGPA|YGPA|SGPA|Result|Results|Promoted|Passed|Failed|Fail|Withheld|Total|Roll|Registration|Reg|Regn|Session|College|Exam|Examination|Copyright|Footer|Print|Home|Notice|Notices|Student|Name|Father|Mother|Subject|Department|Faculty|Institute|Status|Remarks|Search|Login|Contact|About|Help|Feedback|All|Note|Disclaimer)$/i;
  var ID_LABEL_RE = /^(?:roll|reg|regn|registration|registrationno|rollno|id|phone|mobile|contact|tel|fax|post|postcode|zip|pin|voucher|mobile|phone)$/i;

  function resultTokens(raw) {
    var s = raw.replace(/[০-৯]/g, function (c) { return String(c.charCodeAt(0) - 0x09e6); })
      .replace(/[−–—‐‑]/g, '-')
      .replace(/＋/g, '+')
      .replace(/[\u00a0\u2007\u202f\u200b]/g, ' ')
      // "A +" and "A -" split by OCR or wrapping
      .replace(/(^|[\s|:,(])([ABC])[ \t]+([+\-])(?=$|[ \t]*(?:\r?\n|[|,]|\d))/g, '$1$2$3')
      // "213601A+" or "213601Introductory"
      .replace(/(^|[^\d])(\d{6,7})(?=[A-Za-z])/g, '$1$2 ')
      .replace(/([A-Za-z])(\d{6,7})(?!\d)/g, '$1 $2')
      .replace(/(\d)([A-DF][+\-]?)(?=$|[\s|,])/g, function (m, d, g) { return d + ' ' + g; });
    var out = [];
    s.split(/\r\n?|\n/).forEach(function (line, li) {
      line.split(/[\s|,;:=()\[\]{}<>"]+/).forEach(function (t) {
        if (!t) return;
        t = t.replace(/^[.'*]+/, '').replace(/[.'*]+$/, '');
        if (t) out.push({ t: t, line: li });
      });
    });
    return out;
  }

  function gradeToken(t) {
    if (BY_LETTER[t]) return t;
    var up = t.toUpperCase();
    if (/^[abc][+\-]$/.test(t)) return up;
    if (/^(?:absent|abs|ab)$/i.test(t)) return 'F';
    return null;
  }

  function parseNuResultText(rawText) {
    var grades = {}, entries = [];
    if (typeof rawText !== 'string' || !rawText.trim()) return { grades: grades, matched: 0, entries: entries };
    var toks = resultTokens(rawText.slice(0, 200000));
    var codes = [];
    toks.forEach(function (tk, i) {
      if (!/^\d{6,7}$/.test(tk.t)) return;
      // Skip roll, registration and phone numbers.
      for (var k = i - 1; k >= Math.max(0, i - 3); k--) {
        if (/\d/.test(toks[k].t)) break;
        var prev = toks[k].t.replace(/[^A-Za-z]/g, '');
        if (!prev || /^(?:no|number|num)$/i.test(prev)) continue;
        if (ID_LABEL_RE.test(prev)) return;
        break;
      }
      codes.push(i);
    });

    codes.forEach(function (ci, n) {
      var end = n + 1 < codes.length ? codes[n + 1] : toks.length;
      var found = [], title = [], credits = null, lines = 0, lastLine = toks[ci].line;
      for (var j = ci + 1; j < end && j - ci <= 28; j++) {
        var tk = toks[j];
        if (tk.line !== lastLine) {
          if (found.length) break;
          lines++; lastLine = tk.line;
          if (lines > 10) break;
        }
        var g = gradeToken(tk.t);
        if (g) {
          var next = toks[j + 1] && toks[j + 1].t;
          // "A Study of ...", "C Programming", "B.Sc" style words inside titles.
          var inTitle = g.length === 1 && next && /^[a-z]{2,}$/.test(next) && !STOP_RE.test(next) && !/^(?:pass|passed|fail|failed|promoted)$/i.test(next);
          var programming = g === 'C' && next && /^(?:programming|language|program)/i.test(next);
          var part = g.length === 1 && /^(?:part|group|section|unit|module|type|class|paper|level|option|set|block)$/i.test(toks[j - 1].t);
          if (!inTitle && !programming && !part) { found.push({ g: g, j: j }); continue; }
        }
        if (/^(?:GPA|CGPA|YGPA|SGPA|Promoted|Roll|Registration|Copyright)$/i.test(tk.t) || (found.length && STOP_RE.test(tk.t))) break;
        if (found.length) {
          // A grade point may follow the letter; anything else ends this course.
          if (/^[0-4](?:\.\d{1,2})?$/.test(tk.t) || /^(?:grade|point|gp|letter)$/i.test(tk.t)) continue;
          break;
        }
        if (/^\d{1,2}(?:\.\d{1,2})?$/.test(tk.t)) { credits = Number(tk.t); continue; }
        if (tk.t !== '-' && !/^(?:credit|credits|cr|grade|letter|course|code|title|paper)$/i.test(tk.t)) title.push(tk.t);
      }
      if (!found.length) return;
      var pick = found[found.length - 1].g;
      var code = toks[ci].t;
      if (!grades[code]) entries.push({ code: code, letter: pick, title: title.join(' ').slice(0, 120), credits: credits > 0 && credits <= 20 ? credits : null });
      else entries.forEach(function (e) { if (e.code === code) e.letter = pick; });
      grades[code] = pick;
    });
    return { grades: grades, matched: entries.length, entries: entries };
  }


  var LOW_GRADES = { F: 0, D: 1, C: 2, 'C+': 3, 'B-': 4 };

  // Retake / Improvement Simulator.
  // entries: [{ id, code, name, yearLabel, credits, letter }]
  // upgrades: { [id]: newLetter }
  function simulateImprovements(entries, upgrades) {
    var list = Array.isArray(entries) ? entries : [];
    var up = upgrades && typeof upgrades === 'object' ? upgrades : {};

    var beforeEntries = [];
    var afterEntries = [];
    var candidates = [];

    list.forEach(function (e) {
      if (!e || !(e.credits > 0)) return;
      var curG = gradeByLetter(e.letter);
      if (!curG) return;
      beforeEntries.push({ credits: e.credits, letter: curG.letter });

      var simLetter = up[e.id] && gradeByLetter(up[e.id]) ? up[e.id] : curG.letter;
      afterEntries.push({ credits: e.credits, letter: simLetter });

      if (Object.prototype.hasOwnProperty.call(LOW_GRADES, curG.letter)) {
        candidates.push({
          id: e.id,
          code: e.code || '',
          name: e.name || '',
          yearLabel: e.yearLabel || '',
          credits: e.credits,
          letter: curG.letter,
          point: curG.point,
          simLetter: simLetter,
          rank: LOW_GRADES[curG.letter]
        });
      }
    });

    // Sort candidates worst-grade first, then highest credits first
    candidates.sort(function (a, b) {
      if (a.rank !== b.rank) return a.rank - b.rank;
      return b.credits - a.credits;
    });

    var bRes = computeGPA(beforeEntries);
    var aRes = computeGPA(afterEntries);
    var bCls = nuClassFromCGPA(bRes.gpa);
    var aCls = nuClassFromCGPA(aRes.gpa);
    var delta = (bRes.gpa != null && aRes.gpa != null) ? round2(aRes.gpa - bRes.gpa) : 0;

    return {
      before: { cgpa: bRes.gpa, credits: bRes.credits, points: bRes.points, classInfo: bCls },
      after: { cgpa: aRes.gpa, credits: aRes.credits, points: aRes.points, classInfo: aCls },
      delta: delta,
      crossedClass: !!(bCls && aCls && bCls.id !== aCls.id),
      candidates: candidates
    };
  }


  // Quick mode: rows of { credits, value } where value is a GPA (0-4) or a letter grade.
  function quickValue(raw) {
    if (typeof raw === 'number') return raw >= 0 && raw <= 4 ? raw : NaN;
    var s = String(raw == null ? '' : raw).trim();
    var g = gradeByLetter(s.toUpperCase());
    if (g) return g.point;
    var n = parseNum(s);
    return !isNaN(n) && n >= 0 && n <= 4 ? n : NaN;
  }

  function computeQuickCGPA(rows) {
    var terms = [];
    var invalid = 0;
    (rows || []).forEach(function (r) {
      if (!r) return;
      var raw = r.value;
      if (raw == null || String(raw).trim() === '') return;
      var cr = parseNum(r.credits);
      var gpa = quickValue(raw);
      if (!(cr > 0) || isNaN(gpa)) { invalid++; return; }
      terms.push({ credits: cr, gpa: gpa });
    });
    var res = computeCGPA(terms);
    res.terms = terms.length;
    res.invalid = invalid;
    res.classInfo = nuClassFromCGPA(res.cgpa);
    return res;
  }

  // Standalone target planner. Inputs may be strings from form fields.
  function planTarget(currentCgpa, doneCredits, remainingCredits, target) {
    var cur = parseNum(currentCgpa), done = parseNum(doneCredits);
    var rem = parseNum(remainingCredits), goal = parseNum(target);
    if (isNaN(done) || done < 0 || isNaN(rem) || rem < 0 || isNaN(goal) || goal < 0 || goal > 4) return { status: 'invalid' };
    if (done > 0 && (isNaN(cur) || cur < 0 || cur > 4)) return { status: 'invalid' };
    var total = done + rem;
    if (!(total > 0)) return { status: 'invalid' };
    var pts = done > 0 ? cur * done : 0;
    var solved = solveTargetCGPA(pts, done, rem, [goal])[0];
    var best = round2((pts + 4 * rem) / total);
    return {
      status: solved.status,
      needed: solved.needed,
      letter: solved.letter || null,
      best: Math.min(4, best),
      current: done > 0 ? round2(cur) : null,
      target: goal,
      total: total,
      progress: done / total
    };
  }

  // Improvement rules per programme family (see SOURCES.md).
  var RETAKE_RULES = {
    standard: { grades: ['F', 'D', 'C'], failCap: 'B+', limit: 2 },
    bba: { grades: ['F', 'D', 'C', 'C+', 'B-'], failCap: 'B+', limit: 2 },
    ece: { grades: ['F', 'D', 'C'], failCap: null, limit: null }
  };

  function retakeOptions(letter, ruleId) {
    var rule = RETAKE_RULES[ruleId] || RETAKE_RULES.standard;
    var cur = gradeByLetter(letter);
    if (!cur || rule.grades.indexOf(cur.letter) < 0) return [];
    var cap = cur.letter === 'F' && rule.failCap ? gradeByLetter(rule.failCap).point : 4;
    return GRADES.filter(function (g) { return g.point > cur.point && g.point <= cap; }).map(function (g) { return g.letter; });
  }

  // Rule-aware retake simulation. Upgrades outside the rules are ignored or capped.
  // extra: [{ credits, points }] for terms entered as a typed GPA.
  function simulateRetakes(entries, upgrades, ruleId, extra) {
    var rule = RETAKE_RULES[ruleId] || RETAKE_RULES.standard;
    var up = upgrades || {};
    var before = [], after = [], candidates = [], perGroup = {};
    (entries || []).forEach(function (e) {
      if (!e || e.nonCredit || !(e.credits > 0)) return;
      var cur = gradeByLetter(e.letter);
      if (!cur) return;
      before.push({ credits: e.credits, letter: cur.letter });
      var opts = retakeOptions(cur.letter, ruleId);
      var next = cur.letter;
      if (opts.length) {
        var want = gradeByLetter(up[e.id]);
        if (want && want.point > cur.point) {
          next = opts.indexOf(want.letter) >= 0 ? want.letter : opts[0];
          if (cur.letter !== 'F') {
            var grp = e.group || e.yearLabel || '';
            perGroup[grp] = (perGroup[grp] || 0) + 1;
          }
        }
        candidates.push({ id: e.id, code: e.code || '', name: e.name || '', yearLabel: e.yearLabel || '',
          credits: e.credits, letter: cur.letter, simLetter: next, options: opts, group: e.group || e.yearLabel || '' });
      }
      after.push({ credits: e.credits, letter: next });
    });
    candidates.sort(function (a, b) {
      return gradeByLetter(a.letter).point - gradeByLetter(b.letter).point || b.credits - a.credits;
    });
    var fixed = (extra || []).filter(function (x) { return x && x.credits > 0; });
    var b = computeCGPA([computeGPA(before)].concat(fixed));
    var a = computeCGPA([computeGPA(after)].concat(fixed));
    var over = rule.limit ? Object.keys(perGroup).filter(function (k) { return perGroup[k] > rule.limit; }) : [];
    var bc = nuClassFromCGPA(b.cgpa), ac = nuClassFromCGPA(a.cgpa);
    return {
      before: b.cgpa, after: a.cgpa,
      delta: b.cgpa != null && a.cgpa != null ? round2(a.cgpa - b.cgpa) : 0,
      beforeClass: bc, afterClass: ac,
      crossedClass: !!(bc && ac && bc.id !== ac.id),
      candidates: candidates, overLimit: over, rule: rule
    };
  }

  // Display only: stored titles stay as published.
  function displayName(n) {
    return String(n == null ? '' : n).replace(/\s+/g, ' ').trim().replace(/\s+([-–—])(?=\S)/g, '$1');
  }

  var api = {
    displayName: displayName,
    quickValue: quickValue,
    computeQuickCGPA: computeQuickCGPA,
    planTarget: planTarget,
    RETAKE_RULES: RETAKE_RULES,
    retakeOptions: retakeOptions,
    simulateRetakes: simulateRetakes,
    simulateImprovements: simulateImprovements,
    NU_SESSIONS: NU_SESSIONS,
    resolveSyllabusForSession: resolveSyllabusForSession,
    syllabusEra: syllabusEra,
    parseNuResultText: parseNuResultText,
    GRADES: GRADES,
    NU_CLASSES: NU_CLASSES,
    round2: round2,
    parseNum: parseNum,
    gradeByLetter: gradeByLetter,
    gradeFromPercent: gradeFromPercent,
    gradeFromMarks: gradeFromMarks,
    letterFromGPA: letterFromGPA,
    nuClassFromCGPA: nuClassFromCGPA,
    computeGPA: computeGPA,
    computeCGPA: computeCGPA,
    requiredGpa: requiredGpa,
    solveTargetCGPA: solveTargetCGPA,
    sanitizeObject: sanitizeObject,
    safeJsonParse: safeJsonParse,
    chosenOptions: chosenOptions,
    resolveCourses: resolveCourses,
    yearCredits: yearCredits,
    toggleOption: toggleOption
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NUCalc = api;
})(this);
