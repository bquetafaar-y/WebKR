/**
 * Спільна логіка для всіх сторінок MyFolio:
 * темна тема, мобільне меню, активний пункт навігації, сповіщення (toast),
 * форма підписки у футері, завантаження бібліотек із CDN, аналітика.
 */
(function (global) {
  'use strict';

  const THEME_KEY = 'myfolio:theme';
  const SUBSCRIBE_KEY = 'myfolio:subscription';
  const THEME_TRANSITION_MS = 900;
  let themeTimer = 0;

  function storageGet(key) {
    try {
      return global.localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function storageSet(key, value) {
    try {
      global.localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }

  /* ---------- Сповіщення ---------- */

  function toast(message, type = 'success') {
    let region = document.getElementById('toast-region');

    if (!region) {
      region = document.createElement('div');
      region.id = 'toast-region';
      region.className = 'pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4';
      region.setAttribute('role', 'status');
      region.setAttribute('aria-live', 'polite');
      document.body.append(region);
    }

    const styles = {
      success: 'bg-emerald-600 text-white',
      error: 'bg-red-600 text-white',
      info: 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
    };

    const item = document.createElement('div');
    item.className = `toast pointer-events-auto max-w-md rounded-xl px-4 py-3 text-sm font-semibold shadow-lg ${styles[type] ?? styles.info}`;
    item.textContent = message;
    region.append(item);

    global.setTimeout(() => {
      item.classList.add('toast--hide');
      global.setTimeout(() => item.remove(), 300);
    }, 3200);
  }

  /* ---------- Темна / світла тема ---------- */

  function setupThemeToggle() {
    const buttons = document.querySelectorAll('[data-theme-toggle]');

    const sync = () => {
      const isDark = document.documentElement.classList.contains('dark');
      buttons.forEach((button) => {
        button.setAttribute('aria-pressed', String(isDark));
        button.setAttribute('aria-label', isDark ? 'Увімкнути світлу тему' : 'Увімкнути темну тему');
        button.title = isDark ? 'Світла тема' : 'Темна тема';
      });
    };

    const applyTheme = () => {
      const isDark = document.documentElement.classList.toggle('dark');
      storageSet(THEME_KEY, isDark ? 'dark' : 'light');
      sync();
      document.dispatchEvent(new CustomEvent('themechange', { detail: { dark: isDark } }));
    };

    /**
     * Анімація «коло з правого верхнього кута»: View Transitions API робить знімок старої теми,
     * а нова тема відкривається колом, що розростається від кнопки перемикача (вона праворуч угорі).
     * Браузери без View Transitions отримують плавну зміну кольорів (клас theme-transition).
     */
    const toggleTheme = (button) => {
      const root = document.documentElement;

      if (global.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        applyTheme();
        return;
      }

      if (typeof document.startViewTransition !== 'function') {
        root.classList.add('theme-transition');
        global.clearTimeout(themeTimer);
        themeTimer = global.setTimeout(() => root.classList.remove('theme-transition'), THEME_TRANSITION_MS + 100);
        applyTheme();
        return;
      }

      const rect = button.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      // Радіус до найвіддаленішого кута екрана (лівого нижнього), щоб коло накрило всю сторінку.
      const radius = Math.hypot(Math.max(x, global.innerWidth - x), Math.max(y, global.innerHeight - y));

      let updated = false;
      const transition = document.startViewTransition(() => {
        updated = true;
        applyTheme();
      });

      // Страховка: якщо браузер не встиг почати анімацію (немає кадрів рендерингу), тема перемикається одразу.
      global.setTimeout(() => {
        if (!updated) {
          transition.skipTransition();
        }
      }, 400);

      transition.ready.then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: THEME_TRANSITION_MS, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' }
        );
      }).catch(() => {
        /* анімацію пропущено (напр., вкладка неактивна) — тема вже змінена */
      });
    };

    buttons.forEach((button) => {
      button.addEventListener('click', () => toggleTheme(button));
    });

    // Поки користувач не обрав тему вручну, стежимо за системними налаштуваннями.
    global.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (event) => {
      if (!storageGet(THEME_KEY)) {
        document.documentElement.classList.toggle('dark', event.matches);
        sync();
      }
    });

    sync();
  }

  /* ---------- Мобільне меню ---------- */

  function setupMobileMenu() {
    const button = document.querySelector('[data-menu-button]');
    const menu = document.getElementById('mobile-menu');

    if (!button || !menu) {
      return;
    }

    const close = () => {
      menu.classList.add('hidden');
      button.setAttribute('aria-expanded', 'false');
    };

    button.addEventListener('click', () => {
      const open = menu.classList.toggle('hidden') === false;
      button.setAttribute('aria-expanded', String(open));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !menu.classList.contains('hidden')) {
        close();
        button.focus();
      }
    });

    global.matchMedia('(min-width: 768px)').addEventListener('change', (event) => {
      if (event.matches) {
        close();
      }
    });
  }

  function markActiveNav() {
    const page = document.body.dataset.page;

    document.querySelectorAll('[data-nav]').forEach((link) => {
      if (link.dataset.nav === page) {
        link.setAttribute('aria-current', 'page');
      }
    });
  }

  /* ---------- Підписка у футері ---------- */

  function setupSubscribe() {
    const form = document.getElementById('subscribe-form');

    if (!form) {
      return;
    }

    const email = document.getElementById('subscribe-email');
    const consent = document.getElementById('subscribe-consent');
    const done = document.getElementById('subscribe-done');
    const { SUBSCRIBE_RULES, createFieldController } = global.MDP.forms;
    let submitted = false;

    const showDone = (address) => {
      done.textContent = `Ви підписані на добірку порад: ${address}.`;
      done.hidden = false;
    };

    const saved = storageGet(SUBSCRIBE_KEY);

    if (saved) {
      showDone(saved);
    }

    const controller = createFieldController({
      email: { input: email, rule: SUBSCRIBE_RULES.email },
      consent: { input: consent, rule: SUBSCRIBE_RULES.consent }
    }, { submitted: () => submitted });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submitted = true;

      if (!controller.validateAll()) {
        controller.firstInvalid()?.focus();
        return;
      }

      const address = email.value.trim();
      storageSet(SUBSCRIBE_KEY, address);
      form.reset();
      controller.reset();
      submitted = false;
      showDone(address);
      toast('Дякуємо за підписку! Перший лист — уже цього тижня.');
    });
  }

  /* ---------- Vercel Web Analytics (лише на опублікованому сайті) ---------- */

  function loadAnalytics() {
    const { hostname, protocol } = global.location;

    if (protocol === 'file:' || hostname === 'localhost' || hostname === '127.0.0.1') {
      return;
    }

    global.va = global.va || function va(...args) {
      (global.vaq = global.vaq || []).push(args);
    };

    const script = document.createElement('script');
    script.defer = true;
    script.src = '/_vercel/insights/script.js';
    script.onerror = () => console.info('Vercel Analytics не увімкнена в налаштуваннях проєкту.');
    document.head.append(script);
  }

  /* ---------- Завантаження бібліотек із CDN ---------- */

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src="${src}"]`);

      if (existing) {
        if (existing.dataset.loaded) {
          resolve();
        } else {
          existing.addEventListener('load', resolve, { once: true });
          existing.addEventListener('error', () => reject(new Error(`Не вдалося завантажити скрипт: ${src}`)), { once: true });
        }

        return;
      }

      const script = document.createElement('script');
      script.src = src;
      script.onload = () => {
        script.dataset.loaded = 'true';
        resolve();
      };
      script.onerror = () => reject(new Error(`Не вдалося завантажити скрипт: ${src}`));
      document.head.append(script);
    });
  }

  function loadStylesheet(href) {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`link[href="${href}"]`)) {
        resolve();
        return;
      }

      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      link.onload = resolve;
      link.onerror = () => reject(new Error(`Не вдалося завантажити стилі: ${href}`));
      document.head.append(link);
    });
  }

  const CDN = Object.freeze({
    swiperCss: 'https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.css',
    swiperJs: 'https://cdn.jsdelivr.net/npm/swiper@11/swiper-bundle.min.js',
    fancyboxCss: 'https://cdn.jsdelivr.net/npm/@fancyapps/ui@5.0/dist/fancybox/fancybox.css',
    fancyboxJs: 'https://cdn.jsdelivr.net/npm/@fancyapps/ui@5.0/dist/fancybox/fancybox.umd.js'
  });

  function loadFancybox() {
    return Promise.all([loadStylesheet(CDN.fancyboxCss), loadScript(CDN.fancyboxJs)]).then(() => {
      if (!global.Fancybox) {
        throw new Error('Fancybox не завантажився. Перевірте підключення до інтернету.');
      }

      return global.Fancybox;
    });
  }

  function loadSwiper() {
    return Promise.all([loadStylesheet(CDN.swiperCss), loadScript(CDN.swiperJs)]).then(() => {
      if (typeof global.Swiper !== 'function') {
        throw new Error('Swiper не завантажився. Перевірте підключення до інтернету.');
      }

      return global.Swiper;
    });
  }

  /** Викликає callback, коли елемент наближається до області перегляду (ліниве завантаження). */
  function whenNear(element, callback, rootMargin = '400px 0px') {
    if (!element) {
      return;
    }

    if (!('IntersectionObserver' in global)) {
      callback();
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        callback();
      }
    }, { rootMargin });

    observer.observe(element);
  }

  /** Плавна поява секцій під час прокрутки. */
  function setupReveal() {
    const items = document.querySelectorAll('[data-reveal]');

    if (!('IntersectionObserver' in global) || global.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      items.forEach((item) => item.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -10% 0px' });

    items.forEach((item) => observer.observe(item));
  }

  /** Анімований лічильник для статистики: <span data-count-to="1200">. */
  function setupCounters() {
    const counters = document.querySelectorAll('[data-count-to]');
    const reduce = global.matchMedia('(prefers-reduced-motion: reduce)').matches;

    counters.forEach((node) => {
      const target = Number(node.dataset.countTo);
      const suffix = node.dataset.countSuffix ?? '';
      const format = (value) => `${Math.round(value).toLocaleString('uk-UA')}${suffix}`;

      if (reduce || !Number.isFinite(target)) {
        node.textContent = format(target);
        return;
      }

      whenNear(node, () => {
        const start = performance.now();
        const step = (now) => {
          const progress = Math.min(1, (now - start) / 1200);
          node.textContent = format(target * (1 - (1 - progress) ** 3));

          if (progress < 1) {
            global.requestAnimationFrame(step);
          }
        };
        global.requestAnimationFrame(step);
      }, '0px');
    });
  }

  global.MDP.ui = Object.freeze({
    storageGet,
    storageSet,
    toast,
    loadScript,
    loadStylesheet,
    loadFancybox,
    loadSwiper,
    whenNear,
    CDN
  });

  document.addEventListener('DOMContentLoaded', () => {
    setupThemeToggle();
    setupMobileMenu();
    markActiveNav();
    setupSubscribe();
    setupReveal();
    setupCounters();
    document.querySelectorAll('[data-year]').forEach((node) => {
      node.textContent = String(new Date().getFullYear());
    });
    global.setTimeout(loadAnalytics, 1500);
  });
})(window);
