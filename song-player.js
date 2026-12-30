/* Plays a licensed song through YouTube's official embedded player (IFrame Player API), in a small
   visible card: the song is streamed by YouTube from the rights holder's own upload, never copied here.
   YouTube's terms want the player visible while it plays, so the card shows (≥ 200×200) and hides again.

   createSongPlayer(slot) -> { play(song, startSeconds?) → Promise<boolean>, stop(fade), time() → seconds | null, state }
   state: "none" (nothing loaded / YouTube unavailable), "playing", "buffering", "paused". */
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
  card.style.cssText = "visibility:hidden;width:240px;min-height:230px";
  card.innerHTML = '<div class="song-frame" style="width:240px;height:200px"><div></div></div><p class="song-title"></p>';
  slot.appendChild(card);
  const mount = card.querySelector(".song-frame > div"), label = card.querySelector(".song-title");
  let player = null, ready = null, started = false, fadeTimer = 0, token = 0;

  const show = (on) => { card.style.visibility = on ? "visible" : "hidden"; card.classList.toggle("is-on", on); slot.classList.toggle("has-song", on); };
  function makePlayer() {
    return new Promise((resolve) => {
      player = new window.YT.Player(mount, {
        host: "https://www.youtube-nocookie.com", width: 240, height: 200,
        playerVars: { controls: 0, modestbranding: 1, rel: 0, playsinline: 1, disablekb: 1, fs: 0, iv_load_policy: 3 },
        events: { onReady: () => resolve(true), onError: () => { started = false; show(false); } },
      });
    });
  }

  async function play(song, startSeconds) {
    const my = ++token;
    clearInterval(fadeTimer);
    if (!song || !song.videoId) return false;
    if (!(await loadApi())) return false;                         // YouTube blocked or offline
    if (!ready) ready = makePlayer();
    await ready;
    if (my !== token) return false;                                // stopped (or another song) meanwhile
    label.textContent = `${song.title} · ${song.artist}`;
    player.setVolume(100);
    player.loadVideoById({ videoId: song.videoId, startSeconds: startSeconds ?? (song.start || 0) });
    started = true; show(true);
    return true;
  }
  function stop(fade = 0.6) {
    token++;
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
  return {
    play, stop,
    time: () => (started && player && player.getCurrentTime && (ytState() === 1 || ytState() === 3) ? player.getCurrentTime() : null),
    get state() {
      if (!player) return "none";
      if (!started) return "paused";
      return ytState() === 3 ? "buffering" : ytState() === 1 ? "playing" : "paused";
    },
  };
}
