/**
 * Головна сторінка:
 * — галерея «Натхнення» (зображення портфоліо + Fancybox, як галерея команди в CarePoint);
 * — карусель відгуків (Swiper).
 * Обидва блоки будуються з data/data.json.
 */
(function (global) {
  'use strict';

  const { ui, data } = global.MDP;
  const gallery = document.getElementById('inspiration-gallery');
  const reviewsList = document.getElementById('reviews-list');
  const reviewsSlider = document.querySelector('.reviews-swiper');

  const AVATAR_COLORS = ['bg-brand-600', 'bg-cyan-600', 'bg-emerald-600', 'bg-rose-600', 'bg-amber-600', 'bg-violet-600', 'bg-sky-700', 'bg-fuchsia-700'];

  function el(tag, className, text) {
    const node = document.createElement(tag);

    if (className) node.className = className;
    if (text) node.textContent = text;

    return node;
  }

  /* ---------- Галерея «Натхнення» ---------- */

  function captionHtml(example) {
    const { name, role } = example.state.profile;
    const wrapper = document.createElement('div');
    const title = el('strong', '', `${name} — ${role}`);
    const text = el('span', '', ` · ${example.summary}. `);
    const link = el('a', '', 'Відкрити в конструкторі →');
    link.href = `builder.html?example=${encodeURIComponent(example.id)}`;
    link.style.textDecoration = 'underline';
    wrapper.append(title, text, link);
    return wrapper.innerHTML;
  }

  function renderGallery(examples) {
    gallery.replaceChildren(...examples.map((example) => {
      const { name, role } = example.state.profile;
      const item = el('li', 'card card-hover flex flex-col overflow-hidden p-0');
      item.dataset.reveal = '';

      const link = el('a', 'gallery-item group');
      link.href = example.image;
      link.dataset.fancybox = 'inspiration';
      link.dataset.caption = captionHtml(example);
      link.setAttribute('aria-label', `Збільшити портфоліо: ${name}, ${role}`);

      const img = el('img');
      img.src = example.image;
      img.alt = `Портфоліо «${name}» — ${example.summary}`;
      img.width = 1200;
      img.height = 900;
      img.loading = 'lazy';
      img.decoding = 'async';

      const overlay = el('span', 'gallery-item__overlay');
      const badge = el('span', 'rounded-full bg-white/95 px-4 py-2 text-sm font-semibold text-slate-900 shadow', 'Збільшити');
      overlay.append(badge);
      link.append(img, overlay);

      const body = el('div', 'flex flex-1 flex-col gap-3 p-5');
      const title = el('h3', 'text-lg font-semibold', name);
      const subtitle = el('p', 'muted -mt-2 text-sm', role);
      const chips = el('p', 'flex flex-wrap gap-1.5');
      [example.professionLabel, example.summary].forEach((text) => chips.append(el('span', 'chip', text)));

      const use = el('a', 'link-arrow mt-auto text-sm', 'Відкрити в конструкторі →');
      use.href = `builder.html?example=${encodeURIComponent(example.id)}`;
      use.setAttribute('aria-label', `Відкрити в конструкторі портфоліо: ${name}`);

      body.append(title, subtitle, chips, use);
      item.append(link, body);
      return item;
    }));

    gallery.setAttribute('aria-busy', 'false');
    gallery.querySelectorAll('[data-reveal]').forEach((node) => node.classList.add('is-visible'));

    ui.loadFancybox()
      .then((Fancybox) => {
        Fancybox.bind('[data-fancybox="inspiration"]', {
          Carousel: { transition: 'slide' },
          Images: { zoom: true },
          Toolbar: {
            display: {
              left: ['infobar'],
              middle: [],
              right: ['iterateZoom', 'slideshow', 'thumbs', 'close']
            }
          },
          l10n: {
            CLOSE: 'Закрити',
            NEXT: 'Наступне',
            PREV: 'Попереднє',
            TOGGLE_ZOOM: 'Збільшити',
            TOGGLE_SLIDESHOW: 'Слайд-шоу',
            TOGGLE_THUMBS: 'Мініатюри'
          }
        });
      })
      .catch((error) => {
        // Без бібліотеки посилання все одно відкривають зображення у вкладці.
        console.error(error);
      });
  }

  /* ---------- Відгуки ---------- */

  function stars(rating) {
    const wrapper = el('p', 'flex gap-0.5 text-amber-400');
    wrapper.setAttribute('aria-label', `Оцінка ${rating} з 5`);
    wrapper.setAttribute('role', 'img');

    for (let index = 1; index <= 5; index += 1) {
      const star = el('span', index <= rating ? '' : 'text-slate-300 dark:text-slate-700', '★');
      star.setAttribute('aria-hidden', 'true');
      wrapper.append(star);
    }

    return wrapper;
  }

  function renderReviews(testimonials) {
    reviewsList.replaceChildren(...testimonials.map((item, index) => {
      const slide = el('div', 'swiper-slide !h-auto');
      const card = el('figure', 'card flex h-full flex-col gap-4');
      const quote = el('blockquote', 'flex-1 leading-7', `«${item.text}»`);

      const author = el('figcaption', 'flex items-center gap-3');
      const initials = item.name.split(' ').map((part) => part[0]).join('').slice(0, 2);
      const avatar = el('span', `flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${AVATAR_COLORS[index % AVATAR_COLORS.length]}`, initials);
      avatar.setAttribute('aria-hidden', 'true');
      const who = el('span', 'flex flex-col');
      who.append(el('span', 'font-semibold', item.name), el('span', 'muted text-sm', item.role));
      author.append(avatar, who);

      card.append(stars(item.rating ?? 5), quote, author);
      slide.append(card);
      return slide;
    }));

    reviewsList.setAttribute('aria-busy', 'false');

    ui.loadSwiper()
      .then((Swiper) => {
        new Swiper(reviewsSlider, {
          slidesPerView: 1,
          spaceBetween: 16,
          loop: true,
          autoplay: { delay: 5000, disableOnInteraction: false, pauseOnMouseEnter: true },
          pagination: { el: '.reviews-pagination', clickable: true },
          navigation: { nextEl: '.reviews-next', prevEl: '.reviews-prev' },
          breakpoints: {
            640: { slidesPerView: 2, spaceBetween: 20 },
            1024: { slidesPerView: 3, spaceBetween: 24 }
          },
          a11y: {
            enabled: true,
            prevSlideMessage: 'Попередній відгук',
            nextSlideMessage: 'Наступний відгук',
            firstSlideMessage: 'Це перший відгук',
            lastSlideMessage: 'Це останній відгук',
            paginationBulletMessage: 'Перейти до відгуку {{index}}'
          }
        });
      })
      .catch((error) => {
        // Запасний варіант без бібліотеки: звичайна сітка карток.
        console.error(error);
        reviewsList.classList.add('grid', 'gap-5', 'md:grid-cols-2', 'lg:grid-cols-3');
        document.querySelectorAll('.reviews-prev, .reviews-next').forEach((button) => {
          button.hidden = true;
        });
      });
  }

  async function init() {
    try {
      const content = await data.load();
      renderGallery(content.examples);
      renderReviews(content.testimonials);
    } catch (error) {
      data.renderLoadError(gallery, error, init);
      data.renderLoadError(reviewsList, error);
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
