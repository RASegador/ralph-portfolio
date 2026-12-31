import time
from conftest import st, open_robot

LOADS = "window.__yt.calls.filter(c => c[0] === 'loadVideoById').map(c => c[1])"
SONG = """import('/songs.js').then(m => { const s = [...m.SONGS, m.TWERK_SONG].find(x => x.id === '%s'); return { start: s.start, bpm: s.bpm, videoId: s.videoId, downbeat: s.downbeat, endBeat: s.endBeat }; })"""

def wait_for(page, cond, timeout=5.0):
    end = time.time() + timeout
    while time.time() < end:
        s = st(page)
        if cond(s): return s
        page.wait_for_timeout(100)
    return st(page)

def test_player_ready_before_any_press(page):
    # the robot section is on screen: YouTube's player is already set up, so a press starts the song inside the click
    page.wait_for_function("window.__yt.calls.some(c => c[0] === 'new')", timeout=6000)
    page.wait_for_timeout(1500)                    # (YouTube reports the player ready a moment after creating it)
    assert not page.evaluate("window.__yt.calls.some(c => c[0] === 'loadVideoById')")
    assert page.evaluate("document.querySelector('.ab-actions [data-act=twerk]').click(), window.__yt.calls.some(c => c[0] === 'loadVideoById')")

def test_twerk_plays_baby_got_back(page):
    bgb = page.evaluate(SONG % "baby-got-back")
    page.evaluate("window.__shao.request('twerk')")
    s = wait_for(page, lambda s: s["songState"] == "playing", 4)
    assert s["songState"] == "playing" and s["music"] is True
    load = page.evaluate(LOADS)[-1]
    assert load["videoId"] == "X53ZSxkQ3Ho" and abs(load["startSeconds"] - bgb["start"]) < 0.01, load
    page.evaluate("window.__shao.request('flex')")
    assert wait_for(page, lambda s: s["songState"] != "playing", 1.5)["songState"] != "playing"

def test_dance_plays_only_real_songs(page):
    seen = []
    for _ in range(5):
        page.evaluate("window.__shao.request('dance')")
        s = wait_for(page, lambda s: s["songState"] == "playing", 4)
        assert s["songState"] == "playing" and s["track"] and not s["track"].startswith("synth"), s["track"]
        assert page.evaluate("!(window.RASMusic && window.RASMusic.playing)")          # no generated beats
        seen.append(s["track"])
        page.evaluate("window.__shao.request('dance')"); wait_for(page, lambda s: s["action"] is None, 3)
    vids = [l["videoId"] for l in page.evaluate(LOADS)]
    assert len(vids) == 5 and all(vids), vids
    assert all(seen[i] != seen[i + 1] for i in range(4)), seen

def test_dance_plays_the_whole_song(page):
    song = page.evaluate(SONG % "uptown-funk")
    page.evaluate("window.__shao.request('dance', { track: 'uptown-funk' })")
    wait_for(page, lambda s: s["songState"] == "playing", 4)
    load = page.evaluate(LOADS)[-1]
    assert abs(load["startSeconds"] - song["start"]) < 0.01, load                # from the top, not the chorus
    end = song["downbeat"] + song["endBeat"] * 60 / song["bpm"]
    page.evaluate(f"window.__yt.time = {end * 0.6}"); page.wait_for_timeout(600)
    assert st(page)["action"] == "dance"                                          # well past the first chorus: still dancing
    page.evaluate(f"window.__yt.time = {end * 1.15}"); page.wait_for_timeout(600)
    assert st(page)["action"] == "dance" and not st(page)["bad"]                 # the video runs longer than estimated: keep dancing
    page.evaluate("window.__yt.state = 0")                                         # the video ends
    assert wait_for(page, lambda s: s["action"] is None, 3)["action"] is None     # the song's over: so is the dance

def test_twerk_song_starts_again_if_it_ends(page):
    page.evaluate("window.__shao.request('twerk')")
    wait_for(page, lambda s: s["songState"] == "playing", 4)
    page.evaluate("window.__yt.state = 0"); page.wait_for_timeout(1500)
    page.evaluate("window.__yt.state = 1")
    loads = page.evaluate(LOADS)
    assert len(loads) == 2 and loads[-1]["videoId"] == "X53ZSxkQ3Ho", loads
    assert st(page)["action"] == "twerk"

def test_embed_error_is_shown(page):
    page.wait_for_function("window.__yt.calls.some(c => c[0] === 'new')", timeout=6000); page.wait_for_timeout(1000)
    page.evaluate("window.__yt.failNext = true; window.__shao.request('dance', { track: 'beat-it' })")
    page.wait_for_function("/couldn't/i.test(document.querySelector('.song-card').textContent)", timeout=4000)
    note = page.evaluate("(() => { const c = document.querySelector('.song-card'); return [getComputedStyle(c).visibility, c.textContent] })()")
    assert note[0] == "visible" and "couldn't" in note[1].lower(), note       # says so instead of failing silently
    a = st(page); page.wait_for_timeout(1500); b = st(page)
    assert b["action"] == "dance" and b["beat"] > a["beat"] and b["music"] is False   # keeps dancing on the song's tempo
    assert page.errors == []

def test_autoplay_blocked_asks_for_a_tap(page):
    page.evaluate("window.__yt.autoplayBlocked = true; window.__shao.request('twerk')")
    page.wait_for_timeout(7500)
    note = page.evaluate("(() => { const c = document.querySelector('.song-card'); return [getComputedStyle(c).visibility, c.textContent] })()")
    assert note[0] == "visible" and "tap" in note[1].lower(), note
    assert st(page)["action"] == "twerk"

def test_youtube_unreachable(browser, server):
    pg = open_robot(browser, server, youtube_blocked=True)
    pg.evaluate("window.__shao.request('dance')"); pg.wait_for_timeout(6000)
    s = st(pg)
    assert s["action"] == "dance" and s["music"] is False and not (s["track"] or "").startswith("synth"), s
    note = pg.evaluate("document.querySelector('.song-card') && document.querySelector('.song-card').textContent")
    assert note and "couldn't" in note.lower(), note
    assert pg.errors == []
    pg.context.close()

def test_video_sits_inside_the_card(page):
    page.evaluate("window.__shao.request('twerk')")
    wait_for(page, lambda s: s["songState"] == "playing", 4)
    page.wait_for_timeout(1200)                                  # (the card's fade-in grows it from 96% to full size)
    r = page.evaluate("""(() => { const c = document.querySelector('.song-card').getBoundingClientRect(), f = document.querySelector('.song-card .song-frame').getBoundingClientRect();
      return { c: [c.left, c.top, c.right, c.bottom], f: [f.left, f.top, f.right, f.bottom, f.width, f.height] }; })()""")
    c, f = r["c"], r["f"]
    assert f[0] >= c[0] + 1 and f[2] <= c[2] - 1 and f[1] >= c[1] and f[3] <= c[3], r     # inside, with a margin
    assert f[4] >= 200 and f[5] >= 200, r                                                  # YouTube's minimum size
