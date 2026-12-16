"""Run with python3 scripts/test_analytics_events.py (Playwright and Chrome)."""
import subprocess
import unittest
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://site.invalid'
PAGES = [urlsplit(node.text).path for node in ElementTree.parse(ROOT / 'sitemap.xml').iterfind('.//{*}loc')
         if not urlsplit(node.text).path.startswith('/en/')]
SCRIPT = '/assets/analytics-events.js'
FEATURED = ('ots', 'epaifa', 'veinscope', 'avatar', 'tarmeer', 'kst-oilfield', 'nanhai')


class Analytics(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        driver = sync_playwright().start()
        cls.addClassCleanup(driver.stop)
        cls.browser = driver.chromium.launch(channel='chrome')
        cls.addClassCleanup(cls.browser.close)
        cls.tracked = set(subprocess.check_output(['git', 'ls-files'], cwd=ROOT, text=True).splitlines())

    def session(self, mobile=False):
        context = self.browser.new_context(service_workers='block', is_mobile=mobile, has_touch=mobile,
                                           viewport={'width': 390 if mobile else 1366, 'height': 844})
        self.addCleanup(context.close)
        context.route('**/*', self.route)
        context.add_init_script('''
          Object.defineProperty(navigator, 'clipboard', {value:{writeText:async()=>{}}});
          document.execCommand = () => false;
          window.alert = () => {};
          window.fetch = async () => ({ok:false});
          window.addEventListener('click', e => {
            if (e.target.closest('a') && !window.allowNavigation) e.preventDefault();
          }, true);
        ''')
        self.page = context.new_page()
        self.page.set_default_timeout(5000)
        self.errors = []
        self.page.on('pageerror', lambda error: self.errors.append(type(error).__name__))

    def route(self, route):
        url = urlsplit(route.request.url)
        path = url.path.lstrip('/') + ('index.html' if url.path.endswith('/') else '')
        if (route.request.method == 'GET' and url.netloc == 'site.invalid' and path in self.tracked
                and path.endswith(('.html', '.js', '.css'))):
            return route.fulfill(path=ROOT / path)
        route.abort()

    def visit(self, path='/'):
        self.page.goto(ORIGIN + path + '?utm_source=PRIVATE', wait_until='domcontentloaded')

    def events(self):
        return self.page.evaluate('''() => dataLayer.filter(x=>x[0]==='event').map(x=>[x[1],x[2]])''')

    def expect(self, name, **fields):
        if name == 'consultation_open':
            # The panel can be visible before the deferred event reaches GA.
            self.page.wait_for_function("dataLayer.some(x=>x[0]==='event' && x[1]==='consultation_open')")
        self.assertEqual(self.events(), [[name, fields]])
        self.page.evaluate('dataLayer.length=0')

    def test_sitemap(self):
        self.assertEqual(len(set(PAGES)), 42)
        self.assertIn('/', PAGES)
        self.session()
        missing, widgets = [], 0
        for path in PAGES:
            self.visit(path)
            if not self.page.evaluate('''src => {
              const tags = [...document.scripts].filter(s=>s.src.includes('analytics-events.js'));
              return document.documentElement.lang==='zh-CN' && tags.length===1 &&
                tags[0].getAttribute('src')===src && tags[0].defer && !tags[0].async &&
                !tags[0].text && dataLayer.filter(x=>x[0]==='config').length===1;
            }''', SCRIPT):
                missing.append(path)
            if self.page.locator('#chatLaunch').count():
                widgets += 1
                self.page.locator('#chatLaunch').evaluate('el=>el.click()')
                with self.subTest(path=path):
                    self.expect('consultation_open', entry='launcher')
        self.assertEqual(widgets, 28)
        self.assertFalse(missing, f'{len(missing)} missing page/widget checks')

    def test_widget(self):
        for mobile in (False, True):
            with self.subTest(mobile=mobile):
                self.session(mobile)
                self.visit()
                page = self.page
                activate = page.tap if mobile else page.click
                activate('#chatLaunch')
                page.wait_for_selector('#chatPanel.open')
                self.expect('consultation_open', entry='launcher')
                page.add_script_tag(url=SCRIPT)
                activate('#wxCopy')
                self.expect('contact_intent', method='wechat_copy')
                activate('#chatSend')
                self.assertEqual(self.events(), [])
                for field in page.locator('#chatForm input, #chatForm textarea').all():
                    field.fill('PRIVATE')
                activate('#chatSend')
                self.expect('contact_intent', method='message')
                activate('#chatClose')
                activate('.wa-launch')
                self.expect('contact_intent', method='whatsapp')
                activate('a[href^="tel:"]')
                self.expect('contact_intent', method='phone')
                if not mobile:
                    page.locator('#chatTip .tx').evaluate('el=>el.click()')
                    self.expect('consultation_open', entry='tip')
                    activate('#chatClose')
                    page.locator('#tipClose').evaluate('el=>el.click()')
                    self.assertEqual(self.events(), [])
                self.assertFalse(self.errors)

    def test_links(self):
        self.session()
        for path, selector, method in [('/', 'a[href="#concierge"]', 'anchor'),
                                      ('/about/', 'a[href="#contact"]', 'anchor'),
                                      ('/resources/', 'a[href="/#contact"]', 'anchor'),
                                      ('/resources/software-customization-guide/', 'a[href="/#concierge"]', 'anchor'),
                                      ('/services/web/', 'a[href^="mailto:"]', 'email'),
                                      ('/services/software/', 'a[href^="tel:"]', 'phone'),
                                      ('/', 'button[onclick*="copyWechat"]', 'wechat_copy')]:
            self.visit(path)
            self.page.locator(selector).first.evaluate('el=>el.click()')
            self.expect('contact_intent', method=method)
        self.page.locator('.project-card img').first.evaluate('el=>el.click()')
        self.expect('select_content', content_type='case_study', item_id='ots')
        self.page.locator('.language-switch').first.evaluate('el=>el.click()')
        self.expect('language_switch', destination='en')
        self.visit('/work/sunvolt/')
        self.page.locator('a[href="#contact"]').first.evaluate('el=>el.click()')
        self.assertEqual(self.events(), [])

    def test_featured_paths(self):
        self.session()
        self.visit()
        self.page.add_script_tag(url=SCRIPT)
        for slug in FEATURED:
            with self.subTest(slug=slug):
                self.page.evaluate('dataLayer.length=0')
                path = f'/work/{slug}/'
                self.dynamic_link(path + '?source=PRIVATE#PRIVATE')
                self.expect('select_content', content_type='case_study', item_id=slug)
                self.dynamic_link('/preview' + path)
                self.assertEqual(self.events(), [])

    def test_featured_referrers(self):
        self.session()
        for slug in FEATURED:
            with self.subTest(slug=slug):
                ref = ORIGIN + f'/work/{slug}/?source=PRIVATE'
                self.page.goto('about:blank')
                self.page.goto(ORIGIN + '/#contact', referer=ref)
                self.assertEqual(self.page.evaluate('document.referrer'), ref)
                self.expect('case_contact_return', item_id=slug)

    def test_featured_cards(self):
        for mobile in (False, True):
            self.session(mobile)
            self.visit()
            page = self.page
            page.add_script_tag(url=SCRIPT)
            self.assertEqual(page.locator('.project-card[href^="/preview/work/"]').count(), 0)
            for slug in FEATURED:
                with self.subTest(mobile=mobile, slug=slug):
                    card = page.locator(f'.project-card[href="/work/{slug}/"]')
                    self.assertEqual(card.count(), 1)
                    card.tap() if mobile else card.click()
                    self.expect('select_content', content_type='case_study', item_id=slug)
            for y in (100000, 0, 100000):
                page.evaluate('''y => new Promise(resolve => {
                  scrollTo({top:y, behavior:'instant'});
                  requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()));
                })''', y)
                self.assertEqual(page.evaluate('scrollY > 0'), bool(y))
            self.assertEqual(self.events(), [])

    def test_english_cards(self):
        self.session()
        self.visit('/en/')
        self.assertEqual(self.page.locator('.project-card[href^="/en/preview/work/"]').count(), 0)
        for slug in FEATURED:
            with self.subTest(slug=slug):
                card = self.page.locator(f'.project-card[href="/en/work/{slug}/"]')
                self.assertEqual(card.count(), 1)
                card.click()
                self.assertEqual(self.events(), [])

    def test_featured_language_switch(self):
        self.session()
        for slug in FEATURED:
            with self.subTest(slug=slug):
                self.visit(f'/work/{slug}/')
                switch = self.page.locator(f'a[href="/en/work/{slug}/"]')
                self.assertEqual(switch.count(), 1)
                switch.click()
                self.expect('language_switch', destination='en')
                for href in ['https://other.invalid/en/work/ots/', '/work/PRIVATE/', '/en/work/PRIVATE/']:
                    self.dynamic_link(href, 'en')
                self.assertEqual(self.events(), [])

    def test_featured_details(self):
        self.session()
        page = self.page
        self.visit()
        configs = "dataLayer.filter(x=>x[0]==='config').map(x=>x[1])"
        ga, = page.evaluate(configs)
        self.assertRegex(ga, r'^G-[A-Z0-9]+$')
        for prefix, lang in [('', 'zh-CN'), ('/en', 'en')]:
            for slug in FEATURED:
                with self.subTest(lang=lang, slug=slug):
                    self.visit(f'{prefix}/preview/work/{slug}/')
                    preview = ' '.join(page.locator('main').text_content().split())
                    self.assertTrue(preview)
                    self.visit(f'{prefix}/work/{slug}/')
                    self.assertEqual(page.locator('html').get_attribute('lang'), lang)
                    self.assertEqual(page.locator(f'script[src="https://www.googletagmanager.com/gtag/js?id={ga}"]').count(), 1)
                    self.assertEqual(page.evaluate(configs), [ga])
                    self.assertEqual(page.locator('script[src*="analytics-events.js"]').count(), int(lang == 'zh-CN'))
                    self.assertEqual(page.locator('script[src*="consult-widget.js"]').count(), 1)
                    page.click('#chatLaunch')
                    page.wait_for_selector('#chatPanel.open')
                    if lang == 'zh-CN':
                        self.expect('consultation_open', entry='launcher')
                    else:
                        self.assertEqual(self.events(), [])
                    self.assertEqual(' '.join(page.locator('main').text_content().split()), preview)

    def test_case_return(self):
        self.session()
        page = self.page
        for slug in FEATURED:
            with self.subTest(slug=slug):
                self.visit(f'/work/{slug}/')
                self.dynamic_link(f'/work/{slug}/#PRIVATE')
                self.assertEqual(self.events(), [])
                anchor = '#concierge' if slug == 'veinscope' else '#contact'
                page.evaluate('window.allowNavigation = true')
                page.locator(f'a[href="/{anchor}"]').first.click()
                page.wait_for_url(ORIGIN + '/' + anchor)
                page.add_script_tag(url=SCRIPT)
                self.expect('case_contact_return', item_id=slug)
        page.reload()
        self.assertEqual(page.evaluate("performance.getEntriesByType('navigation')[0].type"), 'reload')
        self.assertEqual(self.events(), [])
        self.visit('/about/')
        page.go_back()
        self.assertEqual(page.evaluate("performance.getEntriesByType('navigation')[0].type"), 'back_forward')
        self.assertEqual(self.events(), [])

    def test_return_exclusions(self):
        self.session()
        detail = ORIGIN + '/work/ots/'
        for ref, destination in [('', '/#contact'), ('https://other.invalid/work/ots/', '/#contact'),
                                 (ORIGIN + '/preview/work/ots/', '/#contact'), (detail + 'extra/', '/#contact'),
                                 (ORIGIN + '/en/work/ots/', '/#contact'), (detail.rstrip('/'), '/#contact'),
                                 (ORIGIN + '/work/sunvolt/', '/#contact'), (ORIGIN + '/work/PRIVATE/', '/#contact'),
                                 (ORIGIN + '/preview/work/sunvolt/', '/#contact'), (detail, '/'),
                                 (detail, '/#contact-more'), (detail, '/about/#contact')]:
            with self.subTest(ref=ref, destination=destination):
                self.page.goto('about:blank')
                self.page.goto(ORIGIN + destination, referer=ref or None)
                self.assertEqual(self.page.evaluate('document.referrer'), ref)
                self.assertEqual(self.events(), [])

    def test_untrusted_values(self):
        self.session()
        self.visit()
        # Exercise the asset even when the original page omitted it.
        self.page.add_script_tag(url=SCRIPT)
        for href in ['https://other.invalid/work/ots/', '/work/PRIVATE/', '/work/ots/site/',
                     '/?next=wa.me/PRIVATE', 'https://wa.me.other.invalid/', '#cases', '/#pricing']:
            self.dynamic_link(href)
        self.assertEqual(self.events(), [])
        for suffix in ['?utm_content=PRIVATE', '#PRIVATE', '?x=%0A&y=PRIVATE#x']:
            self.dynamic_link('/work/avatar/' + suffix)
            self.expect('select_content', content_type='case_study', item_id='avatar')
            self.dynamic_link('mailto:PRIVATE' + suffix)
            self.expect('contact_intent', method='email')

    def dynamic_link(self, href, hreflang=None):
        self.page.evaluate('''([href, lang]) => {
          const a=document.createElement('a'); a.href=href; a.innerHTML='<span>PRIVATE</span>';
          if (lang) a.hreflang=lang;
          document.body.append(a); a.onclick=e=>e.stopPropagation(); a.firstChild.click(); a.remove();
        }''', [href, hreflang])

    def test_ga_failure(self):
        for mobile in (False, True):
            self.session(mobile)
            self.visit()
            activate = self.page.tap if mobile else self.page.click
            for ga in ['undefined', '()=>{throw Error()}']:
                with self.subTest(mobile=mobile, ga=ga):
                    self.page.evaluate('window.gtag=' + ga + ';void 0')
                    activate('#chatLaunch')
                    self.page.wait_for_selector('#chatPanel.open')
                    activate('#wxCopy')
                    self.page.get_by_text('已复制 ✓', exact=True).wait_for()
                    activate('#chatClose')
                    activate('a[href^="tel:"]')
                    self.assertEqual(self.events(), [])
                    self.assertFalse(self.errors)


if __name__ == '__main__':
    unittest.main(verbosity=2)
