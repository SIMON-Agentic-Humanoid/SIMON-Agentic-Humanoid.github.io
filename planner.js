(() => {
  "use strict";
  const fig = document.getElementById("plannerFig");
  if (!fig) return;
  const film = fig.querySelector(".pv2a-film"), tog = fig.querySelector(".pv2a-toggle");
  let v = fig.querySelector(".pv2a-film video");
  if (!film || !v || !tog) return;
  const hooks = [];
  const on = (names, fn) => {
    for (const n of [].concat(names)) hooks.push([n, fn]);
  };
  const wire = (el) => {
    for (const [n, fn] of hooks) el.addEventListener(n, (e) => {
      if (e.currentTarget === v) fn(e);
    });
  };
  const bar = film.querySelector(".pv2a-bar"), fill = film.querySelector(".pv2a-bar-fill"), stepTick = film.querySelector(".pv2a-bar-step");
  const mark = film.querySelector(".pv2a-bar-mark"), markLab = mark ? mark.querySelector("b") : null;
  const REDUCED = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  let LEN = 40.5;
  let seen = false;
  let held = REDUCED;
  let own = false;
  const STEP = 0.2;
  let LEAD = 1.3775, STEPS = 210, FIRST = 6, TASK = "box", token = 0, once = false;
  const DW = 266, DH = 210, DC = 15, RW = 292, RH = 262, RC = 14;
  let live = false;
  let ready = false, played = false;
  let step = -1;
  let atlasD = null, atlasR = null, padD = null, padR = null, ref = null, raf = 0, asked = false;
  const stepAt = (t) => Math.max(0, Math.min(STEPS - 1, Math.floor((t + LEAD) / STEP + 1e-6)));
  const timeOf = (a) => a * STEP - LEAD;
  const length = () => isFinite(v.duration) && v.duration > 0 ? v.duration : LEN;
  let lineW = 0;
  const halves = /* @__PURE__ */ new Map();
  const put = (el, t) => {
    const p = Math.max(0, Math.min(1, t / length())), d = window.devicePixelRatio || 1;
    if (!lineW) {
      el.style.left = (100 * p).toFixed(2) + "%";
      el.style.transform = "";
      halves.delete(el);
      return;
    }
    let h = halves.get(el);
    if (h === void 0) {
      h = el.offsetWidth / 2;
      halves.set(el, h);
      el.style.left = "0";
    }
    el.style.transform = "translateX(" + (Math.round((p * lineW - h) * d) / d + h) + "px)";
  };
  const showProgress = () => {
    if (fill) fill.style.transform = "scaleX(" + Math.max(0, Math.min(1, v.currentTime / length())).toFixed(4) + ")";
  };
  const showState = () => {
    film.classList.toggle("is-held", held);
    tog.setAttribute("aria-label", v.paused ? "Play the film of the robot" : "Pause the film of the robot");
  };
  const showFrame = () => {
    if (own && v.readyState >= 2 && !v.seeking) film.classList.add("has-frame");
  };
  const fetchFilm = () => {
    if (v.readyState === 0 && v.preload === "none") v.preload = "metadata";
  };
  const seek = (t) => {
    const go = () => {
      v.currentTime = Math.max(0, Math.min(t, length() - 0.05));
      showProgress();
    };
    if (v.readyState >= 1) go();
    else v.addEventListener("loadedmetadata", go, { once: true });
  };
  const play = () => {
    own = true;
    fetchFilm();
    fetchSteps();
    const p = v.play();
    if (p && p.catch) p.catch((e) => {
      if (e && e.name === "NotAllowedError") {
        held = true;
        showState();
      }
    });
  };
  const sync = () => {
    if (seen && !held && !document.hidden) play();
    else v.pause();
  };
  const vh = () => Math.min(window.innerHeight, document.documentElement.clientHeight || Infinity);
  const under = () => Math.max(0, Math.round(window.innerHeight - vh()));
  v.removeAttribute("controls");
  v.controls = false;
  v.tabIndex = -1;
  v.muted = true;
  v.disablePictureInPicture = true;
  v.setAttribute("disablepictureinpicture", "");
  if (!REDUCED) v.removeAttribute("poster");
  tog.hidden = false;
  film.classList.add("is-live");
  tog.addEventListener("click", () => {
    if (v.paused) {
      held = false;
      seen = true;
    } else held = true;
    sync();
    showState();
  });
  on(["play", "pause"], showState);
  on(["timeupdate", "seeked", "loadedmetadata"], showProgress);
  on(["loadeddata", "playing", "seeked", "timeupdate"], showFrame);
  document.addEventListener("visibilitychange", sync);
  const IO = "IntersectionObserver" in window;
  let filmWatch = null, filmEdge = -1;
  const watchFilm = () => {
    const b = under();
    if (!IO || b === filmEdge) return;
    filmEdge = b;
    if (filmWatch) filmWatch.disconnect();
    filmWatch = new IntersectionObserver((es) => {
      for (const e of es) seen = e.isIntersecting && e.intersectionRatio >= 0.25;
      sync();
    }, { threshold: 0.25, rootMargin: "0px 0px -" + b + "px 0px" });
    filmWatch.observe(film);
  };
  const frames = [];
  const ticks = [];
  let over = null, foc = null, picked = null, lead = "over";
  let fits = false, lineSeen = false, linked = false, tap = false;
  const has = (f) => step - f.back >= FIRST;
  const when = (f) => live ? Math.max(0, timeOf(step - f.back)) : f.t;
  const usable = (f) => !live && !f.stillDead || live && f.back > 0 && has(f);
  const stand = (all) => {
    for (const [el, f] of ticks) {
      if (f.back && !all) continue;
      put(el, when(f));
      if (f.back) el.style.visibility = (live ? !has(f) : f.stillDead) ? "hidden" : "";
    }
  };
  const show = () => {
    let f = linked ? (lead === "foc" ? foc || over : over || foc) || picked : null;
    if (f && !usable(f)) f = null;
    film.classList.toggle("is-marking", !!f);
    if (!f || !mark) return;
    if (live) stand(true);
    put(mark, when(f));
    if (markLab && markLab.textContent !== f.off) markLab.textContent = f.off;
  };
  const nowPic = fig.querySelector(".pv2a-pic.pv2a-now[data-t]");
  let NOW_T = nowPic ? parseFloat(nowPic.dataset.t) : NaN;
  fig.querySelectorAll(".pv2a-pic[data-t]").forEach((pic) => {
    const t = parseFloat(pic.dataset.t), off = pic.dataset.off || "";
    if (!isFinite(t)) return;
    const now = pic.classList.contains("pv2a-now");
    const b = document.createElement("button");
    b.type = "button";
    b.className = "pv2a-fbtn";
    b.disabled = true;
    b.hidden = true;
    const secs = off.replace("−", "");
    b.setAttribute("aria-label", now ? "Current depth frame: show this step in the film" : "Memory frame from " + secs + " earlier: show that moment in the film");
    const f = { b, pic, t, off, secs, back: now || !isFinite(NOW_T) ? 0 : Math.round((NOW_T - t) / STEP) };
    if (now) {
      if (stepTick) ticks.push([stepTick, f]);
    } else if (bar) {
      const i = document.createElement("i");
      i.className = "pv2a-bar-mem";
      bar.insertBefore(i, stepTick || mark || null);
      ticks.push([i, f]);
    }
    b.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "touch") {
        over = f;
        lead = "over";
        show();
      }
    });
    b.addEventListener("pointerleave", () => {
      if (over === f) {
        over = null;
        show();
      }
    });
    b.addEventListener("pointerdown", (e) => {
      tap = e.pointerType === "touch";
    });
    b.addEventListener("focus", () => {
      if (b.matches(":focus-visible")) {
        foc = f;
        lead = "foc";
        show();
      }
    });
    b.addEventListener("blur", () => {
      if (foc === f) foc = null;
      if (picked === f) picked = null;
      show();
    });
    b.addEventListener("click", () => {
      if (!usable(f)) return;
      picked = tap ? f : null;
      tap = false;
      own = true;
      fetchFilm();
      seek(live ? when(f) + 4e-3 : f.t);
      if (!held) sync();
      showState();
      if (live) follow();
      show();
    });
    pic.appendChild(b);
    frames.push(f);
  });
  const rove = (g) => frames.forEach((f) => {
    f.b.tabIndex = f === g ? 0 : -1;
  });
  frames.forEach((f) => {
    f.b.addEventListener("focus", () => rove(f));
    f.b.addEventListener("keydown", (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const s = frames.filter((g) => !g.b.disabled), i = s.indexOf(f), n = s.length, k = e.key;
      const to = k === "ArrowRight" || k === "ArrowDown" ? Math.min(n - 1, i + 1) : k === "ArrowLeft" || k === "ArrowUp" ? Math.max(0, i - 1) : k === "Home" ? 0 : k === "End" ? n - 1 : -1;
      if (to >= 0 && i >= 0) {
        e.preventDefault();
        s[to].b.focus();
      }
    });
  });
  rove(frames[0]);
  stand(true);
  on("loadedmetadata", () => {
    stand(true);
    show();
  });
  document.addEventListener("pointerdown", (e) => {
    if (picked && !(e.target instanceof Element && e.target.closest(".pv2a-fbtn"))) {
      picked = null;
      show();
    }
  });
  const refImg = fig.querySelector(".pv2a-ref img"), mem = fig.querySelector(".pv2a-mem");
  const canvas = (w, h, label) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    if (label) {
      c.className = "pv2a-cv";
      c.setAttribute("role", "img");
      c.setAttribute("aria-label", label);
    }
    return c;
  };
  const pen = (cv) => cv.getContext("2d", { willReadFrequently: true });
  const size = (c) => {
    const r = c.cv.getBoundingClientRect(), d = window.devicePixelRatio || 1;
    const w = Math.min(c.w, Math.round(r.width * d)), h = Math.min(c.h, Math.round(r.height * d));
    if (!w || !h || w === c.cv.width && h === c.cv.height) return 0;
    c.cv.width = w;
    c.cv.height = h;
    c.ctx.imageSmoothingQuality = "high";
    return 1;
  };
  const draw = (c, pad, atlas, i) => {
    const w = c.w, h = c.h, cw = c.cv.width, ch = c.cv.height;
    c.ctx.clearRect(0, 0, cw, ch);
    if (i < 0) return;
    const x = i % c.cols * w, y = Math.floor(i / c.cols) * h;
    if (cw === w && ch === h) {
      c.ctx.drawImage(atlas, x, y, w, h, 0, 0, w, h);
      return;
    }
    pad.ctx.clearRect(0, 0, w, h);
    pad.ctx.drawImage(atlas, x, y, w, h, 0, 0, w, h);
    c.ctx.drawImage(pad.cv, 0, 0, w, h, 0, 0, cw, ch);
  };
  const follow = () => {
    if (!live || !atlasD || !atlasR) return;
    const a = stepAt(v.currentTime);
    if (a === step) return;
    step = a;
    fig.dataset.step = a;
    fig.dispatchEvent(new CustomEvent("pv2a:step", { detail: { task: TASK, step: a } }));
    for (const f of frames) {
      const i = a - f.back, none = i < 0, dead = f.back > 0 && i < FIRST;
      draw(f, padD, atlasD, i);
      if (none !== f.none) {
        f.none = none;
        f.pic.classList.toggle("is-empty", none);
        f.cv.setAttribute("aria-label", none ? "No memory frame yet: the planner’s session is younger than " + f.secs : f.label);
      }
      if (dead !== f.dead) {
        f.dead = dead;
        f.b.classList.toggle("is-off", dead);
        if (dead) f.b.setAttribute("aria-disabled", "true");
        else f.b.removeAttribute("aria-disabled");
      }
    }
    draw(ref, padR, atlasR, a - FIRST);
    stand(false);
    show();
  };
  const fit = () => {
    if (!ref) return;
    let n = size(ref);
    for (const f of frames) n += size(f);
    if (n) {
      step = -1;
      follow();
    }
  };
  const loop = () => {
    raf = 0;
    follow();
    if (!v.paused) raf = requestAnimationFrame(loop);
  };
  const run = () => {
    if (live && !raf) raf = requestAnimationFrame(loop);
  };
  on("playing", () => {
    if (!played && !pending) {
      played = true;
      if (ready) goLive();
    }
  });
  on(["play", "playing"], run);
  on(["seeked", "pause", "timeupdate", "loadedmetadata"], () => {
    if (live) follow();
  });
  const goLive = () => {
    const words = mem && mem.dataset.empty || "", now = frames.find((f) => !f.back), last = frames.filter((f) => f.back).pop();
    if (!ref) {
      for (const f of frames) {
        const img = f.pic.querySelector("img");
        f.label = f.back ? "Memory frame from " + f.secs + " before the planning step that the film shows" : "Depth frame of the head camera at the planning step that the film shows";
        f.w = DW;
        f.h = DH;
        f.cols = DC;
        f.cv = canvas(DW, DH, f.label);
        f.ctx = pen(f.cv);
        f.none = f.dead = false;
        f.pic.insertBefore(f.cv, img.nextSibling);
        let w = f.pic.querySelector(".pv2a-wait");
        if (!w && f.back && words) {
          w = document.createElement("span");
          w.className = "pv2a-wait";
          w.setAttribute("aria-hidden", "true");
          w.textContent = words;
        }
        if (w) f.pic.insertBefore(w, f.cv.nextSibling);
      }
      ref = { w: RW, h: RH, cols: RC, cv: canvas(RW, RH, "The reference at the planning step that the film shows and 1.5 seconds later, drawn as the robot at two moments in one picture") };
      ref.ctx = pen(ref.cv);
      refImg.parentNode.insertBefore(ref.cv, refImg.nextSibling);
    } else {
      for (const f of frames) {
        const w = f.pic.querySelector(".pv2a-wait");
        if (w && w.parentNode === f.pic && f.cv) f.pic.insertBefore(w, f.cv.nextSibling);
      }
    }
    for (const f of frames) {
      f.pic.classList.remove("is-empty");
      f.none = false;
      f.dead = false;
      f.b.classList.remove("is-off");
      f.b.removeAttribute("aria-disabled");
    }
    live = true;
    if (over === now) over = null;
    if (picked === now) picked = null;
    if (now && last) {
      if (now.b.tabIndex === 0) rove(last);
      if (document.activeElement === now.b) last.b.focus();
    }
    fig.classList.add("is-synced");
    step = -1;
    fit();
    follow();
    relink();
    run();
    if (!once) {
      once = true;
      window.addEventListener("resize", fit);
      if ("ResizeObserver" in window) new ResizeObserver(fit).observe(fig);
    }
  };
  const warm = () => {
    padD = { cv: canvas(DW, DH) };
    padD.ctx = pen(padD.cv);
    padD.ctx.drawImage(atlasD, 0, 0, DW, DH, 0, 0, DW, DH);
    padR = { cv: canvas(RW, RH) };
    padR.ctx = pen(padR.cv);
    padR.ctx.drawImage(atlasR, 0, 0, RW, RH, 0, 0, RW, RH);
  };
  const getPic = (url) => new Promise((ok, no) => {
    const im = new Image();
    im.decoding = "async";
    im.onload = () => ok(im);
    im.onerror = no;
    im.src = url;
  });
  const keep = (im) => typeof createImageBitmap === "function" ? createImageBitmap(im).catch(() => im) : im;
  const sameOrigin = (url) => {
    try {
      return new URL(url, location.href).origin === location.origin;
    } catch (e) {
      return true;
    }
  };
  const blobs = /* @__PURE__ */ new Map(), imgs = /* @__PURE__ */ new Map();
  const getBlob = (url) => {
    if (!blobs.has(url)) blobs.set(url, fetch(url).then((r) => {
      if (!r.ok) throw new Error(r.status);
      return r.blob();
    }).catch((e) => {
      blobs.delete(url);
      throw e;
    }));
    return blobs.get(url);
  };
  const getImg = (url) => {
    if (!imgs.has(url)) imgs.set(url, getPic(url).catch((e) => {
      imgs.delete(url);
      throw e;
    }));
    return imgs.get(url);
  };
  const ahead = (url) => sameOrigin(url) ? getBlob(url) : getImg(url);
  const decodeUrl = (url) => typeof createImageBitmap !== "function" ? getPic(url) : sameOrigin(url) ? getBlob(url).then((b) => createImageBitmap(b)) : getImg(url).then((im) => (im.decode ? im.decode().catch(() => {
  }) : Promise.resolve()).then(() => im));
  const loadAtlas = (url, alt) => decodeUrl(url).catch(() => alt ? decodeUrl(alt) : Promise.reject(new Error("atlas")));
  const local = /* @__PURE__ */ new Map();
  const keepLocal = (url) => (sameOrigin(url) ? getBlob(url).then((b) => {
    if (!local.has(url)) local.set(url, URL.createObjectURL(b));
  }) : getImg(url)).catch(() => {
  });
  const here = (url) => local.get(url) || url;
  const fetchSteps = () => {
    const c = navigator.connection, urlD = fig.dataset.depthSteps, urlR = fig.dataset.referenceSteps, probe = document.createElement("canvas");
    if (asked || REDUCED || !urlD || !urlR || !refImg || !frames.length || frames.some((f) => !f.pic.querySelector("img"))) return;
    if (typeof requestAnimationFrame !== "function" || !probe.getContext || !probe.getContext("2d")) return;
    if (c && c.saveData || navigator.deviceMemory && navigator.deviceMemory < 4) return;
    asked = true;
    const my = token;
    Promise.all([loadAtlas(urlD), loadAtlas(urlR, fig.dataset.referenceStepsAlt)]).then((a) => {
      if (my !== token) {
        a.forEach((b) => {
          if (b && b.close) b.close();
        });
        return;
      }
      atlasD = a[0];
      atlasR = a[1];
      warm();
      ready = true;
      if (played) goLive();
      fig.dispatchEvent(new CustomEvent("pv2a:atlases", { detail: { task: TASK } }));
    }).catch(() => {
    });
  };
  const prepVideo = (el) => {
    el.muted = true;
    el.defaultMuted = true;
    el.loop = true;
    el.playsInline = true;
    el.setAttribute("playsinline", "");
    el.controls = false;
    el.tabIndex = -1;
    el.disablePictureInPicture = true;
    el.setAttribute("disablepictureinpicture", "");
    el.setAttribute("disableremoteplayback", "");
    el.width = 1920;
    el.height = 1080;
  };
  const dropVideo = (el) => {
    try {
      el.pause();
      el.removeAttribute("src");
      el.load();
    } catch (e) {
    }
    el.remove();
  };
  let pending = null, spare = null, shownKey = "box";
  const makeVideo = (key, src) => {
    if (spare && spare.key === key) {
      const el2 = spare.el;
      spare = null;
      return el2;
    }
    const el = document.createElement("video");
    prepVideo(el);
    el.className = "pv2a-next";
    el.preload = "auto";
    el.src = src;
    film.insertBefore(el, v.nextSibling);
    wire(el);
    return el;
  };
  const swapIn = (n, playing, key) => {
    const old = v;
    v = n;
    pending = null;
    shownKey = key;
    if (playing) {
      n.classList.add("is-in");
      own = true;
      film.classList.add("has-frame");
      setTimeout(() => {
        if (old !== v) dropVideo(old);
        n.classList.remove("pv2a-next", "is-in");
      }, 260);
    } else {
      dropVideo(old);
      n.classList.remove("pv2a-next", "is-in");
      own = false;
      film.classList.remove("has-frame");
    }
    halves.clear();
    showProgress();
    showState();
    stand(true);
    show();
    if (playing) {
      if (!played) {
        played = true;
        if (ready) goLive();
      }
      run();
    }
    if (held || !seen || document.hidden) v.pause();
  };
  const nextFilm = (cfg) => {
    if (pending) {
      dropVideo(pending.el);
      pending = null;
    }
    if (cfg.key === shownKey) {
      if (!REDUCED && seen && !document.hidden) {
        if (!played) {
          played = true;
          if (ready) goLive();
        }
        run();
      }
      return;
    }
    const n = makeVideo(cfg.key, cfg.film), my = token;
    n.setAttribute("aria-label", cfg.filmLabel || v.getAttribute("aria-label") || "");
    if (REDUCED || held || !seen || document.hidden) {
      n.preload = REDUCED ? "none" : "metadata";
      if (REDUCED) n.poster = cfg.poster;
      swapIn(n, false, cfg.key);
      return;
    }
    pending = { key: cfg.key, el: n };
    const go = () => {
      if (my !== token) return;
      const p = n.play();
      if (p && p.catch) p.catch(() => {
        if (my === token) {
          held = true;
          swapIn(n, false, cfg.key);
        }
      });
    };
    n.addEventListener("playing", () => {
      if (my === token && pending && pending.el === n) swapIn(n, true, cfg.key);
    }, { once: true });
    if (n.readyState >= 3) go();
    else n.addEventListener("canplay", go, { once: true });
  };
  const prefetch = (cfg, withFilm) => {
    if (!cfg) return Promise.resolve();
    const stills = [cfg.refStill, cfg.first].concat(Object.values(cfg.stills || {}).map((st) => st.src)).filter(Boolean);
    if (withFilm && cfg.key !== TASK && !REDUCED && !(pending && pending.key === cfg.key) && !(spare && spare.key === cfg.key)) {
      if (spare) {
        dropVideo(spare.el);
        spare = null;
      }
      const el = document.createElement("video");
      prepVideo(el);
      el.className = "pv2a-next";
      el.preload = "auto";
      el.src = cfg.film;
      film.insertBefore(el, v.nextSibling);
      wire(el);
      spare = { key: cfg.key, el };
    }
    return Promise.all(stills.map(keepLocal)).then(() => Promise.all([ahead(cfg.depthSteps), ahead(cfg.referenceSteps).catch(() => cfg.referenceStepsAlt && ahead(cfg.referenceStepsAlt))])).catch(() => {
    });
  };
  const setTask = (cfg) => {
    if (!cfg || cfg.key === TASK) return;
    token++;
    cancelAnimationFrame(raf);
    raf = 0;
    if (atlasD && atlasD.close) atlasD.close();
    if (atlasR && atlasR.close) atlasR.close();
    atlasD = atlasR = null;
    ready = false;
    asked = false;
    played = false;
    live = false;
    step = -1;
    fig.classList.remove("is-synced");
    delete fig.dataset.step;
    TASK = cfg.key;
    LEAD = cfg.lead;
    STEPS = cfg.steps;
    FIRST = cfg.firstStep;
    LEN = cfg.len;
    NOW_T = cfg.stillT;
    fig.dataset.task = cfg.key;
    fig.dataset.depthSteps = cfg.depthSteps;
    fig.dataset.referenceSteps = cfg.referenceSteps;
    if (cfg.referenceStepsAlt) fig.dataset.referenceStepsAlt = cfg.referenceStepsAlt;
    else delete fig.dataset.referenceStepsAlt;
    const q = fig.querySelector(".pv2a-instr q");
    if (q) q.textContent = cfg.command;
    const sStep = Math.round((cfg.stillT + cfg.lead) / STEP);
    for (const f of frames) {
      const st = cfg.stills[f.back] || {}, img = f.pic.querySelector("img");
      f.stillDead = !!st.empty || sStep - f.back < cfg.firstStep;
      f.t = Math.round((cfg.stillT - f.back * STEP) * 1e4) / 1e4;
      f.pic.dataset.t = f.t.toFixed(2);
      if (img && st.src) {
        img.src = here(st.src);
        img.alt = st.alt || "";
      }
      f.pic.classList.toggle("is-empty", !!st.empty);
      if (st.empty && f.back && mem && mem.dataset.empty && !f.pic.querySelector(".pv2a-wait")) {
        const w = document.createElement("span");
        w.className = "pv2a-wait";
        w.setAttribute("aria-hidden", "true");
        w.textContent = mem.dataset.empty;
        f.pic.insertBefore(w, (f.cv || img || f.pic.firstChild).nextSibling);
      }
      if (f.cv) f.ctx.clearRect(0, 0, f.cv.width, f.cv.height);
      f.none = f.dead = false;
      f.b.classList.toggle("is-off", f.stillDead);
      if (f.stillDead) f.b.setAttribute("aria-disabled", "true");
      else f.b.removeAttribute("aria-disabled");
    }
    if (refImg) {
      refImg.src = here(cfg.refStill);
      if (cfg.refAlt) refImg.alt = cfg.refAlt;
    }
    if (ref) ref.ctx.clearRect(0, 0, ref.cv.width, ref.cv.height);
    const poster = film.querySelector(".pv2a-poster"), source = film.querySelector("picture source");
    if (poster) poster.src = here(cfg.first);
    if (source) source.srcset = cfg.poster;
    held = REDUCED;
    halves.clear();
    stand(true);
    relink();
    showState();
    nextFilm(cfg);
    if (!REDUCED) fetchSteps();
  };
  window.SIMON_PLANNER = { setTask, prefetch, get task() {
    return TASK;
  }, get step() {
    return step;
  } };
  const pics = fig.querySelector(".pv2a-see"), nav = document.getElementById("nav");
  const barH = () => nav ? nav.offsetHeight : 0;
  const ROOM = 18;
  const relink = () => {
    linked = fits && lineSeen;
    fig.classList.toggle("is-linked", linked);
    for (const f of frames) {
      const no = !fits || live && !f.back;
      f.b.disabled = no;
      f.b.hidden = no;
    }
    if (!linked) {
      over = null;
      picked = null;
    }
    show();
  };
  const measure = () => {
    const top = pics.getBoundingClientRect().top, lineBox = bar.getBoundingClientRect(), line = lineBox.bottom;
    if (lineBox.width !== lineW) {
      lineW = lineBox.width;
      stand(true);
    }
    fits = line + ROOM - top <= vh() - barH() - 8;
    for (const f of frames) {
      const d = line - f.pic.getBoundingClientRect().bottom;
      f.b.style.scrollMarginBottom = fits && d + ROOM > 0 ? Math.ceil(d + ROOM) + "px" : "";
    }
    relink();
  };
  let watcher = null, edge = "";
  const watch = () => {
    const top = barH() + 32, bottom = under(), key = top + "/" + bottom;
    if (key === edge) return;
    edge = key;
    if (watcher) watcher.disconnect();
    watcher = new IntersectionObserver((es) => {
      for (const e of es) lineSeen = e.isIntersecting && e.intersectionRatio >= 0.5;
      relink();
    }, { rootMargin: "-" + top + "px 0px -" + bottom + "px 0px", threshold: 0.5 });
    watcher.observe(bar);
  };
  wire(v);
  if (IO) {
    watchFilm();
    window.addEventListener("resize", watchFilm);
    if (!REDUCED) {
      const aheadPx = () => Math.round(1.5 * (window.innerHeight || 900));
      const isNear = () => {
        const r = film.getBoundingClientRect(), h = window.innerHeight || 900, a = aheadPx();
        return r.bottom > -a && r.top < h + a;
      };
      let started = false;
      const start = () => {
        if (started || document.readyState !== "complete" || !isNear()) return;
        started = true;
        near.disconnect();
        fetchFilm();
        fetchSteps();
      };
      const near = new IntersectionObserver((es) => {
        if (es.some((e) => e.isIntersecting)) start();
      }, { rootMargin: aheadPx() + "px 0px" });
      near.observe(film);
      if (document.readyState === "complete") requestAnimationFrame(start);
      else window.addEventListener("load", () => requestAnimationFrame(start), { once: true });
    }
  }
  showState();
  if (!IO || !bar || !pics || !frames.length) return;
  const layout = () => {
    watchFilm();
    watch();
    measure();
  };
  layout();
  if ("ResizeObserver" in window) new ResizeObserver(layout).observe(fig);
  window.addEventListener("resize", layout);
})();
