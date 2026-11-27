/* GPA / CGPA maths for National University Bangladesh. No DOM here, so tests run in plain Node. */
(function (root) {
  'use strict';

  // NU letter grades (same table in the Honours and Masters regulations and on results.nu.ac.bd)
  var GRADES = [
    { letter: 'A+', point: 4.0, min: 80 },
    { letter: 'A', point: 3.75, min: 75 },
    { letter: 'A-', point: 3.5, min: 70 },
    { letter: 'B+', point: 3.25, min: 65 },
    { letter: 'B', point: 3.0, min: 60 },
    { letter: 'B-', point: 2.75, min: 55 },
    { letter: 'C+', point: 2.5, min: 50 },
    { letter: 'C', point: 2.25, min: 45 },
    { letter: 'D', point: 2.0, min: 40 },
    { letter: 'F', point: 0.0, min: 0 }
  ];

  var BN_DIGITS = '০১২৩৪৫৬৭৮৯';

  function round2(x) {
    return Math.round((x + 1e-9) * 100) / 100;
  }

  // "৭৮" or "78,5" -> 78.5. NaN when it isn't a number.
  function parseNum(v) {
    if (typeof v === 'number') return isFinite(v) ? v : NaN;
    if (v === null || v === undefined) return NaN;
    var s = String(v).trim()
      .replace(/[০-৯]/g, function (d) { return String(BN_DIGITS.indexOf(d)); })
      .replace(/[,٫]/g, '.');
    if (!/^\d+(\.\d+)?$|^\.\d+$/.test(s)) return NaN;
    return parseFloat(s);
  }

  function gradeByLetter(letter) {
    for (var i = 0; i < GRADES.length; i++) if (GRADES[i].letter === letter) return GRADES[i];
    return null;
  }

  function gradeFromPercent(pct) {
    if (typeof pct !== 'number' || !(pct >= 0) || pct > 100) return null;
    for (var i = 0; i < GRADES.length; i++) if (pct >= GRADES[i].min) return GRADES[i];
    return GRADES[GRADES.length - 1];
  }

  // marks obtained out of fullMarks (defaults to 100 when the syllabus gives no marks)
  function gradeFromMarks(obtained, fullMarks) {
    var o = parseNum(obtained);
    var f = typeof fullMarks === 'number' && fullMarks > 0 ? fullMarks : 100;
    if (isNaN(o) || o < 0 || o > f) return null;
    return gradeFromPercent((o / f) * 100);
  }

  // Letter for a GPA/CGPA, using the same cut-offs as grade points.
  function letterFromGPA(gpa) {
    if (typeof gpa !== 'number' || !(gpa >= 0) || gpa > 4) return null;
    var g = round2(gpa);
    for (var i = 0; i < GRADES.length; i++) if (GRADES[i].point > 0 && g >= GRADES[i].point) return GRADES[i].letter;
    return 'F';
  }

  /*
   * entries: [{ credits, letter }]. Rows without a letter are ignored (not graded yet).
   * NU's rule: earned points = credit x grade point; GPA = total earned points / total credits.
   * An F still counts its credits with 0 points here so you can see the damage; NU itself
   * does not publish a GPA/CGPA until every F is cleared (we return fails so the UI can say so).
   */
  function computeGPA(entries) {
    var credits = 0, points = 0, graded = 0, fails = 0, total = 0;
    (entries || []).forEach(function (e) {
      var cr = Number(e && e.credits);
      if (!(cr > 0)) return;
      total += cr;
      var g = e.letter ? gradeByLetter(e.letter) : null;
      if (!g) return;
      graded++;
      credits += cr;
      points += cr * g.point;
      if (g.point === 0) fails++;
    });
    var gpa = credits > 0 ? round2(points / credits) : null;
    return { gpa: gpa, letter: gpa === null ? null : letterFromGPA(gpa), credits: credits, points: points, totalCredits: total, graded: graded, fails: fails };
  }

  /*
   * years: [{ points, credits }] (or { gpa, credits } when the student typed a GPA).
   * CGPA = all earned points / all credits. We never average the rounded yearly GPAs.
   */
  function computeCGPA(years) {
    var credits = 0, points = 0, fails = 0;
    (years || []).forEach(function (y) {
      if (!y) return;
      var cr = Number(y.credits);
      if (!(cr > 0)) return;
      var p = typeof y.points === 'number' ? y.points : (typeof y.gpa === 'number' && y.gpa >= 0 && y.gpa <= 4 ? y.gpa * cr : null);
      if (p === null || !isFinite(p)) return;
      credits += cr;
      points += p;
      fails += y.fails || 0;
    });
    var cgpa = credits > 0 ? round2(points / credits) : null;
    return { cgpa: cgpa, letter: cgpa === null ? null : letterFromGPA(cgpa), credits: credits, points: points, fails: fails };
  }

  // GPA you need in the credits that are left to reach a target CGPA.
  function requiredGpa(currentCgpa, doneCredits, leftCredits, target) {
    var a = [currentCgpa, doneCredits, leftCredits, target];
    for (var i = 0; i < a.length; i++) if (typeof a[i] !== 'number' || !isFinite(a[i])) return { ok: false, error: 'invalid' };
    if (doneCredits < 0 || leftCredits <= 0 || currentCgpa < 0 || currentCgpa > 4 || target < 0 || target > 4) return { ok: false, error: 'invalid' };
    var need = (target * (doneCredits + leftCredits) - currentCgpa * doneCredits) / leftCredits;
    if (need <= 0) return { ok: true, required: 0, possible: true, alreadyMet: true };
    var r = Math.ceil(need * 100 - 1e-9) / 100; // round up: 3.401 needed means 3.41, not 3.40
    return { ok: true, required: r, possible: r <= 4, alreadyMet: false };
  }

  /* ---------- syllabus helpers ---------- */

  // A year's items can hold groups ("any two", "choose one", or a route that holds more groups).
  // selections: { "<groupPath>": [optionIndex, ...] }. Missing = take the first `pick` options.
  function chosenOptions(group, path, selections) {
    var n = Math.min(group.pick, group.options.length);
    var sel = selections && selections[path];
    var ok = Array.isArray(sel) && sel.length === n && sel.every(function (i) { return i >= 0 && i < group.options.length; });
    if (ok) return sel.slice();
    var out = []; for (var i = 0; i < n; i++) out.push(i); return out;
  }

  // Flattens a year to the courses the student actually takes, in syllabus order.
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

  // Credits of every course actually taken (non-credit ones skipped).
  function yearCredits(items, selections) {
    return resolveCourses(items, selections).reduce(function (s, c) { return s + (c.nonCredit ? 0 : c.credits); }, 0);
  }

  // Choose one option inside a pick-N group. Exactly N stay chosen: picking a new one drops
  // the one picked longest ago. Returns the new selection array (in pick order).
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
    GRADES: GRADES, round2: round2, parseNum: parseNum, gradeByLetter: gradeByLetter,
    gradeFromPercent: gradeFromPercent, gradeFromMarks: gradeFromMarks, letterFromGPA: letterFromGPA,
    computeGPA: computeGPA, computeCGPA: computeCGPA, requiredGpa: requiredGpa,
    chosenOptions: chosenOptions, resolveCourses: resolveCourses, yearCredits: yearCredits, toggleOption: toggleOption
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NUCalc = api;
})(this);
