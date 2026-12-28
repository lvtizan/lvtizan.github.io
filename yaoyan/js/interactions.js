/* ==========================================================================
   YOYANT 远洋软件 — Scroll, Adaptive Header & UI Interaction Controller
   1. Adaptive Sticky Header (#site-header.top), Scroll-Spy & Mobile Nav Drawer
   2. 45° Splitting Brand Mark (#nav-brand)
   3. Scroll Reveal ([data-reveal="true"]) & Count-Up KPIs ([data-count])
   4. Portfolio Category Filter (.case-filters .filter-btn & .case-card[data-cat])
   5. Accessible FAQ Accordion (.faq-item / .faq-q / .faq-a)
   6. WeChat Copy Button (#copy-wechat-btn)
   ========================================================================== */
(() => {
  'use strict';

  const motionQuery =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : { matches: false };

  function isReducedMotion() {
    return Boolean(motionQuery.matches);
  }

  function easeOutQuart(t) {
    const p = t < 0 ? 0 : t > 1 ? 1 : t;
    return 1 - Math.pow(1 - p, 4);
  }

  /* ------------------------------------------------------------------------
     1. Adaptive Sticky Header (#site-header.top), Scroll-Spy & Mobile Menu
     ------------------------------------------------------------------------ */
  function initHeaderAndScrollSpy() {
    const header =
      document.getElementById('site-header') ||
      document.querySelector('header.top');
    const hero =
      document.getElementById('top') || document.querySelector('.hero');
    const footer =
      document.getElementById('site-footer') ||
      document.querySelector('footer.finale');
    const navToggle = document.getElementById('nav-toggle');
    const siteNav = document.getElementById('site-nav');
    const navLinks = Array.from(
      document.querySelectorAll('.site-nav a[data-nav]')
    );

    const spyIds = [
      'company',
      'services',
      'standards',
      'cases',
      'insights',
      'topology',
      'concierge'
    ];
    const spySections = spyIds
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    function closeMobileMenu() {
      if (!header) return;
      header.classList.remove('menu-open');
      if (navToggle) {
        navToggle.setAttribute('aria-expanded', 'false');
      }
    }

    if (navToggle && header) {
      navToggle.addEventListener('click', () => {
        const nextOpen = !header.classList.contains('menu-open');
        header.classList.toggle('menu-open', nextOpen);
        navToggle.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
      });
    }

    if (siteNav) {
      const allNavAnchors = siteNav.querySelectorAll('a');
      allNavAnchors.forEach((link) => {
        link.addEventListener('click', () => {
          closeMobileMenu();
        });
      });
    }

    const navCta = document.getElementById('nav-cta');
    if (navCta) {
      navCta.addEventListener('click', closeMobileMenu);
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && header && header.classList.contains('menu-open')) {
        closeMobileMenu();
        if (navToggle) navToggle.focus();
      }
    });

    function updateHeaderAndSpy() {
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const vh = window.innerHeight || 800;

      if (header) {
        const heroHeight = hero ? hero.offsetHeight : vh;
        const overHero = scrollY < Math.max(40, heroHeight - 80);

        header.classList.toggle('over-hero', overHero);
        header.classList.toggle('solid', !overHero);

        let overEnd = false;
        if (footer) {
          const footerRect = footer.getBoundingClientRect();
          const docHeight = document.documentElement.scrollHeight || 0;
          const atPageEnd = docHeight > vh && scrollY + vh >= docHeight - 10;
          // Footer enters bottom 45% of viewport (top <= 55% of viewport height)
          overEnd =
            (footerRect.top <= vh * 0.55 && footerRect.bottom > 0) ||
            atPageEnd;
        }
        header.classList.toggle('over-end', overEnd);
      }

      if (navLinks.length && spySections.length) {
        const probeY = Math.max(110, vh * 0.34);
        let activeId = '';

        for (let i = 0; i < spySections.length; i++) {
          const sec = spySections[i];
          const rect = sec.getBoundingClientRect();
          if (rect.top <= probeY) {
            activeId = sec.id;
          }
        }

        // Clear active spy indicator once scrolled deep into the finale footer
        if (footer) {
          const fRect = footer.getBoundingClientRect();
          if (fRect.top <= vh * 0.25) {
            activeId = 'concierge';
          }
        }

        for (let i = 0; i < navLinks.length; i++) {
          const link = navLinks[i];
          const isMatch = link.dataset.nav === activeId && activeId !== '';
          link.classList.toggle('here', isMatch);
          if (isMatch) {
            link.setAttribute('aria-current', 'true');
          } else {
            link.removeAttribute('aria-current');
          }
        }
      }
    }

    let scrollTicking = false;
    function onScrollOrResize() {
      if (window.innerWidth >= 900 && header && header.classList.contains('menu-open')) {
        closeMobileMenu();
      }
      if (scrollTicking) return;
      scrollTicking = true;
      window.requestAnimationFrame(() => {
        scrollTicking = false;
        updateHeaderAndSpy();
      });
    }

    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    updateHeaderAndSpy();
  }

  /* ------------------------------------------------------------------------
     2. Splitting Brand Logo (#nav-brand)
     ------------------------------------------------------------------------ */
  function initSplittingLogo() {
    const navBrand = document.getElementById('nav-brand');
    if (!navBrand) return;

    const splitOn = () => navBrand.style.setProperty('--split', '1');
    const splitOff = () => navBrand.style.setProperty('--split', '0');

    navBrand.addEventListener('pointerenter', splitOn);
    navBrand.addEventListener('focus', splitOn);
    navBrand.addEventListener('pointerleave', splitOff);
    navBrand.addEventListener('blur', splitOff);
  }

  /* ------------------------------------------------------------------------
     3. Scroll Reveal ([data-reveal="true"]) & Count-Up KPIs ([data-count])
     ------------------------------------------------------------------------ */
  function initScrollRevealAndCounters() {
    const revealEls = Array.from(
      document.querySelectorAll('[data-reveal="true"]')
    );
    const countEls = Array.from(document.querySelectorAll('[data-count]'));
    const animatedCounters = new WeakSet();

    function formatCountValue(el, value) {
      const prefix = el.dataset.prefix || '';
      const suffix = el.dataset.suffix || '';
      return `${prefix}${value}${suffix}`;
    }

    function setFinalCounter(el) {
      const target = Number(el.dataset.count) || 0;
      el.textContent = formatCountValue(el, target);
      animatedCounters.add(el);
    }

    function animateCounter(el) {
      if (!el || animatedCounters.has(el)) return;
      animatedCounters.add(el);

      const target = Number(el.dataset.count) || 0;
      if (isReducedMotion() || target <= 0) {
        el.textContent = formatCountValue(el, target);
        return;
      }

      const duration = 1300;
      let startTime = 0;
      el.textContent = formatCountValue(el, 0);

      function step(now) {
        if (!startTime) startTime = now;
        const progress = Math.min(1, (now - startTime) / duration);
        const eased = easeOutQuart(progress);
        const current = Math.round(target * eased);
        el.textContent = formatCountValue(el, current);

        if (progress < 1 && !isReducedMotion()) {
          window.requestAnimationFrame(step);
        } else {
          el.textContent = formatCountValue(el, target);
        }
      }

      window.requestAnimationFrame(step);
    }

    function triggerCountersWithin(root) {
      if (!root) return;
      const innerCounters = root.querySelectorAll
        ? root.querySelectorAll('[data-count]')
        : [];
      innerCounters.forEach((el) => animateCounter(el));

      if (root.matches && root.matches('[data-count]')) {
        animateCounter(root);
      }
    }

    if (isReducedMotion() || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('in'));
      countEls.forEach((el) => setFinalCounter(el));
      return;
    }

    // Prepare counters at 0 before reveal so scroll-in count-up is crisp
    countEls.forEach((el) => {
      el.textContent = formatCountValue(el, 0);
    });

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        for (let i = 0; i < entries.length; i++) {
          const entry = entries[i];
          if (!entry.isIntersecting) continue;

          const target = entry.target;
          if (target.dataset && target.dataset.reveal === 'true') {
            target.classList.add('in');
          }
          triggerCountersWithin(target);
          observer.unobserve(target);
        }
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -6% 0px'
      }
    );

    revealEls.forEach((el) => revealObserver.observe(el));

    // Also observe .stats-grid directly if any [data-count] sits outside a [data-reveal="true"] wrapper
    const statsGrid = document.querySelector('.stats-grid');
    if (statsGrid && !statsGrid.closest('[data-reveal="true"]')) {
      revealObserver.observe(statsGrid);
    }
  }

  /* ------------------------------------------------------------------------
     4. Portfolio Category Filter (.case-filters .filter-btn, .flagship-card & .case-card)
     ------------------------------------------------------------------------ */
  function initPortfolioFilter() {
    const filterBtns = Array.from(
      document.querySelectorAll('.case-filters .filter-btn[data-filter], .filter-btn[data-filter]')
    );
    const caseCards = Array.from(
      document.querySelectorAll('.case-card[data-cat], .flagship-card[data-cat]')
    );
    if (!filterBtns.length || !caseCards.length) return;

    const subContainers = [
      document.querySelector('.cases-flagship'),
      document.querySelector('.cases-grid')
    ].filter(Boolean);

    function applyFilter(selectedBtn) {
      const selected = (selectedBtn && selectedBtn.dataset.filter) || 'all';

      for (let i = 0; i < filterBtns.length; i++) {
        const b = filterBtns[i];
        const isCurrent = b === selectedBtn;
        b.classList.toggle('is-active', isCurrent);
        b.setAttribute('aria-pressed', isCurrent ? 'true' : 'false');
      }

      for (let i = 0; i < caseCards.length; i++) {
        const card = caseCards[i];
        const cat = (card.dataset.cat || '').trim();
        const matches = selected === 'all' || cat === selected;

        card.classList.toggle('is-hidden', !matches);
        card.hidden = !matches;
        if (matches) {
          // Guarantee newly filtered flagship & archive cards (and inner reveal blocks) are visible immediately
          card.classList.add('in');
          const innerReveals = card.querySelectorAll('[data-reveal="true"]');
          innerReveals.forEach((el) => el.classList.add('in'));
        }
      }

      // Collapse empty .cases-flagship or .cases-grid wrapper when 0 cards inside match active filter
      for (let c = 0; c < subContainers.length; c++) {
        const container = subContainers[c];
        const cardsInContainer = container.querySelectorAll(
          '.case-card[data-cat], .flagship-card[data-cat]'
        );
        if (!cardsInContainer.length) continue;

        let hasVisible = false;
        for (let j = 0; j < cardsInContainer.length; j++) {
          if (!cardsInContainer[j].classList.contains('is-hidden')) {
            hasVisible = true;
            break;
          }
        }
        container.classList.toggle('is-hidden', !hasVisible);
        container.hidden = !hasVisible;
        if (hasVisible && container.dataset.reveal === 'true') {
          container.classList.add('in');
        }
      }
    }

    filterBtns.forEach((btn) => {
      const initialActive = btn.classList.contains('is-active');
      btn.setAttribute('aria-pressed', initialActive ? 'true' : 'false');

      btn.addEventListener('click', () => {
        applyFilter(btn);
      });
    });
  }

  /* ------------------------------------------------------------------------
     5. Accessible FAQ Accordion (.faq-item / .faq-q / .faq-a)
     ------------------------------------------------------------------------ */
  function initFaqAccordion() {
    const faqItems = Array.from(document.querySelectorAll('.faq-item'));
    if (!faqItems.length) return;

    faqItems.forEach((item) => {
      const btn = item.querySelector('.faq-q');
      const panel = item.querySelector('.faq-a');
      if (!btn || !panel) return;

      // Sync initial open class with aria-expanded / hidden attributes
      const initiallyOpen =
        btn.getAttribute('aria-expanded') === 'true' && !panel.hidden;
      item.classList.toggle('is-open', initiallyOpen);
      btn.setAttribute('aria-expanded', initiallyOpen ? 'true' : 'false');
      panel.hidden = !initiallyOpen;

      btn.addEventListener('click', () => {
        const isOpen = btn.getAttribute('aria-expanded') === 'true';
        const nextOpen = !isOpen;

        btn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
        panel.hidden = !nextOpen;
        item.classList.toggle('is-open', nextOpen);
      });
    });
  }

  /* ------------------------------------------------------------------------
     6. WeChat Copy Button (#copy-wechat-btn)
     ------------------------------------------------------------------------ */
  function initWeChatCopy() {
    const copyBtn = document.getElementById('copy-wechat-btn');
    if (!copyBtn) return;

    const originalLabel = copyBtn.textContent.trim() || '复制微信号';
    let resetTimer = 0;

    function fallbackCopyText(text) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-9999px';
        ta.style.left = '-9999px';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      } catch (_) {
        // Ignore clipboard permission restrictions in restricted sandboxes
      }
    }

    function showCopiedFeedback(text) {
      if (resetTimer) {
        window.clearTimeout(resetTimer);
      }
      copyBtn.textContent = `已复制 ${text} ✓`;
      copyBtn.classList.add('copied');

      resetTimer = window.setTimeout(() => {
        copyBtn.textContent = originalLabel;
        copyBtn.classList.remove('copied');
        resetTimer = 0;
      }, 2200);
    }

    copyBtn.addEventListener('click', () => {
      const wechatId = (copyBtn.dataset.copy || 'lvtizan').trim();

      if (
        navigator.clipboard &&
        typeof navigator.clipboard.writeText === 'function'
      ) {
        navigator.clipboard
          .writeText(wechatId)
          .catch(() => fallbackCopyText(wechatId))
          .finally(() => showCopiedFeedback(wechatId));
      } else {
        fallbackCopyText(wechatId);
        showCopiedFeedback(wechatId);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Bootstrap All Interaction Modules
     ------------------------------------------------------------------------ */
  function init() {
    initHeaderAndScrollSpy();
    initSplittingLogo();
    initScrollRevealAndCounters();
    initPortfolioFilter();
    initFaqAccordion();
    initWeChatCopy();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
