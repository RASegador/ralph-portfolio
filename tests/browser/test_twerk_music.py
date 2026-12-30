import time
from conftest import st, open_robot

# the twerk song has no confirmed official video yet: tests give it a stand-in id (the fake player never loads anything)
CONFIRM = "import('/songs.js').then(m => { m.TWERK_SONG.videoId = 'test-video'; m.TWERK_SONG.recorded = true; return { start: m.TWERK_SONG.start, bpm: m.TWERK_SONG.bpm, downbeat: m.TWERK_SONG.downbeat }; })"
LOADS = "window.__yt.calls.filter(c => c[0] === 'loadVideoById').map(c => c[1])"

def wait_for(page, cond, timeout=5.0):
    end = time.time() + timeout
    while time.time() < end:
        s = st(page)
        if cond(s): return s
        page.wait_for_timeout(100)
    return st(page)

def test_song_without_a_video_stays_silent(page):
    page.evaluate("import('/songs.js').then(m => { m.TWERK_SONG.videoId = ''; })")
    page.evaluate("window.__shao.request('twerk')"); page.wait_for_timeout(1500)
    assert page.evaluate(LOADS) == [] and st(page)["action"] == "twerk"

def test_plays_from_opening_line(page):
    song = page.evaluate(CONFIRM)
    page.evaluate("window.__shao.request('twerk')")
    s = wait_for(page, lambda s: s["songState"] == "playing", 4)
    assert s["songState"] == "playing"
    first = page.evaluate(LOADS)[-1]
    assert first["videoId"] == "test-video" and abs(first["startSeconds"] - song["start"]) < 0.01, first
    page.evaluate("window.__shao.request('twerk')")                                   # stop
    assert wait_for(page, lambda s: s["songState"] != "playing", 2)["songState"] != "playing"
    page.wait_for_timeout(1500)
    page.evaluate("window.__shao.request('twerk')")                                   # again: from the opening line again
    wait_for(page, lambda s: s["songState"] == "playing", 4)
    loads = page.evaluate(LOADS)
    assert len(loads) == 2 and abs(loads[-1]["startSeconds"] - song["start"]) < 0.01, loads

def test_hips_on_the_song_beat(page):
    song = page.evaluate(CONFIRM)
    page.evaluate("window.__shao.request('twerk')")
    wait_for(page, lambda s: s["songState"] == "playing", 4)
    for k in range(4):                                     # the song clock steps through 4 beats: the hips follow it
        t = song["start"] + 3 + k * 60 / song["bpm"] + 0.1
        page.evaluate(f"window.__yt.time = {t}"); page.wait_for_timeout(400)
        want = (t - song["downbeat"]) * song["bpm"] / 60
        assert abs(st(page)["twerkBeat"] - want) < 0.05, (st(page)["twerkBeat"], want)

def test_stops_on_switch(page):
    page.evaluate(CONFIRM)
    page.evaluate("window.__shao.request('twerk')")
    wait_for(page, lambda s: s["songState"] == "playing", 4)
    page.evaluate("window.__shao.request('flex')")
    s = wait_for(page, lambda s: s["songState"] != "playing", 1.5)
    assert s["songState"] != "playing" and s["action"] == "flex", s
    page.wait_for_timeout(800)
    assert page.evaluate("getComputedStyle(document.querySelector('.song-card')).visibility") == "hidden"

def test_embed_blocked(browser, server):
    pg = open_robot(browser, server, youtube_blocked=True)
    pg.evaluate(CONFIRM)
    pg.evaluate("window.__shao.request('twerk')"); pg.wait_for_timeout(5500)
    s = st(pg)
    assert s["action"] == "twerk" and s["songState"] != "playing" and pg.errors == [], (s["songState"], pg.errors)
    pg.context.close()
