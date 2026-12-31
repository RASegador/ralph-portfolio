import math, time
from conftest import st

def wait_for(page, cond, timeout=5.0, step=0.1):
    end = time.time() + timeout
    while time.time() < end:
        s = st(page)
        if cond(s): return s
        page.wait_for_timeout(int(step * 1000))
    return st(page)

def pressed(page):
    return page.evaluate("[...document.querySelectorAll('.ab-actions [data-act]')].filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.dataset.act)")

def test_buttons(page):
    labels = page.evaluate("[...document.querySelectorAll('.ab-actions button')].map(b=>b.textContent.trim())")
    assert labels == ["Dance", "Twerk", "Flex", "Levitate"]
    assert page.evaluate("document.querySelectorAll('.ab-actions [data-act=walk], .ab-actions [data-act=jump]').length") == 0
    assert page.evaluate("[...document.querySelectorAll('.ab-actions button')].every(b=>b.querySelector('svg'))")

def test_toggle_independent(page):
    for act in ["flex", "twerk"]:
        page.click(f".ab-actions [data-act={act}]")
        s = wait_for(page, lambda s: s["action"] == act, 2)
        assert s["action"] == act and pressed(page) == [act]
        page.click(f".ab-actions [data-act={act}]")
        s = wait_for(page, lambda s: s["action"] is None, 1.5)
        assert s["action"] is None and pressed(page) == []
        page.wait_for_timeout(1500)

def test_flex_face(page):
    page.click(".ab-actions [data-act=flex]")
    page.wait_for_timeout(1000)
    s = wait_for(page, lambda s: s["expr"] == "smugYellow" and s["tint"] > 0.8, 2)
    assert s["expr"] == "smugYellow" and s["tint"] > 0.8, s
    page.evaluate("window.__shao.poke()")
    assert wait_for(page, lambda s: s["expr"] in ("bonked", "bonkedDizzy"), 1)["expr"] in ("bonked", "bonkedDizzy")   # bonked
    s = wait_for(page, lambda s: s["expr"] == "smugYellow", 4)
    assert s["expr"] == "smugYellow" and s["action"] == "flex"
    page.click(".ab-actions [data-act=flex]")
    s = wait_for(page, lambda s: s["expr"] == "neutral" and s["tint"] < 0.05, 4)
    assert s["expr"] == "neutral" and s["tint"] < 0.05, s

def test_twerk_faces_away(page):
    page.click(".ab-actions [data-act=twerk]")
    page.wait_for_timeout(1500)
    s = wait_for(page, lambda s: abs(s["facing"] - math.pi) < 0.2, 1.5)
    assert abs(s["facing"] - math.pi) < 0.2, s["facing"]
    page.click(".ab-actions [data-act=twerk]")
    page.wait_for_timeout(2000)
    s = wait_for(page, lambda s: s["facing"] < 0.2 or s["facing"] > 2 * math.pi - 0.2, 1.5)
    assert s["facing"] < 0.2 or s["facing"] > 2 * math.pi - 0.2, s["facing"]
