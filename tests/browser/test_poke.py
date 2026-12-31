import time
from conftest import st

def watch(page, secs, every=0.1):
    seen, end = [], time.time() + secs
    while time.time() < end:
        seen.append(st(page)); page.wait_for_timeout(int(every * 1000))
    return seen

def click_head(page):
    p = page.evaluate("window.__shao.screen('head')")
    page.mouse.click(p["x"], p["y"])

def test_head_bonk(page):
    page.wait_for_timeout(800)
    click_head(page)
    seen = watch(page, 3.6)
    exprs = [s["expr"] for s in seen]
    assert "bonked" in exprs and "bonkedDizzy" in exprs, exprs
    assert exprs.index("bonked") < exprs.index("bonkedDizzy")              # shocked first, then dizzy
    assert max(s["tint"] for s in seen if s["expr"] in ("bonked", "bonkedDizzy")) > 0.5   # red-faced (Ralph)
    assert max(s["gears"] for s in seen[:8]) >= 3                          # a few gears pop out
    assert max(s["bonk"] for s in seen[:8]) > 0.1                          # the head recoils
    assert seen[-1]["expr"] == "neutral" and seen[-1]["gears"] == 0 and seen[-1]["bonk"] < 0.01, seen[-1]
    assert page.evaluate("window.__shao.gearsVisible()") == 0
    assert not any(s["bad"] for s in seen) and page.errors == []

def test_gears_fly_outward(page):
    page.evaluate("window.__shao.poke()"); page.wait_for_timeout(150)
    a = page.evaluate("window.__shao.gearSpread()"); page.wait_for_timeout(400)
    b = page.evaluate("window.__shao.gearSpread()")
    assert b > a + 0.05, (a, b)                                            # moving away from the head
    assert page.evaluate("window.__shao.gearSpin()") > 1                   # and spinning (rad/s)

def test_bonk_mid_flex(page):
    page.click(".ab-actions [data-act=flex]"); page.wait_for_timeout(1500)
    page.evaluate("window.__shao.poke()")
    seen = watch(page, 4.5)
    assert "bonkedDizzy" in [s["expr"] for s in seen]
    assert all(s["action"] == "flex" for s in seen)                        # Flex keeps going
    assert seen[-1]["expr"] == "smugYellow" and seen[-1]["gears"] == 0
    assert page.evaluate("window.__shao.clearance()") > -0.015

def test_rapid_pokes(page):
    for _ in range(6):
        page.evaluate("window.__shao.poke()"); page.wait_for_timeout(120)
    assert st(page)["gears"] <= 12                                         # a capped pool, never a pile-up
    seen = watch(page, 3.6)                       # (not longer: after ~5 s alone the robot starts an idle fidget with its own faces)
    assert seen[-1]["gears"] == 0 and seen[-1]["expr"] == "neutral" and page.errors == []
