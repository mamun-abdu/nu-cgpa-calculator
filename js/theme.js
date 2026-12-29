/* Applies saved theme before first paint (external file for strict CSP). */
(function () {
  'use strict';
  var root = document.documentElement;
  window.NUThemeColor = function () {
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', root.dataset.theme === 'dark' ? '#111827' : '#FFFFFF');
  };
  try {
    var t = localStorage.getItem('nu-cgpa-theme');
    if (t === 'dark' || (!t && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      root.dataset.theme = 'dark';
    }
  } catch (e) {}
  window.NUThemeColor();
})();
