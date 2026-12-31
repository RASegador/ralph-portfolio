/* Plays a licensed song through YouTube's official embedded player (IFrame Player API), in a small
   visible card: the song is streamed by YouTube from the rights holder's own upload, never copied here.
   YouTube's terms want the player visible while it plays, so the card shows (≥ 200×200) and hides again.

   createSongPlayer(slot) -> { warm(), play(song, startSeconds?) → Promise<boolean>, stop(fade), time() → seconds | null, state, onfail }
   warm() sets YouTube's player up ahead of time, so a button press can start the song inside the click itself
   (browsers, iPhones especially, refuse sound that starts after a delay). A song that can't play says so on the card:
   "couldn't load" (YouTube unreachable or the video refuses embedding) or "tap the video" (the browser blocked autoplay).
   state: "none" (nothing loaded / YouTube unavailable), "playing", "buffering", "paused", "ended", "blocked" (waiting for a tap), "error". */
const API = "https://www.youtube.com/iframe_api";
let apiPromise = null;
function loadApi(timeoutMs = 4000) {
  if (window.YT && window.YT.Player) return Promise.resolve(true);
  if (!apiPromise) {
    apiPromise = new Promise((resolve) => {
      const prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => { if (prev) try { prev(); } catch (_) { /* someone else's */ } resolve(true); };
      const s = document.createElement("script");
      s.src = API; s.async = true; s.onerror = () => resolve(false);
      document.head.appendChild(s);
      setTimeout(() => resolve(!!(window.YT && window.YT.Player)), timeoutMs);
    }).then((ok) => { if (!ok) apiPromise = null; return ok; });   // blocked: try again next time
  }
  return apiPromise;
}

export function createSongPlayer(slot) {
  const card = document.createElement("div");
  card.className = "song-card";
  card.setAttribute("aria-live", "polite");
  card.style.cssText = "visibility:hidden;width:218px;min-height:262px";      // (YouTube's minimum player size, 200×200, plus the padding and border)
  card.innerHTML = '<p class="song-head"><span class="song-eq" aria-hidden="true"><i></i><i></i><i></i></span>Now playing</p>' +
    '<div class="song-frame" style="width:200px;height:200px"><div></div></div><p class="song-title"></p>';
  slot.appendChild(card);
  const mount = card.querySelector(".song-frame > div"), label = card.querySelector(".song-title");
  let player = null, ready = null, isReady = false, started = false, fadeTimer = 0, token = 0, failed = false, loadedAt = 0, noteTimer = 0;
  const api = { onfail: null };
  let title = "";

  const say = (text) => { label.textContent = text; };
  // something went wrong: say so on the card for a few seconds, then tell whoever's dancing
  function fail(why) {
    failed = true; started = false; clearTimeout(noteTimer);
    say(why); card.classList.add("is-note", "is-error"); show(true);
    noteTimer = setTimeout(() => { if (failed) { show(false); card.classList.remove("is-note", "is-error"); } }, 4000);
    if (api.onfail) api.onfail(why);
  }
  const show = (on) => { card.style.visibility = on ? "visible" : "hidden"; card.classList.toggle("is-on", on); slot.classList.toggle("has-song", on); };
  function makePlayer() {
    return new Promise((resolve) => {
      player = new window.YT.Player(mount, {
        host: "https://www.youtube-nocookie.com", width: 200, height: 200,
        playerVars: { controls: 0, modestbranding: 1, rel: 0, playsinline: 1, disablekb: 1, fs: 0, iv_load_policy: 3 },
        events: { onReady: () => { isReady = true; resolve(true); }, onError: () => { if (started) fail("Couldn't load the song here. Try again in a moment."); } },
      });
    });
  }

  // set the player up before anyone presses a button
  function warm() { return loadApi().then((ok) => { if (ok && !ready) ready = makePlayer(); return ok; }); }
  function start(song, startSeconds) {
    clearTimeout(noteTimer); card.classList.remove("is-note", "is-error"); failed = false;
    say(title = `${song.title} · ${song.artist}`);
    player.setVolume(100);
    player.loadVideoById({ videoId: song.videoId, startSeconds: startSeconds ?? (song.start || 0) });
    started = true; loadedAt = performance.now(); show(true);
    return true;
  }
  function play(song, startSeconds) {
    const my = ++token;
    clearInterval(fadeTimer);
    if (!song || !song.videoId) return Promise.resolve(false);
    if (isReady) return Promise.resolve(start(song, startSeconds));   // ready: start right inside the press
    return (async () => {
      if (!(await warm())) { if (my === token) fail("Couldn't reach YouTube to play the song."); return false; }
      await ready;
      if (my !== token) return false;                                // stopped (or another song) meanwhile
      return start(song, startSeconds);
    })();
  }
  function stop(fade = 0.6) {
    token++;
    if (failed) { failed = false; clearTimeout(noteTimer); card.classList.remove("is-note", "is-error"); show(false); return; }
    if (!player || !started) { started = false; show(false); return; }
    clearInterval(fadeTimer);
    const t0 = performance.now(), from = player.getVolume ? player.getVolume() : 100;
    started = false;
    fadeTimer = setInterval(() => {                 // by the clock, so a busy page still ends the fade on time
      const f = Math.min(1, (performance.now() - t0) / 1000 / Math.max(fade, 0.01));
      player.setVolume(Math.round(from * (1 - f)));
      if (f >= 1) { clearInterval(fadeTimer); player.pauseVideo(); show(false); }
    }, 50);
  }
  const ytState = () => (player && player.getPlayerState ? player.getPlayerState() : -1);
  // a song that hasn't started a few seconds after loading: the browser blocked autoplay, so ask for a tap
  setInterval(() => {
    if (!started || failed || !player) return;
    const s = ytState(), waiting = s === -1 || s === 5;
    if (waiting && performance.now() - loadedAt > 5000 && !card.classList.contains("is-note")) { say("Tap the video to start the song"); card.classList.add("is-note"); }
    else if (s === 1 && card.classList.contains("is-note")) { card.classList.remove("is-note"); say(title); }
  }, 500);
  Object.assign(api, {
    play, stop, warm,
    time: () => (started && player && player.getCurrentTime && (ytState() === 1 || ytState() === 3) ? player.getCurrentTime() : null),
  });
  return Object.defineProperty(api, "state", { get() {   // (a live getter: Object.assign would copy one value)
      if (failed) return "error";
      if (!player) return "none";
      if (!started) return "paused";
      const s = ytState();
      return s === 0 ? "ended" : s === 3 ? "buffering" : s === 1 ? "playing" : (s === -1 || s === 5) && performance.now() - loadedAt > 5000 ? "blocked" : s === -1 || s === 5 ? "buffering" : "paused";
  } });
}
