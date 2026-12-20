const navLinks = [...document.querySelectorAll('.case-nav a')];
const sections = [...document.querySelectorAll('.module[id]')];
const observer = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    navLinks.forEach((link) => link.classList.toggle('active', link.hash === `#${entry.target.id}`));
  });
}, { rootMargin: '-35% 0px -55% 0px' });
sections.forEach((section) => observer.observe(section));

const scrollToHash = () => {
  const target = document.querySelector(window.location.hash || '');
  if (!target) return;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
  });
};

if (window.location.hash) {
  scrollToHash();
  window.addEventListener('load', scrollToHash, { once: true });
  const pendingImages = [...document.images]
    .filter((image) => !image.complete)
    .map((image) => new Promise((resolve) => {
      image.addEventListener('load', resolve, { once: true });
      image.addEventListener('error', resolve, { once: true });
    }));
  if (pendingImages.length) Promise.all(pendingImages).then(scrollToHash);
}

navLinks.forEach((link) => {
  link.addEventListener('click', () => {
    window.history.replaceState(null, '', link.hash);
  });
});
