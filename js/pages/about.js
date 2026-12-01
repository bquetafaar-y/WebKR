/** Сторінка «Про сервіс»: FAQ-акордеон з data.json на основі нативних <details>/<summary>. */
(function (global) {
  'use strict';

  const { data } = global.MDP;
  const list = document.getElementById('faq-list');

  async function init() {
    list.setAttribute('aria-busy', 'true');

    try {
      const { faq = [] } = await data.load();

      list.replaceChildren(...faq.map((item, index) => {
        const details = document.createElement('details');
        details.className = 'group card p-0';
        details.open = index === 0;

        const summary = document.createElement('summary');
        summary.className = 'flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-semibold [&::-webkit-details-marker]:hidden';
        summary.textContent = item.question;

        const icon = document.createElement('span');
        icon.className = 'text-xl text-brand-600 transition-transform group-open:rotate-45 dark:text-brand-300';
        icon.setAttribute('aria-hidden', 'true');
        icon.textContent = '+';
        summary.append(icon);

        const answer = document.createElement('p');
        answer.className = 'muted px-5 pb-5 leading-7';
        answer.textContent = item.answer;

        details.append(summary, answer);
        return details;
      }));

      list.setAttribute('aria-busy', 'false');
    } catch (error) {
      data.renderLoadError(list, error, init);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
