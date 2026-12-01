// Виконується синхронно в <head>, щоб уникнути «спалаху» світлої теми перед завантаженням сторінки.
(function () {
  var theme = null;

  try {
    theme = localStorage.getItem('myfolio:theme');
  } catch (error) {
    theme = null;
  }

  var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;

  if (theme === 'dark' || (theme !== 'light' && prefersDark)) {
    document.documentElement.classList.add('dark');
  }

  window.MDP = window.MDP || {};
})();
