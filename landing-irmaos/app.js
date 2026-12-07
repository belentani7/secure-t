(function () {
  'use strict';

  var html = document.documentElement;
  var THEME_KEY = 'secure-t-irmaos-tema';

  /* Tema: dia carioca / noite carioca */
  var toggle = document.querySelector('[data-theme-toggle]');
  var metaTheme = document.querySelector('meta[name="theme-color"]');

  function applyTheme(theme) {
    html.dataset.theme = theme;
    if (toggle) toggle.setAttribute('aria-pressed', theme === 'noite' ? 'true' : 'false');
    if (metaTheme) metaTheme.setAttribute('content', theme === 'noite' ? '#081820' : '#f7f1e6');
  }

  var saved = null;
  try { saved = localStorage.getItem(THEME_KEY); } catch (error) { saved = null; }

  if (saved === 'noite' || saved === 'dia') {
    applyTheme(saved);
  } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    applyTheme('noite');
  }

  if (toggle) {
    toggle.addEventListener('click', function () {
      var next = html.dataset.theme === 'noite' ? 'dia' : 'noite';
      applyTheme(next);
      try { localStorage.setItem(THEME_KEY, next); } catch (error) { /* modo privado */ }
    });
  }

  /* Progresso de leitura */
  var bar = document.querySelector('[data-progress]');

  function updateProgress() {
    if (!bar) return;
    var height = document.documentElement.scrollHeight - window.innerHeight;
    var ratio = height > 0 ? Math.min(window.scrollY / height, 1) : 0;
    bar.style.width = (ratio * 100).toFixed(2) + '%';
  }

  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress);
  updateProgress();

  /* Revelação ao entrar na tela */
  var items = document.querySelectorAll('.revela');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach(function (item) { item.classList.add('in'); });
  } else {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    items.forEach(function (item) { observer.observe(item); });
  }

  /* Ano atual no rodapé */
  var year = document.querySelector('[data-ano]');
  if (year) year.textContent = new Date().getFullYear();
})();
