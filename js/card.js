/* Shareable 1200x630 Editorial Result Card PNG Generator (pure <canvas>, strict CSP safe) */
(function (root) {
  'use strict';

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function renderCardDataUrl(data) {
    var canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 630;
    var ctx = canvas.getContext('2d');

    // Background: Deep Bangladeshi academic emerald
    ctx.fillStyle = '#114B32';
    ctx.fillRect(0, 0, 1200, 630);

    // Subtle geometric ledger lines
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 1;
    for (var gx = 80; gx < 1200; gx += 80) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, 630); ctx.stroke();
    }
    for (var gy = 80; gy < 630; gy += 80) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(1200, gy); ctx.stroke();
    }

    // Left Column: Crest + Identity + Department + Breakdown
    roundRect(ctx, 68, 56, 52, 52, 13);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fill();
    ctx.strokeStyle = '#A7F3D0';
    ctx.lineWidth = 2.2;
    roundRect(ctx, 79, 67, 30, 30, 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(86, 77); ctx.lineTo(96, 77);
    ctx.moveTo(86, 83); ctx.lineTo(102, 83);
    ctx.moveTo(86, 89); ctx.lineTo(98, 89);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.fillStyle = '#A7F3D0';
    ctx.font = '700 20px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
    ctx.fillText('NATIONAL UNIVERSITY · BANGLADESH', 136, 89);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 46px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
    ctx.fillText(String(data.deptName || 'Honours').slice(0, 26), 68, 178);

    ctx.fillStyle = '#C7E3D2';
    ctx.font = '600 22px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
    ctx.fillText((data.subtitle || ''), 68, 218);

    // Year Breakdown List on Left
    var rows = (data.rows || []).slice(0, 4);
    var startY = 276;
    rows.forEach(function (r, idx) {
      var y = startY + idx * 62;
      roundRect(ctx, 68, y, 560, 50, 10);
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      ctx.fill();

      ctx.fillStyle = '#ECFDF5';
      ctx.font = '600 19px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
      ctx.fillText(String(r.label), 88, y + 32);

      ctx.fillStyle = '#A7F3D0';
      ctx.font = '500 16px "JetBrains Mono", monospace';
      ctx.fillText(String(r.creditsText), 320, y + 32);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 21px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(String(r.gpaText), 608, y + 32);
      ctx.textAlign = 'left';
    });

    // Right Score Card (Crisp White Editorial Sheet)
    roundRect(ctx, 686, 56, 446, 518, 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    ctx.fillStyle = '#526358';
    ctx.font = '700 18px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
    ctx.fillText(String(data.scoreLabel || 'CUMULATIVE CGPA').toUpperCase(), 724, 106);

    // Big Score
    ctx.fillStyle = '#122018';
    ctx.font = '700 104px "JetBrains Mono", monospace';
    ctx.fillText(data.score != null ? data.score.toFixed(2) : '0.00', 720, 226);

    ctx.fillStyle = '#526358';
    ctx.font = '600 26px "JetBrains Mono", monospace';
    ctx.fillText('/ 4.00', 984, 222);

    // Letter & Class Pills
    var pillX = 724;
    if (data.letter) {
      roundRect(ctx, pillX, 260, 88, 42, 21);
      ctx.fillStyle = '#E3F1E8';
      ctx.fill();
      ctx.fillStyle = '#114B32';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(data.letter, pillX + 44, 289);
      ctx.textAlign = 'left';
      pillX += 102;
    }
    if (data.classLabel) {
      roundRect(ctx, pillX, 260, 196, 42, 21);
      ctx.fillStyle = '#114B32';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 19px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(data.classLabel, pillX + 98, 288);
      ctx.textAlign = 'left';
    }

    // Divider & Credits Progress Bar
    ctx.fillStyle = '#D9E1D8';
    ctx.fillRect(724, 342, 370, 1);

    ctx.fillStyle = '#526358';
    ctx.font = '600 17px "Plus Jakarta Sans", "Hind Siliguri", sans-serif';
    ctx.fillText('CREDITS COUNTED', 724, 384);

    ctx.fillStyle = '#122018';
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.fillText((data.earnedCredits || 0) + ' / ' + (data.totalCredits || 0), 724, 424);

    var pct = data.totalCredits > 0 ? Math.min(1, (data.earnedCredits || 0) / data.totalCredits) : 0;
    roundRect(ctx, 724, 448, 370, 12, 6);
    ctx.fillStyle = '#EAEFE9';
    ctx.fill();
    if (pct > 0) {
      roundRect(ctx, 724, 448, Math.max(12, Math.round(370 * pct)), 12, 6);
      ctx.fillStyle = '#114B32';
      ctx.fill();
    }

    ctx.fillStyle = '#526358';
    ctx.font = '500 15px "JetBrains Mono", monospace';
    ctx.fillText('mamun-abdu.github.io/nu-cgpa-calculator', 724, 536);

    // Bottom Left Footer
    ctx.fillStyle = '#A7F3D0';
    ctx.font = '500 16px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Unofficial student summary · Verified NU syllabus credits · ' + new Date().toLocaleDateString(), 68, 574);

    return canvas.toDataURL('image/png');
  }

  function downloadResultCard(data) {
    var url = renderCardDataUrl(data);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'nu-cgpa-result-card.png';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return url;
  }

  root.NUCard = { renderCardDataUrl: renderCardDataUrl, downloadResultCard: downloadResultCard };
})(window);
