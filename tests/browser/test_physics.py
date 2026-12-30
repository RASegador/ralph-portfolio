import time
from conftest import st

def run_for(page, seconds, step=0.1, every=None):
    worst, end = 9.0, time.time() + seconds
    while time.time() < end:
        worst = min(worst, page.evaluate("window.__shao.clearance()"))
        if every: every()
        page.wait_for_timeout(int(step * 1000))
    return worst

def test_hands_on_knees(page):
    page.evaluate("window.__shao.request('twerk')"); page.wait_for_timeout(2000)
    page.wait_for_function("window.__shao.state().handKnee[0] < 0.09 && window.__shao.state().handKnee[1] < 0.09", timeout=4000)
    assert st(page)["bad"] is False

def test_no_overlap_during_actions(page):
    for name, secs in (("twerk", 6), ("flex", 11), ("levitate", 6)):
        page.evaluate(f"window.__shao.request('{name}')")
        assert run_for(page, secs) > -0.015, name
        page.evaluate(f"window.__shao.request('{name}')"); page.wait_for_timeout(2000)
    page.evaluate("window.__shao.request('dance', { track: 'synth:Chip Bounce' })")
    assert run_for(page, 12) > -0.015, "synth dance"
    page.evaluate("window.__shao.request('dance')"); page.wait_for_timeout(1500)
    page.evaluate("window.__shao.playAllSongs(true)")
    ids = page.evaluate("import('/songs.js').then(m => m.SONGS.filter(s => s.videoId).map(s => s.id))")
    for sid in ids:
        page.evaluate(f"window.__shao.request('dance', {{ track: '{sid}' }})")
        page.wait_for_function("window.__shao.state().songState === 'playing'", timeout=5000)
        worst = 9.0
        for i in range(120):                      # 30 s of song time, every 0.25 s
            page.evaluate(f"window.__yt.time = {i * 0.25}")
            page.wait_for_timeout(50)
            worst = min(worst, page.evaluate("window.__shao.clearance()"))
        assert worst > -0.015, (sid, worst)
        page.evaluate("window.__shao.request('dance')"); page.wait_for_timeout(1200)

def test_no_snapping(page):
    page.evaluate("window.__shao.resetFrameDelta()")
    bad = False
    for name, secs in (("dance", 3), ("flex", 3), ("twerk", 3), ("levitate", 4)):
        page.evaluate(f"window.__shao.request('{name}')")
        for _ in range(int(secs * 5)):
            page.wait_for_timeout(200); bad = bad or st(page)["bad"]
    page.evaluate("window.__shao.request('levitate')")
    for _ in range(20):
        page.wait_for_timeout(200); bad = bad or st(page)["bad"]
    assert not bad
    assert page.evaluate("window.__shao.maxFrameDelta()") < 0.35

def drag_left_hand(page):
    s0 = page.evaluate("window.__shao.screen('armL')")
    page.mouse.move(s0["x"], s0["y"]); page.mouse.down()
    for i in range(1, 11):
        page.mouse.move(s0["x"], s0["y"] - 12 * i); page.wait_for_timeout(100)
    s1 = page.evaluate("window.__shao.screen('armL')")
    bad = st(page)["bad"]
    page.mouse.up()
    return abs(s1["y"] - s0["y"]), bad

def test_drag_during_actions(page):
    page.evaluate("window.__shao.request('twerk')"); page.wait_for_timeout(2500)
    moved, bad = drag_left_hand(page)
    assert moved >= 60 and not bad, moved
    page.wait_for_timeout(2000)
    page.wait_for_function("window.__shao.state().handKnee[0] < 0.09", timeout=3000)
    page.evaluate("window.__shao.request('twerk')"); page.wait_for_timeout(1500)
    page.evaluate("window.__shao.playAllSongs(true); window.__shao.request('dance', { track: 'beat-it' })")
    page.wait_for_timeout(1500)
    moved, bad = drag_left_hand(page)
    assert moved >= 60 and not bad, moved
