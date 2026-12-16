/* Chinese site interactions. Only fixed categories enter the existing GA4 queue. */
(function () {
  'use strict';

  if (document.documentElement.lang !== 'zh-CN' || window.__yoyantEventsBound) return;
  window.__yoyantEventsBound = true;

  var featured = ['ots', 'epaifa', 'veinscope', 'avatar', 'tarmeer', 'kst-oilfield', 'nanhai'];
  var cases = featured.concat(['aveline', 'cadence', 'goldenfields', 'preciform', 'reson', 'sunvolt', 'vitalink', 'yunshang']);

  function caseId(path, allowed) {
    return allowed.find(function (slug) {
      return path === '/work/' + slug + '/';
    });
  }

  function track(name, fields) {
    try {
      if (typeof window.gtag === 'function') window.gtag('event', name, fields);
    } catch (_) {
      // Analytics is optional. Never retry or interfere with the contact action.
    }
  }

  function intent(method) {
    track('contact_intent', { method: method });
  }

  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!(target instanceof Element) || target.closest('#tipClose')) return;

    var opener = target.closest('#voyant-consult #chatLaunch, #voyant-consult #chatTip');
    if (opener) {
      var panel = document.querySelector('#voyant-consult #chatPanel');
      if (!panel || panel.classList.contains('open')) return;
      // Allow the widget's own click handler to run before confirming the transition.
      setTimeout(function () {
        if (panel.isConnected && panel.classList.contains('open')) {
          track('consultation_open', { entry: opener.id === 'chatTip' ? 'tip' : 'launcher' });
        }
      }, 0);
      return;
    }
    if (target.closest('#voyant-consult #wxCopy, button[onclick="copyWechat()"]')) {
      return intent('wechat_copy');
    }

    var link = target.closest('a[href]');
    if (!link) return;
    if (link.protocol === 'mailto:') return intent('email');
    if (link.protocol === 'tel:') return intent('phone');
    if (link.protocol === 'https:' && link.host === 'wa.me') return intent('whatsapp');
    if (link.origin !== location.origin) return;

    var englishDetail = link.hreflang === 'en' && link.pathname === '/en' + location.pathname &&
      caseId(location.pathname, featured);
    if (englishDetail || (link.matches('.language-switch, .yoyant-language-switch') && link.pathname.startsWith('/en/'))) {
      return track('language_switch', { destination: 'en' });
    }
    // Demo sites also have local #contact sections and links back to their own home.
    if (link.hash === '#contact' || link.hash === '#concierge') {
      if (/^\/(?:about\/|services\/(?:software|web)\/)?(?:index\.html)?$/.test(link.pathname)) {
        return intent('anchor');
      }
      return;
    }
    var id = caseId(link.pathname, cases);
    if (id && !location.pathname.startsWith('/work/' + id + '/')) {
      track('select_content', { content_type: 'case_study', item_id: id });
    }
  }, true);

  // Native validation precedes submit. Neither the button label nor HTTP 2xx proves delivery.
  document.addEventListener('submit', function (event) {
    if (event.target instanceof HTMLFormElement && event.target.matches('#voyant-consult #chatForm')) {
      intent('message');
    }
  }, true);

  // A new landing from a featured detail signals interest only.
  if (location.pathname !== '/' || (location.hash !== '#contact' && location.hash !== '#concierge')) return;
  if (!document.referrer || !window.performance || !performance.getEntriesByType) return;
  var navigation = performance.getEntriesByType('navigation')[0];
  if (!navigation || navigation.type !== 'navigate') return;
  var source = new URL(document.referrer);
  if (source.origin !== location.origin) return;
  var returnedId = caseId(source.pathname, featured);
  if (returnedId) track('case_contact_return', { item_id: returnedId });
})();
