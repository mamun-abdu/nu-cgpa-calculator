/* Result card PNG (2x retina), drawn on a canvas. Supports both single-term course-by-course and cumulative summaries. */
(function (root) {
  'use strict';
  var LATIN = '"Hanken Grotesk", "SolaimanLipi", system-ui, sans-serif';
  var SERIF = '"Literata", "Tiro Bangla", Georgia, serif';
  var BN_SANS = '"SolaimanLipi", "Tiro Bangla", sans-serif';
  var BN_SERIF = '"Tiro Bangla", "SolaimanLipi", Georgia, serif';

  var BADGE = {
    a: { fg: '#047857', bg: '#ECFDF5' },
    b: { fg: '#1D4ED8', bg: '#EFF6FF' },
    c: { fg: '#B45309', bg: '#FFFBEB' },
    d: { fg: '#BE123C', bg: '#FFF1F2' },
    none: { fg: '#475569', bg: '#EEF2F7' }
  };

  function fit(ctx, text, max) {
    text = String(text || '');
    if (ctx.measureText(text).width <= max) return text;
    while (text.length > 1 && ctx.measureText(text + '…').width > max) text = text.slice(0, -1);
    return text + '…';
  }

  function wrapLines(ctx, text, max, maxLines) {
    text = String(text || '').trim();
    if (!text) return [''];
    if (ctx.measureText(text).width <= max) return [text];
    var words = text.split(/\s+/), lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var next = cur ? cur + ' ' + words[i] : words[i];
      if (ctx.measureText(next).width <= max) { cur = next; }
      else {
        if (cur) lines.push(cur);
        cur = words[i];
        if (lines.length === maxLines - 1) {
          var rest = [cur].concat(words.slice(i + 1)).join(' ');
          lines.push(fit(ctx, rest, max));
          return lines;
        }
      }
    }
    if (cur) lines.push(fit(ctx, cur, max));
    return lines.slice(0, maxLines);
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function computeLayout(d, measureFn) {
    var rows = d.rows || [];
    var isTerm = d.mode === 'term';
    var W = 1080;
    var headerH = d.cumulative ? 426 : 400;
    var theadH = 52;
    var footH = d.student ? 160 : 118;
    var rowLayouts = rows.map(function (r) {
      if (!isTerm) return { r: r, lines: [String(r.label || '')], h: 64 };
      var lines = measureFn ? measureFn(String(r.name || ''), 488) : [String(r.name || '')];
      return { r: r, lines: lines, h: lines.length > 1 ? 76 : 56 };
    });
    var bodyH = rowLayouts.reduce(function (s, x) { return s + x.h; }, 0);
    var H = headerH + theadH + bodyH + 24 + footH;
    return { W: W, H: H, headerH: headerH, theadH: theadH, footH: footH, isTerm: isTerm, rowLayouts: rowLayouts };
  }

  function render(d) {
    var SANS = d.lang === 'bn' ? BN_SANS : LATIN;
    var HEAD = d.lang === 'bn' ? BN_SERIF : SANS;
    var SCALE = 2;

    // Pre-measure course titles with a scratch canvas so height fits every row cleanly
    var probe = document.createElement('canvas').getContext('2d');
    probe.font = '600 22px ' + SANS;
    var L = computeLayout(d, function (txt, maxW) { return wrapLines(probe, txt, maxW, 2); });
    var W = L.W, H = L.H;

    var cv = document.createElement('canvas');
    cv.width = W * SCALE;
    cv.height = H * SCALE;
    var c = cv.getContext('2d');
    c.scale(SCALE, SCALE);

    // Pure white card background
    c.fillStyle = '#FFFFFF';
    c.fillRect(0, 0, W, H);

    // Deep editorial ink-navy header
    c.fillStyle = '#0F2544';
    c.fillRect(0, 0, W, L.headerH);

    // App mark, same geometry as icon.svg.
    c.save();
    c.translate(64, 50);
    c.scale(78 / 64, 78 / 64);
    roundRect(c, 0, 0, 64, 64, 15);
    c.fillStyle = '#1D4ED8';
    c.fill();
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.fillStyle = '#FFFFFF'; c.fill(new Path2D('M19.5 29.4 26 32.2V41a6 6 0 0 0 12 0V32.2l6.5-2.8V41a12.5 12.5 0 0 1-25 0z'));
    c.strokeStyle = '#F59E0B'; c.fillStyle = '#F59E0B'; c.lineWidth = 2.6;
    c.stroke(new Path2D('M50 20.5v10'));
    c.beginPath(); c.arc(50, 32, 2.6, 0, Math.PI * 2); c.fill();
    c.lineWidth = 1.6;
    [['M32 10.5 53 19.5 32 28.5 11 19.5z', '#FBBF24'], ['M11 19.5h42L32 28.5z', '#F59E0B']].forEach(function (f) {
      var p = new Path2D(f[0]); c.fillStyle = f[1]; c.strokeStyle = f[1]; c.fill(p); c.stroke(p);
    });
    c.restore();
    c.textAlign = 'left';

    // Title & subtitle
    c.fillStyle = '#FFFFFF';
    c.font = '700 36px ' + HEAD;
    c.fillText(fit(c, d.title, W - 230), 164, 86);
    c.fillStyle = '#B8C7DE';
    c.font = '500 22px ' + SANS;
    c.fillText(fit(c, d.subtitle, W - 230), 164, 122);

    // Divider line
    c.fillStyle = 'rgba(255, 255, 255, 0.12)';
    c.fillRect(64, 156, W - 128, 1);

    // Primary GPA / CGPA metric
    c.fillStyle = '#B8C7DE';
    c.font = '600 22px ' + SANS;
    c.fillText(d.label || '', 64, 202);
    c.fillStyle = '#FFFFFF';
    c.font = '600 116px ' + SERIF;
    c.fillText(d.score == null ? '–' : d.score.toFixed(2), 60, 316);

    // Right side: class badge, letter & credits, optional cumulative pill
    c.textAlign = 'right';
    if (d.classLabel) {
      c.font = '700 22px ' + SANS;
      var cw = c.measureText(d.classLabel).width + 32;
      roundRect(c, W - 64 - cw, 212, cw, 40, 10);
      c.fillStyle = '#F5B942';
      c.fill();
      c.fillStyle = '#1C1300';
      c.fillText(d.classLabel, W - 80, 239);
    }
    c.fillStyle = '#E2E8F0';
    c.font = '600 23px ' + SANS;
    c.fillText((d.letter ? d.letter + '  ·  ' : '') + (d.credits || ''), W - 64, 288);

    if (d.cumulative) {
      var cumTxt = d.cumulative.label + ': ' + d.cumulative.value;
      c.font = '600 20px ' + SANS;
      var pw = c.measureText(cumTxt).width + 28;
      roundRect(c, W - 64 - pw, 306, pw, 36, 18);
      c.fillStyle = 'rgba(255, 255, 255, 0.12)';
      c.fill();
      c.fillStyle = '#BFDBFE';
      c.fillText(cumTxt, W - 78, 331);
    }
    c.textAlign = 'left';

    // Score progress bar
    var barY = L.headerH - 34;
    roundRect(c, 64, barY, W - 128, 7, 3.5);
    c.fillStyle = 'rgba(255, 255, 255, 0.15)';
    c.fill();
    var fillW = Math.max(0, (W - 128) * ((d.score || 0) / 4));
    if (fillW > 0) {
      roundRect(c, 64, barY, fillW, 7, 3.5);
      c.fillStyle = '#F5B942';
      c.fill();
    }

    // Table header strip
    var thY = L.headerH;
    c.fillStyle = '#F6F8FB';
    c.fillRect(0, thY, W, L.theadH);
    c.fillStyle = '#E2E8F0';
    c.fillRect(0, thY + L.theadH - 1, W, 1);

    c.fillStyle = '#5B6779';
    c.font = '700 17px ' + SANS;
    var cols = d.cols || (L.isTerm ? ['Code', 'Course', 'Cr', 'Grade', 'GP'] : ['Term', 'Credits', 'Grade', 'GPA']);
    var thBase = thY + 33;
    if (L.isTerm) {
      c.fillText(cols[0], 64, thBase);
      c.fillText(cols[1], 196, thBase);
      c.textAlign = 'right';
      c.fillText(cols[2], 768, thBase);
      c.textAlign = 'center';
      c.fillText(cols[3], 868, thBase);
      c.textAlign = 'right';
      c.fillText(cols[4], W - 64, thBase);
      c.textAlign = 'left';
    } else {
      c.fillText(cols[0], 64, thBase);
      c.textAlign = 'right';
      c.fillText(cols[1], 710, thBase);
      c.textAlign = 'center';
      c.fillText(cols[2], 845, thBase);
      c.textAlign = 'right';
      c.fillText(cols[3], W - 64, thBase);
      c.textAlign = 'left';
    }

    // Rows
    var curY = thY + L.theadH;
    L.rowLayouts.forEach(function (item, idx) {
      var r = item.r, rh = item.h;
      if (idx % 2 === 1) {
        c.fillStyle = '#FAFBFD';
        c.fillRect(0, curY, W, rh);
      }
      var midY = curY + Math.round(rh / 2) + 8;

      if (L.isTerm) {
        // Code
        c.fillStyle = '#5B6779';
        c.font = '600 19px ' + LATIN;
        var codes = String(r.code || '—').split(', ');
        if (codes.length > 1) {
          c.font = '600 15px ' + LATIN;
          codes.forEach(function (k, n) { c.fillText(k, 64, midY - 3 + (n - (codes.length - 1) / 2) * 17); });
        } else c.fillText(codes[0], 64, midY);

        // Course Name (1 or 2 lines)
        c.fillStyle = '#0F172A';
        c.font = '600 22px ' + SANS;
        if (item.lines.length === 1) {
          c.fillText(item.lines[0], 196, midY);
        } else {
          c.fillText(item.lines[0], 196, curY + 32);
          c.fillText(item.lines[1], 196, curY + 58);
        }

        // Credits
        c.textAlign = 'right';
        c.fillStyle = '#475569';
        c.font = '600 21px ' + LATIN;
        c.fillText(String(r.cr || ''), 768, midY);

        // Semantic Grade Pill
        var pal = BADGE[r.tier || 'none'] || BADGE.none;
        var pillW = 72, pillH = 34;
        roundRect(c, 868 - pillW / 2, curY + (rh - pillH) / 2, pillW, pillH, 17);
        c.fillStyle = pal.bg;
        c.fill();
        c.textAlign = 'center';
        c.fillStyle = pal.fg;
        c.font = '700 20px ' + LATIN;
        c.fillText(String(r.letter || '–'), 868, curY + rh / 2 + 7);

        // Grade Point
        c.textAlign = 'right';
        c.fillStyle = '#0F172A';
        c.font = '700 22px ' + LATIN;
        c.fillText(String(r.point || '–'), W - 64, midY);
        c.textAlign = 'left';
      } else {
        // Cumulative summary row
        c.fillStyle = '#0F172A';
        c.font = '600 24px ' + SANS;
        c.fillText(fit(c, r.label, 520), 64, midY);

        c.textAlign = 'right';
        c.fillStyle = '#475569';
        c.font = '500 22px ' + SANS;
        c.fillText(String(r.cr || ''), 710, midY);

        if (r.letter) {
          var tpal = BADGE[r.tier || 'none'] || BADGE.none;
          roundRect(c, 845 - 38, curY + (rh - 34) / 2, 76, 34, 17);
          c.fillStyle = tpal.bg;
          c.fill();
          c.textAlign = 'center';
          c.fillStyle = tpal.fg;
          c.font = '700 20px ' + LATIN;
          c.fillText(r.letter, 845, curY + rh / 2 + 7);
        }

        c.textAlign = 'right';
        c.fillStyle = '#0F172A';
        c.font = '700 26px ' + LATIN;
        c.fillText(String(r.gpa || '–'), W - 64, midY);
        c.textAlign = 'left';
      }

      // Row hairline
      c.fillStyle = '#E2E8F0';
      c.fillRect(64, curY + rh - 1, W - 128, 1);
      curY += rh;
    });

    // Footer band
    var fY = H - L.footH;
    c.fillStyle = '#F6F8FB';
    c.fillRect(0, fY, W, L.footH);
    c.fillStyle = '#E2E8F0';
    c.fillRect(0, fY, W, 1);

    c.fillStyle = '#0F2544';
    c.font = '700 22px ' + LATIN;
    if (d.student) {
      c.fillStyle = '#0F172A';
      c.font = '600 22px ' + SANS;
      c.fillText(fit(c, d.student, W - 128), 64, fY + 44);
      fY += 42;
      c.fillStyle = '#0F2544';
      c.font = '700 22px ' + LATIN;
    }
    c.fillText(d.site || 'nucgpa.pages.dev', 64, fY + 48);

    c.fillStyle = '#5B6779';
    var fs = 19;
    c.font = '500 ' + fs + 'px ' + SANS;
    while (fs > 14 && c.measureText(d.foot || '').width > W - 128) c.font = '500 ' + (--fs) + 'px ' + SANS;
    c.fillText(fit(c, d.foot || '', W - 128), 64, fY + 84);

    return cv.toDataURL('image/png');
  }

  function download(d) {
    var a = document.createElement('a');
    a.href = render(d);
    a.download = d.filename || 'nu-cgpa-result.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  var api = { render: render, download: download, computeLayout: computeLayout };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.NUCard = api;
})(typeof window !== 'undefined' ? window : null);
