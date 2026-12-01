/** Модульні тести бізнес-логіки (запуск: npm test, Node.js 20+). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../js/core/portfolio-core.js';
import '../js/core/form-validation.js';

const {
  LIMITS,
  calculateCompleteness,
  checkPaletteContrast,
  contrastRatio,
  createBlankState,
  createDefaultState,
  getInitials,
  lengthError,
  makeFileName,
  nameError,
  normalizeState,
  parseImportedJson,
  parseTags,
  phoneError,
  readableTextOn,
  safeUrl,
  urlError,
  validateState
} = globalThis.MDP.core;

const { validateContact, validateSubscribe } = globalThis.MDP.forms;

test('contrastRatio відповідає еталонним значенням WCAG', () => {
  assert.equal(contrastRatio('#000000', '#ffffff'), 21);
  assert.equal(contrastRatio('#ffffff', '#ffffff'), 1);
  assert.equal(contrastRatio('not-a-color', '#ffffff'), null);
});

test('readableTextOn обирає читабельний колір тексту', () => {
  assert.equal(readableTextOn('#1d4ed8'), '#ffffff');
  assert.equal(readableTextOn('#fde047'), '#0f172a');
});

test('checkPaletteContrast виявляє неконтрастний власний колір', () => {
  const state = createDefaultState();
  state.customPrimary = '#f8fafc';
  assert.equal(checkPaletteContrast(state).ok, false);
  state.customPrimary = '#1d4ed8';
  assert.equal(checkPaletteContrast(state).ok, true);
});

test('чорна палітра має достатній контраст', () => {
  const state = createDefaultState();
  state.palette = 'black';
  assert.equal(checkPaletteContrast(state).ok, true);
});

test('safeUrl пропускає лише http/https', () => {
  assert.equal(safeUrl('https://github.com/user'), 'https://github.com/user');
  assert.equal(safeUrl('javascript:alert(1)'), '');
  assert.equal(safeUrl('data:text/html,hi'), '');
  assert.equal(safeUrl('просто текст'), '');
});

test('phoneError: формат +380XXXXXXXXX як у CarePoint', () => {
  assert.equal(phoneError(''), '');
  assert.equal(phoneError('+380'), '');
  assert.equal(phoneError('+380671234567'), '');
  assert.match(phoneError('0671234567'), /міжнародний формат/);
  assert.match(phoneError('+48123456789'), /починатися з \+380/);
  assert.match(phoneError('+380 67 123'), /без пробілів/);
  assert.match(phoneError('+38067123'), /ще 4 цифри/);
  assert.match(phoneError('+3806712345678'), /рівно 9 цифр/);
  assert.match(phoneError('', { required: true }), /обов’язкове/);
});

test('nameError, lengthError, urlError дають конкретні підказки', () => {
  assert.match(nameError(''), /обов’язкове/);
  assert.match(nameError('А'), /щонайменше 2/);
  assert.match(nameError('R2D2'), /цифри/);
  assert.equal(nameError('Ярослава Іваненко'), '');
  assert.match(lengthError('Привіт', 20, { label: 'Текст' }), /ще 14 символів/);
  assert.match(lengthError('', 20), /обов’язкове/);
  assert.equal(lengthError('', 20, { required: false }), '');
  assert.match(urlError('github.com/user'), /https:\/\//);
  assert.equal(urlError('https://github.com/user'), '');
});

test('getInitials та makeFileName', () => {
  assert.equal(getInitials('олена коваль'), 'ОК');
  assert.equal(getInitials(''), '?');
  assert.equal(makeFileName('Олена Коваль', 'html'), 'олена-коваль.html');
  assert.equal(makeFileName('   ', 'json'), 'portfolio.json');
});

test('parseTags прибирає дублікати й обмежує кількість', () => {
  assert.deepEqual(parseTags('HTML, CSS, HTML, , JS'), ['HTML', 'CSS', 'JS']);
  assert.equal(parseTags('a,b,c,d,e,f,g,h').length, LIMITS.tagsPerProject);
});

test('normalizeState відкидає некоректні значення', () => {
  const state = normalizeState({
    template: 'unknown',
    palette: 'ocean',
    customPrimary: 'red',
    sections: { skills: false },
    profile: { name: '  Іван   Петренко ', bio: 'x'.repeat(5000), photo: 'javascript:alert(1)' },
    skills: [{ name: 'JS', level: 99 }, { name: '' }, null],
    projects: [{ title: 'Тест', year: 1800, tags: 'a, b' }],
    achievements: 'not an array',
    extraField: '<script>'
  });

  assert.equal(state.template, 'creative');
  assert.equal(state.customPrimary, '');
  assert.equal(state.sections.skills, false);
  assert.equal(state.sections.about, true);
  assert.equal(state.profile.name, 'Іван Петренко');
  assert.equal(state.profile.bio.length, LIMITS.bio);
  assert.equal(state.profile.photo, '');
  assert.equal(state.skills.length, 1);
  assert.equal(state.skills[0].level, 5);
  assert.equal(state.projects[0].year, 1990);
  assert.deepEqual(state.projects[0].tags, ['a', 'b']);
  assert.deepEqual(state.achievements, []);
  assert.equal('extraField' in state, false);
});

test('parseImportedJson дає зрозумілі помилки', () => {
  assert.throws(() => parseImportedJson(''), /порожній/);
  assert.throws(() => parseImportedJson('{bad json'), /JSON/);
  assert.throws(() => parseImportedJson('[1,2]'), /об’єкта/);
  assert.equal(parseImportedJson(JSON.stringify(createDefaultState())).profile.name, 'Олена Коваль');
});

test('validateState перевіряє профіль, телефон і проєкти', () => {
  const state = createDefaultState();
  assert.deepEqual(validateState(state), {});

  state.profile.name = 'R2-D2';
  state.profile.email = 'bad@';
  state.profile.phone = '067';
  state.profile.website = 'ftp://example.com';
  state.projects[0].link = 'javascript:alert(1)';
  state.projects[1].title = 'AB';

  const errors = validateState(state);
  assert.ok(errors['profile.name']);
  assert.ok(errors['profile.email']);
  assert.ok(errors['profile.phone']);
  assert.ok(errors['profile.website']);
  assert.ok(errors[`projects.${state.projects[0].id}.link`]);
  assert.match(errors[`projects.${state.projects[1].id}.title`], /ще 1 символ/);
});

test('calculateCompleteness: від порожнього до повного профілю', () => {
  assert.equal(calculateCompleteness(createBlankState()).score, 0);
  assert.equal(calculateCompleteness(createDefaultState()).score, 100);
});

test('validateContact: правила форми зворотного зв’язку', () => {
  const valid = {
    name: 'Ярослава',
    email: 'test@example.com',
    phone: '+380671234567',
    topic: 'Інше',
    message: 'Дуже корисний конструктор, дякую!',
    consent: true
  };

  assert.deepEqual(validateContact(valid), {});
  assert.deepEqual(validateContact({ ...valid, phone: '' }), {});

  const errors = validateContact({ name: 'A1', email: 'a@b', phone: '123', topic: '', message: 'коротко', consent: false });
  assert.deepEqual(Object.keys(errors).sort(), ['consent', 'email', 'message', 'name', 'phone', 'topic']);
  assert.match(errors.consent, /політикою конфіденційності/);
  assert.match(errors.message, /додайте ще/);
});

test('validateSubscribe: e-mail і згода', () => {
  assert.deepEqual(validateSubscribe({ email: 'me@example.com', consent: true }), {});
  assert.deepEqual(Object.keys(validateSubscribe({ email: 'me', consent: false })).sort(), ['consent', 'email']);
});
