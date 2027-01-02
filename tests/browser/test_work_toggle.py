from conftest import open_robot

def snap(page):
    return page.evaluate("""(() => ({ top: document.getElementById('work').getBoundingClientRect().top,
      movers: [...document.querySelectorAll('.sw-mv')].filter(m => m.style.display === 'block').length }))()""")

def test_switching_views_keeps_your_place(page):
    page.mouse.move(700, 400)
    tgt = page.evaluate("document.getElementById('work').getBoundingClientRect().top + scrollY")
    while page.evaluate("scrollY") < tgt - 300:                      # scroll down to Selected work, like a person
        page.mouse.wheel(0, 300); page.wait_for_timeout(120)
    # ...until the view switch is on screen, near the top (as in Ralph's screenshot)
    for _ in range(20):
        if page.evaluate("document.querySelector('.cx-view').getBoundingClientRect().top") < 260: break
        page.mouse.wheel(0, 60); page.wait_for_timeout(150)
    page.wait_for_timeout(2500)
    assert 0 < page.evaluate("document.querySelector('.cx-view').getBoundingClientRect().top") < 700
    before = snap(page)
    assert before["movers"] == 0
    for view in ("grid", "carousel", "grid"):
        page.evaluate(f"document.querySelector('.cx-view[data-view={view}]').click()"); page.wait_for_timeout(2500)   # (a real click, no auto-scrolling)
        now = snap(page)
        assert abs(now["top"] - before["top"]) < 4, (view, before, now)   # the page doesn't jump
        assert now["movers"] == 0, (view, now)                           # and no swipe is left half-done
    assert page.errors == []

def test_a_swipe_leaves_the_page_layout_alone(browser, server):
    page = open_robot(browser, server, w=1520, h=810)   # a width where the borrowed letters used to re-wrap a title
    # the letters a swipe borrows must not re-wrap the text they come from (a title that gains a line
    # makes the whole page taller behind the scroll animations' backs, and the next re-measure lurches)
    def heights():
        return page.evaluate("""(() => ({ svc: document.getElementById('services').offsetHeight,
          titles: [...document.querySelectorAll('#services .svc-title')].map(t => t.offsetHeight) }))()""")
    first = heights()
    page.mouse.move(700, 400)
    tgt = page.evaluate("document.getElementById('work').getBoundingClientRect().top + scrollY")
    while page.evaluate("scrollY") < tgt:
        page.mouse.wheel(0, 300); page.wait_for_timeout(120)
    page.wait_for_timeout(2500)
    assert heights() == first
    start = page.evaluate("ScrollTrigger.getAll().find(s => s.pin && s.trigger.id === 'services').start")
    page.evaluate("ScrollTrigger.refresh()"); page.wait_for_timeout(300)
    assert abs(page.evaluate("ScrollTrigger.getAll().find(s => s.pin && s.trigger.id === 'services').start") - start) < 2
    assert page.errors == []
    page.context.close()

def test_the_scroll_animations_follow_late_size_changes(page):
    # anything that changes the page's height after load (a late image, a re-wrapped line, an opened panel) must
    # re-measure the scroll animations, or scrolling back up pins and releases sections in the wrong places
    # (the work section's swipe starts where its bottom meets the bottom of the screen: that gap must stay fixed)
    start = lambda: page.evaluate("""(() => { const w = document.getElementById('work');
      return ScrollTrigger.getAll().find(s => s.pin && s.trigger.id === 'work').start - (w.getBoundingClientRect().bottom + scrollY); })()""")
    before = start()
    page.evaluate("""(() => { const d = document.createElement('div'); d.id = 'grow'; d.style.height = '120px';
      document.querySelector('#services .services-lede, #services p').after(d); })()""")
    page.wait_for_timeout(1500)
    assert abs(start() - before) < 2
    page.evaluate("document.getElementById('grow').remove()"); page.wait_for_timeout(1500)
    assert abs(start() - before) < 2
    assert page.errors == []

def test_finished_swipes_stay_finished_through_a_re_measure(page):
    # after a re-measure (window resized, grid/carousel switched, ...) the sections already swiped away must stay
    # hidden; otherwise scrolling back up shows Services painted over Selected work
    y = page.evaluate("""(() => { const s = ScrollTrigger.getAll().find(s => s.pin && s.trigger.id === 'work');
      return Math.round(s.start + (s.end - s.start) * 0.5); })()""")
    page.evaluate(f"window.__lenis.scrollTo({y}, {{ immediate: true, force: true }})"); page.wait_for_timeout(2000)
    clip = lambda: page.evaluate("document.getElementById('services').style.clipPath")
    assert "100%" in clip()
    page.evaluate("ScrollTrigger.refresh()"); page.wait_for_timeout(1500)
    assert "100%" in clip()
    wy = page.evaluate("Math.round(document.getElementById('work').getBoundingClientRect().top + scrollY)")
    page.evaluate(f"window.__lenis.scrollTo({wy}, {{ immediate: true, force: true }})"); page.wait_for_timeout(2000)
    assert "100%" in clip()                                            # back up at Selected work: Services still gone
    assert page.errors == []
