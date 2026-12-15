"""Offline regression checks for the poster, guide, fighter skins and paused camera."""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright


def check(browser, path):
    page = browser.new_page(offline=True, viewport={"width": 1366, "height": 656})
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))

    def choose(name):
        page.locator(f'[data-act="{name}"]:visible').last.click()

    def resize(width, height):
        page.set_viewport_size({"width": width, "height": height})
        page.wait_for_function(
            "([w,h]) => innerWidth === w && innerHeight === h",
            arg=[width, height],
        )

    page.goto(path.resolve().as_uri())
    page.wait_for_selector('[data-act="fight"]')
    page.evaluate("document.fonts.ready")
    assert page.locator(".name .cut").count() == 2
    rig = page.evaluate(Path(__file__).with_name("check-rig.js").read_text(encoding="utf-8"))
    assert not rig["clips"] and not rig["gaps"], rig
    print("All 64 plates and", rig["n"], "poses passed.")
    for mode in ["lab", "wild", "pit", "circuit"]:
        choose("go-" + mode)
        for w, h in [(1440, 850), (375, 667), (1366, 656)]:
            resize(w, h)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (mode, w)
            if mode == "circuit":
                assert page.locator('[data-act="fight"]').bounding_box()["height"] >= 36
    choose("help")
    assert page.evaluate("dialog.scrollHeight <= dialog.clientHeight + 1")
    for w, h in [(667, 375), (568, 320), (375, 667), (1366, 656)]:
        resize(w, h)
        assert page.locator(".guide-body").evaluate(
            "e => e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth + 1"
        ), (w,h)
    page.locator(".guide-more").click()
    assert page.locator("#guide-tips").is_visible()
    choose("close")
    choose("settings")
    choose("sculpted")
    page.reload()
    page.wait_for_selector('[data-act="fight"]')
    assert page.evaluate("Beasts.sculpted")
    choose("settings")
    choose("sculpted")
    choose("close")
    assert page.evaluate("!Beasts.sculpted")
    choose("fight")
    assert page.locator(".controls kbd:visible").count() >= 7
    assert page.locator(".hud .corner").first.bounding_box()["width"] <= 90
    page.wait_for_function("play.tape.tick > 0")
    choose("pause")
    frozen = page.evaluate("play.tape.tick")
    for w, h in [(375, 667), (844, 390), (1280, 720)]:
        resize(w, h)
        page.wait_for_function("""() => {
          const world = document.getElementById('world');
          return Math.abs(world.width/world.height - innerWidth/innerHeight) < .01;
        }""")
        assert page.evaluate("play.tape.tick") == frozen
    choose("resume")
    page.wait_for_function("n => play.tape.tick > n", arg=frozen)
    assert not errors, errors
    print("Poster, mode widths, tips, saved skins, HUD, rotation and resume passed.")
    page.close()


if __name__ == "__main__":
    game = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / "index.html"
    with sync_playwright() as playwright:
        chrome = playwright.chromium.launch(channel="chrome")
        try:
            check(chrome, game)
        finally:
            chrome.close()
