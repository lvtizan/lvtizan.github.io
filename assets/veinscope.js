(() => {
  'use strict';
  const app = document.querySelector('#app');
  const gallery = app.querySelector('.gallery');
  const viewer = gallery.querySelector('.inspect');
  const photo = viewer.querySelector('img');
  const player = app.querySelector('.demofilm');
  const video = player.querySelector('video');
  const english = document.documentElement.lang === 'en';
  const photos = [];
  let selected = 0;

  // Index the visible figures and their alternate measurements without loading hidden images.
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
  function resetVideo() {
    video.pause();
    if (video.readyState) video.currentTime = 0;
  }
  player.addEventListener('close', resetVideo);
  window.addEventListener('pagehide', resetVideo);
  window.addEventListener('keydown', event => {
    if (gallery.open && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
      show(selected + (event.key === 'ArrowLeft' ? -1 : 1));
    }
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
      if (!video.src) video.src = player.querySelector('a[download]').href;
      player.showModal();
      video.play().catch(() => { video.controls = true; });
    } else if ('close' in d) button.closest('dialog').close();
    else if ('contact' in d) app.querySelector('.contact').showModal();
    else if ('img' in d) show(Number(d.img));
    else if (d.step) show(selected + Number(d.step));
    else if (d.toggle) changePanel(button);
    else if (d.go) {
      const top = d.go === 'hero' ? 0 : document.getElementById(d.go).getBoundingClientRect().top + scrollY - app.querySelector('.nav').offsetHeight;
      scrollTo({top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    }
  });
  const links = Array.from(app.querySelectorAll('.jump button'));
  const progress = app.querySelector('.progress');
  function track() {
    let active = null;
    for (const button of links) {
      if (scrollY && document.getElementById(button.dataset.go).getBoundingClientRect().top <= innerHeight * .35) active = button;
    }
    for (const button of links) button.classList.toggle('on', button === active);
    progress.style.width = 100 * scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight) + '%';
  }
  if (location.hash === '#observe') document.getElementById('scope').scrollIntoView();
  window.addEventListener('scroll', track, {passive: true});
  window.addEventListener('resize', track);
  track();
})();
