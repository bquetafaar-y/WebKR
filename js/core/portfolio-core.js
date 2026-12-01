/**
 * Ядро конструктора портфоліо MyFolio.
 * Чисті функції без доступу до DOM: їх можна тестувати в Node (npm test).
 * Підключається як звичайний скрипт і реєструється в глобальному просторі імен MDP.core,
 * тому сайт працює і з сервера, і при відкритті файлу напряму (file://).
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'myfolio:portfolio:v1';
  const SCHEMA_VERSION = 2;

  const LIMITS = Object.freeze({
    skills: 15,
    projects: 8,
    achievements: 10,
    tagsPerProject: 6,
    bio: 600,
    projectDescription: 400,
    photoBytes: 3 * 1024 * 1024
  });

  const TEMPLATES = Object.freeze([
    { id: 'minimal', name: 'Мінімал', description: 'Одна колонка, багато повітря, акцент на тексті.' },
    { id: 'creative', name: 'Креатив', description: 'Градієнтна обкладинка та картки проєктів.' },
    { id: 'corporate', name: 'Корпоративний', description: 'Бокова панель з контактами й навичками.' },
    { id: 'tech', name: 'Технічний', description: 'Моноширинні заголовки та шкали навичок.' }
  ]);

  const PALETTES = Object.freeze([
    { id: 'ocean', name: 'Океан', primary: '#1d4ed8', accent: '#0e7490', bg: '#f8fafc', surface: '#ffffff', text: '#0f172a', muted: '#475569' },
    { id: 'forest', name: 'Ліс', primary: '#15803d', accent: '#a16207', bg: '#f6f9f4', surface: '#ffffff', text: '#14251a', muted: '#4b5b50' },
    { id: 'sunset', name: 'Захід сонця', primary: '#c2410c', accent: '#be185d', bg: '#fffaf5', surface: '#ffffff', text: '#2a1408', muted: '#6b4f3f' },
    { id: 'violet', name: 'Фіалка', primary: '#6d28d9', accent: '#be185d', bg: '#faf8ff', surface: '#ffffff', text: '#1e1238', muted: '#5b5470' },
    { id: 'graphite', name: 'Графіт', primary: '#18181b', accent: '#2563eb', bg: '#fafafa', surface: '#ffffff', text: '#18181b', muted: '#52525b' },
    { id: 'midnight', name: 'Опівніч', primary: '#60a5fa', accent: '#f472b6', bg: '#0b1120', surface: '#111827', text: '#e5e7eb', muted: '#9ca3af' },
    { id: 'black', name: 'Чорна', primary: '#facc15', accent: '#22d3ee', bg: '#000000', surface: '#0f0f0f', text: '#f5f5f5', muted: '#a3a3a3' }
  ]);

  const FONTS = Object.freeze([
    { id: 'sans', name: 'Гротеск', stack: 'Inter, "Segoe UI", Roboto, Arial, sans-serif' },
    { id: 'serif', name: 'Антиква', stack: 'Georgia, Cambria, "Times New Roman", serif' },
    { id: 'mono', name: 'Моноширинний', stack: '"JetBrains Mono", Consolas, "Courier New", monospace' }
  ]);

  const SECTION_KEYS = Object.freeze(['about', 'skills', 'projects', 'achievements', 'contact']);

  const SECTION_LABELS = Object.freeze({
    about: 'Про мене',
    skills: 'Навички',
    projects: 'Проєкти',
    achievements: 'Досягнення',
    contact: 'Контакти'
  });

  /* ---------- Регулярні вирази для валідації ---------- */

  const PATTERNS = Object.freeze({
    // Літери українського та латинського алфавітів, пробіл, дефіс, апостроф.
    personName: /^[A-Za-zА-ЩЬЮЯҐЄІЇа-щьюяґєії'’ʼ\- ]{2,60}$/u,
    email: /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,}$/,
    url: /^https?:\/\/[^\s/$.?#][^\s<>"]*\.[^\s<>"]{2,}$/i,
    hexColor: /^#[0-9a-f]{6}$/i,
    uaPhone: /^\+380\d{9}$/,
    telegram: /^@?[A-Za-z0-9_]{5,32}$/,
    photo: /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/
  });

  /* ---------- Допоміжні функції ---------- */

  let idCounter = 0;

  function createId(prefix = 'id') {
    idCounter += 1;
    return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}`;
  }

  function clampText(value, max) {
    return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  }

  function clampMultiline(value, max) {
    return String(value ?? '').replace(/\r\n/g, '\n').trim().slice(0, max);
  }

  function clampNumber(value, min, max, fallback) {
    const number = Number(value);

    if (!Number.isFinite(number)) {
      return fallback;
    }

    return Math.min(max, Math.max(min, Math.round(number)));
  }

  /** Повертає URL лише з протоколом http/https, інакше порожній рядок (захист від javascript:). */
  function safeUrl(value) {
    const text = clampText(value, 300);

    if (!text) {
      return '';
    }

    try {
      const url = new URL(text);
      return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : '';
    } catch {
      return '';
    }
  }

  function getInitials(name) {
    const parts = clampText(name, 60).split(' ').filter(Boolean);

    if (parts.length === 0) {
      return '?';
    }

    return parts.slice(0, 2).map((part) => part[0].toUpperCase()).join('');
  }

  function findById(list, id, fallbackIndex = 0) {
    return list.find((item) => item.id === id) ?? list[fallbackIndex];
  }

  /** Відмінювання: plural(5, ['символ', 'символи', 'символів']) → 'символів'. */
  function plural(count, forms) {
    const mod10 = count % 10;
    const mod100 = count % 100;

    if (mod10 === 1 && mod100 !== 11) return forms[0];
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
    return forms[2];
  }

  /* ---------- Перевірки окремих значень (повертають текст помилки або '') ---------- */

  function nameError(value, { required = true } = {}) {
    const text = String(value ?? '').trim();

    if (!text) {
      return required ? 'Це поле обов’язкове. Введіть ім’я.' : '';
    }

    if (text.length < 2) {
      return 'Ім’я має містити щонайменше 2 символи.';
    }

    if (/\d/.test(text)) {
      return 'Ім’я не може містити цифри.';
    }

    if (!PATTERNS.personName.test(text)) {
      return 'Дозволені лише літери, пробіл, дефіс та апостроф.';
    }

    return '';
  }

  function emailError(value, { required = true } = {}) {
    const text = String(value ?? '').trim();

    if (!text) {
      return required ? 'Це поле обов’язкове. Введіть e-mail.' : '';
    }

    if (!text.includes('@')) {
      return 'Адреса має містити символ «@».';
    }

    if (/[^\x21-\x7e]/.test(text)) {
      return 'Введіть адресу латинськими символами без пробілів.';
    }

    if (!PATTERNS.email.test(text)) {
      return 'Некоректна адреса. Приклад: name@example.com.';
    }

    return '';
  }

  /** Телефон у форматі +380XXXXXXXXX (як у формі CarePoint) з покроковими підказками. */
  function phoneError(value, { required = false } = {}) {
    const text = String(value ?? '');

    if (text === '' || text === '+380') {
      return required ? 'Це поле обов’язкове. Введіть номер телефону.' : '';
    }

    if (text.startsWith('0')) {
      return 'Використовуйте міжнародний формат: +380XXXXXXXXX.';
    }

    if (!text.startsWith('+380')) {
      return 'Номер повинен починатися з +380.';
    }

    if (!/^\+380\d*$/.test(text)) {
      return 'Введіть номер без пробілів, дужок, дефісів та літер.';
    }

    const digits = text.length - 4;

    if (digits < 9) {
      const left = 9 - digits;
      return `Додайте ще ${left} ${plural(left, ['цифру', 'цифри', 'цифр'])} після +380.`;
    }

    if (digits > 9) {
      return 'Номер повинен містити рівно 9 цифр після +380.';
    }

    return '';
  }

  function urlError(value, { required = false } = {}) {
    const text = String(value ?? '').trim();

    if (!text) {
      return required ? 'Це поле обов’язкове. Додайте посилання.' : '';
    }

    if (!/^https?:\/\//i.test(text)) {
      return 'Посилання має починатися з https:// або http://.';
    }

    if (!PATTERNS.url.test(text) || !safeUrl(text)) {
      return 'Некоректна адреса. Приклад: https://github.com/username.';
    }

    return '';
  }

  /** Мінімальна довжина тексту з підказкою, скільки символів бракує. */
  function lengthError(value, min, { required = true, label = 'Текст' } = {}) {
    const length = String(value ?? '').trim().length;

    if (length === 0) {
      return required ? 'Це поле обов’язкове.' : '';
    }

    if (length < min) {
      const left = min - length;
      return `${label} занадто короткий: додайте ще ${left} ${plural(left, ['символ', 'символи', 'символів'])} (мінімум ${min}).`;
    }

    return '';
  }

  function telegramError(value) {
    const text = String(value ?? '').trim();

    if (!text) {
      return '';
    }

    if (!PATTERNS.telegram.test(text)) {
      return 'Нікнейм: 5–32 латинські літери, цифри або «_», напр. @username.';
    }

    return '';
  }

  /* ---------- Колір і контраст (WCAG 2.1) ---------- */

  function hexToRgb(hex) {
    if (!PATTERNS.hexColor.test(hex)) {
      return null;
    }

    return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
  }

  function relativeLuminance(hex) {
    const rgb = hexToRgb(hex);

    if (!rgb) {
      return null;
    }

    const [r, g, b] = rgb.map((channel) => {
      const value = channel / 255;
      return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });

    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  function contrastRatio(foreground, background) {
    const l1 = relativeLuminance(foreground);
    const l2 = relativeLuminance(background);

    if (l1 === null || l2 === null) {
      return null;
    }

    const [light, dark] = l1 > l2 ? [l1, l2] : [l2, l1];
    return Math.round(((light + 0.05) / (dark + 0.05)) * 100) / 100;
  }

  /** Обирає білий або темний текст для кнопок на основному кольорі. */
  function readableTextOn(background) {
    const white = contrastRatio('#ffffff', background) ?? 0;
    const dark = contrastRatio('#0f172a', background) ?? 0;
    return white >= dark ? '#ffffff' : '#0f172a';
  }

  /** Підсумкова палітра з урахуванням власного основного кольору. */
  function resolvePalette(state) {
    const base = findById(PALETTES, state.palette);
    const primary = state.customPrimary && PATTERNS.hexColor.test(state.customPrimary)
      ? state.customPrimary.toLowerCase()
      : base.primary;

    return { ...base, primary, onPrimary: readableTextOn(primary) };
  }

  /** Перевіряє, чи читабельний основний колір на фоні шаблону (мінімум 3:1 для великих елементів). */
  function checkPaletteContrast(state) {
    const palette = resolvePalette(state);
    const ratio = contrastRatio(palette.primary, palette.bg);
    return { ratio, ok: ratio !== null && ratio >= 3 };
  }

  /* ---------- Стан портфоліо ---------- */

  function emptyProfile() {
    return { name: '', role: '', location: '', bio: '', email: '', phone: '', website: '', github: '', linkedin: '', telegram: '', photo: '' };
  }

  function createDefaultState() {
    return {
      version: SCHEMA_VERSION,
      template: 'creative',
      palette: 'ocean',
      customPrimary: '',
      font: 'sans',
      sections: { about: true, skills: true, projects: true, achievements: true, contact: true },
      profile: {
        ...emptyProfile(),
        name: 'Олена Коваль',
        role: 'Frontend-розробниця',
        location: 'Львів, Україна',
        bio: 'Створюю доступні та швидкі інтерфейси. Люблю чистий код, продуману типографіку й зрозумілі користувацькі сценарії.',
        email: 'olena.koval@example.com',
        phone: '+380671234567',
        github: 'https://github.com/example',
        telegram: '@olena_dev'
      },
      skills: [
        { id: 'skill-1', name: 'HTML5 / CSS3', level: 5 },
        { id: 'skill-2', name: 'JavaScript', level: 4 },
        { id: 'skill-3', name: 'Tailwind CSS', level: 4 },
        { id: 'skill-4', name: 'Figma', level: 3 }
      ],
      projects: [
        {
          id: 'project-1',
          title: 'Сайт медичного центру',
          description: 'Адаптивний лендинг з калькулятором вартості послуг і онлайн-записом.',
          tags: ['HTML', 'Tailwind', 'JS'],
          link: 'https://example.com/clinic',
          year: 2026
        },
        {
          id: 'project-2',
          title: 'Трекер звичок',
          description: 'Односторінковий застосунок зі збереженням прогресу в localStorage та графіками.',
          tags: ['SPA', 'Chart.js'],
          link: '',
          year: 2025
        }
      ],
      achievements: [
        { id: 'ach-1', title: 'Переможниця хакатону Lviv Web Jam', issuer: 'IT-кластер', year: 2025 },
        { id: 'ach-2', title: 'Сертифікат Responsive Web Design', issuer: 'freeCodeCamp', year: 2024 }
      ]
    };
  }

  function createBlankState() {
    const blank = createDefaultState();
    blank.profile = emptyProfile();
    blank.skills = [];
    blank.projects = [];
    blank.achievements = [];
    return blank;
  }

  function createEmptyProject() {
    return { id: createId('project'), title: '', description: '', tags: [], link: '', year: new Date().getFullYear() };
  }

  function createEmptyAchievement() {
    return { id: createId('ach'), title: '', issuer: '', year: new Date().getFullYear() };
  }

  function parseTags(value) {
    const unique = new Set(
      String(value ?? '')
        .split(',')
        .map((tag) => clampText(tag, 24))
        .filter(Boolean)
    );

    return [...unique].slice(0, LIMITS.tagsPerProject);
  }

  /**
   * Приводить будь-які вхідні дані (localStorage, імпортований JSON, приклади з data.json)
   * до коректної структури. Невідомі поля відкидаються, некоректні значення замінюються типовими.
   */
  function normalizeState(input) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      throw new TypeError('Файл не містить об’єкта портфоліо.');
    }

    const defaults = createDefaultState();
    const maxYear = new Date().getFullYear() + 1;
    const profile = input.profile && typeof input.profile === 'object' ? input.profile : {};
    const sections = input.sections && typeof input.sections === 'object' ? input.sections : {};
    const asArray = (value) => (Array.isArray(value) ? value : []);
    const photo = typeof profile.photo === 'string' && profile.photo.length < 400_000 && PATTERNS.photo.test(profile.photo)
      ? profile.photo
      : '';

    return {
      version: SCHEMA_VERSION,
      template: TEMPLATES.some((item) => item.id === input.template) ? input.template : defaults.template,
      palette: PALETTES.some((item) => item.id === input.palette) ? input.palette : defaults.palette,
      customPrimary: PATTERNS.hexColor.test(input.customPrimary ?? '') ? input.customPrimary.toLowerCase() : '',
      font: FONTS.some((item) => item.id === input.font) ? input.font : defaults.font,
      sections: Object.fromEntries(SECTION_KEYS.map((key) => [key, sections[key] !== false])),
      profile: {
        name: clampText(profile.name, 60),
        role: clampText(profile.role, 80),
        location: clampText(profile.location, 60),
        bio: clampMultiline(profile.bio, LIMITS.bio),
        email: clampText(profile.email, 120),
        phone: String(profile.phone ?? '').replace(/\s/g, '').slice(0, 13),
        website: clampText(profile.website, 300),
        github: clampText(profile.github, 300),
        linkedin: clampText(profile.linkedin, 300),
        telegram: clampText(profile.telegram, 33),
        photo
      },
      skills: asArray(input.skills)
        .filter((skill) => skill && clampText(skill.name, 30))
        .slice(0, LIMITS.skills)
        .map((skill) => ({
          id: clampText(skill.id, 60) || createId('skill'),
          name: clampText(skill.name, 30),
          level: clampNumber(skill.level, 1, 5, 3)
        })),
      projects: asArray(input.projects)
        .filter((project) => project && typeof project === 'object')
        .slice(0, LIMITS.projects)
        .map((project) => ({
          id: clampText(project.id, 60) || createId('project'),
          title: clampText(project.title, 80),
          description: clampMultiline(project.description, LIMITS.projectDescription),
          tags: Array.isArray(project.tags) ? parseTags(project.tags.join(',')) : parseTags(project.tags),
          link: clampText(project.link, 300),
          year: clampNumber(project.year, 1990, maxYear, new Date().getFullYear())
        })),
      achievements: asArray(input.achievements)
        .filter((item) => item && typeof item === 'object')
        .slice(0, LIMITS.achievements)
        .map((item) => ({
          id: clampText(item.id, 60) || createId('ach'),
          title: clampText(item.title, 100),
          issuer: clampText(item.issuer, 80),
          year: clampNumber(item.year, 1990, maxYear, new Date().getFullYear())
        }))
    };
  }

  /** Парсить текст JSON-файлу та повертає нормалізований стан або кидає зрозумілу помилку. */
  function parseImportedJson(text) {
    if (typeof text !== 'string' || text.trim() === '') {
      throw new Error('Файл порожній.');
    }

    if (text.length > 1_000_000) {
      throw new Error('Файл завеликий (максимум 1 МБ).');
    }

    let data;

    try {
      data = JSON.parse(text);
    } catch {
      throw new Error('Файл не є коректним JSON.');
    }

    return normalizeState(data);
  }

  /* ---------- Валідація полів конструктора ---------- */

  /** Повертає об’єкт { шлях_поля: повідомлення }. Порожній об’єкт — помилок немає. */
  function validateState(state) {
    const errors = {};
    const { profile } = state;
    const put = (key, message) => {
      if (message) {
        errors[key] = message;
      }
    };

    put('profile.name', nameError(profile.name));
    put('profile.role', profile.role.trim() ? lengthError(profile.role, 3, { label: 'Опис посади' }) : '');
    put('profile.bio', lengthError(profile.bio, 30, { required: false, label: 'Текст «Про мене»' }));
    put('profile.email', emailError(profile.email, { required: false }));
    put('profile.phone', phoneError(profile.phone));
    put('profile.website', urlError(profile.website));
    put('profile.github', urlError(profile.github));
    put('profile.linkedin', urlError(profile.linkedin));
    put('profile.telegram', telegramError(profile.telegram));

    state.projects.forEach((project) => {
      put(`projects.${project.id}.title`, lengthError(project.title, 3, { label: 'Назва' }));
      put(`projects.${project.id}.description`, lengthError(project.description, 20, { required: false, label: 'Опис' }));
      put(`projects.${project.id}.link`, urlError(project.link));
    });

    state.achievements.forEach((item) => {
      put(`achievements.${item.id}.title`, lengthError(item.title, 3, { label: 'Назва' }));
    });

    if (state.customPrimary && !PATTERNS.hexColor.test(state.customPrimary)) {
      errors.customPrimary = 'Колір має бути у форматі #RRGGBB.';
    }

    return errors;
  }

  /**
   * Оцінка заповненості профілю (0–100) і підказки, що додати далі.
   * Вага кожного пункту відображає його важливість для роботодавця.
   */
  function calculateCompleteness(state) {
    const { profile } = state;
    const hasLink = [profile.website, profile.github, profile.linkedin].some((link) => Boolean(safeUrl(link)));
    const checks = [
      { weight: 15, done: !nameError(profile.name), hint: 'Вкажіть ім’я' },
      { weight: 10, done: profile.role.trim().length >= 3, hint: 'Додайте посаду або спеціалізацію' },
      { weight: 15, done: profile.bio.trim().length >= 80, hint: 'Розширте розділ «Про мене» (від 80 символів)' },
      { weight: 10, done: Boolean(profile.email) && !emailError(profile.email), hint: 'Додайте e-mail для зв’язку' },
      { weight: 5, done: hasLink, hint: 'Додайте посилання на GitHub, LinkedIn чи сайт' },
      { weight: 15, done: state.skills.length >= 3, hint: 'Додайте щонайменше 3 навички' },
      { weight: 20, done: state.projects.filter((p) => p.title && p.description.trim().length >= 30).length >= 2, hint: 'Опишіть щонайменше 2 проєкти (від 30 символів)' },
      { weight: 10, done: state.achievements.some((a) => a.title), hint: 'Додайте хоча б одне досягнення' }
    ];

    const score = checks.reduce((sum, check) => sum + (check.done ? check.weight : 0), 0);
    const hints = checks.filter((check) => !check.done).map((check) => check.hint);

    return { score, hints };
  }

  function makeFileName(name, extension) {
    const slug = clampText(name, 60)
      .toLowerCase()
      .replace(/[^a-zа-щьюяґєії0-9]+/giu, '-')
      .replace(/^-+|-+$/g, '');

    return `${slug || 'portfolio'}.${extension}`;
  }

  const MDP = global.MDP || (global.MDP = {});

  MDP.core = Object.freeze({
    STORAGE_KEY,
    SCHEMA_VERSION,
    LIMITS,
    TEMPLATES,
    PALETTES,
    FONTS,
    SECTION_KEYS,
    SECTION_LABELS,
    PATTERNS,
    createId,
    clampText,
    clampNumber,
    safeUrl,
    getInitials,
    findById,
    plural,
    nameError,
    emailError,
    phoneError,
    urlError,
    lengthError,
    telegramError,
    hexToRgb,
    relativeLuminance,
    contrastRatio,
    readableTextOn,
    resolvePalette,
    checkPaletteContrast,
    createDefaultState,
    createBlankState,
    createEmptyProject,
    createEmptyAchievement,
    parseTags,
    normalizeState,
    parseImportedJson,
    validateState,
    calculateCompleteness,
    makeFileName
  });
})(typeof window !== 'undefined' ? window : globalThis);
