/**
 * Рендер портфоліо в DOM. Увесь користувацький текст вставляється через textContent,
 * тому HTML-ін’єкції з полів форми або імпортованого JSON неможливі.
 * Залежить від MDP.core і MDP.portfolioCss.
 */
(function (global) {
  'use strict';

  const { FONTS, SECTION_LABELS, PATTERNS, findById, getInitials, resolvePalette, safeUrl } = global.MDP.core;

  function el(tag, className, text) {
    const node = document.createElement(tag);

    if (className) {
      node.className = className;
    }

    if (text !== undefined && text !== null && text !== '') {
      node.textContent = text;
    }

    return node;
  }

  function section(key) {
    const wrapper = el('section', `pf-section pf-section--${key}`);
    wrapper.append(el('h2', 'pf-heading', SECTION_LABELS[key]));
    return wrapper;
  }

  function externalLink(href, text, className = 'pf-link') {
    const link = el('a', className, text);
    link.href = href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    return link;
  }

  function renderHeader(state) {
    const { profile } = state;
    const header = el('header', 'pf-hero');
    let avatar;

    if (profile.photo && PATTERNS.photo.test(profile.photo)) {
      avatar = el('img', 'pf-avatar');
      avatar.src = profile.photo;
      avatar.alt = `Фото: ${profile.name || 'власник портфоліо'}`;
      avatar.width = 88;
      avatar.height = 88;
    } else {
      avatar = el('div', 'pf-avatar', getInitials(profile.name));
      avatar.setAttribute('aria-hidden', 'true');
    }

    const info = el('div', 'pf-hero__info');
    info.append(el('h1', 'pf-name', profile.name || 'Ваше ім’я'));

    if (profile.role) {
      info.append(el('p', 'pf-role', profile.role));
    }

    if (profile.location) {
      info.append(el('p', 'pf-location', profile.location));
    }

    header.append(avatar, info);
    return header;
  }

  function renderAbout(state) {
    const node = section('about');
    const paragraphs = state.profile.bio.split(/\n+/).filter((text) => text.trim());

    if (paragraphs.length === 0) {
      node.append(el('p', 'pf-empty', 'Розкажіть коротко про себе.'));
    }

    paragraphs.forEach((text) => node.append(el('p', 'pf-text', text)));
    return node;
  }

  function renderSkills(state) {
    const node = section('skills');

    if (state.skills.length === 0) {
      node.append(el('p', 'pf-empty', 'Навички ще не додано.'));
      return node;
    }

    const list = el('ul', 'pf-skills');

    state.skills.forEach((skill) => {
      const item = el('li', 'pf-skill');
      item.append(el('span', 'pf-skill__name', skill.name));

      const meter = el('span', 'pf-skill__meter');
      meter.setAttribute('role', 'img');
      meter.setAttribute('aria-label', `Рівень ${skill.level} з 5`);
      const bar = el('span', 'pf-skill__bar');
      bar.style.width = `${skill.level * 20}%`;
      meter.append(bar);

      item.append(meter);
      list.append(item);
    });

    node.append(list);
    return node;
  }

  function renderProjects(state) {
    const node = section('projects');
    const projects = state.projects.filter((project) => project.title);

    if (projects.length === 0) {
      node.append(el('p', 'pf-empty', 'Додайте перший проєкт у конструкторі.'));
      return node;
    }

    const grid = el('div', 'pf-projects');

    projects.forEach((project) => {
      const card = el('article', 'pf-card');
      const top = el('div', 'pf-card__top');
      top.append(el('h3', 'pf-card__title', project.title), el('span', 'pf-card__year', String(project.year)));
      card.append(top);

      if (project.description) {
        card.append(el('p', 'pf-card__text', project.description));
      }

      if (project.tags.length > 0) {
        const tags = el('ul', 'pf-tags');
        tags.setAttribute('aria-label', 'Технології');
        project.tags.forEach((tag) => tags.append(el('li', 'pf-tag', tag)));
        card.append(tags);
      }

      const href = safeUrl(project.link);

      if (href) {
        card.append(externalLink(href, 'Переглянути проєкт →', 'pf-card__link'));
      }

      grid.append(card);
    });

    node.append(grid);
    return node;
  }

  function renderAchievements(state) {
    const node = section('achievements');
    const items = state.achievements.filter((item) => item.title);

    if (items.length === 0) {
      node.append(el('p', 'pf-empty', 'Досягнення ще не додано.'));
      return node;
    }

    const list = el('ol', 'pf-timeline');

    items
      .slice()
      .sort((a, b) => b.year - a.year)
      .forEach((item) => {
        const li = el('li', 'pf-timeline__item');
        li.append(el('span', 'pf-timeline__year', String(item.year)));
        const body = el('div', 'pf-timeline__body');
        body.append(el('p', 'pf-timeline__title', item.title));

        if (item.issuer) {
          body.append(el('p', 'pf-timeline__issuer', item.issuer));
        }

        li.append(body);
        list.append(li);
      });

    node.append(list);
    return node;
  }

  function contactRow(label, content) {
    const li = el('li');
    li.append(el('span', 'pf-contacts__label', label), content);
    return li;
  }

  function prettyUrl(href) {
    return href.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
  }

  function renderContact(state) {
    const node = section('contact');
    const list = el('ul', 'pf-contacts');
    const { email, phone, website, github, linkedin, telegram } = state.profile;

    if (email) {
      const link = el('a', 'pf-link', email);
      link.href = `mailto:${email}`;
      list.append(contactRow('E-mail', link));
    }

    if (PATTERNS.uaPhone.test(phone)) {
      const link = el('a', 'pf-link', phone.replace(/^(\+380)(\d{2})(\d{3})(\d{2})(\d{2})$/, '$1 $2 $3 $4 $5'));
      link.href = `tel:${phone}`;
      list.append(contactRow('Телефон', link));
    }

    if (PATTERNS.telegram.test(telegram)) {
      const nick = telegram.replace(/^@/, '');
      list.append(contactRow('Telegram', externalLink(`https://t.me/${nick}`, `@${nick}`)));
    }

    [['GitHub', github], ['LinkedIn', linkedin], ['Сайт', website]].forEach(([label, value]) => {
      const href = safeUrl(value);

      if (href) {
        list.append(contactRow(label, externalLink(href, prettyUrl(href))));
      }
    });

    if (list.children.length === 0) {
      node.append(el('p', 'pf-empty', 'Додайте e-mail, телефон або посилання.'));
    } else {
      node.append(list);
    }

    return node;
  }

  const SECTION_RENDERERS = {
    about: renderAbout,
    skills: renderSkills,
    projects: renderProjects,
    achievements: renderAchievements,
    contact: renderContact
  };

  /** Застосовує CSS-змінні палітри та шрифту до кореневого елемента портфоліо. */
  function applyTheme(root, state) {
    const palette = resolvePalette(state);
    const font = findById(FONTS, state.font);

    root.style.setProperty('--pf-primary', palette.primary);
    root.style.setProperty('--pf-on-primary', palette.onPrimary);
    root.style.setProperty('--pf-accent', palette.accent);
    root.style.setProperty('--pf-bg', palette.bg);
    root.style.setProperty('--pf-surface', palette.surface);
    root.style.setProperty('--pf-text', palette.text);
    root.style.setProperty('--pf-muted', palette.muted);
    root.style.setProperty('--pf-font', font.stack);
  }

  /**
   * Будує повне портфоліо.
   * Для шаблону «Корпоративний» навички й контакти виносяться в бокову панель.
   */
  function renderPortfolio(state) {
    const root = el('article', `pf pf--${state.template}`);
    root.setAttribute('lang', 'uk');
    applyTheme(root, state);

    root.append(renderHeader(state));

    const enabled = Object.keys(SECTION_RENDERERS).filter((key) => state.sections[key]);

    if (state.template === 'corporate') {
      const layout = el('div', 'pf-layout');
      const aside = el('div', 'pf-aside');
      const main = el('div', 'pf-main');

      enabled.forEach((key) => {
        const target = key === 'skills' || key === 'contact' ? aside : main;
        target.append(SECTION_RENDERERS[key](state));
      });

      layout.append(aside, main);
      root.append(layout);
    } else {
      const body = el('div', 'pf-body');
      enabled.forEach((key) => body.append(SECTION_RENDERERS[key](state)));
      root.append(body);
    }

    if (enabled.length === 0) {
      root.append(el('p', 'pf-empty pf-empty--center', 'Усі розділи приховано. Увімкніть хоча б один у вкладці «Вигляд».'));
    }

    root.append(el('footer', 'pf-footer', `© ${new Date().getFullYear()} ${state.profile.name || 'Моє портфоліо'} · Створено в MyFolio`));

    return root;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
  }

  /** Формує самостійний HTML-документ портфоліо (для iframe-перегляду та завантаження). */
  function buildStandaloneHtml(state) {
    const portfolio = renderPortfolio(state);
    const title = escapeHtml(`${state.profile.name || 'Портфоліо'}${state.profile.role ? ` — ${state.profile.role}` : ''}`);
    const description = escapeHtml(state.profile.bio.slice(0, 155));

    return `<!DOCTYPE html>
<html lang="uk">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title}</title>
<meta name="description" content="${description}">
<meta name="generator" content="MyFolio — конструктор портфоліо">
<style>
html,body{margin:0;padding:0}
${global.MDP.portfolioCss}
</style>
</head>
<body>
${portfolio.outerHTML}
</body>
</html>
`;
  }

  global.MDP.renderer = Object.freeze({ renderPortfolio, buildStandaloneHtml, applyTheme });
})(window);
