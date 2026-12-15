"""Exercise pointer, keyboard, touch and simulated gamepad focus in Chrome."""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright


def check(browser, game):
    page = browser.new_page(offline=True, has_touch=True, viewport={"width": 1280, "height": 720})
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script("""
        const testPad = {
            mapping: 'standard', connected: true, axes: [0, 0],
            buttons: Array.from({length: 17}, () => ({pressed: false})),
        };
        navigator.getGamepads = () => [testPad];
        window.pressPad = async i => {
            for (const state of [true, false]) {
                testPad.buttons[i].pressed = state;
                await new Promise(requestAnimationFrame);
            }
        };
    """)
    page.goto(game.resolve().as_uri())
    page.locator('[data-act="compare"]').click()
    page.mouse.move(20, 20)
    toggle = page.locator('[data-act="graftDetails"]')
    details = page.locator('.graft-detail:visible')

    def press(button):
        page.evaluate("pressPad", button)

    def expect_focus(action):
        actual, outline = page.evaluate("""() => {
            const button = document.activeElement;
            return [button.dataset.act, getComputedStyle(button).outlineStyle];
        }""")
        assert actual == action, (actual, action)
        assert outline == "solid", (action, outline)

    press(13)  # Down after a mouse click can leave :focus-visible false.
    expect_focus("graftDetails")
    press(0)
    assert details.count() == page.locator(".graft-line").count() > 0
    press(13)
    expect_focus("rival-0")
    press(13)
    expect_focus("rival-1")
    page.keyboard.press("Shift+Tab")
    expect_focus("rival-0")
    assert not page.evaluate("Pad.active")
    page.set_viewport_size({"width": 390, "height": 844})
    toggle.tap()
    assert not details.count()
    toggle.tap()
    assert details.count() > 0
    press(13)
    expect_focus("rival-0")
    press(13)
    expect_focus("rival-1")
    press(0)
    assert page.evaluate("route === 1 && !dialog.open")
    print("Focus stayed visible across input changes. The gamepad selected the second rival.")

    # Exercise the same recorded beats on three devices with the actual HUD.
    page.locator('[data-act="fight"]').tap()
    page.wait_for_function("Math.abs(play.duel.fighters[1].x - play.duel.fighters[0].x) < 350")
    page.locator('[data-key="heavy"]').tap()
    page.wait_for_function("document.querySelector('.beats i').textContent === 'Heavy'")
    assert not page.locator('.controls kbd:visible').count()
    page.keyboard.press("ArrowLeft")
    page.wait_for_function("document.querySelector('.beats i').textContent === 'K'")
    press(14)
    page.wait_for_function("document.querySelector('.beats i').textContent === 'Y'")
    page.locator('[data-key="jab"]').tap()
    page.wait_for_function("document.querySelector('.beats i').textContent === 'Heavy'")
    assert not errors, errors
    print("Echo beats changed between touch, keyboard, gamepad and touch again.")


if __name__ == "__main__":
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / "index.html"
    with sync_playwright() as playwright:
        chrome = playwright.chromium.launch(channel="chrome")
        try:
            check(chrome, target)
        finally:
            chrome.close()
