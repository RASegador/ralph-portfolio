import math, time
from conftest import st

def watch(page, secs, every=0.25):
    out, end = [], time.time() + secs
    while time.time() < end:
        out.append(st(page)); page.wait_for_timeout(int(every * 1000))
    return out

def front(a):            # how far from facing the front, either way round
    a = a % (2 * math.pi)
    return min(a, 2 * math.pi - a)

def test_dance_turns_on_a_platform(page):
    page.evaluate("window.__shao.request('dance', { track: 'uptown-funk' })")
    seen = watch(page, 4)
    turns = [s["turntable"] for s in seen]
    assert seen[-1]["platform"] > 0.9                                   # the platform is there
    assert turns[-1] - turns[0] > 0.4, turns                             # and turning steadily (the ~2 fps test browser sees about half speed)
    assert all(b >= a - 1e-6 for a, b in zip(turns, turns[1:])), turns   # one way round
    page.evaluate("window.__shao.request('dance')")
    seen = watch(page, 5)
    assert front(seen[-1]["turntable"]) < 0.02 and seen[-1]["platform"] < 0.02, seen[-1]   # back to the front, platform gone
    assert not any(s["bad"] for s in seen)

def test_twerk_turns_too_and_still_faces_away_on_it(page):
    page.evaluate("window.__shao.request('twerk')")
    seen = watch(page, 4)
    assert seen[-1]["turntable"] - seen[0]["turntable"] > 0.4 and seen[-1]["platform"] > 0.9
    assert abs(seen[-1]["facing"] - math.pi) < 0.2                       # its back to the platform's front, as before
    assert page.evaluate("window.__shao.clearance()") > -0.015

def test_flex_and_levitate_stay_still(page):
    for name in ("flex", "levitate"):
        page.evaluate(f"window.__shao.request('{name}')")
        seen = watch(page, 2.5)
        assert all(front(s["turntable"]) < 0.02 and s["platform"] < 0.02 for s in seen), name
        page.evaluate(f"window.__shao.request('{name}')"); page.wait_for_timeout(2500)
