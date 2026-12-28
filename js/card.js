/* Result card PNG, drawn on a canvas. */
(function (root) {
  'use strict';
  var LATIN = '"Hanken Grotesk", "Hind Siliguri", sans-serif';
  var SERIF = '"Literata", "Hind Siliguri", Georgia, serif';

  function fit(ctx, text, max) {
    text = String(text || '');
    if (ctx.measureText(text).width <= max) return text;
    while (text.length > 1 && ctx.measureText(text + '…').width > max) text = text.slice(0, -1);
    return text + '…';
  }

  function render(d) {
    var rows = (d.rows || []).slice(0, 20);
    var SANS = d.lang === 'bn' ? '"Hind Siliguri", sans-serif' : LATIN;
    var W = 1080, top = 470, H = top + rows.length * 64 + 170;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var c = cv.getContext('2d');
    c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#0F3D30'; c.fillRect(0, 0, W, top - 30);

    // Monogram, not the university crest.
    c.strokeStyle = '#F2C14E'; c.lineWidth = 3; c.strokeRect(72, 64, 88, 88);
    c.fillStyle = '#F2C14E'; c.font = '600 34px ' + SERIF; c.textAlign = 'center'; c.fillText('NU', 116, 120); c.textAlign = 'left';
    c.fillStyle = '#FFFFFF'; c.font = '700 42px ' + SANS; c.fillText(fit(c, d.title, W - 260), 188, 104);
    c.fillStyle = '#BFD6CC'; c.font = '500 26px ' + SANS; c.fillText(fit(c, d.subtitle, W - 260), 188, 146);

    c.fillStyle = '#BFD6CC'; c.font = '600 26px ' + SANS; c.fillText(d.label, 72, 222);
    c.fillStyle = '#FFFFFF'; c.font = '600 132px ' + SERIF; c.fillText(d.score == null ? '–' : d.score.toFixed(2), 66, 352);
    c.textAlign = 'right';
    c.fillStyle = '#F2C14E'; c.font = '700 34px ' + SANS; c.fillText(d.classLabel || '', W - 72, 290);
    c.fillStyle = '#BFD6CC'; c.font = '500 26px ' + SANS; c.fillText((d.letter ? d.letter + ', ' : '') + d.credits, W - 72, 336);
    c.textAlign = 'left';

    c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(72, 390, W - 144, 8);
    c.fillStyle = '#F2C14E'; c.fillRect(72, 390, (W - 144) * ((d.score || 0) / 4), 8);

    rows.forEach(function (r, i) {
      var y = top + i * 64 + 34;
      c.fillStyle = '#17221D'; c.font = '600 28px ' + SANS; c.fillText(fit(c, r.label, 640), 72, y);
      c.fillStyle = '#5B6862'; c.font = '500 24px ' + SANS; c.textAlign = 'right'; c.fillText(r.cr, W - 230, y);
      c.fillStyle = '#17221D'; c.font = '700 30px ' + SANS; c.fillText(r.gpa, W - 72, y);
      c.textAlign = 'left';
      c.fillStyle = '#E3E6E1'; c.fillRect(72, y + 20, W - 144, 2);
    });
    c.fillStyle = '#F3F4F1'; c.fillRect(0, H - 130, W, 130);
    c.fillStyle = '#0F3D30'; c.font = '700 24px ' + LATIN; c.fillText(d.site || 'mamun-abdu.github.io/nu-cgpa-calculator', 72, H - 76);
    c.fillStyle = '#4F5C56'; var fs = 22; c.font = '500 ' + fs + 'px ' + SANS;
    while (fs > 16 && c.measureText(d.foot).width > W - 144) c.font = '500 ' + (--fs) + 'px ' + SANS;
    c.fillText(fit(c, d.foot, W - 144), 72, H - 38);
    return cv.toDataURL('image/png');
  }

  function download(d) {
    var a = document.createElement('a');
    a.href = render(d); a.download = 'nu-cgpa-result.png';
    document.body.appendChild(a); a.click(); a.remove();
  }
  root.NUCard = { render: render, download: download };
})(window);
