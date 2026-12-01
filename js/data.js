/**
 * Асинхронне завантаження контенту з data/data.json (fetch + async/await) з тайм-аутом і кешуванням.
 * Якщо сайт відкрито як файл (file://), браузер блокує fetch локальних файлів —
 * тоді підвантажується резервна копія тих самих даних data/data.js.
 */
(function (global) {
  'use strict';

  let cache = null;

  function loadFallback() {
    if (global.MDP_DATA) {
      return Promise.resolve(global.MDP_DATA);
    }

    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'data/data.js';
      script.onload = () => (global.MDP_DATA ? resolve(global.MDP_DATA) : reject(new Error('Резервні дані порожні.')));
      script.onerror = () => reject(new Error('Не вдалося завантажити резервні дані.'));
      document.head.append(script);
    });
  }

  async function fetchJson(timeout) {
    const controller = new AbortController();
    const timer = global.setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch('data/data.json', { signal: controller.signal });

      if (!response.ok) {
        throw new Error(`Сервер повернув статус ${response.status}.`);
      }

      return await response.json();
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('Сервер не відповів вчасно. Перевірте з’єднання.');
      }

      throw error instanceof SyntaxError ? new Error('Файл даних пошкоджено (некоректний JSON).') : error;
    } finally {
      global.clearTimeout(timer);
    }
  }

  function checkShape(data) {
    if (!data || !Array.isArray(data.examples) || !Array.isArray(data.testimonials)) {
      throw new Error('Файл даних має неочікувану структуру.');
    }

    return data;
  }

  async function load({ timeout = 8000 } = {}) {
    if (cache) {
      return cache;
    }

    if (global.location.protocol === 'file:') {
      cache = checkShape(await loadFallback());
      return cache;
    }

    try {
      cache = checkShape(await fetchJson(timeout));
    } catch (error) {
      console.warn('data.json недоступний, використовуємо резервну копію:', error.message);

      try {
        cache = checkShape(await loadFallback());
      } catch {
        throw error;
      }
    }

    return cache;
  }

  /** Показує в контейнері повідомлення про помилку з кнопкою повторної спроби. */
  function renderLoadError(container, error, onRetry) {
    container.replaceChildren();
    container.setAttribute('aria-busy', 'false');

    const box = document.createElement('div');
    box.className = 'col-span-full rounded-xl border border-red-200 bg-red-50 p-5 text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200';
    box.setAttribute('role', 'alert');

    const title = document.createElement('p');
    title.className = 'font-semibold';
    title.textContent = 'Не вдалося завантажити дані.';

    const details = document.createElement('p');
    details.className = 'mt-1 text-sm';
    details.textContent = error.message;

    box.append(title, details);

    if (onRetry) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn-secondary mt-3';
      button.textContent = 'Спробувати ще раз';
      button.addEventListener('click', onRetry);
      box.append(button);
    }

    container.append(box);
  }

  global.MDP.data = Object.freeze({ load, renderLoadError });
})(window);
