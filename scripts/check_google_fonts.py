"""Local Chrome + Python Playwright. Only public font assets are fetched, without cookies or referrers.
Run with --preview to try the nonblocking link in memory before editing HTML.
"""
import asyncio
from html import unescape
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

from playwright.async_api import async_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://site.invalid'
PAGES = ['/', '/services/web/', '/services/software/']
GOOGLE = 'https://fonts.googleapis.com/css2'
LINK = re.compile(r'<link [^>]*href="(https://fonts.googleapis.com/css2[^"]+)"[^>]*>')


def fetch(url):
    with urlopen(Request(url, headers={'User-Agent': 'Mozilla/5.0 Chrome/131.0.0.0 Safari/537.36'}), timeout=40) as response:
        return response.read()


async def fonts(pages):
    urls = set(re.findall(r'href="(https://(?:fonts.googleapis.com/css2|api.fontshare.com/v2/css)[^"]+)"', unescape(''.join(pages))))
    cache = {}

    from http.client import IncompleteRead

    async def load(url):
        for attempt in range(3):
            try:
                cache[url] = await asyncio.to_thread(fetch, url)
                return
            except (OSError, IncompleteRead):
                if attempt == 2:
                    raise
                await asyncio.sleep(1)

    await asyncio.gather(*(load(url) for url in urls))
    files = set()
    for css in cache.values():
        for src in re.findall(r'src:\s*url\([\'"]?([^\'"\)]+)', css.decode()):
            url = 'https:' + src if src.startswith('//') else src
            assert url.startswith(('https://fonts.gstatic.com/', 'https://cdn.fontshare.com/')), url
            files.add(url)
    assert files
    await asyncio.gather(*(load(url) for url in files))
    return cache


# Compare rendered line boxes, styles and destinations, including inline emphasis.
SNAPSHOT = '''() => {
  const result = [];
  for (const e of document.querySelectorAll('h1,h1+p,nav a,nav button,.hd-cta a,[role=tab]')) {
    const b = e.getBoundingClientRect(), s = getComputedStyle(e);
    if (!b.width || !b.height || b.top >= innerHeight || b.bottom <= 0 || s.visibility !== 'visible') continue;
    const range = document.createRange(); range.selectNodeContents(e);
    const box = r => [r.x,r.y,r.width,r.height].map(Math.round);
    result.push([e.innerText,e.href,s.font,s.color,s.letterSpacing,box(b),Array.from(range.getClientRects(),box)]);
  }
  return result;
}'''


async def measure(browser, cache, path, html, width, js=True):
    ctx = await browser.new_context(viewport={'width': width, 'height': 844 if width == 390 else 900},
                                    is_mobile=width == 390, java_script_enabled=js, service_workers='block')
    page = await ctx.new_page()
    requests = []
    errors = []
    page.on('pageerror', lambda err: errors.append(str(err)))

    async def intercept(route):
        url = route.request.url
        if url in cache:
            if url.startswith(GOOGLE):
                requests.append(url)
                if js:
                    await asyncio.sleep(3)
            mime = 'text/css' if route.request.resource_type == 'stylesheet' else 'application/octet-stream'
            return await route.fulfill(body=cache[url], content_type=mime, headers={'Access-Control-Allow-Origin': '*'})
        if url == ORIGIN + path:
            return await route.fulfill(body=html, content_type='text/html; charset=utf-8')
        if url.startswith(ORIGIN + '/'):
            file = (ROOT / urlsplit(url).path.lstrip('/')).resolve()
            if ROOT in file.parents and file.is_file():
                return await route.fulfill(path=file)
        await route.abort()

    await ctx.route('**/*', intercept)
    await page.add_init_script('''window.shifts = 0; new PerformanceObserver(list => {
      for (const e of list.getEntries()) if (!e.hadRecentInput) window.shifts += e.value;
    }).observe({type:'layout-shift', buffered:true});''')
    await page.goto(ORIGIN + path, wait_until='commit')
    if js:
        await page.wait_for_timeout(1500)
        early = await page.evaluate('''() => {
          const h = document.querySelector('h1');
          return !!performance.getEntriesByName('first-contentful-paint').length && !!h &&
            h.checkVisibility({opacityProperty:true,visibilityProperty:true}) && h.getBoundingClientRect().bottom <= innerHeight;
        }''')
    await page.wait_for_load_state('load')
    await page.evaluate('document.fonts.ready.then(() => true)')
    await page.wait_for_timeout(700)
    assert requests and not errors, (path, requests, errors)
    snapshot = await page.evaluate(SNAPSHOT)
    assert await page.locator('h1').is_visible() and snapshot
    loaded = '''() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family).sort()'''
    faces = await page.evaluate(loaded)
    assert any(('Noto Sans SC' if path == '/' else 'JetBrains Mono') in f for f in faces), (path, faces)
    if js:
        fcp, shift = await page.evaluate("[performance.getEntriesByName('first-contentful-paint')[0].startTime, shifts]")
        await page.emulate_media(media='print')
        assert await page.evaluate(loaded) == faces
        snapshot += await page.evaluate(SNAPSHOT)
        await page.emulate_media(media='screen')
        # A trial click can trigger the CTA hover transition. Take both snapshots first.
        for target in (['nav a[href="#concierge"]'] if path == '/' else ['.hd-cta a[href="/#contact"]', '.hd-cta a[href="#cases"]']):
            await page.locator(target).click(trial=True, timeout=3000)
    await ctx.close()
    return (snapshot, faces), (round(fcp), early, shift) if js else None


async def main():
    pages = {p: (ROOT / p.strip('/') / 'index.html').read_text() for p in PAGES}
    cache = await fonts(pages.values())
    failures = []
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(channel='chrome', args=['--host-resolver-rules=MAP * ~NOTFOUND'])
        for path, html in pages.items():
            url = LINK.search(html)[1]
            link = f'<link href="{url}" rel="stylesheet">'
            original = LINK.sub(link, re.sub(r'<noscript>' + LINK.pattern + '</noscript>', '', html))
            if '--preview' in sys.argv:
                proposal = link[:-1] + ''' media="print" onload="this.onload=null;this.media='all'">'''
                html = original.replace(link, proposal + '\n<noscript>' + link + '</noscript>')
            for width in [1440, 390]:
                (before, a), (after, b), (fallback, _) = await asyncio.gather(
                    measure(browser, cache, path, original, width), measure(browser, cache, path, html, width),
                    measure(browser, cache, path, html, width, False))
                print(path, width, 'FCP ms, visible at 1.5s, shift sum:', a, '=>', b,
                      'same layout/fonts/print:', before == after, 'no JS:', sorted(set(fallback[1])), flush=True)
                if before != after:
                    print('difference:', next(((x,y) for x,y in zip(before[0],after[0]) if x != y), (before[1], after[1])))
                if before != after or a[0] - b[0] < 2000 or a[1] or not b[1] or b[2] > a[2] + .01:
                    failures.append((path, width))
        await browser.close()
    assert not failures, failures


if __name__ == '__main__':
    asyncio.run(main())
