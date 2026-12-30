import functools
from conftest import FAKE_YT

def open_harness(browser, server, blocked=False):
    ctx = browser.new_context(viewport={"width": 1000, "height": 800})
    ctx.add_init_script(FAKE_YT)
    ctx.route("**/iframe_api*", lambda r: r.abort() if blocked else r.fulfill(status=200, content_type="text/javascript", body="window.__ytInstall && window.__ytInstall();"))
    pg = ctx.new_page(); pg.errors = []; pg.on("pageerror", lambda e: pg.errors.append(str(e)))
    pg.goto(server + "/tests/browser/harness/song-player.html"); pg.wait_for_function("window.ready")
    return pg

def calls(pg, name): return pg.evaluate(f"window.__yt.calls.filter(c=>c[0]==='{name}')")

def test_play_loads_official_video(browser, server):
    pg = open_harness(browser, server)
    assert pg.evaluate("player.play(song)") is True
    loads = calls(pg, "loadVideoById")
    assert loads and loads[-1][1]["videoId"] == "oRdxUFDoQe0" and loads[-1][1]["startSeconds"] == 12.5
    pg.wait_for_timeout(200)
    assert pg.evaluate("player.state") == "playing"
    box = pg.evaluate("(()=>{const r=document.querySelector('.song-card').getBoundingClientRect();return [r.width,r.height,getComputedStyle(document.querySelector('.song-card')).visibility]})()")
    assert box[0] >= 200 and box[1] >= 200 and box[2] == "visible", box
    pg.evaluate("window.__yt.time = 20")
    assert abs(pg.evaluate("player.time()") - 20) < 1e-6
    pg.context.close()

def test_stop_fades_and_hides(browser, server):
    pg = open_harness(browser, server)
    pg.evaluate("player.play(song)"); pg.wait_for_timeout(200)
    pg.evaluate("player.stop(0.3)"); pg.wait_for_timeout(1000)
    vols = [c[1] for c in calls(pg, "setVolume")]
    assert vols and vols[-1] == 0 and any(0 < v < 100 for v in vols), vols
    assert calls(pg, "pauseVideo")
    assert pg.evaluate("player.state") == "paused" and pg.evaluate("player.time()") is None
    assert pg.evaluate("getComputedStyle(document.querySelector('.song-card')).visibility") == "hidden"
    pg.context.close()

def test_buffering_reported(browser, server):
    pg = open_harness(browser, server)
    pg.evaluate("player.play(song)"); pg.wait_for_timeout(200)
    pg.evaluate("window.__yt.state = 3; window.__yt.players[0]")
    pg.wait_for_timeout(300)
    assert pg.evaluate("player.state") == "buffering"
    pg.context.close()

def test_blocked(browser, server):
    pg = open_harness(browser, server, blocked=True)
    assert pg.evaluate("player.play(song)") is False
    assert pg.evaluate("player.state") == "error" and pg.errors == []                     # reported, not silent
    assert "couldn't" in pg.evaluate("document.querySelector('.song-card').textContent").lower()
    pg.context.close()
