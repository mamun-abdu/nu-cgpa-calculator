/* Applies saved theme before first paint (external file for strict CSP). */
(function () {
  'use strict';
  try {
    var t = localStorage.getItem('nu-cgpa-theme');
    if (t === 'dark' || (!t && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.dataset.theme = 'dark';
    }
  } catch (e) {}
})();
