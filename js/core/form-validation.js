/**
 * Правила валідації форм сайту (зворотний зв’язок, підписка) та спільний контролер полів.
 * Поведінка повторює форму CarePoint: червона рамка й текст помилки при проблемі,
 * зелена рамка для коректного поля, перевірка після виходу з поля та під час виправлення.
 * Клієнтська перевірка лише покращує зручність: на сервері дані перевіряються повторно.
 */
(function (global) {
  'use strict';

  const core = global.MDP.core;

  const CONTACT_RULES = Object.freeze({
    name: (value) => core.nameError(value),
    email: (value) => core.emailError(value),
    phone: (value) => core.phoneError(value),
    topic: (value) => (value ? '' : 'Оберіть тему звернення.'),
    message: (value) => {
      const length = String(value ?? '').trim().length;

      if (length > 1000) {
        return 'Повідомлення довше за 1000 символів.';
      }

      return core.lengthError(value, 20, { label: 'Текст повідомлення' });
    },
    consent: (checked) => (checked ? '' : 'Для надсилання необхідно погодитися з політикою конфіденційності.')
  });

  const SUBSCRIBE_RULES = Object.freeze({
    email: (value) => core.emailError(value),
    consent: (checked) => (checked ? '' : 'Підтвердьте згоду з політикою конфіденційності.')
  });

  function validateWith(rules, values) {
    const errors = {};

    Object.entries(rules).forEach(([field, rule]) => {
      const message = rule(values[field] ?? (field === 'consent' ? false : ''));

      if (message) {
        errors[field] = message;
      }
    });

    return errors;
  }

  /**
   * Підключає валідацію до набору полів у DOM.
   * fields: { ключ: { input, rule, optional } }. Повертає { validateAll, reset, markValid }.
   */
  function createFieldController(fields, { submitted = () => false } = {}) {
    const touched = new Set();

    const errorEl = (input) => document.getElementById(`${input.id}-error`);

    function setState(input, message, isEmptyOptional) {
      const error = errorEl(input);
      input.classList.remove('is-valid', 'is-invalid');

      if (message) {
        input.classList.add('is-invalid');
        input.setAttribute('aria-invalid', 'true');
      } else {
        input.setAttribute('aria-invalid', 'false');

        if (!isEmptyOptional && input.type !== 'checkbox') {
          input.classList.add('is-valid');
        }
      }

      if (error) {
        error.textContent = message;
        error.hidden = !message;
      }
    }

    function valueOf(input) {
      return input.type === 'checkbox' ? input.checked : input.value;
    }

    function validate(key) {
      const { input, rule } = fields[key];
      const value = valueOf(input);
      const message = rule(value);
      const isEmpty = input.type !== 'checkbox' && (String(value).trim() === '' || value === '+380');
      setState(input, message, isEmpty);
      return !message;
    }

    function clear(key) {
      const { input } = fields[key];
      input.classList.remove('is-valid', 'is-invalid');
      input.removeAttribute('aria-invalid');
      const error = errorEl(input);

      if (error) {
        error.textContent = '';
        error.hidden = true;
      }
    }

    Object.entries(fields).forEach(([key, { input }]) => {
      const isToggle = input.type === 'checkbox' || input.tagName === 'SELECT';

      input.addEventListener(isToggle ? 'change' : 'blur', () => {
        touched.add(key);
        validate(key);
      });

      input.addEventListener('input', () => {
        if (touched.has(key) || submitted()) {
          validate(key);
        }
      });
    });

    return {
      validateAll() {
        const results = Object.keys(fields).map(validate);
        return results.every(Boolean);
      },
      reset() {
        touched.clear();
        Object.keys(fields).forEach(clear);
      },
      firstInvalid() {
        return Object.values(fields).map((field) => field.input).find((input) => input.getAttribute('aria-invalid') === 'true');
      }
    };
  }

  /** Під час фокуса порожнього поля телефону підставляє префікс +380 (як підказку формату). */
  function attachPhonePrefix(input) {
    input.addEventListener('focus', () => {
      if (input.value === '') {
        input.value = '+380';
        window.requestAnimationFrame(() => input.setSelectionRange(4, 4));
      }
    });

    input.addEventListener('blur', () => {
      if (input.value === '+380') {
        input.value = '';
      }
    });
  }

  const MDP = global.MDP;

  MDP.forms = Object.freeze({
    CONTACT_RULES,
    SUBSCRIBE_RULES,
    validateContact: (values) => validateWith(CONTACT_RULES, values),
    validateSubscribe: (values) => validateWith(SUBSCRIBE_RULES, values),
    createFieldController,
    attachPhonePrefix
  });
})(typeof window !== 'undefined' ? window : globalThis);
