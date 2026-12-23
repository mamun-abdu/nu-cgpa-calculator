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

  var api = {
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
