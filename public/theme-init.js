// Applies the saved theme before Angular boots to avoid a flash of the wrong theme.
(function () {
  try {
    var pref = JSON.parse(localStorage.getItem('devtoolkit:theme') || '"system"');
    var dark = pref === 'dark' || (pref !== 'light' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (dark) document.documentElement.classList.add('dark');
  } catch (e) {}
})();
