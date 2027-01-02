from conftest import open_robot
import time
from conftest import st

def unit_state(page, sel):
    return page.evaluate(f"""(() => {{ const e = document.querySelector({sel!r}); const s = getComputedStyle(e);
      return {{ ty: parseFloat(s.getPropertyValue('--ty')) || 0, tc: parseFloat(s.getPropertyValue('--tc')) || 0, ts: parseFloat(s.getPropertyValue('--ts')) || 1 }}; }})()""")

def center(page, sel):
    return page.evaluate(f"""(() => {{ const e = document.querySelector({sel!r}); e.scrollIntoView({{ block: 'center' }}); if (window.lenis) window.lenis.scrollTo(e, {{ immediate: true, offset: -innerHeight / 2 }});
      return null; }})()""") or page.wait_for_timeout(1200) or page.evaluate(f"""(() => {{ const r = document.querySelector({sel!r}).getBoundingClientRect(); return {{ x: r.left + r.width / 2, y: r.top + r.height / 2 }}; }})()""")

def hover_check(page, target, far):
    c = center(page, target)
    page.mouse.move(c["x"] + 300, c["y"] + 250); page.wait_for_timeout(300)
    for i in range(1, 7):                                            # glide onto the letter
        page.mouse.move(c["x"] + 300 * (1 - i / 6), c["y"] + 250 * (1 - i / 6)); page.wait_for_timeout(60)
    page.wait_for_timeout(900)
    near, away = unit_state(page, target), unit_state(page, far)
    page.mouse.move(5, 5); page.wait_for_timeout(1800)
    back = unit_state(page, target)
    return near, away, back

def test_title_letters_react(page):
    page.wait_for_selector("#servicesTitle .ht-u")
    near, away, back = hover_check(page, "#servicesTitle .ht-u:nth-of-type(1)", "#servicesTitle .tw:nth-of-type(2) .tl:last-child")   # "T" of Three vs the "s" of things
    assert near["ty"] < -2 and near["tc"] > 0.5 and near["ts"] > 1.05, near     # lifts, grows, glows
    assert abs(away["ty"]) < 0.5 and away["tc"] < 0.1, away                      # letters far away stay put
    assert abs(back["ty"]) < 0.3 and back["tc"] < 0.05, back                     # and it springs back

def test_swipe_title_letters_react_too(page):
    near, _, back = hover_check(page, "#aboutTitle .tl", "#heroName .nli")
    assert near["ty"] < -2 and near["tc"] > 0.5, near
    assert abs(back["ty"]) < 0.3, back

def test_large_text_words_react(page):
    page.wait_for_selector("#aboutCopy .hw")
    near, away, back = hover_check(page, "#aboutCopy .hw", "#aboutCopy p:last-child .hw:last-child")
    assert near["ty"] < -1 and near["tc"] > 0.4, near
    assert abs(away["ty"]) < 0.5, away
    assert page.errors == []

def test_text_unchanged_for_readers(page):
    # splitting into letters and words must not change the words themselves
    txt = page.evaluate("[document.querySelector('#servicesTitle').textContent, document.querySelector('.rz-title').textContent, document.querySelector('.contact-title').textContent]")
    assert txt[0].strip() == "Three things I do well." and txt[1].strip() == "Meet Shao Shao" and txt[2].strip() == "Have a project in mind?", txt


import pytest

@pytest.mark.parametrize("w", [390, 640, 1024, 1520])
def test_split_titles_never_break_a_word(browser, server, w):
    # titles split into letters for the hover effect must still wrap only between words ("projec / t" was split)
    page = open_robot(browser, server, w=w, h=844)
    broken = page.evaluate("""(() => [...document.querySelectorAll('.tw')].filter((word) => {
        const tops = [...word.querySelectorAll('.tl')].map((l) => l.offsetTop);   // layout, not the letters' animation
        return tops.length && Math.max(...tops) - Math.min(...tops) > 4;
      }).map((word) => word.textContent))()""")
    assert broken == []
    page.context.close()
