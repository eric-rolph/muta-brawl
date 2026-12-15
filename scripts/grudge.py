"""Play six Chrome bouts offline, counter a stolen arm, and verify both recordings."""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright


def check(browser, target, retry=False):
    page = browser.new_page(offline=True, viewport={"width": 1280, "height": 720})
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda req: errors.append(req.url) if req.url.startswith("http") else None)
    # Drive the real animation loop at 60 Hz. Silence audio so the machine's
    # sample rate and noise buffers don't consume random draws between bouts.
    page.add_init_script("""
        (() => {
            let seed = 3847, now = 0, pending = [];
            Math.random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
            window.AudioContext = window.webkitAudioContext = undefined;
            window.requestAnimationFrame = fn => pending.push(fn);
            window.until = done => {
                for (let i = 0; i < 4600; i++) {
                    now += 1000 / 60;
                    const callbacks = pending;
                    pending = [];
                    for (const fn of callbacks) fn(now);
                    if (done()) return;
                }
                throw Error("Frame limit reached waiting for " + done);
            };
            window.command = () => {
                const d = play.duel, [me, rival] = d.fighters, h = d.hazard;
                if (play.intro > 0 || d.winner !== null) return '';
                if (h) {
                    if (!Duel.danger(h, me.x)) return '';
                    return (h.safeCenter ? me.x < h.x : h.direction ? h.direction > 0 : h.x < 600)
                        ? 'd' : 'a';
                }
                if (d.canChase && !d.pendingChase) return me.age > .108 ? 'Space' : '';
                if (me.state === 'chase' || d.pendingChase)
                    return me.progress > .4 ? (d.chaseRead === 'heavy' ? 'j' : 'k') : '';
                if (rival.state === 'windup' && rival.duration - rival.age < .145) return 'l';
                if (d.echo.ready && d.echo.record.length === 3 && rival.state === 'hurt' && rival.hp < 165)
                    return 'u';
                if (rival.intent || rival.parry) return '';
                if (me.meter === 100 && play.tape.tick % 2 === 0) return 'i';
                return me.chain >= 2 || rival.state === 'guard' ? 'k' : 'j';
            };
        })();
    """)

    def click(action):
        # Playwright's stability check expects a wall-clock animation frame.
        page.locator(f'[data-act="{action}"]:visible').first.click(force=True)

    def until(condition):
        page.evaluate(f"() => until(() => {condition})")

    def finish():
        # Read the simulation without changing it. All inputs go through Chrome.
        key = page.evaluate("command()")
        for _ in range(4600):
            if key:
                page.keyboard.down(key)
            following = page.evaluate("""key => {
                until(() => !play || play.duel.winner !== null || command() !== key);
                return play && play.duel.winner === null ? command() : null;
            }""", key)
            if key:
                page.keyboard.up(key)
            if following is None:
                break
            key = following
        result = page.evaluate(position)
        until("!play")
        assert page.is_visible('[data-act="graft-skip"]'), page.locator("dialog").inner_text()
        return result

    def replay(action, expected):
        saved = page.evaluate("JSON.stringify(localStorage)")
        click("record")
        click(action)
        until("play.duel.winner !== null")
        assert page.evaluate(position) == expected, "Replay diverged"
        until("!play")
        click("close")
        assert page.evaluate("JSON.stringify(localStorage)") == saved, "Replay changed the career"

    position = """[play.tape.tick, play.duel.winner, play.bounty, play.duel.grudgeReady,
        ...play.duel.fighters.map(f => [f.hp, f.meter, f.x])]"""
    page.goto(target.resolve().as_uri())
    page.wait_for_selector('[data-act="fight"]')
    until("true")
    for bout in range(1, 7):
        if bout == 2:
            click("grudge")
            click("compare")
            assert "Haymaker" in page.locator(".grudge-note").inner_text()
            click("rival-1")
        click("fight")
        if bout == 2 and retry:
            # Let the stolen arm land. Branch from a real loss, parry on the
            # indicated frame, and check the goal even if the bout is lost.
            until("!play")
            saved = page.evaluate("JSON.stringify(localStorage)")
            click("retryRead")
            assert page.evaluate("play.waitForInput && play.spec.branch.response.kind === 'grudge'")
            page.keyboard.press("l")
            until("play.duel.grudgeReady")
            assert page.evaluate("play.parries === 1 && play.corrected === 'Stolen move countered'")
            until("!play")
            assert "Practice goal met" in page.locator("dialog").inner_text()
            assert page.evaluate("JSON.stringify(localStorage)") == saved
            assert not errors, errors
            print("Suggested tap countered the graft. Practice goal and original save verified.")
            return
        if bout == 2:
            until("play.duel.fighters[1].attack?.grudge && play.duel.fighters[1].progress > .86")
            assert "Haymaker" in page.locator("#grudge").inner_text()
            page.keyboard.press("l")
            until("play.duel.grudgeReady")
            assert page.evaluate("play.grudge === 'RightArm' && play.parries === 1 && !play.bounty")
            page.keyboard.down("k")
            until("play.duel.canChase")
            page.keyboard.up("k")
            page.keyboard.press("Space")
            until("play.duel.fighters[0].state === 'chase'")
            page.keyboard.press("k")
            until("play.bounty")
            assert page.is_visible("#grudge.met")
            assert page.evaluate("play.duel.fighters[0].attack?.chase && play.duel.fighters[0].move === 'heavy'")
        if bout == 3:
            assert page.evaluate("play.duel.fighters[0].meter") == 100
        result = finish()
        if bout == 3:
            assert not page.evaluate("data.run.reserve"), "The charge lasted more than one bout"
        print(f"Bout {bout} won at frame {result[0]} with {result[4][0]} HP")
        if bout == 1:
            assert page.is_visible('[data-act="graft-RightArm"] .grudge-tag')
            click("graft-RightArm")
        elif bout == 2:
            assert page.is_visible(".grudge-win")
            page.reload()
            page.wait_for_selector(".grudge-win")
            assert page.evaluate("data.run.draft.bounty && data.run.reserve && data.wins === 2")
            click("graft-skip")
            replay("replay", result)
        else:
            page.locator('.draft button, [data-act="graft-skip"]').first.click(force=True)

    assert page.is_visible("dialog.champion")
    page.reload()
    page.wait_for_selector('[data-act="fight"]')
    assert page.evaluate("data.crowns === 1 && data.wins === 6 && !data.run && !!data.titleTape")
    replay("titleFilm-current", result)
    assert not errors, errors
    print("Grudge, opening charge, crown, reloads and both replays passed.")


if __name__ == "__main__":
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / "index.html"
    with sync_playwright() as playwright:
        chrome = playwright.chromium.launch(channel="chrome")
        try:
            check(chrome, target)
            check(chrome, target, retry=True)
        finally:
            chrome.close()
