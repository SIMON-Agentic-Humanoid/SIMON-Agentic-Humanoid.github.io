var TARGETS = [["lbVid", "lbStage"]];
(function() {
  if (window.SimonLoadNote) return;
  const css = ".simon-load-note{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:40;display:flex;align-items:center;gap:9px;padding:8px 15px 8px 12px;border-radius:999px;background:rgba(20,19,16,.76);color:#f1ebdd;font:500 13px/1.25 Outfit,system-ui,-apple-system,sans-serif;letter-spacing:.02em;pointer-events:none;box-shadow:0 6px 18px rgba(0,0,0,.28);white-space:nowrap}.simon-load-note[hidden]{display:none}.simon-load-note i{flex:none;width:14px;height:14px;border-radius:50%;border:2px solid rgba(241,235,221,.32);border-top-color:#f1ebdd;animation:simon-load-spin .9s linear infinite}@keyframes simon-load-spin{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.simon-load-note i{animation-duration:2.6s}}";
  const st = document.createElement("style");
  st.textContent = css;
  (document.head || document.documentElement).append(st);
  function attach(v, host) {
    if (!v || !host || v._loadNote) return;
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    const n = document.createElement("div");
    n.className = "simon-load-note";
    n.setAttribute("role", "status");
    n.setAttribute("aria-live", "polite");
    n.hidden = true;
    const sp = document.createElement("i"), tx = document.createElement("span");
    n.append(sp, tx);
    host.append(n);
    v._loadNote = n;
    let t = 0;
    const is4k = () => !/_c960|_1920|_720p?|_540p?|_proxy/i.test(v.currentSrc || v.getAttribute("src") || "");
    const busy = () => v.readyState < 3 && !v.ended && !(v.paused && v.readyState >= 1 && !v.seeking && v._idle);
    const show = () => {
      clearTimeout(t);
      t = setTimeout(() => {
        if (!busy()) return;
        tx.textContent = is4k() ? "Loading the 4K video…" : "Loading the video…";
        n.hidden = false;
      }, 400);
    };
    const hide = () => {
      clearTimeout(t);
      n.hidden = true;
    };
    for (const e of ["loadstart", "waiting", "stalled", "seeking"]) v.addEventListener(e, () => {
      v._idle = false;
      if (v.readyState < 3) show();
    });
    v.addEventListener("play", () => {
      v._idle = false;
      if (v.readyState < 3) show();
    });
    v.addEventListener("suspend", () => {
      if (v.paused) {
        v._idle = true;
        hide();
      }
    });
    for (const e of ["canplay", "canplaythrough", "playing", "seeked", "emptied", "error", "ended", "abort"]) v.addEventListener(e, () => {
      if (e !== "seeked" || v.readyState >= 2) hide();
    });
    v.addEventListener("timeupdate", () => {
      if (!n.hidden && v.readyState >= 3) hide();
    });
    v.addEventListener("pause", () => {
      if (v.readyState >= 2) hide();
    });
  }
  window.SimonLoadNote = { attach };
  const go = () => {
    for (const [vid, host] of TARGETS) attach(document.getElementById(vid), document.getElementById(host));
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go);
  else go();
})();
