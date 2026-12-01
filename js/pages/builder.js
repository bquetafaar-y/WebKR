/**
 * Інтерактивний конструктор портфоліо MyFolio.
 * Потік даних: подія форми → оновлення об’єкта state → валідація + заповненість →
 * автозбереження (localStorage) → перерендер iframe попереднього перегляду.
 */
(function (global) {
  'use strict';

  const { core, renderer, ui, data } = global.MDP;
  const {
    FONTS, LIMITS, PALETTES, SECTION_KEYS, SECTION_LABELS, STORAGE_KEY, TEMPLATES,
    calculateCompleteness, checkPaletteContrast, createBlankState, createDefaultState,
    createEmptyAchievement, createEmptyProject, createId, getInitials, makeFileName,
    normalizeState, parseImportedJson, parseTags, plural, validateState
  } = core;

  const DEVICES = {
    desktop: { width: 1280, height: 860 },
    tablet: { width: 768, height: 1024 },
    mobile: { width: 390, height: 780 }
  };

  const $ = (selector, root = document) => root.querySelector(selector);

  const dom = {
    form: $('#builder-form'),
    alert: $('#builder-alert'),
    saveStatus: $('#save-status'),
    exampleSelect: $('#example-select'),
    applyExample: $('#apply-example'),
    reset: $('#reset-builder'),
    photoInput: $('#f-photo'),
    photoPreview: $('#photo-preview'),
    photoError: $('#f-photo-error'),
    removePhoto: $('#remove-photo'),
    templateOptions: $('#template-options'),
    paletteOptions: $('#palette-options'),
    customEnabled: $('#f-custom-enabled'),
    customColor: $('#f-custom-color'),
    contrastStatus: $('#contrast-status'),
    font: $('#f-font'),
    sectionToggles: $('#section-toggles'),
    skillName: $('#f-skill-name'),
    skillLevel: $('#f-skill-level'),
    skillError: $('#f-skill-name-error'),
    addSkill: $('#add-skill'),
    skillsList: $('#skills-list'),
    skillsCount: $('#skills-count'),
    addProject: $('#add-project'),
    projectsList: $('#projects-list'),
    projectsCount: $('#projects-count'),
    addAchievement: $('#add-achievement'),
    achievementsList: $('#achievements-list'),
    achievementsCount: $('#achievements-count'),
    completenessValue: $('#completeness-value'),
    completenessBar: $('#completeness-bar'),
    completenessFill: $('#completeness-fill'),
    completenessHints: $('#completeness-hints'),
    stage: $('#preview-stage'),
    frame: $('#preview-frame'),
    downloadHtml: $('#download-html'),
    openFullscreen: $('#open-fullscreen'),
    printPreview: $('#print-preview'),
    exportJson: $('#export-json'),
    importJson: $('#import-json'),
    importFile: $('#import-file'),
    dialog: $('#confirm-dialog')
  };

  let state = createDefaultState();
  let examples = [];
  let device = 'desktop';
  let showAllErrors = false;
  let exportAlertShown = false;
  let previewTimer = 0;
  let saveTimer = 0;
  const touched = new Set();

  /* ---------- Допоміжні ---------- */

  function showAlert(message) {
    dom.alert.textContent = message;
    dom.alert.hidden = !message;
  }

  function setStatus(message) {
    dom.saveStatus.textContent = message;
  }

  function downloadFile(content, fileName, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.append(link);
    link.click();
    link.remove();
    global.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /** Модальне підтвердження через <dialog>; повертає Promise<boolean>. */
  function confirmAction(text, confirmLabel = 'Підтвердити') {
    if (typeof dom.dialog.showModal !== 'function') {
      return Promise.resolve(global.confirm(text));
    }

    $('#confirm-text', dom.dialog).textContent = text;
    $('#confirm-ok', dom.dialog).textContent = confirmLabel;
    dom.dialog.returnValue = '';
    dom.dialog.showModal();

    return new Promise((resolve) => {
      dom.dialog.addEventListener('close', () => resolve(dom.dialog.returnValue === 'confirm'), { once: true });
    });
  }

  /* ---------- Збереження ---------- */

  function loadSavedState() {
    const raw = ui.storageGet(STORAGE_KEY);

    if (!raw) {
      return null;
    }

    try {
      return normalizeState(JSON.parse(raw));
    } catch {
      showAlert('Збережену чернетку пошкоджено, тому відкрито демо-портфоліо.');
      return null;
    }
  }

  function saveState() {
    const ok = ui.storageSet(STORAGE_KEY, JSON.stringify(state));
    const time = new Date().toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
    setStatus(ok ? `Збережено о ${time}` : 'Не вдалося зберегти — зробіть експорт JSON');

    if (!ok) {
      ui.toast('Сховище браузера переповнене або недоступне. Збережіть копію через «Експорт JSON».', 'error');
    }
  }

  /* ---------- Вкладки (ARIA tabs) ---------- */

  function setupTabs() {
    const tabs = [...document.querySelectorAll('[role="tab"]')];

    const activate = (tab, focus = true) => {
      tabs.forEach((item) => {
        const selected = item === tab;
        item.setAttribute('aria-selected', String(selected));
        item.tabIndex = selected ? 0 : -1;
        document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
      });

      if (focus) {
        tab.focus();
      }
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activate(tab));
      tab.addEventListener('keydown', (event) => {
        const moves = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 };

        if (event.key in moves) {
          event.preventDefault();
          activate(tabs[(moves[event.key] + tabs.length) % tabs.length]);
        }
      });
    });

    return (panelId) => {
      const tab = tabs.find((item) => item.getAttribute('aria-controls') === panelId);

      if (tab) {
        activate(tab, false);
      }
    };
  }

  const openPanel = setupTabs();

  /* ---------- Побудова опцій вигляду ---------- */

  function buildLookOptions() {
    dom.templateOptions.replaceChildren(...TEMPLATES.map((template) => {
      const label = document.createElement('label');
      label.className = 'option-card';
      label.innerHTML = '<input class="sr-only" type="radio" name="template"><span class="font-semibold"></span><span class="muted text-xs leading-5"></span>';
      label.querySelector('input').value = template.id;
      label.children[1].textContent = template.name;
      label.children[2].textContent = template.description;
      return label;
    }));

    dom.paletteOptions.replaceChildren(...PALETTES.map((palette) => {
      const label = document.createElement('label');
      label.className = 'option-card items-start';
      label.innerHTML = '<input class="sr-only" type="radio" name="palette"><span class="flex gap-1" aria-hidden="true"></span><span class="font-semibold"></span>';
      label.querySelector('input').value = palette.id;

      [palette.primary, palette.accent, palette.bg].forEach((color) => {
        const dot = document.createElement('span');
        dot.className = 'h-5 w-5 rounded-full border border-slate-300 dark:border-slate-600';
        dot.style.background = color;
        label.children[1].append(dot);
      });

      label.children[2].textContent = palette.name;
      return label;
    }));

    dom.font.replaceChildren(...FONTS.map((font) => new Option(font.name, font.id)));

    dom.sectionToggles.replaceChildren(...SECTION_KEYS.map((key) => {
      const label = document.createElement('label');
      label.className = 'flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700';
      label.innerHTML = '<input type="checkbox" class="h-5 w-5 rounded accent-brand-600"><span></span>';
      label.querySelector('input').dataset.section = key;
      label.querySelector('span').textContent = SECTION_LABELS[key];
      return label;
    }));
  }

  /* ---------- Синхронізація форми зі станом ---------- */

  function renderPhoto() {
    const { photo, name } = state.profile;
    dom.photoPreview.replaceChildren();

    if (photo) {
      const img = document.createElement('img');
      img.src = photo;
      img.alt = '';
      img.className = 'h-full w-full object-cover';
      dom.photoPreview.append(img);
    } else {
      dom.photoPreview.textContent = getInitials(name);
    }

    dom.removePhoto.hidden = !photo;
  }

  function updateCounters() {
    document.querySelectorAll('[data-counter]').forEach((node) => {
      const field = document.getElementById(node.dataset.counter);
      node.textContent = String(field?.value.length ?? 0);
    });
  }

  function fillStaticFields() {
    dom.form.querySelectorAll('[name^="profile."]').forEach((input) => {
      input.value = state.profile[input.name.split('.')[1]] ?? '';
      input.dataset.key = input.name;
    });

    dom.form.querySelectorAll('input[name="template"]').forEach((input) => {
      input.checked = input.value === state.template;
    });

    dom.form.querySelectorAll('input[name="palette"]').forEach((input) => {
      input.checked = input.value === state.palette;
    });

    dom.customEnabled.checked = Boolean(state.customPrimary);
    dom.customColor.disabled = !state.customPrimary;

    if (state.customPrimary) {
      dom.customColor.value = state.customPrimary;
    }

    dom.font.value = state.font;

    dom.sectionToggles.querySelectorAll('input').forEach((input) => {
      input.checked = state.sections[input.dataset.section];
    });

    renderPhoto();
    updateCounters();
  }

  function fieldInput(id, label, value, { type = 'text', maxlength = 80, multiline = false, field, itemId, key, hint = '', required = false } = {}) {
    const wrapper = document.createElement('div');
    const labelEl = document.createElement('label');
    labelEl.className = 'field-label';
    labelEl.htmlFor = id;
    labelEl.textContent = label;

    if (required) {
      const star = document.createElement('span');
      star.className = 'text-red-600 dark:text-red-400';
      star.setAttribute('aria-hidden', 'true');
      star.textContent = ' *';
      labelEl.append(star);
    }

    const input = document.createElement(multiline ? 'textarea' : 'input');
    input.className = multiline ? 'field-input min-h-24' : 'field-input';
    input.id = id;
    input.maxLength = maxlength;
    input.value = value;
    input.dataset.field = field;
    input.dataset.id = itemId;
    input.dataset.key = key;
    input.required = required;

    if (multiline) {
      input.rows = 3;
    } else {
      input.type = type;
    }

    const describedBy = [];
    wrapper.append(labelEl, input);

    if (hint) {
      const hintEl = document.createElement('p');
      hintEl.className = 'field-hint';
      hintEl.id = `${id}-hint`;
      hintEl.textContent = hint;
      wrapper.append(hintEl);
      describedBy.push(hintEl.id);
    }

    const error = document.createElement('p');
    error.className = 'field-error';
    error.id = `${id}-error`;
    error.hidden = true;
    describedBy.push(error.id);

    input.setAttribute('aria-describedby', describedBy.join(' '));
    wrapper.append(error);
    return wrapper;
  }

  function itemToolbar(kind, item, index, total) {
    const bar = document.createElement('div');
    bar.className = 'flex flex-wrap gap-2';
    const title = item.title || 'без назви';

    [
      { action: 'up', text: '↑ Вище', label: `Перемістити «${title}» вище`, disabled: index === 0 },
      { action: 'down', text: '↓ Нижче', label: `Перемістити «${title}» нижче`, disabled: index === total - 1 },
      { action: 'remove', text: 'Видалити', label: `Видалити «${title}»`, danger: true }
    ].forEach(({ action, text, label, disabled, danger }) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `${danger ? 'btn-danger' : 'btn-secondary'} btn-small`;
      button.textContent = text;
      button.setAttribute('aria-label', label);
      button.dataset.action = action;
      button.dataset.kind = kind;
      button.dataset.id = item.id;
      button.disabled = Boolean(disabled);
      bar.append(button);
    });

    return bar;
  }

  function emptyNote(tag, text) {
    const node = document.createElement(tag);
    node.className = 'muted rounded-xl border border-dashed border-slate-300 p-4 text-center text-sm dark:border-slate-700';
    node.textContent = text;
    return node;
  }

  function renderSkills() {
    dom.skillsCount.textContent = String(state.skills.length);
    dom.addSkill.disabled = state.skills.length >= LIMITS.skills;

    if (state.skills.length === 0) {
      dom.skillsList.replaceChildren(emptyNote('li', 'Навичок ще немає. Додайте першу вище.'));
      return;
    }

    dom.skillsList.replaceChildren(...state.skills.map((skill) => {
      const li = document.createElement('li');
      li.className = 'flex items-center gap-2 rounded-xl border border-slate-200 p-2 pl-3 dark:border-slate-700';

      const name = document.createElement('span');
      name.className = 'min-w-0 flex-1 truncate font-medium';
      name.textContent = skill.name;

      const select = document.createElement('select');
      select.className = 'field-input w-20 py-1.5';
      select.setAttribute('aria-label', `Рівень навички «${skill.name}»`);
      select.dataset.skillId = skill.id;

      for (let level = 1; level <= 5; level += 1) {
        select.append(new Option(String(level), String(level), false, level === skill.level));
      }

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'btn-danger btn-small';
      remove.textContent = '✕';
      remove.setAttribute('aria-label', `Видалити навичку «${skill.name}»`);
      remove.dataset.removeSkill = skill.id;

      li.append(name, select, remove);
      return li;
    }));
  }

  function renderItems(kind) {
    const isProject = kind === 'projects';
    const list = state[kind];
    const container = isProject ? dom.projectsList : dom.achievementsList;
    (isProject ? dom.projectsCount : dom.achievementsCount).textContent = String(list.length);
    (isProject ? dom.addProject : dom.addAchievement).disabled = list.length >= (isProject ? LIMITS.projects : LIMITS.achievements);

    if (list.length === 0) {
      container.replaceChildren(emptyNote('p', isProject
        ? 'Проєктів ще немає. Натисніть «Додати проєкт».'
        : 'Досягнень ще немає: сертифікати, нагороди, виступи, публікації.'));
      return;
    }

    container.replaceChildren(...list.map((item, index) => {
      const fieldset = document.createElement('fieldset');
      fieldset.className = 'space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700';
      const legend = document.createElement('legend');
      legend.className = 'px-1 text-sm font-semibold';
      legend.textContent = `${isProject ? 'Проєкт' : 'Досягнення'} ${index + 1}`;
      const prefix = `${isProject ? 'p' : 'a'}-${item.id}`;
      const opts = (field, extra) => ({ field, itemId: item.id, key: `${kind}.${item.id}.${field}`, ...extra });

      fieldset.append(legend, fieldInput(`${prefix}-title`, 'Назва', item.title, opts('title', { maxlength: isProject ? 80 : 100, required: true })));

      if (isProject) {
        fieldset.append(
          fieldInput(`${prefix}-description`, 'Опис', item.description, opts('description', { maxlength: LIMITS.projectDescription, multiline: true, hint: 'Мінімум 20 символів: що зроблено і який результат.' })),
          fieldInput(`${prefix}-tags`, 'Технології / теги', item.tags.join(', '), opts('tags', { maxlength: 160, hint: 'Через кому, до 6 тегів.' })),
          fieldInput(`${prefix}-link`, 'Посилання', item.link, opts('link', { type: 'url', maxlength: 300 }))
        );
      } else {
        fieldset.append(fieldInput(`${prefix}-issuer`, 'Організація', item.issuer, opts('issuer', { maxlength: 80 })));
      }

      fieldset.append(
        fieldInput(`${prefix}-year`, 'Рік', String(item.year), opts('year', { type: 'number', maxlength: 4 })),
        itemToolbar(kind, item, index, list.length)
      );

      const year = fieldset.querySelector(`#${CSS.escape(`${prefix}-year`)}`);
      year.min = '1990';
      year.max = String(new Date().getFullYear() + 1);
      return fieldset;
    }));
  }

  function renderAll() {
    fillStaticFields();
    renderSkills();
    renderItems('projects');
    renderItems('achievements');
    refresh({ immediate: true, save: false });
  }

  /* ---------- Валідація (стани полів як у CarePoint) ---------- */

  function renderErrors(errors) {
    dom.form.querySelectorAll('[data-key]').forEach((input) => {
      const { key } = input.dataset;
      const errorEl = document.getElementById(`${input.id}-error`);
      const message = errors[key] ?? '';
      const shown = showAllErrors || touched.has(key);
      const isEmpty = input.value.trim() === '' || input.value === '+380';

      input.classList.remove('is-valid', 'is-invalid');
      input.removeAttribute('aria-invalid');

      if (errorEl) {
        errorEl.hidden = true;
        errorEl.textContent = '';
      }

      if (!shown) {
        return;
      }

      if (message) {
        input.classList.add('is-invalid');
        input.setAttribute('aria-invalid', 'true');

        if (errorEl) {
          errorEl.textContent = message;
          errorEl.hidden = false;
        }
      } else if (!isEmpty) {
        input.classList.add('is-valid');
        input.setAttribute('aria-invalid', 'false');
      }
    });
  }

  function renderCompleteness() {
    const { score, hints } = calculateCompleteness(state);
    dom.completenessValue.textContent = `${score}%`;
    dom.completenessBar.value = score;
    dom.completenessFill.style.width = `${score}%`;

    const items = hints.length ? hints : ['Чудово! Профіль заповнено повністю.'];
    dom.completenessHints.replaceChildren(...items.map((hint) => {
      const li = document.createElement('li');
      li.textContent = hint;
      return li;
    }));
  }

  function renderContrast() {
    const { ratio, ok } = checkPaletteContrast(state);
    dom.contrastStatus.className = `mt-2 text-sm ${ok ? 'text-emerald-700 dark:text-emerald-300' : 'font-medium text-red-600 dark:text-red-400'}`;
    dom.contrastStatus.textContent = ok
      ? `✓ Контраст основного кольору з фоном ${ratio}:1 — добре читається.`
      : `⚠ Контраст лише ${ratio}:1 (потрібно від 3:1). Заголовки й посилання буде важко прочитати — оберіть інший колір.`;
  }

  /* ---------- Попередній перегляд ---------- */

  function layoutPreview() {
    const { width, height } = DEVICES[device];
    const available = dom.stage.clientWidth;

    if (!available) {
      return;
    }

    const scale = Math.min(1, available / width);
    dom.frame.style.width = `${width}px`;
    dom.frame.style.height = `${height}px`;
    dom.frame.style.transform = `scale(${scale})`;
    dom.frame.style.left = `${Math.max(0, (available - width * scale) / 2)}px`;
    dom.stage.style.height = `${Math.round(height * scale)}px`;
  }

  function frameScroll() {
    try {
      return dom.frame.contentWindow?.scrollY ?? 0;
    } catch {
      return 0;
    }
  }

  function updatePreview() {
    const scrollY = frameScroll();

    dom.frame.addEventListener('load', () => {
      try {
        dom.frame.contentWindow?.scrollTo(0, scrollY);
      } catch {
        /* перегляд недоступний для скриптів — не критично */
      }
    }, { once: true });

    dom.frame.srcdoc = renderer.buildStandaloneHtml(state);
  }

  function refresh({ immediate = false, save = true } = {}) {
    const errors = validateState(state);
    renderErrors(errors);

    // Повідомлення «виправте помилки перед експортом» зникає, щойно все виправлено.
    if (exportAlertShown && Object.keys(errors).length === 0) {
      exportAlertShown = false;
      showAlert('');
    }

    renderCompleteness();
    renderContrast();

    global.clearTimeout(previewTimer);
    previewTimer = global.setTimeout(updatePreview, immediate ? 0 : 250);

    if (save) {
      setStatus('Зберігаємо…');
      global.clearTimeout(saveTimer);
      saveTimer = global.setTimeout(saveState, 600);
    }
  }

  /* ---------- Обробники подій форми ---------- */

  function findItem(kind, id) {
    return state[kind].find((item) => item.id === id);
  }

  function handleInput(event) {
    const { target } = event;

    if (target === dom.photoInput || target === dom.skillName || target === dom.skillLevel) {
      return;
    }

    if (target.name?.startsWith('profile.')) {
      const field = target.name.split('.')[1];
      // Телефон не форматуємо автоматично (як у CarePoint): користувач бачить підказку і виправляє сам.
      state.profile[field] = target.value;

      if (field === 'name' && !state.profile.photo) {
        renderPhoto();
      }

      updateCounters();
    } else if (target.name === 'template') {
      state.template = target.value;
    } else if (target.name === 'palette') {
      state.palette = target.value;
    } else if (target === dom.font) {
      state.font = target.value;
    } else if (target === dom.customEnabled) {
      dom.customColor.disabled = !target.checked;
      state.customPrimary = target.checked ? dom.customColor.value : '';
    } else if (target === dom.customColor) {
      state.customPrimary = target.value;
    } else if (target.dataset.section) {
      state.sections[target.dataset.section] = target.checked;
    } else if (target.dataset.skillId) {
      const skill = findItem('skills', target.dataset.skillId);

      if (skill) {
        skill.level = Number(target.value);
      }
    } else if (target.dataset.field && target.dataset.id) {
      const kind = target.closest('#projects-list') ? 'projects' : 'achievements';
      const item = findItem(kind, target.dataset.id);

      if (!item) {
        return;
      }

      const { field } = target.dataset;

      if (field === 'tags') {
        item.tags = parseTags(target.value);
      } else if (field === 'year') {
        const year = Number.parseInt(target.value, 10);
        item.year = Number.isFinite(year) ? year : new Date().getFullYear();
      } else {
        item[field] = target.value;
      }

      if (field === 'title') {
        target.closest('fieldset')?.querySelectorAll('[data-action]').forEach((button) => {
          button.setAttribute('aria-label', button.getAttribute('aria-label').replace(/«.*»/, `«${target.value || 'без назви'}»`));
        });
      }
    } else {
      return;
    }

    refresh();
  }

  function handleBlur(event) {
    const { target } = event;

    if (!target.dataset?.key) {
      return;
    }

    touched.add(target.dataset.key);

    if (target.dataset.field === 'year') {
      const kind = target.closest('#projects-list') ? 'projects' : 'achievements';
      const item = findItem(kind, target.dataset.id);
      item.year = normalizeState({ [kind]: [item] })[kind][0].year;
      target.value = String(item.year);
    }

    renderErrors(validateState(state));
  }

  function setSkillError(message) {
    dom.skillError.textContent = message;
    dom.skillError.hidden = !message;
    dom.skillName.classList.toggle('is-invalid', Boolean(message));

    if (message) {
      dom.skillName.setAttribute('aria-invalid', 'true');
    } else {
      dom.skillName.removeAttribute('aria-invalid');
    }
  }

  function addSkill() {
    const name = dom.skillName.value.replace(/\s+/g, ' ').trim();
    let message = '';

    if (!name) {
      message = 'Введіть назву навички.';
    } else if (name.length < 2) {
      message = 'Назва навички має містити щонайменше 2 символи.';
    } else if (state.skills.length >= LIMITS.skills) {
      message = `Можна додати не більше ${LIMITS.skills} навичок.`;
    } else if (state.skills.some((skill) => skill.name.toLowerCase() === name.toLowerCase())) {
      message = `Навичка «${name}» вже є у списку.`;
    }

    setSkillError(message);

    if (message) {
      dom.skillName.focus();
      return;
    }

    state.skills.push({ id: createId('skill'), name: name.slice(0, 30), level: Number(dom.skillLevel.value) });
    dom.skillName.value = '';
    dom.skillName.focus();
    renderSkills();
    refresh();
  }

  function handleListClick(event) {
    const removeSkill = event.target.closest('[data-remove-skill]');

    if (removeSkill) {
      state.skills = state.skills.filter((skill) => skill.id !== removeSkill.dataset.removeSkill);
      renderSkills();
      dom.skillName.focus();
      refresh();
      return;
    }

    const button = event.target.closest('[data-action]');

    if (!button) {
      return;
    }

    const { action, kind, id } = button.dataset;
    const list = state[kind];
    const index = list.findIndex((item) => item.id === id);

    if (index === -1) {
      return;
    }

    if (action === 'remove') {
      list.splice(index, 1);
      ui.toast(kind === 'projects' ? 'Проєкт видалено.' : 'Досягнення видалено.', 'info');
    } else {
      const target = action === 'up' ? index - 1 : index + 1;

      if (target < 0 || target >= list.length) {
        return;
      }

      [list[index], list[target]] = [list[target], list[index]];
    }

    renderItems(kind);

    // Повертаємо фокус на логічне місце після перерендеру списку.
    const container = kind === 'projects' ? dom.projectsList : dom.achievementsList;
    const focusTarget = action === 'remove'
      ? container.querySelector('input') ?? (kind === 'projects' ? dom.addProject : dom.addAchievement)
      : container.querySelector(`[data-action="${action}"][data-id="${CSS.escape(id)}"]:not(:disabled)`) ?? container.querySelector(`[data-id="${CSS.escape(id)}"]`);
    focusTarget?.focus();

    refresh();
  }

  function addItem(kind) {
    const isProject = kind === 'projects';

    if (state[kind].length >= (isProject ? LIMITS.projects : LIMITS.achievements)) {
      return;
    }

    const item = isProject ? createEmptyProject() : createEmptyAchievement();
    state[kind].push(item);
    renderItems(kind);
    document.getElementById(`${isProject ? 'p' : 'a'}-${item.id}-title`)?.focus();
    refresh();
  }

  /* ---------- Фото профілю ---------- */

  function setPhotoError(message) {
    dom.photoError.textContent = message;
    dom.photoError.hidden = !message;
  }

  /** Зменшує фото до квадрата 320×320 (обрізаючи по центру), щоб чернетка поміщалася в localStorage. */
  function resizePhoto(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const image = new Image();

      image.onload = () => {
        const size = 320;
        const side = Math.min(image.naturalWidth, image.naturalHeight);
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        canvas.getContext('2d').drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, size, size);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };

      image.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Не вдалося прочитати зображення. Спробуйте інший файл.'));
      };

      image.src = url;
    });
  }

  async function handlePhoto() {
    const file = dom.photoInput.files[0];
    dom.photoInput.value = '';

    if (!file) {
      return;
    }

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setPhotoError('Непідтримуваний формат. Оберіть файл JPG, PNG або WebP.');
      return;
    }

    if (file.size > LIMITS.photoBytes) {
      setPhotoError(`Файл завеликий (${(file.size / 1024 / 1024).toFixed(1)} МБ). Максимум — 3 МБ.`);
      return;
    }

    try {
      state.profile.photo = await resizePhoto(file);
      setPhotoError('');
      renderPhoto();
      refresh();
      ui.toast('Фото додано до портфоліо.');
    } catch (error) {
      setPhotoError(error.message);
    }
  }

  /* ---------- Дії з портфоліо ---------- */

  /** Перевіряє стан перед експортом; за наявності помилок відкриває потрібну вкладку й фокусує перше поле. */
  function ensureValid() {
    const errors = validateState(state);
    const keys = Object.keys(errors);

    if (keys.length === 0) {
      return true;
    }

    showAllErrors = true;
    renderErrors(errors);

    const [scope] = keys[0].split('.');
    openPanel({ profile: 'panel-profile', projects: 'panel-projects', achievements: 'panel-achievements' }[scope] ?? 'panel-look');
    showAlert(`Перед експортом виправте ${keys.length} ${plural(keys.length, ['помилку', 'помилки', 'помилок'])}. Перша: ${errors[keys[0]]}`);
    exportAlertShown = true;
    dom.form.querySelector(`[data-key="${CSS.escape(keys[0])}"]`)?.focus();
    return false;
  }

  function downloadHtml() {
    if (!ensureValid()) {
      return;
    }

    downloadFile(renderer.buildStandaloneHtml(state), makeFileName(state.profile.name, 'html'), 'text/html;charset=utf-8');
    ui.toast('Готово! HTML-файл портфоліо завантажено.');
  }

  async function openFullscreen() {
    const url = URL.createObjectURL(new Blob([renderer.buildStandaloneHtml(state)], { type: 'text/html;charset=utf-8' }));

    try {
      const Fancybox = await ui.loadFancybox();
      Fancybox.show([{ src: url, type: 'iframe', width: 1280, height: 900 }], {
        on: { destroy: () => URL.revokeObjectURL(url) }
      });
    } catch (error) {
      console.error(error);
      // Запасний варіант без CDN: нова вкладка (без 'noopener', бо тоді window.open повертає null).
      const opened = global.open(url, '_blank');

      if (opened) {
        opened.opener = null;
      } else {
        URL.revokeObjectURL(url);
        ui.toast('Не вдалося відкрити перегляд. Дозвольте спливні вікна.', 'error');
      }
    }
  }

  function printPreview() {
    try {
      dom.frame.contentWindow.focus();
      dom.frame.contentWindow.print();
    } catch {
      ui.toast('Друк недоступний. Завантажте HTML і роздрукуйте його.', 'error');
    }
  }

  function exportJson() {
    downloadFile(JSON.stringify(state, null, 2), makeFileName(state.profile.name, 'json'), 'application/json');
    ui.toast('Резервну копію (JSON) завантажено.');
  }

  function applyState(nextState, message) {
    state = nextState;
    touched.clear();
    showAllErrors = false;
    exportAlertShown = false;
    showAlert('');
    setPhotoError('');
    setSkillError('');
    renderAll();
    saveState();

    if (message) {
      ui.toast(message);
    }
  }

  async function importJson(file) {
    if (!file) {
      return;
    }

    try {
      if (file.size > 1_000_000) {
        throw new Error('Файл завеликий (максимум 1 МБ).');
      }

      const imported = parseImportedJson(await file.text());
      const confirmed = await confirmAction(`Замінити поточну чернетку даними з файлу «${file.name}»? Поточні зміни буде втрачено.`, 'Замінити');

      if (confirmed) {
        applyState(imported, `Імпортовано портфоліо з файлу «${file.name}».`);
      }
    } catch (error) {
      showAlert(`Імпорт не вдався: ${error.message}`);
      ui.toast('Не вдалося імпортувати файл.', 'error');
    } finally {
      dom.importFile.value = '';
    }
  }

  async function resetBuilder() {
    const confirmed = await confirmAction('Очистити всі поля конструктора? Поточну чернетку буде видалено (якщо ви не зробили експорт JSON).', 'Очистити');

    if (confirmed) {
      applyState(createBlankState(), 'Конструктор очищено — починайте з чистого аркуша.');
      dom.exampleSelect.value = '';
      openPanel('panel-profile');
      document.getElementById('f-name').focus();
    }
  }

  /* ---------- Приклади з data.json ---------- */

  async function applyExampleById(id, { ask = true } = {}) {
    const example = examples.find((item) => item.id === id);

    if (!example) {
      throw new Error('Приклад не знайдено.');
    }

    const confirmed = !ask || await confirmAction(`Відкрити приклад «${example.state.profile.name} — ${example.title}»? Поточну чернетку буде замінено.`, 'Відкрити приклад');

    if (confirmed) {
      applyState(normalizeState(example.state), `Відкрито приклад «${example.title}». Змінюйте його під себе!`);
      dom.exampleSelect.value = example.id;
    }
  }

  async function loadExamples(hasDraft) {
    try {
      const content = await data.load();
      examples = content.examples;
      dom.exampleSelect.replaceChildren(
        new Option('Оберіть приклад…', ''),
        ...examples.map((example) => new Option(`${example.state.profile.name} — ${example.title}`, example.id))
      );
    } catch (error) {
      dom.exampleSelect.replaceChildren(new Option('Приклади тимчасово недоступні', ''));
      dom.exampleSelect.disabled = true;
      dom.applyExample.disabled = true;
      console.error(error);
      return;
    }

    const id = new URLSearchParams(global.location.search).get('example');

    if (id) {
      try {
        await applyExampleById(id, { ask: hasDraft });
      } catch (error) {
        showAlert(`Не вдалося відкрити приклад: ${error.message}`);
      } finally {
        // Прибираємо параметр, щоб оновлення сторінки не перезаписувало чернетку повторно.
        global.history.replaceState(null, '', global.location.pathname);
      }
    }
  }

  /* ---------- Ініціалізація ---------- */

  function init() {
    buildLookOptions();

    const saved = loadSavedState();
    state = saved ?? createDefaultState();
    setStatus(saved ? 'Відновлено збережену чернетку' : 'Відкрито демо-портфоліо');
    renderAll();

    // Подія input спрацьовує для всіх типів полів: тексту, select, радіокнопок, чекбоксів і вибору кольору.
    dom.form.addEventListener('input', handleInput);
    dom.form.addEventListener('focusout', handleBlur);
    // Кнопка «Зберегти чернетку» (і Enter у текстовому полі) зберігає чернетку негайно.
    dom.form.addEventListener('submit', (event) => {
      event.preventDefault();
      global.clearTimeout(saveTimer);
      saveState();
      ui.toast('Чернетку збережено.');
    });
    dom.form.addEventListener('click', handleListClick);

    global.MDP.forms.attachPhonePrefix(document.getElementById('f-phone'));

    dom.photoInput.addEventListener('change', handlePhoto);
    dom.removePhoto.addEventListener('click', () => {
      state.profile.photo = '';
      renderPhoto();
      refresh();
      ui.toast('Фото видалено.', 'info');
    });

    dom.addSkill.addEventListener('click', addSkill);
    dom.skillName.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        addSkill();
      }
    });
    dom.skillName.addEventListener('input', () => {
      if (!dom.skillError.hidden) {
        setSkillError('');
      }
    });
    dom.addProject.addEventListener('click', () => addItem('projects'));
    dom.addAchievement.addEventListener('click', () => addItem('achievements'));

    document.querySelectorAll('input[name="device"]').forEach((input) => {
      input.addEventListener('change', () => {
        device = input.value;
        layoutPreview();
      });
    });

    if ('ResizeObserver' in global) {
      new ResizeObserver(layoutPreview).observe(dom.stage);
    } else {
      global.addEventListener('resize', layoutPreview);
    }

    layoutPreview();

    dom.applyExample.addEventListener('click', () => {
      if (!dom.exampleSelect.value) {
        ui.toast('Спершу оберіть приклад зі списку.', 'error');
        dom.exampleSelect.focus();
        return;
      }

      applyExampleById(dom.exampleSelect.value).catch((error) => showAlert(error.message));
    });
    dom.reset.addEventListener('click', resetBuilder);
    dom.downloadHtml.addEventListener('click', downloadHtml);
    dom.openFullscreen.addEventListener('click', openFullscreen);
    dom.printPreview.addEventListener('click', printPreview);
    dom.exportJson.addEventListener('click', exportJson);
    dom.importJson.addEventListener('click', () => dom.importFile.click());
    dom.importFile.addEventListener('change', () => importJson(dom.importFile.files[0]));

    loadExamples(Boolean(saved));
  }

  init();
})(window);
