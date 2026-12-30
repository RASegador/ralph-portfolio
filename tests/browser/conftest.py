import functools, http.server, os, socketserver, threading, json
import pytest
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CHROME = os.environ.get("CHROME", "/usr/bin/google-chrome")

class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

@pytest.fixture(scope="session")
def server():
    handler = functools.partial(_Quiet, directory=ROOT)
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    httpd.daemon_threads = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{httpd.server_address[1]}"
    httpd.shutdown()

@pytest.fixture(scope="session")
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
                                                             "--autoplay-policy=no-user-gesture-required"])
        yield b
        b.close()

# A stand-in for the YouTube IFrame API: records calls; tests drive its clock and state.
FAKE_YT = """
(() => {
  const calls = []; const players = [];
  // failNext: the next video reports an embed error · autoplayBlocked: videos load but don't start until tapped
  window.__yt = { calls, players, time: 0, state: 1, blocked: false, failNext: false, autoplayBlocked: false };
  window.__ytInstall = () => {
    window.YT = { PlayerState: { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 },
      Player: function (el, opts) {
        const self = this; players.push(self); calls.push(["new", opts && opts.playerVars]);
        let vol = 100, playing = false, unstarted = false;
        self.loadVideoById = (o) => { calls.push(["loadVideoById", o]); window.__yt.time = (o && o.startSeconds) || 0;
          if (window.__yt.failNext) { window.__yt.failNext = false; playing = false; setTimeout(() => opts.events && opts.events.onError && opts.events.onError({ data: 150, target: self }), 10); return; }
          if (window.__yt.autoplayBlocked) { playing = false; unstarted = true; return; }
          playing = true; setTimeout(() => opts.events && opts.events.onStateChange && opts.events.onStateChange({ data: 1, target: self }), 10); };
        self.playVideo = () => { calls.push(["playVideo"]); playing = true; unstarted = false; };
        self.pauseVideo = () => { calls.push(["pauseVideo"]); playing = false; };
        self.stopVideo = () => { calls.push(["stopVideo"]); playing = false; };
        self.seekTo = (s) => { calls.push(["seekTo", s]); window.__yt.time = s; };
        self.setVolume = (v) => { vol = v; calls.push(["setVolume", v]); };
        self.getVolume = () => vol;
        self.getCurrentTime = () => window.__yt.time;
        self.getPlayerState = () => (playing ? window.__yt.state : unstarted ? -1 : 2);
        self.getIframe = () => el;
        setTimeout(() => opts.events && opts.events.onReady && opts.events.onReady({ target: self }), 10);
      } };
    if (window.onYouTubeIframeAPIReady) window.onYouTubeIframeAPIReady();
  };
})();
"""

def open_robot(browser, server, w=1440, h=900, touch=False, fake_youtube=True, youtube_blocked=False):
    ctx = browser.new_context(viewport={"width": w, "height": h}, has_touch=touch, is_mobile=touch)
    ctx.add_init_script("sessionStorage.setItem('rasIntroSeen','1');sessionStorage.setItem('rasBotTeased','true');")
    if fake_youtube:
        ctx.add_init_script(FAKE_YT)
        # the page asks for the real API script: answer with the fake (or nothing, when blocked)
        def route(r):
            if youtube_blocked: return r.abort()
            r.fulfill(status=200, content_type="text/javascript", body="window.__ytInstall && window.__ytInstall();")
        # (Playwright tries the most recently added route first: the catch-all goes in before iframe_api)
        ctx.route("**/www.youtube*.com/**", lambda r: r.abort() if youtube_blocked else r.fulfill(status=200, body=""))
        ctx.route("**/iframe_api*", route)
    page = ctx.new_page()
    page.errors = []
    page.on("pageerror", lambda e: page.errors.append(str(e)))
    page.goto(server + "/index.html?shaotest")
    page.wait_for_timeout(1500)
    page.evaluate("document.querySelector('#robot').scrollIntoView({block:'center'})")
    page.wait_for_function("!!window.__shao", timeout=60000)
    page.wait_for_timeout(500)
    return page

@pytest.fixture
def page(browser, server):
    pg = open_robot(browser, server)
    yield pg
    pg.context.close()

def st(page):
    return page.evaluate("window.__shao.state()")
