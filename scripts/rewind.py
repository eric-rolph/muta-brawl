"""Reproduce a loss and two attempts to change it with scripted Chrome inputs."""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright


def check(browser, game):
    # Always use a temporary browser profile, including when testing local files.
    page = browser.new_page(offline=True, viewport={"width": 1280, "height": 720})
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda req: errors.append(req.url) if req.url.startswith("http") else None)
    page.add_init_script("""
        (() => {
            let seed = 1234, now = 0, pending = [];
            Math.random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
            window.requestAnimationFrame = fn => pending.push(fn);
            window.stepFrames = count => {
                for (let i = 0; i < count; i++) {
                    now += 1000 / 60;
                    const callbacks = pending;
                    pending = [];
                    for (const fn of callbacks) fn(now);
                }
            };
        })();
    """)
    page.goto(game.resolve().as_uri())
    page.wait_for_selector('[data-act="fight"]')

    def advance(frames):
        page.evaluate("count => stepFrames(count)", frames)

    def click(action):
        # The browser's native animation clock has been replaced above.
        page.locator(f'[data-act="{action}"]:visible').first.click(force=True)

    def finish(*buttons):
        for button in buttons:
            page.keyboard.down(button)
        page.evaluate("() => { for (let i = 0; play && i < 4500; i++) stepFrames(1); }")
        for button in buttons:
            page.keyboard.up(button)
        assert not page.evaluate("!!play"), "Bout did not finish"
        return page.locator("dialog").inner_text()

    advance(2)
    click("fight")
    advance(80)
    loss = finish("k")
    print(loss.splitlines()[2])
    assert page.is_visible('[data-act="rewind-run"]'), loss
    saved = "JSON.stringify([data, wallet.money, wallet.roster, localStorage])"
    original = page.evaluate(saved)
    position = """[play.tape.tick, play.duel.remaining, ...play.duel.fighters.map(
        f => [f.hp, f.meter, f.x, f.state, f.move, f.age])]"""

    click("rewind-run")
    before = page.evaluate(position)
    assert before[0] == page.evaluate("data.replay.frames - 300")
    advance(120)
    assert before == page.evaluate(position), "Practice ran before the first input"
    same = finish("k")
    assert loss.splitlines()[2] == same.splitlines()[2], same
    assert page.evaluate(saved) == original

    page.keyboard.press("Enter")  # Retry the moment, without risking the last life.
    assert before == page.evaluate(position)
    alternate = finish("u", "j")
    print(alternate.splitlines()[2])
    assert "PRACTICE WIN" in alternate.upper(), alternate
    assert page.evaluate(saved) == original, "Practice changed the save"
    assert not errors, errors
    print("Rewind restored the original fight. Both attempts left the career unchanged.")


if __name__ == "__main__":
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / "index.html"
    with sync_playwright() as playwright:
        chrome = playwright.chromium.launch(channel="chrome")
        try:
            check(chrome, target)
        finally:
            chrome.close()
