/**
 * Сторінка «Контакти»: форма зворотного зв’язку.
 * Валідація як у CarePoint: червона рамка і текст помилки, зелена рамка для коректного поля,
 * телефон у форматі +380XXXXXXXXX, обов’язкова згода з політикою конфіденційності,
 * фокус на першому некоректному полі, модальне вікно після успішного надсилання.
 * Надіслані звернення відображаються у блоці «Ваші звернення» (зберігаються в localStorage).
 */
(function (global) {
  'use strict';

  const { forms, ui } = global.MDP;
  const TICKETS_KEY = 'myfolio:tickets';

  const form = document.getElementById('contact-form');
  const submit = document.getElementById('c-submit');
  const phone = document.getElementById('c-phone');
  const message = document.getElementById('c-message');
  const dialog = document.getElementById('success-dialog');
  const ticketsList = document.getElementById('tickets-list');
  const clearTickets = document.getElementById('clear-tickets');
  const counter = document.querySelector('[data-counter="c-message"]');

  let submitted = false;

  const inputs = {
    name: document.getElementById('c-name'),
    email: document.getElementById('c-email'),
    phone,
    topic: document.getElementById('c-topic'),
    message,
    consent: document.getElementById('c-consent')
  };

  const controller = forms.createFieldController(
    Object.fromEntries(Object.entries(inputs).map(([key, input]) => [key, { input, rule: forms.CONTACT_RULES[key] }])),
    { submitted: () => submitted }
  );

  forms.attachPhonePrefix(phone);

  /* ---------- Історія звернень ---------- */

  function readTickets() {
    try {
      const parsed = JSON.parse(ui.storageGet(TICKETS_KEY) ?? '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function renderTickets() {
    const tickets = readTickets();
    clearTickets.hidden = tickets.length === 0;

    if (tickets.length === 0) {
      const empty = document.createElement('li');
      empty.className = 'muted';
      empty.textContent = 'Тут з’являться надіслані звернення.';
      ticketsList.replaceChildren(empty);
      return;
    }

    ticketsList.replaceChildren(...tickets.slice(0, 5).map((ticket) => {
      const li = document.createElement('li');
      li.className = 'rounded-xl border border-slate-200 p-3 dark:border-slate-700';

      const top = document.createElement('p');
      top.className = 'flex items-center justify-between gap-2';
      const id = document.createElement('span');
      id.className = 'font-semibold';
      id.textContent = `№ ${ticket.id}`;
      const status = document.createElement('span');
      status.className = 'rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200';
      status.textContent = 'Отримано';
      top.append(id, status);

      const topic = document.createElement('p');
      topic.className = 'mt-1';
      topic.textContent = ticket.topic;

      const date = document.createElement('p');
      date.className = 'muted text-xs';
      date.textContent = new Date(ticket.createdAt).toLocaleString('uk-UA', { dateStyle: 'medium', timeStyle: 'short' });

      li.append(top, topic, date);
      return li;
    }));
  }

  function saveTicket(values) {
    const ticket = {
      id: `MF-${Date.now().toString().slice(-6)}`,
      topic: values.topic,
      email: values.email,
      createdAt: new Date().toISOString()
    };
    const tickets = [ticket, ...readTickets()].slice(0, 20);
    ui.storageSet(TICKETS_KEY, JSON.stringify(tickets));
    return ticket;
  }

  /* ---------- Обробники ---------- */

  message.addEventListener('input', () => {
    counter.textContent = String(message.value.length);
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submitted = true;

    // Пастка для ботів: приховане поле має лишатися порожнім.
    if (document.getElementById('c-company').value) {
      return;
    }

    if (!controller.validateAll()) {
      controller.firstInvalid()?.focus();
      ui.toast('Перевірте поля, позначені червоним.', 'error');
      return;
    }

    const values = {
      name: inputs.name.value.trim(),
      email: inputs.email.value.trim(),
      topic: inputs.topic.value
    };

    submit.disabled = true;
    submit.textContent = 'Надсилаємо…';

    global.setTimeout(() => {
      const ticket = saveTicket(values);
      renderTickets();

      document.getElementById('success-text').textContent =
        `${values.name}, дякуємо! Звернення № ${ticket.id} зареєстровано. Відповідь надійде на ${values.email} протягом одного робочого дня.`;

      form.reset();
      controller.reset();
      counter.textContent = '0';
      submitted = false;
      submit.disabled = false;
      submit.textContent = 'Надіслати повідомлення';

      if (typeof dialog.showModal === 'function') {
        dialog.showModal();
        document.getElementById('success-close').focus();
      } else {
        ui.toast(`Звернення № ${ticket.id} надіслано.`);
      }
    }, 700);
  });

  dialog.addEventListener('close', () => inputs.name.focus());

  clearTickets.addEventListener('click', () => {
    ui.storageSet(TICKETS_KEY, '[]');
    renderTickets();
    ui.toast('Історію звернень очищено.', 'info');
  });

  renderTickets();
})(window);
