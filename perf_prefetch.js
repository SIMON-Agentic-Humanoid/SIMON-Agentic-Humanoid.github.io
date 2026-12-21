(() => {
  "use strict";
  const RUNS = window.SIMON_HERO_RUNS;
  const v0 = document.getElementById("v0"), shot = document.getElementById("shot"), row = document.getElementById("runSwitcher");
  if (!Array.isArray(RUNS) || RUNS.length < 2 || !v0 || !row) return;
  const conn = navigator.connection || {};
  const brands = navigator.userAgentData && navigator.userAgentData.brands || [];
  const chromium = brands.some((b) => /Chromium/i.test(b.brand)) || /\bChrome\/\d/.test(navigator.userAgent);
  if (!chromium || conn.saveData) return;
  const HEVC_OK = (() => {
    try {
      return v0.canPlayType('video/mp4; codecs="hvc1.1.6.L153.B0"') === "probably";
    } catch (_) {
      return false;
    }
  })();
  const abs = (s) => {
    try {
      return new URL(s, document.baseURI).href;
    } catch (_) {
      return "";
    }
  };
  let hevcFailed = false, loading = "";
  v0.addEventListener("loadstart", () => {
    loading = v0.currentSrc;
  });
  v0.addEventListener("error", () => {
    if (RUNS.some((r) => r && r.media && r.media.third_hevc && abs(r.media.third_hevc) === loading)) hevcFailed = true;
  });
  const mainSrc = (m) => m.third_hevc && HEVC_OK && !hevcFailed ? m.third_hevc : m.third;
  const viewsShown = () => !shot || shot.classList.contains("show-views");
  const activeId = () => window.SIMON_RUN && window.SIMON_RUN.id || RUNS[0].id;
  const warm = /* @__PURE__ */ new Map();
  const drop = (v) => {
    if (v.getAttribute("src")) {
      v.removeAttribute("src");
      try {
        v.load();
      } catch (_) {
      }
    }
  };
  const make = (url) => {
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.dataset.perfPrefetch = "1";
    const enough = () => {
      try {
        const b = v.buffered;
        if (b.length && b.start(0) <= 0.1 && (b.end(0) >= 8 || v.duration > 0 && b.end(0) >= v.duration - 0.1)) {
          v.dataset.held = String(+b.end(0).toFixed(2));
          drop(v);
        }
      } catch (_) {
      }
    };
    v.addEventListener("progress", enough);
    v.addEventListener("canplaythrough", enough);
    v.addEventListener("error", () => drop(v));
    setTimeout(() => drop(v), 3e4);
    v.dataset.url = url;
    v.src = url;
    return v;
  };
  function warmRun(id, why) {
    const r = RUNS.find((x) => x && x.id === id);
    if (!r || !r.media || id === activeId()) return;
    const urls = [mainSrc(r.media)].concat(viewsShown() ? [r.media.rgb, r.media.depth] : []).filter(Boolean).map(abs);
    let w = warm.get(id);
    if (!w) {
      w = { why, els: [] };
      warm.set(id, w);
    }
    for (const u of urls) if (u && !w.els.some((v) => v.dataset.url === u)) w.els.push(make(u));
  }
  function release(id) {
    const w = warm.get(id);
    if (!w) return;
    for (const v of w.els) {
      v.removeAttribute("src");
      try {
        v.load();
      } catch (_) {
      }
    }
    warm.delete(id);
  }
  const onIntent = (e) => {
    const b = e.target && e.target.closest ? e.target.closest(".run-tab") : null;
    const id = b && b.dataset.runId;
    if (id && RUNS.some((r) => r && r.id === id)) warmRun(id, e.type);
  };
  row.addEventListener("pointerover", onIntent, { passive: true });
  row.addEventListener("focusin", onIntent);
  row.addEventListener("touchstart", onIntent, { passive: true });
  const ready = () => {
    if (v0.paused) return true;
    try {
      const b = v0.buffered, t = v0.currentTime, d = v0.duration;
      for (let i = 0; i < b.length; i++) {
        if (b.start(i) <= t + 0.25 && b.end(i) > t) return b.end(i) - t >= 8 || d > 0 && b.end(i) >= d - 0.1;
      }
    } catch (_) {
    }
    return false;
  };
  let near = false, timer = 0;
  const tick = () => {
    timer = 0;
    if (!near) return;
    if (document.hidden || !ready()) {
      timer = setTimeout(tick, 1500);
      return;
    }
    for (const r of RUNS) if (r && r.id !== activeId() && !warm.has(r.id)) warmRun(r.id, "idle");
  };
  const schedule = () => {
    clearTimeout(timer);
    timer = near ? setTimeout(tick, 1500) : 0;
  };
  if ("IntersectionObserver" in window && matchMedia("(pointer: fine)").matches) {
    new IntersectionObserver((es) => {
      near = es.some((e) => e.isIntersecting);
      schedule();
    }, { rootMargin: "200px 0px" }).observe(row);
  }
  v0.addEventListener("playing", () => {
    for (const [id, w] of warm) {
      if (w.els.length && w.els[0].dataset.url === v0.currentSrc) setTimeout(() => {
        if (activeId() === id) release(id);
      }, 4e3);
    }
    if (near && !timer) schedule();
  });
  window.SIMON_PREFETCH = { state: () => [...warm].map(([id, w]) => ({ id, why: w.why, els: w.els.map((v) => ({ url: (v.getAttribute("src") || v.dataset.url || "").split("/").pop(), rs: v.readyState, held: v.dataset.held || null, buffered: v.buffered.length ? +v.buffered.end(v.buffered.length - 1).toFixed(2) : 0 })) })) };
})();
