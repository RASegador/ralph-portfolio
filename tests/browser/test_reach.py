import math
from conftest import st

def dist(a, b): return math.dist(a, b)

def test_hands_reach_their_targets(page):
    # both fists up beside the head, elbows out: a double biceps
    page.evaluate("window.__shao.hold({hL:1,hLx:0.56,hLy:1.45,hLz:0.05,hLp:1,hR:1,hRx:-0.56,hRy:1.45,hRz:0.05,hRp:1,gL:1,gR:1})")
    page.wait_for_timeout(2500)
    j = page.evaluate("window.__shao.joints()")
    assert dist(j["haL"], [0.56, 1.45, 0.05]) < 0.06, j["haL"]
    assert dist(j["haR"], [-0.56, 1.45, 0.05]) < 0.06, j["haR"]
    # elbows out to the side, at about shoulder height
    assert j["elL"][0] > j["shL"][0] + 0.15 and j["elR"][0] < j["shR"][0] - 0.15, (j["elL"], j["elR"])
    assert st(page)["bad"] is False

def test_reach_never_goes_through_the_body(page):
    # a target inside the chest: the hand stops at the surface instead
    page.evaluate("window.__shao.hold({hL:1,hLx:0.0,hLy:1.0,hLz:0.0,hLp:0})")
    page.wait_for_timeout(2500)
    assert page.evaluate("window.__shao.clearance()") > -0.015
