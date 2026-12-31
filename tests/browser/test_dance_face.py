from conftest import st

SONG = "import('/songs.js').then(m => { const s = m.SONGS.find(x => x.id === 'uptown-funk'); return { start: s.start || 0, bpm: s.bpm }; })"

def test_dance_changes_faces_and_moves_its_head(page):
    s = page.evaluate(SONG)
    page.evaluate("window.__shao.request('dance', { track: 'uptown-funk' })")
    page.wait_for_function("window.__shao.state().songState === 'playing'", timeout=5000)
    faces, hx, hy, hz = [], [], [], []
    beat = 60 / s["bpm"]
    for k in range(40):                                       # 40 samples, every 1.5 beats: about 60 beats of the song
        page.evaluate(f"window.__yt.time = {s['start'] + 4 + k * 1.5 * beat + 0.37 * beat * (k % 3)}")
        page.wait_for_timeout(220)
        x = st(page); faces.append(x["expr"]); p = x["pose"]
        hx.append(p["hx"]); hy.append(p["hy"]); hz.append(p["hz"])
    dancing = {"excited", "happy", "laughing", "wink", "smug"}
    assert len(set(faces) & dancing) >= 4, faces                         # changes faces as it dances
    assert max(hy) - min(hy) > 0.45, (min(hy), max(hy))                  # looks side to side
    assert max(hx) - min(hx) > 0.2, (min(hx), max(hx))                   # nods
    assert max(hz) - min(hz) > 0.15, (min(hz), max(hz))                  # tilts
    assert not any(st(page)["bad"] for _ in range(1)) and page.errors == []
