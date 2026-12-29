/* Motion for the score card: count-up and a light tilt. Off under reduced motion. */
(function (root) {
  'use strict';
  var MAX_TILT = 4;

  function ease(t) { return 1 - Math.pow(1 - t, 3); }
  function between(from, to, t) { return t >= 1 ? to : from + (to - from) * ease(Math.max(0, t)); }
  // x and y are 0..1 across the card.
  function tilt(x, y, max) {
    var m = max == null ? MAX_TILT : max;
    var c = function (v) { return Math.min(1, Math.max(0, v)) - 0.5; };
    return { rx: +(c(y) * -2 * m).toFixed(2) + 0, ry: +(c(x) * 2 * m).toFixed(2) + 0 };
  }
  function allowed() {
    return !(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) && !!root.requestAnimationFrame;
  }

  function count(node, from, to, ms) {
    if (to == null || from === to || !allowed()) return;
    var start = null, dur = ms || 520;
    node.textContent = from.toFixed(2);
    root.requestAnimationFrame(function step(now) {
      if (!node.isConnected) return;
      if (start == null) start = now;
      var t = (now - start) / dur;
      node.textContent = between(from, to, t).toFixed(2);
      if (t < 1) root.requestAnimationFrame(step);
    });
  }

  function settle(node) {
    if (!allowed() || !node.animate) return;
    node.animate([{ transform: 'perspective(900px) rotateX(9deg) translateY(6px) scale(.98)', opacity: .4 },
      { transform: 'perspective(900px) rotateX(0) translateY(0) scale(1)', opacity: 1 }], { duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }

  function pop(node) {
    if (!allowed() || !node.animate) return;
    node.animate([{ transform: 'scale(.92)' }, { transform: 'scale(1.04)', offset: .6 }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
  }

  function attachTilt(node) {
    if (!allowed()) return;
    var frame = 0, last = null, timer = 0;
    var apply = function () {
      frame = 0;
      if (!last) return;
      var r = node.getBoundingClientRect();
      var a = tilt((last.x - r.left) / r.width, (last.y - r.top) / r.height, last.touch ? 3 : MAX_TILT);
      node.style.transform = 'perspective(900px) rotateX(' + a.rx + 'deg) rotateY(' + a.ry + 'deg)';
      node.style.setProperty('--gx', ((last.x - r.left) / r.width * 100).toFixed(1) + '%');
      node.style.setProperty('--gy', ((last.y - r.top) / r.height * 100).toFixed(1) + '%');
    };
    var reset = function () { last = null; node.style.transform = ''; node.classList.remove('tilting'); };
    var move = function (e) {
      if (document.body.classList.contains('compact') && root.innerWidth < 768) return;
      last = { x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse' };
      node.classList.add('tilting');
      if (!frame) frame = root.requestAnimationFrame(apply);
    };
    node.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') move(e); });
    node.addEventListener('pointerleave', reset);
    node.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' || e.target.closest('button')) return;
      move(e); clearTimeout(timer); timer = setTimeout(reset, 420);
    });
  }

  var api = { between: between, tilt: tilt, count: count, settle: settle, pop: pop, attachTilt: attachTilt };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NUMotion = api;
})(this);
