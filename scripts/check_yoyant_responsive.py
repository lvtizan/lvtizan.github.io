#!/usr/bin/env python3
"""Local smoke check for the public YOYANT portfolio and seven case pages."""
from urllib.request import urlopen
from playwright.sync_api import sync_playwright

ROOT = "http://127.0.0.1:8091"
CASES = ["avatar", "epaifa", "kst-oilfield", "nanhai", "ots", "tarmeer", "veinscope"]
PAGES = ["/", "/en/", "/preview-home/", "/en/preview-home/"] + [f"/work/{key}/" for key in CASES] + [f"/en/work/{key}/" for key in CASES]
VIEWPORTS = [(1440, 900), (390, 844), (320, 740)]


def main():
    failures = []
    checks = 0
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome", headless=True)
        for path in PAGES:
            for width, height in VIEWPORTS:
                page = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=1)
                page.route("**/*", lambda route: route.abort() if route.request.url.startswith(("https://", "http://")) and not route.request.url.startswith(ROOT) else route.continue_())
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                response = page.goto(ROOT + path, wait_until="networkidle", timeout=20000)
                if not response or response.status != 200:
                    failures.append(f"HTTP {path} {width}x{height}: {response.status if response else 'no response'}")
                page.wait_for_timeout(150)
                result = page.evaluate("""() => ({
                    width: window.innerWidth,
                    scrollWidth: document.documentElement.scrollWidth,
                    clientWidth: document.documentElement.clientWidth,
                    h1: Boolean(document.querySelector('h1')),
                    imageUrls: [...document.images].map(img => img.currentSrc || img.src).filter(Boolean),
                    visibleOverflow: [...document.querySelectorAll('body *')].filter(el => {
                      const r = el.getBoundingClientRect();
                      return r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1);
                    }).slice(0, 8).map(el => `${el.tagName}.${el.className}`),
                })""")
                checks += 1
                if not result["h1"]:
                    failures.append(f"missing h1 {path} {width}x{height}")
                if result["scrollWidth"] > result["clientWidth"] + 1:
                    failures.append(f"horizontal overflow {path} {width}x{height}: {result['scrollWidth']} > {result['clientWidth']}")
                for image_url in sorted(set(result["imageUrls"])):
                    try:
                        with urlopen(image_url, timeout=5) as image_response:
                            if image_response.status != 200:
                                failures.append(f"image HTTP {image_response.status} {image_url}")
                    except Exception as error:
                        failures.append(f"image unavailable {image_url}: {error}")
                if path in {"/preview-home/", "/en/preview-home/"} and result["visibleOverflow"]:
                    failures.append(f"visible overflow nodes {path} {width}x{height}: {result['visibleOverflow']}")
                if errors:
                    failures.append(f"page errors {path} {width}x{height}: {errors}")
                page.close()
        browser.close()
    print(f"checked {checks} page/viewport combinations")
    if failures:
        print("FAIL")
        print("\n".join(failures))
        raise SystemExit(1)
    print("PASS: no horizontal overflow, missing images or page errors")


if __name__ == "__main__":
    main()
