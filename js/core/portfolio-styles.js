/**
 * Стилі згенерованого портфоліо (шаблони, змінні палітри).
 * Зберігаються як рядок, щоб вбудовуватися в iframe-перегляд і в експортований HTML
 * без мережевого запиту — це працює навіть при відкритті сайту через file://.
 */
(function (global) {
  'use strict';

  global.MDP.portfolioCss = `
.pf {
  --pf-radius: 14px;
  box-sizing: border-box;
  min-height: 100vh;
  margin: 0;
  padding: clamp(1.25rem, 4vw, 3rem);
  background: var(--pf-bg);
  color: var(--pf-text);
  font-family: var(--pf-font);
  font-size: 16px;
  line-height: 1.6;
}

.pf *,
.pf *::before,
.pf *::after {
  box-sizing: inherit;
}

.pf h1,
.pf h2,
.pf h3,
.pf p,
.pf ul,
.pf ol {
  margin: 0;
}

.pf ul,
.pf ol {
  padding: 0;
  list-style: none;
}

.pf-hero,
.pf-body,
.pf-layout,
.pf-footer {
  max-width: 960px;
  margin-inline: auto;
}

.pf-hero {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1.25rem;
  margin-bottom: 2rem;
}

.pf-avatar {
  display: grid;
  width: 88px;
  height: 88px;
  flex-shrink: 0;
  place-items: center;
  border-radius: 50%;
  background: var(--pf-primary);
  color: var(--pf-on-primary);
  font-size: 1.9rem;
  font-weight: 700;
  letter-spacing: 0.02em;
}

img.pf-avatar {
  display: block;
  object-fit: cover;
}

.pf-name {
  font-size: clamp(1.75rem, 5vw, 2.75rem);
  line-height: 1.15;
  font-weight: 800;
}

.pf-role {
  margin-top: 0.35rem;
  color: var(--pf-primary);
  font-size: 1.15rem;
  font-weight: 600;
}

.pf-location {
  margin-top: 0.15rem;
  color: var(--pf-muted);
  font-size: 0.95rem;
}

.pf-body {
  display: grid;
  gap: 2rem;
}

.pf-section {
  min-width: 0;
}

.pf-heading {
  margin-bottom: 0.9rem;
  font-size: 1.3rem;
  font-weight: 700;
}

.pf-text + .pf-text {
  margin-top: 0.75rem;
}

.pf-empty {
  color: var(--pf-muted);
  font-style: italic;
}

.pf-empty--center {
  max-width: 960px;
  margin: 2rem auto;
  text-align: center;
}

.pf-skills {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 0.75rem 1.5rem;
}

.pf-skill {
  display: grid;
  gap: 0.35rem;
}

.pf-skill__name {
  font-weight: 600;
}

.pf-skill__meter {
  display: block;
  height: 8px;
  overflow: hidden;
  border-radius: 999px;
  background: color-mix(in srgb, var(--pf-muted) 22%, transparent);
}

.pf-skill__bar {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, var(--pf-primary), var(--pf-accent));
}

.pf-projects {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1rem;
}

.pf-card {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  padding: 1.25rem;
  border: 1px solid color-mix(in srgb, var(--pf-muted) 25%, transparent);
  border-radius: var(--pf-radius);
  background: var(--pf-surface);
}

.pf-card__top {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.75rem;
}

.pf-card__title {
  font-size: 1.1rem;
  font-weight: 700;
  line-height: 1.3;
}

.pf-card__year {
  color: var(--pf-muted);
  font-size: 0.85rem;
  white-space: nowrap;
}

.pf-card__text {
  color: var(--pf-muted);
}

.pf-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.pf-tag {
  padding: 0.15rem 0.6rem;
  border-radius: 999px;
  background: color-mix(in srgb, var(--pf-primary) 14%, transparent);
  color: var(--pf-text);
  font-size: 0.8rem;
  font-weight: 600;
}

.pf-card__link,
.pf-link {
  color: var(--pf-primary);
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
}

.pf-card__link {
  margin-top: auto;
}

.pf-card__link:focus-visible,
.pf-link:focus-visible {
  outline: 2px solid var(--pf-accent);
  outline-offset: 3px;
}

.pf .pf-timeline {
  display: grid;
  gap: 0.9rem;
  border-left: 3px solid var(--pf-primary);
  padding-left: 1.1rem;
}

.pf-timeline__item {
  display: grid;
  grid-template-columns: 3.5rem 1fr;
  gap: 0.75rem;
}

.pf-timeline__year {
  color: var(--pf-primary);
  font-weight: 700;
}

.pf-timeline__title {
  font-weight: 600;
}

.pf-timeline__issuer {
  color: var(--pf-muted);
  font-size: 0.9rem;
}

.pf-contacts {
  display: grid;
  gap: 0.45rem;
  overflow-wrap: anywhere;
}

.pf-contacts li {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 0.75rem;
}

.pf-contacts__label {
  min-width: 5.5rem;
  color: var(--pf-muted);
  font-size: 0.9rem;
}

.pf-footer {
  margin-top: 3rem;
  padding-top: 1.25rem;
  border-top: 1px solid color-mix(in srgb, var(--pf-muted) 25%, transparent);
  color: var(--pf-muted);
  font-size: 0.85rem;
}

/* ---------- Шаблон «Мінімал» ---------- */
.pf--minimal .pf-hero,
.pf--minimal .pf-body,
.pf--minimal .pf-footer {
  max-width: 720px;
}

.pf--minimal .pf-avatar {
  width: 64px;
  height: 64px;
  font-size: 1.3rem;
}

.pf--minimal .pf-hero {
  padding-bottom: 1.5rem;
  border-bottom: 1px solid color-mix(in srgb, var(--pf-muted) 25%, transparent);
}

.pf--minimal .pf-heading {
  color: var(--pf-muted);
  font-size: 0.85rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.pf--minimal .pf-card {
  padding: 0 0 1rem;
  border: 0;
  border-bottom: 1px solid color-mix(in srgb, var(--pf-muted) 20%, transparent);
  border-radius: 0;
  background: transparent;
}

.pf--minimal .pf-projects {
  grid-template-columns: 1fr;
}

/* ---------- Шаблон «Креатив» ---------- */
.pf--creative {
  padding-top: 0;
}

.pf--creative .pf-hero {
  max-width: none;
  margin-inline: calc(clamp(1.25rem, 4vw, 3rem) * -1);
  margin-bottom: 2.5rem;
  padding: clamp(2rem, 6vw, 4rem) clamp(1.25rem, 4vw, 3rem);
  background: linear-gradient(135deg, var(--pf-primary), color-mix(in srgb, var(--pf-primary) 55%, var(--pf-accent)));
  color: var(--pf-on-primary);
}

.pf--creative .pf-hero__info {
  max-width: 960px;
}

.pf--creative .pf-role,
.pf--creative .pf-location {
  color: inherit;
  opacity: 0.92;
}

.pf--creative .pf-avatar {
  border: 4px solid color-mix(in srgb, var(--pf-on-primary) 80%, transparent);
  background: color-mix(in srgb, var(--pf-on-primary) 16%, transparent);
  color: inherit;
}

.pf--creative .pf-heading::after {
  display: block;
  width: 48px;
  height: 4px;
  margin-top: 0.4rem;
  border-radius: 999px;
  background: var(--pf-accent);
  content: '';
}

.pf--creative .pf-card {
  border-top: 4px solid var(--pf-primary);
  box-shadow: 0 10px 28px rgb(15 23 42 / 8%);
}

/* ---------- Шаблон «Корпоративний» ---------- */
.pf--corporate .pf-hero {
  padding: 1.5rem;
  border-radius: var(--pf-radius);
  background: var(--pf-surface);
  box-shadow: 0 1px 3px rgb(15 23 42 / 10%);
}

.pf--corporate .pf-avatar {
  border-radius: 12px;
}

.pf-layout {
  display: grid;
  gap: 2rem;
}

.pf-aside,
.pf-main {
  display: grid;
  align-content: start;
  gap: 2rem;
  min-width: 0;
}

.pf--corporate .pf-aside {
  padding: 1.25rem;
  border-radius: var(--pf-radius);
  background: color-mix(in srgb, var(--pf-primary) 8%, var(--pf-surface));
}

.pf--corporate .pf-aside .pf-skills {
  grid-template-columns: 1fr;
}

.pf--corporate .pf-contacts__label {
  min-width: 0;
  width: 100%;
}

.pf--corporate .pf-heading {
  padding-bottom: 0.4rem;
  border-bottom: 2px solid var(--pf-primary);
  font-size: 1.1rem;
}

@media (min-width: 760px) {
  .pf-layout {
    grid-template-columns: 260px 1fr;
  }
}

/* ---------- Шаблон «Технічний» ---------- */
.pf--tech .pf-name,
.pf--tech .pf-heading,
.pf--tech .pf-card__title,
.pf--tech .pf-tag,
.pf--tech .pf-timeline__year {
  font-family: "JetBrains Mono", Consolas, "Courier New", monospace;
}

.pf--tech .pf-name::before {
  color: var(--pf-accent);
  content: '> ';
}

.pf--tech .pf-heading::before {
  color: var(--pf-primary);
  content: '## ';
}

.pf--tech .pf-avatar {
  border-radius: 8px;
}

.pf--tech .pf-card {
  border-left: 4px solid var(--pf-accent);
  border-radius: 6px;
}

.pf--tech .pf-skill__meter {
  height: 12px;
  border-radius: 3px;
}

.pf--tech .pf-tag {
  border-radius: 4px;
}

@media (max-width: 480px) {
  .pf-hero {
    flex-direction: column;
    align-items: flex-start;
  }

  .pf-avatar {
    width: 72px;
    height: 72px;
    font-size: 1.5rem;
  }
}

@media print {
  .pf {
    min-height: auto;
  }

  .pf-card {
    break-inside: avoid;
  }
}
`;
})(typeof window !== 'undefined' ? window : globalThis);
