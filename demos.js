(() => {
  "use strict";
  const FILM = { "src": "media/demos/al_six_tasks_4k.mp4", "poster": "media/demos/al_six_tasks_poster.jpg", "src_hevc": "media/demos/al_six_tasks_4k_hevc.mp4", "hevc_codecs": "hvc1.1.6.L150.B0", "size": [3840, 2160], "crop": [12, 363, 3816, 1434], "cells": ["Mini-Fridge", "Dustpan & Brush", "Flower into Vase", "Book into Bookshelf", "Snack Restocking", "Red Tea Can into Tray"], "duration": 20.02 };
  const nbh = (pair) => pair.map((t) => t.replace(/-/g, "‑"));
  const HEAD_RUN = nbh(["Agentic sim-to-real with SIMON for data curation.", "Versatile vision-language humanoid control."]);
  const HEAD_AL = nbh(["Learning humanoid loco-manipulation at test time with SIMON.", "Language-only recursive self-improvement."]);
  const TAB = { kicker: "Featured Demo 03 · Real-World Learning", title: "Six Tasks Learned at Test Time", desc: "Egocentric RGB-D · Without simulation access" };
  const FILM_LABEL = "Film of the real robot: successful trials of the six tasks that SIMON learned at test time, side by side";
  const RUNS = window.SIMON_HERO_RUNS;
  if (Array.isArray(RUNS)) {
    for (const r of RUNS) {
      if (!r || typeof r !== "object") continue;
      for (const k of ["label", "kicker", "desc", "badge"]) {
        if (typeof r[k] === "string") r[k] = r[k].replace(/Multi-Room/g, "Household Tasks");
      }
      if (typeof r.kicker === "string") r.kicker = r.kicker.replace(/ · /g, " · ");
      r.title_lead = HEAD_RUN[0];
      r.title_accent = HEAD_RUN[1];
    }
  }
  const $ = (id) => document.getElementById(id);
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ICON = { play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z"/></svg>', pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4.2" height="14" rx="1.2"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.2"/></svg>' };
  const fmt = (t, dec) => {
    t = Math.max(0, Number(t) || 0);
    t = dec ? Math.floor(t * 10 + 1e-6) / 10 : Math.floor(t);
    const m = Math.floor(t / 60), s = t - m * 60;
    return m + ":" + (dec ? s.toFixed(1).padStart(4, "0") : String(Math.floor(s)).padStart(2, "0"));
  };
  const lbOpen = () => document.documentElement.classList.contains("lb-open");
  const switcher = $("runSwitcher");
  let started = false;
  function init() {
    if (started) return;
    const run = $("run"), panel = $("demosAL"), film = $("demosFilm"), shot = $("shot"), v0 = $("v0"), title = $("run-title");
    const runTabs = switcher ? [...switcher.querySelectorAll(".run-tab")] : [];
    if (!run || !panel || !film || !shot || !v0 || !title || !runTabs.length) return;
    started = true;
    const playBtn = $("demosPlay"), fullBtn = $("demosFull"), timeEl = $("demosTime");
    let alActive = false, inView = false, userPaused = false, busyTimer = 0, flyOn = false;
    const headBox = title.parentElement;
    headBox.classList.add("demos-head");
    const sizer = document.createElement("span");
    sizer.className = "h2 demos-h2-sizer";
    sizer.setAttribute("aria-hidden", "true");
    title.after(sizer);
    const fill = (node, pair) => {
      node.textContent = pair[0] + " ";
      const s = document.createElement("span");
      s.textContent = pair[1];
      node.appendChild(s);
    };
    const setHead = (al) => {
      fill(title, al ? HEAD_AL : HEAD_RUN);
      fill(sizer, al ? HEAD_RUN : HEAD_AL);
    };
    setHead(false);
    const lines = (n) => Math.round(n.getBoundingClientRect().height / (parseFloat(getComputedStyle(n).lineHeight) || 1));
    const avail = () => headBox.parentElement.clientWidth;
    const fitHead = () => {
      headBox.style.removeProperty("--demos-head-w");
      const a = lines(title), b = lines(sizer), most = Math.max(a, b);
      if (a === b) return;
      const full2 = Math.min(avail(), Math.ceil(title.getBoundingClientRect().width));
      for (let w = full2 - 6; w >= full2 * 0.78; w -= 6) {
        headBox.style.setProperty("--demos-head-w", w + "px");
        const la = lines(title), lb = lines(sizer);
        if (Math.max(la, lb) > most) break;
        if (la === lb) return;
      }
      headBox.style.removeProperty("--demos-head-w");
    };
    let fitRaf = 0, fitW = -1;
    const queueFit = () => {
      if (!fitRaf) fitRaf = requestAnimationFrame(() => {
        fitRaf = 0;
        const w = avail();
        if (w !== fitW) {
          fitW = w;
          fitHead();
        }
      });
    };
    fitW = avail();
    fitHead();
    addEventListener("resize", queueFit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => {
      fitW = -1;
      queueFit();
    });
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = "run-tab demos-tab";
    tab.id = "demosTab";
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-selected", "false");
    tab.setAttribute("aria-controls", "demosAL");
    tab.dataset.runId = "real_world_learning";
    const span = (cls, text) => {
      const s = document.createElement("span");
      s.className = cls;
      if (text != null) s.textContent = text;
      return s;
    };
    const thumb = span("run-tab-thumb");
    const img = document.createElement("img");
    img.src = FILM.poster;
    img.alt = "";
    img.decoding = "async";
    const glyph = span("run-tab-glyph");
    glyph.innerHTML = ICON.play;
    thumb.append(img, glyph, span("run-tab-dur", fmt(FILM.duration)));
    const body = span("run-tab-body");
    body.append(span("run-tab-kicker", TAB.kicker), span("run-tab-title", TAB.title), span("run-tab-desc", TAB.desc));
    const cta = span("run-tab-cta");
    cta.append(span("run-tab-cta-live", "Now Playing"), span("run-tab-cta-play", "▶ Watch"));
    tab.append(thumb, body, cta);
    switcher.appendChild(tab);
    for (const k of switcher.querySelectorAll(".run-tab-kicker")) {
      const parts = k.textContent.split(/\s*·\s*/);
      if (parts.length !== 2 || k.children.length) continue;
      k.textContent = "";
      k.append(span("demos-k1", parts[0]), span("demos-ksep", " · "), span("demos-k2", parts[1]));
    }
    switcher.classList.add("demos-three");
    run.classList.add("demos-ready");
    film.poster = FILM.poster;
    film.muted = true;
    film.setAttribute("aria-label", FILM_LABEL + (Array.isArray(FILM.cells) ? ": " + FILM.cells.join(", ") : ""));
    if (Array.isArray(FILM.crop) && Array.isArray(FILM.size)) {
      const [cx, cy, cw, ch] = FILM.crop, [W, H] = FILM.size;
      panel.style.setProperty("--demos-ar", String(cw / ch));
      Object.assign(film.style, { width: W / cw * 100 + "%", height: H / ch * 100 + "%", left: -cx / cw * 100 + "%", top: -cy / ch * 100 + "%", objectFit: "fill" });
      const z = H / ch;
      Object.assign(img.style, { position: "absolute", width: z * 100 + "%", height: z * 100 + "%", left: (0.5 - (cx + cw / 2) / W * z) * 100 + "%", top: (0.5 - (cy + ch / 2) / H * z) * 100 + "%" });
    }
    let hevcFailed = false;
    const hevcOK = (() => {
      try {
        return !!FILM.src_hevc && film.canPlayType('video/mp4; codecs="' + FILM.hevc_codecs + '"') === "probably";
      } catch (_) {
        return false;
      }
    })();
    const srcOf = () => hevcOK && !hevcFailed ? FILM.src_hevc : FILM.src;
    film.addEventListener("error", () => {
      if (hevcFailed || !hevcOK || film.getAttribute("src") !== FILM.src_hevc) return;
      hevcFailed = true;
      const t = film.currentTime || 0, again = alActive && !userPaused;
      film.addEventListener("loadedmetadata", () => {
        try {
          film.currentTime = t;
        } catch (_) {
        }
        if (again) play();
      }, { once: true });
      film.src = FILM.src;
      film.load();
    });
    const ensureSrc = () => {
      if (!film.getAttribute("src")) {
        film.preload = "auto";
        film.src = srcOf();
      }
    };
    const play = () => {
      ensureSrc();
      const p = film.play();
      if (p && p.catch) p.catch(() => {
      });
    };
    const saveData = !!(navigator.connection && navigator.connection.saveData);
    const warm = () => {
      if (!saveData) ensureSrc();
    };
    for (const n of ["pointerenter", "focus", "touchstart"]) tab.addEventListener(n, warm, { once: true, passive: true });
    if (!saveData && "IntersectionObserver" in window && matchMedia("(pointer: fine)").matches) {
      let warmTimer = 0;
      const ready = () => !v0 || v0.readyState >= 4 || v0.paused;
      const tryWarm = () => {
        if (film.getAttribute("src")) return;
        if (ready()) warm();
        else warmTimer = setTimeout(tryWarm, 1500);
      };
      const wio = new IntersectionObserver((es) => {
        if (es.some((e) => e.isIntersecting)) {
          clearTimeout(warmTimer);
          warmTimer = setTimeout(tryWarm, 1500);
        } else clearTimeout(warmTimer);
        if (film.getAttribute("src")) wio.disconnect();
      }, { rootMargin: "120px 0px" });
      wio.observe(switcher);
    }
    const paintBtn = () => {
      if (playBtn) playBtn.innerHTML = film.paused ? ICON.play : ICON.pause;
    };
    let shownTime = "", clockRaf = 0;
    const paintTime = () => {
      if (!timeEl) return;
      const d = Number.isFinite(film.duration) && film.duration > 0 ? film.duration : FILM.duration;
      const text = fmt(film.currentTime, true) + " <span>/ " + fmt(d) + "</span>";
      if (text !== shownTime) {
        shownTime = text;
        timeEl.innerHTML = text;
      }
    };
    const clock = () => {
      clockRaf = 0;
      paintTime();
      if (alActive && !film.paused) clockRaf = requestAnimationFrame(clock);
    };
    const busy = (on) => {
      clearTimeout(busyTimer);
      if (on) busyTimer = setTimeout(() => panel.classList.add("is-loading"), 250);
      else panel.classList.remove("is-loading");
    };
    film.addEventListener("play", () => {
      paintBtn();
      if (!clockRaf) clockRaf = requestAnimationFrame(clock);
    });
    film.addEventListener("pause", () => {
      paintBtn();
      paintTime();
      busy(false);
    });
    film.addEventListener("seeked", paintTime);
    film.addEventListener("loadedmetadata", paintTime);
    film.addEventListener("waiting", () => busy(true));
    film.addEventListener("seeking", () => busy(true));
    for (const n of ["playing", "seeked", "canplay"]) film.addEventListener(n, () => busy(!film.paused && film.readyState < 3));
    paintBtn();
    paintTime();
    const toggle = () => {
      if (film.paused || film.ended) {
        userPaused = false;
        play();
      } else {
        userPaused = true;
        film.pause();
      }
    };
    const full = () => {
      const fs = document.fullscreenElement || document.webkitFullscreenElement;
      if (fs) {
        const p = (document.exitFullscreen || document.webkitExitFullscreen || (() => {
        })).call(document);
        if (p && p.catch) p.catch(() => {
        });
        return;
      }
      ensureSrc();
      if (panel.requestFullscreen) {
        const p = panel.requestFullscreen();
        if (p && p.catch) p.catch(() => {
        });
      } else if (panel.webkitRequestFullscreen) panel.webkitRequestFullscreen();
      else if (film.webkitEnterFullscreen) film.webkitEnterFullscreen();
    };
    const seekBy = (s) => {
      if (!Number.isFinite(film.duration)) return;
      film.currentTime = Math.min(Math.max(0, film.currentTime + s), Math.max(0, film.duration - 0.05));
    };
    if (playBtn) playBtn.addEventListener("click", toggle);
    if (fullBtn) fullBtn.addEventListener("click", full);
    film.addEventListener("click", toggle);
    const sync = () => {
      if (!alActive || lbOpen()) return;
      if (flyOn) {
        if (!REDUCED && film.paused) play();
        return;
      }
      if (!inView) {
        if (!film.paused) film.pause();
        userPaused = false;
        return;
      }
      if (!REDUCED && !userPaused && film.paused) play();
    };
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((es) => {
        for (const e of es) inView = e.isIntersecting;
        sync();
      }, { threshold: 0.2 }).observe(panel);
    } else {
      inView = true;
    }
    const runFilms = () => [v0, $("v1"), $("v2")].filter(Boolean);
    const pauseRun = () => {
      for (const v of runFilms()) if (!v.paused) v.pause();
    };
    v0.addEventListener("play", () => {
      if (alActive) v0.pause();
    });
    const frame = film.parentElement;
    const flyBox = document.createElement("div");
    flyBox.className = "demos-fly";
    flyBox.hidden = true;
    flyBox.setAttribute("aria-hidden", "true");
    document.body.appendChild(flyBox);
    const AR = Array.isArray(FILM.crop) ? FILM.crop[2] / FILM.crop[3] : 16 / 9;
    let fm = null;
    const measureFly = () => {
      const vw = innerWidth, vh = innerHeight;
      const w0 = vw / vh > AR ? vh * AR : vw, h0 = w0 / AR;
      const r = frame.getBoundingClientRect();
      const fr = (parseFloat(getComputedStyle(frame).borderTopLeftRadius) || 17) - frame.clientLeft;
      fm = { w0, h0, x0: (vw - w0) / 2, y0: (vh - h0) / 2, fw: frame.clientWidth, fh: frame.clientHeight, fr, fx: r.left + frame.clientLeft + scrollX, fy: r.top + frame.clientTop + scrollY };
      flyBox.style.width = w0.toFixed(1) + "px";
      flyBox.style.height = h0.toFixed(1) + "px";
    };
    const flyProgress = () => {
      const m = /scale\(([-\d.e]+)\)/.exec(v0.style.transform || ""), w = parseFloat(v0.style.width) || 0;
      const slot = document.querySelector("#views .view.slot-main") || shot;
      const end = w > 0 ? slot.getBoundingClientRect().width / w : 1;
      return m && end < 0.999 ? Math.min(1, Math.max(0, (1 - parseFloat(m[1])) / (1 - end))) : 0;
    };
    const placeFly = () => {
      const e = flyProgress(), mix = (a, b) => a + (b - a) * e, s = mix(1, fm.fw / fm.w0), sy = mix(1, fm.fh / fm.h0);
      flyBox.style.transform = `translate3d(${mix(fm.x0, fm.fx - scrollX).toFixed(2)}px,${mix(fm.y0, fm.fy - scrollY).toFixed(2)}px,0) scale(${s.toFixed(5)},${sy.toFixed(5)})`;
      flyBox.style.borderRadius = (fm.fr * e / Math.max(0.15, s)).toFixed(2) + "px";
    };
    const flyUpdate = () => {
      const want = alActive && v0.classList.contains("is-flying");
      if (want !== flyOn) {
        flyOn = want;
        if (want) {
          measureFly();
          flyBox.appendChild(film);
        } else frame.appendChild(film);
        flyBox.hidden = !want;
      }
      if (flyOn) placeFly();
      sync();
    };
    if ("MutationObserver" in window) {
      new MutationObserver(() => {
        if (alActive) pauseRun();
        flyUpdate();
      }).observe(v0, { attributes: true, attributeFilter: ["class", "style"] });
    }
    addEventListener("resize", () => {
      if (flyOn) {
        measureFly();
        placeFly();
      }
    });
    const allTabs = () => [...switcher.querySelectorAll(".run-tab")];
    const roving = (sel) => {
      const tabs = allTabs();
      const s = sel || tabs.find((b) => b.getAttribute("aria-selected") === "true") || tabs[0];
      for (const b of tabs) b.tabIndex = b === s ? 0 : -1;
    };
    const mark = (sel) => {
      for (const b of allTabs()) {
        const on = b === sel;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
      }
      roving(sel);
    };
    const heroBg = document.querySelector("#top .hero-bg"), heroSrc = heroBg && heroBg.getAttribute("src");
    const setAL = (on, runTab) => {
      alActive = on;
      run.classList.toggle("demos-al-on", on);
      document.documentElement.classList.toggle("demos-al-hero", on);
      if (heroSrc) heroBg.setAttribute("src", on ? FILM.poster : heroSrc);
      panel.hidden = !on;
      mark(on ? tab : runTab);
      setHead(on);
      if (on) {
        pauseRun();
        ensureSrc();
      } else {
        film.pause();
        userPaused = false;
      }
      flyUpdate();
    };
    const scrollToRun = () => {
      const nav = $("nav"), navH = nav && nav.offsetHeight || 52;
      const top = run.getBoundingClientRect().top + window.scrollY - navH - 18;
      window.scrollTo({ top: Math.ceil(top), behavior: REDUCED ? "auto" : "smooth" });
    };
    switcher.addEventListener("click", (e) => {
      const b = e.target instanceof Element ? e.target.closest(".run-tab") : null;
      if (!b || !switcher.contains(b)) return;
      if (b === tab) {
        if (alActive) {
          film.currentTime = 0;
          userPaused = false;
          play();
          return;
        }
        setAL(true);
        if (v0.classList.contains("is-flying")) scrollToRun();
        if (film.readyState > 0) film.currentTime = 0;
        userPaused = false;
        play();
        return;
      }
      if (alActive) setAL(false, b);
      else roving(b);
    }, true);
    switcher.addEventListener("keydown", (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const tabs = allTabs(), i = tabs.indexOf(document.activeElement), n = tabs.length;
      if (i < 0) return;
      const j = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: n - 1 }[e.key];
      if (j === void 0) return;
      e.preventDefault();
      tabs[(j + n) % n].focus();
    });
    roving();
    window.addEventListener("keydown", (e) => {
      if (!alActive || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      if (t instanceof Element && t.closest('input,textarea,select,button,a,summary,[role="button"],dialog,[contenteditable]')) return;
      const r = panel.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) toggle();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        seekBy(e.shiftKey ? -5 : -1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        seekBy(e.shiftKey ? 5 : 1);
      } else if (e.key === "f") {
        if (!e.repeat) full();
      } else if (e.key !== "," && e.key !== ".") return;
      e.stopImmediatePropagation();
    }, true);
  }
  if (switcher && "MutationObserver" in window) {
    const mo = new MutationObserver(() => {
      if (switcher.querySelector(".run-tab")) {
        mo.disconnect();
        init();
      }
    });
    mo.observe(switcher, { childList: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
