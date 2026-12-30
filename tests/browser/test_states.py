import time
from conftest import st, open_robot

CONFIRM = "import('/songs.js').then(m => { m.TWERK_SONG.videoId = 'test-video'; m.TWERK_SONG.recorded = true; })"
LIT = "[...document.querySelectorAll('.ab-actions [data-act]')].filter(b => b.getAttribute('aria-pressed') === 'true').map(b => b.dataset.act)"

def wait_for(page, cond, timeout=5.0):
    end = time.time() + timeout
    while time.time() < end:
        s = st(page)
        if cond(s): return s
        page.wait_for_timeout(100)
    return st(page)

def sources(page):
    return page.evaluate("[!!(window.RASMusic && window.RASMusic.playing), window.__shao.state().songState === 'playing']")

def test_rapid_switch(page):
    page.evaluate(CONFIRM)
    page.evaluate("window.__shao.request('twerk')"); page.wait_for_timeout(200)
    page.evaluate("window.__shao.request('flex')"); page.wait_for_timeout(200)
    page.evaluate("window.__shao.request('dance', { track: 'synth:Disco Circuit' })"); page.wait_for_timeout(2000)
    s = st(page)
    assert s["action"] == "dance" and page.evaluate(LIT) == ["dance"] and not s["bad"], (s["action"], page.evaluate(LIT))
    assert sources(page) == [True, False], sources(page)          # exactly one source: the synth track, the twerk song stopped

def test_levitate_lands_first(page):
    page.evaluate("window.__shao.request('levitate')"); page.wait_for_timeout(2500)
    assert st(page)["lift"] > 0.25
    page.evaluate("window.__shao.request('twerk')")
    assert page.evaluate(LIT) == ["twerk"]                       # lit while it waits to land
    seen_low = False
    end = time.time() + 8
    while time.time() < end:
        s = st(page)
        if s["lift"] < 0.01: seen_low = True
        if s["action"] == "twerk": break
        page.wait_for_timeout(100)
    assert s["action"] == "twerk" and seen_low, s
    page.evaluate("window.__shao.request('twerk')")
    assert wait_for(page, lambda s: s["action"] is None, 3)["lift"] < 0.01

def test_voice_and_chat_interrupt(page):
    page.evaluate(CONFIRM)
    for name in ("dance", "twerk", "flex"):
        page.evaluate(f"window.__shao.request('{name}', {{ track: 'synth:Funky Bot' }})"); page.wait_for_timeout(1200)
        page.evaluate("dispatchEvent(new CustomEvent('rasbot:speaking', { detail: { on: true } }))")
        s = wait_for(page, lambda s: s["action"] is None or (s["action"] is not None and False), 1.0)
        assert page.evaluate(LIT) == [] and sources(page) == [False, False], (name, page.evaluate(LIT), sources(page))
        page.evaluate("dispatchEvent(new CustomEvent('rasbot:speaking', { detail: { on: false } }))"); page.wait_for_timeout(1500)
    # the chat panel opening does the same
    page.evaluate("window.__shao.request('twerk')"); page.wait_for_timeout(1200)
    page.evaluate("const p = document.querySelector('.rb-panel'); if (p) p.hidden = false")
    page.wait_for_timeout(1000)
    assert page.evaluate(LIT) == [] and sources(page) == [False, False]

def test_tab_hidden(page):
    page.evaluate(CONFIRM)
    hide = "Object.defineProperty(document, 'hidden', { configurable: true, get: () => %s }); document.dispatchEvent(new Event('visibilitychange'))"
    for req in ("window.__shao.playAllSongs(true); window.__shao.request('dance', { track: 'beat-it' })", "window.__shao.request('twerk')"):
        page.evaluate(req)
        wait_for(page, lambda s: s["songState"] == "playing", 4)
        page.evaluate(hide % "true"); page.wait_for_timeout(500)
        assert st(page)["songState"] != "playing"
        page.evaluate(hide % "false"); page.wait_for_timeout(1500)
        page.evaluate("const s = window.__shao.state(); if (s.action) window.__shao.request(s.action)"); page.wait_for_timeout(1500)
    assert page.errors == []

def test_idle_never_overrides(page):
    page.evaluate("window.__shao.request('flex')")
    end = time.time() + 12
    while time.time() < end:
        s = st(page)
        assert s["gesture"] is None and s["action"] == "flex", s
        page.wait_for_timeout(500)

def test_mobile(browser, server):
    pg = open_robot(browser, server, w=390, h=844, touch=True)
    pg.evaluate(CONFIRM)
    assert pg.evaluate("!document.querySelector('.ab-actions').hidden && document.querySelector('.ab-actions').getBoundingClientRect().width > 0")
    for name in ("dance", "twerk", "flex", "levitate"):
        btn = pg.locator(f".ab-actions [data-act='{name}']")
        btn.scroll_into_view_if_needed(); btn.tap(force=True)   # (the lit button keeps animating: a finger taps it anyway)
        assert wait_for(pg, lambda s: s["action"] == name, 3)["action"] == name, name
        if name == "twerk":
            r = pg.evaluate("(() => { const r = document.querySelector('.song-card').getBoundingClientRect(); return [r.left, r.right, innerWidth] })()")
            assert r[0] >= 0 and r[1] <= r[2], r
        pg.wait_for_timeout(1500)
        btn.tap(force=True)
        wait_for(pg, lambda s: s["action"] is None, 5 if name == "levitate" else 3)
        pg.wait_for_timeout(500)
    assert pg.errors == []
    pg.context.close()
