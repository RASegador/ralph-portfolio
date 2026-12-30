import time
from conftest import st, open_robot

def wait_for(page, cond, timeout=5.0, step=0.1):
    end = time.time() + timeout
    while time.time() < end:
        s = st(page)
        if cond(s): return s
        page.wait_for_timeout(int(step * 1000))
    return st(page)

def test_random_no_repeat(page):
    page.evaluate("window.__shao.playAllSongs(true)")
    seen, last = [], None
    for _ in range(12):
        page.evaluate("window.__shao.request('dance')")
        s = wait_for(page, lambda s: s["track"] is not None, 3)
        assert s["track"] != last, f"{s['track']} twice in a row"
        seen.append(s["track"]); last = s["track"]
        page.evaluate("window.__shao.request('dance')")
        wait_for(page, lambda s: s["action"] is None, 3)
    assert len(set(seen)) >= 6, seen

CHORUS = """(async () => { const m = await import('/songs.js'); const s = m.SONGS.find(x => x.id === '%s'); return m.chorusOf(s); })()"""

def test_song_dance_follows_player(page):
    c = page.evaluate(CHORUS % "beat-it")
    page.evaluate("window.__shao.request('dance', { track: 'beat-it' })")
    s = wait_for(page, lambda s: s["songState"] == "playing", 4)
    assert s["track"] == "beat-it" and s["songState"] == "playing"
    # only the chorus plays: the video starts where the first chorus starts
    load = page.evaluate("window.__yt.calls.filter(c => c[0] === 'loadVideoById').pop()[1]")
    assert abs(load["startSeconds"] - c["startSec"]) < 0.01, (load, c)
    # the song clock says 5 s into the chorus: the robot dances that beat's move
    want = page.evaluate("""(async () => { const { SONGS, beatFromTime } = await import('/songs.js'); const { SongDance } = await import('/robot-songs.js');
      const s = SONGS.find(x => x.id === 'beat-it'); window.__yt.time = %f; return new SongDance(s).moveAt(beatFromTime(window.__yt.time, s, 0)); })()""" % (c["startSec"] + 5))
    page.wait_for_timeout(600)
    assert st(page)["routine"] == want
    # buffering: the dance holds its place in the song (the player's clock stops, so does the beat)
    page.evaluate("window.__yt.state = 3"); page.wait_for_timeout(800)
    a = st(page)["beat"]; page.wait_for_timeout(1500); b = st(page)["beat"]
    assert a == b, (a, b)
    # playing again from a later point: the beat follows
    page.evaluate("window.__yt.state = 1; window.__yt.time += 2"); page.wait_for_timeout(600)
    assert st(page)["beat"] > b

def test_song_run_ends_with_the_chorus(page):
    c = page.evaluate(CHORUS % "uptown-funk")
    page.evaluate("window.__shao.request('dance', { track: 'uptown-funk' })")
    wait_for(page, lambda s: s["songState"] == "playing", 4)
    page.evaluate(f"window.__yt.time = {c['endSec'] - 1}"); page.wait_for_timeout(500)
    assert st(page)["action"] == "dance"
    page.evaluate(f"window.__yt.time = {c['endSec'] + 0.3}")
    s = wait_for(page, lambda s: s["action"] is None and s["songState"] != "playing", 3)
    assert s["action"] is None and s["songState"] != "playing", s
    assert not s["bad"]

def test_synth_run_ends_on_its_own(page):
    page.evaluate("window.__shao.request('dance', { track: 'synth:Funky Bot' })")
    routines, end, s = set(), time.time() + 45, st(page)
    assert s["action"] == "dance" and s["music"] is True and s["track"] == "synth:Funky Bot", s
    while time.time() < end:
        s = st(page)
        if s["action"] is None: break
        routines.add(s["routine"]); page.wait_for_timeout(400)
    assert s["action"] is None, "a synth run should end by itself"
    assert wait_for(page, lambda s: not s["music"], 2)["music"] is False
    assert len(routines - {None}) >= 2, routines

def test_stop_and_resume(page):
    page.evaluate("window.__shao.request('dance', { track: 'synth:Disco Circuit' })")
    assert wait_for(page, lambda s: s["music"], 2)["music"]
    page.evaluate("window.__shao.request('dance')")
    assert wait_for(page, lambda s: not s["music"], 1.5)["music"] is False
    assert wait_for(page, lambda s: s["action"] is None, 3)["action"] is None
    page.evaluate("window.__shao.request('dance')")
    assert wait_for(page, lambda s: s["music"], 2)["music"] is True

def test_youtube_blocked_falls_back(browser, server):
    pg = open_robot(browser, server, youtube_blocked=True)
    pg.evaluate("window.__shao.request('dance', { track: 'uptown-funk' })")
    s = wait_for(pg, lambda s: s["track"] and s["track"].startswith("synth:"), 7)
    assert s["track"].startswith("synth:") and s["action"] == "dance" and s["music"], s
    assert pg.errors == []
    pg.context.close()

def test_no_sound_at_all(browser, server):
    pg = open_robot(browser, server, youtube_blocked=True)
    pg.evaluate("window.RASMusic.start = () => null")
    pg.evaluate("window.__shao.request('dance')")
    s = wait_for(pg, lambda s: s["routine"] is not None, 4)
    assert s["action"] == "dance" and s["routine"] is not None and pg.errors == []
    pg.context.close()
