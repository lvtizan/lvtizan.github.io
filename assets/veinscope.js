(() => {
  'use strict';
  const app = document.querySelector('#app');
  const gallery = app.querySelector('.gallery');
  const viewer = gallery.querySelector('.inspect');
  const photo = viewer.querySelector('img');
  const theater = app.querySelector('#film');
  const theaterStage = theater ? theater.querySelector('.film-stage') : null;
  const video = theaterStage ? theaterStage.querySelector('video') : null;
  const statusEl = theaterStage ? theaterStage.querySelector('[data-stream-status]') : null;
  const qualityBar = theaterStage ? theaterStage.querySelector('[data-quality-bar]') : null;
  const dlLink = theaterStage ? theaterStage.querySelector('a[download]') : null;
  const english = document.documentElement.lang === 'en';
  const photos = [];
  let selected = 0;
  let playerController = null;

  function register(root) {
    for (const button of root.querySelectorAll('.sheet')) {
      const img = button.querySelector('img');
      photos[Number(button.dataset.img)] = {
        src: img.dataset.full || img.getAttribute('src'),
        caption: img.alt
      };
    }
  }
  register(app);
  for (const template of app.querySelectorAll('.lab template')) register(template.content);

  function changePanel(button) {
    if (button.getAttribute('aria-pressed') === 'true') return;
    const box = button.closest('.lab');
    const other = box.querySelector('template').content;
    for (const selector of ['figure', '.change']) {
      const current = box.querySelector(selector);
      current.replaceWith(other.querySelector(selector));
      other.append(current);
    }
    for (const choice of box.querySelectorAll('[data-toggle]')) {
      choice.classList.toggle('active', choice === button);
      choice.setAttribute('aria-pressed', String(choice === button));
    }
  }

  function zoom(large, x = 0.5, y = 0.5) {
    viewer.classList.toggle('large', large);
    gallery.querySelector('[data-zoom]').textContent = large
      ? (english ? 'Fit to screen' : '显示全图') : (english ? 'Enlarge image' : '放大图片');
    viewer.scrollTo(viewer.scrollWidth * x - viewer.clientWidth / 2, viewer.scrollHeight * y - viewer.clientHeight / 2);
  }

  function show(index) {
    selected = (index + photos.length) % photos.length;
    const item = photos[selected];
    photo.src = item.src;
    photo.alt = gallery.querySelector('p').textContent = item.caption;
    gallery.querySelector('.index b').textContent = `0${selected + 1} / 0${photos.length}`;
    if (!gallery.open) gallery.showModal();
    zoom(false);
  }

  function ensurePlayer() {
    if (playerController || !theaterStage || !video || !window.YoyantHlsPlayer) return playerController;
    const d = theaterStage.dataset;
    playerController = window.YoyantHlsPlayer.createAdaptivePlayer({
      video,
      hlsUrl: d.hls,
      hlsLocalUrl: d.hlsLocal,
      mp4Url: d.mp4,
      mp4LocalUrl: d.mp4Local,
      mp4FallbackUrl: d.mp4Fallback,
      poster: d.poster,
      statusEl,
      qualityBar,
      english
    });
    if (dlLink) {
      const mp4Href = window.YoyantHlsPlayer.resolveUrl(d.mp4, d.mp4Local);
      if (mp4Href) dlLink.setAttribute('href', mp4Href);
    }
    return playerController;
  }

  function startInlineFilm(scrollIntoView) {
    if (!theater || !theaterStage || !video) return;
    const ctrl = ensurePlayer();
    theater.classList.add('is-playing');
    theaterStage.classList.add('is-playing');
    if (ctrl) ctrl.start();
    if (scrollIntoView) {
      const navH = app.querySelector('.nav') ? app.querySelector('.nav').offsetHeight : 0;
      const top = theater.getBoundingClientRect().top + scrollY - navH;
      scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }
  }

  // Update download link immediately for localhost vs production
  if (theaterStage && dlLink && window.YoyantHlsPlayer) {
    const mp4Href = window.YoyantHlsPlayer.resolveUrl(theaterStage.dataset.mp4, theaterStage.dataset.mp4Local);
    if (mp4Href) dlLink.setAttribute('href', mp4Href);
  }

  gallery.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') show(selected - 1);
    if (event.key === 'ArrowRight') show(selected + 1);
  });

  app.addEventListener('click', event => {
    const target = event.target;
    if (target.tagName === 'DIALOG') {
      const rect = target.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) target.close();
      return;
    }
    if (target.closest('.inspect,[data-zoom]')) {
      const r = photo.getBoundingClientRect();
      const center = target.closest('[data-zoom]');
      zoom(!viewer.classList.contains('large'), center ? .5 : (event.clientX - r.left) / r.width, center ? .5 : (event.clientY - r.top) / r.height);
      return;
    }
    const button = target.closest('button');
    if (!button) return;
    const d = button.dataset;
    if ('play' in d) {
      startInlineFilm(true);
    } else if ('inlinePlay' in d) {
      startInlineFilm(false);
    } else if ('close' in d) button.closest('dialog').close();
    else if ('contact' in d) app.querySelector('.contact').showModal();
    else if ('img' in d) show(Number(d.img));
    else if (d.step) show(selected + Number(d.step));
    else if (d.toggle) changePanel(button);
    else if (d.go) {
      const el = document.getElementById(d.go);
      const top = d.go === 'hero' || !el ? 0 : el.getBoundingClientRect().top + scrollY - app.querySelector('.nav').offsetHeight;
      scrollTo({top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    }
  });

  const links = Array.from(app.querySelectorAll('.jump button'));
  const progress = app.querySelector('.progress');
  function track() {
    let active = null;
    for (const button of links) {
      const el = document.getElementById(button.dataset.go);
      if (scrollY && el && el.getBoundingClientRect().top <= innerHeight * .35) active = button;
    }
    for (const button of links) button.classList.toggle('on', button === active);
    progress.style.width = 100 * scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight) + '%';
  }
  if (location.hash === '#observe') document.getElementById('scope').scrollIntoView();
  if (location.hash === '#film' && theater) theater.scrollIntoView();
  window.addEventListener('scroll', track, {passive: true});
  window.addEventListener('resize', track);
  track();
})();
