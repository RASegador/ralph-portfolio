from conftest import st

def test_hook_ready(page):
    s = st(page)
    assert s["action"] is None
    assert s["bad"] is False
    assert s["expr"] == "neutral"
    assert page.errors == []
