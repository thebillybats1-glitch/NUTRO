(function () {
  try {
    var saved = localStorage.getItem('nutro_theme');
    var theme = saved === 'dark' || saved === 'light' ? saved : 'light';
    document.documentElement.dataset.theme = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#0F1110' : '#F7F6F2');
    }
  } catch (e) {
    document.documentElement.dataset.theme = 'light';
  }
})();
