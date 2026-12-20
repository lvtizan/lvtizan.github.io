(() => {
  const nav = document.querySelector('.portfolio-nav');
  const menu = document.querySelector('[data-portfolio-menu]');
  if (!nav || !menu) return;

  const setOpen = (open) => {
    nav.classList.toggle('is-open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
  };

  menu.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));
  nav.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setOpen(false));
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') setOpen(false);
  });

  const cases = [...document.querySelectorAll('body.preview-theatre .portfolio-feature')];
  if (!cases.length) return;

  const names = document.documentElement.lang === 'en'
    ? ['VeinScope', 'Tarmeer', 'Epaifa Mall', 'Nanhai', 'AVATAR', 'OTS', 'KST Power']
    : ['VeinScope', 'Tarmeer', 'Epaifa Mall', '南海风物', 'AVATAR', 'OTS', 'KST Power'];
  const nextLabel = document.documentElement.lang === 'en' ? 'Next case study' : '下一个案例';
  const arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg>';

  cases.forEach((section, index) => {
    if (section.querySelector('.portfolio-theatre-tail')) return;
    section.dataset.index = String(index + 1).padStart(2, '0');
    const nextIndex = (index + 1) % cases.length;
    const next = cases[nextIndex];
    const nextImage = next.querySelector('.portfolio-feature__visual img')?.getAttribute('src') || '';
    const tail = document.createElement('div');
    tail.className = 'portfolio-theatre-tail';
    tail.innerHTML = `
      <div class="portfolio-theatre-tail__track" aria-label="${document.documentElement.lang === 'en' ? 'Case navigation' : '项目导航'}">
        ${cases.map((item, itemIndex) => `<a href="#${item.id}" class="${itemIndex === index ? 'is-current' : ''}" aria-label="${String(itemIndex + 1).padStart(2, '0')} ${names[itemIndex]}"></a>`).join('')}
      </div>
      <a class="portfolio-theatre-tail__next" href="#${next.id}">
        <img src="${nextImage}" alt="">
        <span><small>${nextLabel}</small><b>${names[nextIndex]}</b></span>
        ${arrow}
      </a>`;
    section.append(tail);
  });

  document.querySelectorAll('.portfolio-theatre-tail a').forEach((link) => {
    link.addEventListener('click', (event) => {
      const target = document.querySelector(link.getAttribute('href'));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      setOpen(false);
    });
  });
})();
