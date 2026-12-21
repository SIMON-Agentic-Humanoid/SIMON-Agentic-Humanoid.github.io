(() => {
  "use strict";
  const DATA = window.SIMON_LESSONS, box = document.getElementById("learningLessons");
  if (!DATA || !box) return;
  const MEDIA = "media/learning/";
  const cards = [...document.querySelectorAll("[data-learning-session]")];
  const frame = document.getElementById("learningFrame");
  const REDUCED = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const sr = (text) => el("span", "sr-only", text);
  const int = (v) => Number.isInteger(v);
  const mm = (m) => (Math.round(m * 10) / 10).toFixed(1);
  const nb = (s) => String(s == null ? "" : s).replace(/(\d) (?=(?:s|cm|mm|m|deg|min)\b)/g, "$1 ");
  const NS = "http://www.w3.org/2000/svg";
  const PATHS = { prev: "M9.75 3.5 5.25 8l4.5 4.5", next: "M6.25 3.5 10.75 8l-4.5 4.5", arrow: "M2.5 8h11M9.5 4l4 4-4 4", out: "M5.25 10.75l5.5-5.5M6.25 5.25h4.5v4.5", ok: "M3.4 8.5l3.1 3 6.1-6.7", no: "M4.4 4.4l7.2 7.2M11.6 4.4l-7.2 7.2", dot: "M8 5.3a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4z", play: "M5.6 3.4v9.2L12.8 8z", pause: "M4.9 3.6h2.2v8.8H4.9zM8.9 3.6h2.2v8.8H8.9z", fix: "M12.9 9.9a5.2 5.2 0 1 1-1.3-5.2l1.7 1.7M13.3 2.9v3.7H9.6", skill: "M8 2.2l1.6 4.2 4.2 1.6-4.2 1.6L8 13.8l-1.6-4.2L2.2 8l4.2-1.6z", finding: "M11.2 7a4.2 4.2 0 1 1-8.4 0 4.2 4.2 0 0 1 8.4 0zM10.1 10.1l3.4 3.4" };
  const icon = (name, solid) => {
    const s = document.createElementNS(NS, "svg"), p = document.createElementNS(NS, "path");
    s.setAttribute("viewBox", "0 0 16 16");
    s.setAttribute("aria-hidden", "true");
    s.setAttribute("focusable", "false");
    s.setAttribute("class", "lsm-ic" + (solid ? " lsm-ic--solid" : ""));
    p.setAttribute("d", PATHS[name]);
    s.append(p);
    return s;
  };
  const KIND = { fix: { word: "Fix", gloss: "failed, then worked", why: "Why it failed", src: "SIMON’s diagnosis" }, skill: { word: "New skill", gloss: "a new operation", why: "What it is for" }, finding: { word: "Finding", gloss: "a lesson from one attempt", why: "What happened" } };
  const kindOf = (L) => KIND[L.kind] ? L.kind : L.clips.length > 1 ? "fix" : "finding";
  const MARK = { fail: { cls: "no", icon: "no", word: "Failed" }, ok: { cls: "ok", icon: "ok", word: "Worked" }, info: { cls: "info", icon: "dot", word: "" } };
  const markOf = (c) => MARK[c.mark] || MARK.info;
  const outcome = (r) => r.ok ? "done" : "not done";
  const kindLabel = (k, tag) => {
    const s = el(tag || "span", "lsm-kind is-" + k);
    s.append(icon(k), document.createTextNode(KIND[k].word));
    return s;
  };
  let key = null, idx = 0, S = null, ui = null, live = [], jumps = 0;
  const picked = {};
  const activeKey = () => {
    const c = cards.find((c2) => c2.getAttribute("aria-selected") === "true");
    return c ? c.dataset.learningSession : null;
  };
  const trackIx = (L) => int(L.track) && S.tracks[L.track] ? L.track : -1;
  const trackOf = (L) => S.tracks[trackIx(L)] || null;
  const runOf = (L, c) => {
    const T = trackOf(L);
    return T && int(c.run) && T.runs[c.run] || null;
  };
  const lastClip = (L) => L.clips[L.clips.length - 1];
  const start = (v) => {
    if (!v.getAttribute("src")) v.src = v.dataset.src;
    const p = v.play();
    if (p && p.catch) p.catch(() => {
    });
  };
  const wanted = (v) => v._seen && (REDUCED ? v.dataset.go === "1" : v.dataset.held !== "1");
  const sync = () => {
    for (const v of live) {
      if (wanted(v)) start(v);
      else v.pause();
    }
  };
  let raf = 0;
  const tick = () => {
    raf = 0;
    let any = false;
    for (const v of live) {
      if (v.duration && !v._drag) v._show(v.currentTime / v.duration);
      if (!v.paused) any = true;
    }
    if (any) raf = requestAnimationFrame(tick);
  };
  const run = () => {
    if (!raf) raf = requestAnimationFrame(tick);
  };
  const seen = "IntersectionObserver" in window ? new IntersectionObserver((es) => {
    for (const e of es) if (e.target._video) e.target._video._seen = e.isIntersecting;
    sync();
  }, { threshold: 0.2 }) : null;
  function wake(p) {
    for (const c of p.clips) {
      if (!c.v.getAttribute("poster")) c.v.poster = c.v.dataset.poster;
      c.v._seen = !seen;
      if (seen) seen.observe(c.frame);
    }
    live = p.clips.map((c) => c.v);
    sync();
  }
  function rest(p) {
    for (const c of p.clips) {
      if (seen) seen.unobserve(c.frame);
      c.v._seen = false;
      c.v.pause();
      delete c.v.dataset.held;
      delete c.v.dataset.go;
      c.hold(REDUCED);
      if (c.v.getAttribute("src")) {
        c.v.removeAttribute("src");
        c.v.load();
      }
      c.v._bar.style.transform = "";
      if (c.v._show) c.v._show(0);
    }
  }
  const vvTop = () => window.visualViewport ? Math.round(window.visualViewport.offsetTop) : 0;
  function openMoment(tag, second) {
    if (!frame || !S) return;
    frame.src = `al/${S.dir}/index.html?embed=1&m=${++jumps}#${tag || S.tag}@${second}`;
    const panel = document.getElementById("learning-panel") || frame, tools = document.querySelector(".session-toolbar"), task = document.getElementById("taskDefPanel");
    const head = tools && (!task || task.hidden) ? tools : panel;
    let y = 0;
    for (let e = head; e; e = e.offsetParent) y += e.offsetTop;
    window.scrollTo({ top: y - 68 - vvTop(), behavior: REDUCED ? "auto" : "smooth" });
  }
  function headUp() {
    const bar = document.querySelector(".nav"), h = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-h")) || (bar ? bar.offsetHeight : 0);
    window.scrollTo({ top: box.getBoundingClientRect().top + window.scrollY - h - 10 - vvTop(), behavior: REDUCED ? "auto" : "smooth" });
  }
  function clip(L, c) {
    const M = markOf(c);
    const fig = el("figure", "lsm-clip"), fr = el("div", "lsm-frame");
    const v = el("video");
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.preload = "none";
    v.tabIndex = -1;
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");
    v.disableRemotePlayback = true;
    v.setAttribute("disableremoteplayback", "");
    v.disablePictureInPicture = true;
    v.setAttribute("disablepictureinpicture", "");
    v.dataset.poster = MEDIA + c.clip + ".jpg";
    v.dataset.src = MEDIA + c.clip + ".mp4";
    v.setAttribute("aria-label", `${c.label}${M.word ? ", " + M.word.toLowerCase() : ""}: ${c.what}`);
    const tag = el("span", "glass lsm-tag"), mark2 = el("i", M.cls);
    mark2.append(icon(M.icon, M.icon === "dot"));
    tag.append(mark2, el("b", null, c.label));
    if (M.word) tag.append(el("em", null, M.word));
    const tog = el("button", "lsm-toggle");
    tog.type = "button";
    const state = el("span", "glass lsm-state");
    state.setAttribute("aria-hidden", "true");
    state.append(icon("pause", true), icon("play", true));
    const hold = (held) => {
      fr.classList.toggle("is-held", held);
      tog.setAttribute("aria-label", `${held ? "Play" : "Pause"} the clip of ${c.label}`);
    };
    tog.addEventListener("click", () => {
      if (v.paused) {
        delete v.dataset.held;
        v.dataset.go = "1";
        v._seen = true;
        start(v);
        hold(false);
      } else {
        v.dataset.held = "1";
        delete v.dataset.go;
        v.pause();
        hold(true);
      }
    });
    hold(REDUCED);
    const prog = el("span", "lsm-prog"), bar = el("i"), knob = el("b", "lsm-knob");
    prog.append(bar, knob);
    v._bar = bar;
    v.addEventListener("playing", run);
    prog.setAttribute("role", "slider");
    prog.tabIndex = 0;
    prog.setAttribute("aria-label", `Position in the clip of ${c.label}`);
    prog.setAttribute("aria-valuemin", "0");
    prog.setAttribute("aria-valuemax", "100");
    prog.setAttribute("aria-valuenow", "0");
    const mmss = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
    v._show = (f) => {
      f = Math.min(1, Math.max(0, f || 0));
      bar.style.transform = `scaleX(${f})`;
      knob.style.left = 100 * f + "%";
      prog.setAttribute("aria-valuenow", String(Math.round(100 * f)));
      if (v.duration) prog.setAttribute("aria-valuetext", `${mmss(f * v.duration)} of ${mmss(v.duration)}`);
    };
    const when = (fn) => {
      if (!v.getAttribute("src")) {
        v.src = v.dataset.src;
        v.preload = "auto";
      }
      if (v.readyState >= 1 && v.duration) fn();
      else v.addEventListener("loadedmetadata", fn, { once: true });
    };
    const seekFrac = (f) => {
      f = Math.min(1, Math.max(0, f));
      v._show(f);
      when(() => {
        v.currentTime = f * v.duration;
        v._show(f);
      });
    };
    const fracAt = (x) => {
      const r = prog.getBoundingClientRect();
      return r.width ? (x - r.left) / r.width : 0;
    };
    let wasOn = false;
    prog.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      v._drag = true;
      wasOn = !v.paused;
      v.pause();
      prog.classList.add("is-drag");
      try {
        prog.setPointerCapture(e.pointerId);
      } catch (err) {
      }
      seekFrac(fracAt(e.clientX));
    });
    prog.addEventListener("pointermove", (e) => {
      if (v._drag) seekFrac(fracAt(e.clientX));
    });
    const drop = () => {
      if (!v._drag) return;
      v._drag = false;
      prog.classList.remove("is-drag");
      if (wasOn && v.dataset.held !== "1") start(v);
    };
    prog.addEventListener("pointerup", drop);
    prog.addEventListener("pointercancel", drop);
    prog.addEventListener("lostpointercapture", drop);
    prog.addEventListener("click", (e) => e.stopPropagation());
    prog.addEventListener("keydown", (e) => {
      const k = e.key;
      if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "PageUp", "PageDown"].includes(k)) return;
      e.preventDefault();
      when(() => {
        const d = v.duration, step = e.shiftKey || k.startsWith("Page") ? 5 : 1;
        let t = v.currentTime;
        if (k === "Home") t = 0;
        else if (k === "End") t = Math.max(0, d - 0.05);
        else t += k === "ArrowRight" || k === "ArrowUp" || k === "PageUp" ? step : -step;
        v.currentTime = Math.min(d, Math.max(0, t));
        v._show(v.currentTime / d);
      });
    });
    v.addEventListener("seeked", () => {
      if (v.duration && !v._drag) v._show(v.currentTime / v.duration);
    });
    const speed = el("span", "glass lsm-speed", "1×");
    speed.append(sr(" (real time)"));
    fr.append(v, tog, tag, speed, state, prog);
    fr._video = v;
    const cap = el("figcaption");
    cap.append(el("span", "lsm-what", nb(c.what)), document.createTextNode(" "));
    if (Number.isFinite(c.s)) {
      const go = el("button", "lsm-open");
      go.type = "button";
      go.append(el("span", null, "Open in the session"), icon("out"));
      go.setAttribute("aria-label", `Open in the session: ${c.label}`);
      go.addEventListener("click", () => openMoment(L.tag, c.s));
      cap.append(go);
    }
    fig.append(fr, cap);
    return { fig, frame: fr, v, hold };
  }
  const row = (cls, head, extra, text, quote) => {
    const r = el("div", "lsm-row lsm-row--" + cls), h = el("h4", null, head);
    if (extra) h.append(extra);
    if (quote) {
      const q = el("blockquote");
      q.append(el("p", null, nb(text)));
      r.append(h, q);
    } else r.append(h, el("p", null, nb(text)));
    return r;
  };
  function place(animate) {
    if (!ui || !ui.tablist.offsetWidth) return;
    const tl = ui.tablist, R = tl.getBoundingClientRect(), n = ui.tabs.length;
    ui.tabs.forEach((t, j) => t.classList.toggle("is-end", j === n - 1 || ui.tabs[j + 1].offsetTop > t.offsetTop + 4));
    const card = ui.tabs[idx].querySelector(".lsm-ms-card").getBoundingClientRect();
    if (!animate) tl.classList.add("is-still");
    ui.thumb.style.transform = `translate(${card.left - R.left + tl.scrollLeft}px, ${card.top - R.top + tl.scrollTop}px)`;
    ui.thumb.style.width = card.width + "px";
    ui.thumb.style.height = card.height + "px";
    if (!animate) {
      void tl.offsetWidth;
      tl.classList.remove("is-still");
    }
  }
  function reveal(animate) {
    const tl = ui.tablist, room = tl.scrollWidth - tl.clientWidth;
    if (room < 2) return;
    const left = Math.max(0, Math.min(room, ui.tabs[idx].offsetLeft - parseFloat(getComputedStyle(tl).paddingLeft || 0)));
    if (Math.abs(left - tl.scrollLeft) > 1) tl.scrollTo({ left, behavior: animate ? "smooth" : "auto" });
  }
  function rising(t) {
    const blocks = [], out = [];
    for (const v of t) {
      let b = { s: v, n: 1 };
      while (blocks.length && blocks[blocks.length - 1].s / blocks[blocks.length - 1].n > b.s / b.n) {
        const p = blocks.pop();
        b = { s: p.s + b.s, n: p.n + b.n };
      }
      blocks.push(b);
    }
    for (const b of blocks) for (let k = 0; k < b.n; k++) out.push(b.s / b.n);
    return out;
  }
  function spread(xs, gaps, lo, hi) {
    const n = xs.length;
    if (!n) return [];
    let c = [0];
    for (let i = 1; i < n; i++) c.push(c[i - 1] + gaps[i]);
    const room = Math.max(0, hi - lo);
    if (c[n - 1] > room) {
      const k = room / c[n - 1];
      c = c.map((v) => v * k);
    }
    const top = hi - c[n - 1];
    return rising(xs.map((x, i) => x - c[i])).map((y, i) => Math.max(lo, Math.min(top, y)) + c[i]);
  }
  const GAP = 12, REACH = 14;
  function layout() {
    if (!ui || !ui.map.offsetWidth) return;
    for (const ln of ui.lanes) {
      const W = ln.plot.clientWidth, n = ln.btns.length;
      if (!W || !n) continue;
      const at = ln.T.runs.map((r) => Math.max(0, Math.min(1, r.min / ln.T.minutes || 0)) * W), order = at.map((_, i) => i).sort((a, b) => at[a] - at[b] || a - b);
      const least = Math.max(1, Math.min(GAP, Math.floor(W / Math.max(1, n - 1)))), p = spread(order.map((i) => at[i]), order.map(() => GAP), 0, W).map(Math.round);
      for (let k = 1; k < n; k++) p[k] = Math.max(p[k], p[k - 1] + least);
      if (p[n - 1] > Math.floor(W)) {
        p[n - 1] = Math.floor(W);
        for (let k = n - 2; k >= 0; k--) p[k] = Math.min(p[k], p[k + 1] - least);
      }
      const x0 = ln.plot.getBoundingClientRect().left, off = x0 - Math.round(x0);
      ln.pos = [];
      order.forEach((i, k) => {
        const b = ln.btns[i], half = b.offsetWidth / 2, gl = k ? p[k] - p[k - 1] : 2 * REACH, gr = k < n - 1 ? p[k + 1] - p[k] : 2 * REACH;
        ln.pos[i] = p[k] - off;
        b.style.left = p[k] - off + "px";
        b.style.setProperty("--hl", Math.max(0, Math.min(REACH, gl - Math.floor(gl / 2)) - half) + "px");
        b.style.setProperty("--hr", Math.max(0, Math.min(REACH, Math.floor(gr / 2)) - half) + "px");
      });
      if (ln.flags.length) {
        const fs = ln.flags.slice().sort((a, b) => ln.pos[a.ri] - ln.pos[b.ri]), w = fs.map((f) => f.el.offsetWidth);
        const q = spread(fs.map((f) => ln.pos[f.ri]), fs.map((f, k) => k ? (w[k - 1] + w[k]) / 2 + 3 : 0), w[0] / 2 - 6, W - w[w.length - 1] / 2 + 6);
        fs.forEach((f, k) => {
          f.el.style.left = q[k] + "px";
        });
      }
    }
    joins();
  }
  function joins() {
    ui.lanes.forEach((ln, ti) => {
      const on = ui.on && ui.on.ti === ti ? ui.on.runs : [], show2 = on.length > 1 && !!ln.pos;
      ln.span.classList.toggle("is-on", show2);
      if (!show2) return;
      const xs = on.map((r) => ln.pos[r]), a = Math.min(...xs), b = Math.max(...xs);
      ln.span.style.left = a + "px";
      ln.span.style.width = b - a + "px";
    });
  }
  function mark() {
    const L = S.lessons[idx], ti0 = trackIx(L), on = ti0 < 0 ? [] : [...new Set(L.clips.map((c) => c.run).filter((r) => int(r) && S.tracks[ti0].runs[r]))];
    ui.on = { ti: ti0, runs: on };
    ui.runs.forEach((btns, ti) => btns.forEach((b, ri) => b.classList.toggle("is-mark", ti === ti0 && on.includes(ri))));
    ui.flags.forEach((f, j) => {
      if (f) f.classList.toggle("is-on", j === idx);
    });
    ui.map.classList.toggle("has-on", ti0 >= 0);
    ui.rows.forEach((r, ti) => {
      r.classList.toggle("is-on", ti === ti0);
      ui.names[ti].firstChild.textContent = ti === ti0 && S.tracks.length > 1 ? "Track of the open milestone: " : "";
    });
    if (ui.flat.length && !ui.map.contains(document.activeElement)) rove(on.length ? ui.flat.indexOf(ui.runs[ti0][on[on.length - 1]]) : 0);
    joins();
  }
  function rove(i) {
    ui.flat.forEach((b, j) => {
      b.tabIndex = j === i ? 0 : -1;
    });
  }
  function tipShow(b, r) {
    const tip = ui.tip, m = el("i", r.ok ? "ok" : "no");
    m.append(icon(r.ok ? "ok" : "no"));
    const act = el("em");
    act.append(document.createTextNode("Open in the session"), icon("out"));
    tip.replaceChildren(m, el("b", null, r.label), el("span", null, `${outcome(r)} · ${mm(r.min)} min`), act);
    tip.classList.add("is-on");
    const mr = ui.map.getBoundingClientRect(), br = b.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, edge = 8;
    const cx = br.left + br.width / 2 - mr.left, x = Math.round(Math.max(edge, Math.min(mr.width - w - edge, cx - w / 2))), y = Math.round(br.top - mr.top - h - 9);
    tip.style.transform = `translate(${x}px, ${y}px)`;
    tip.style.setProperty("--nub", Math.max(12 - w / 2, Math.min(w / 2 - 12, cx - x - w / 2)) + "px");
  }
  let armed = null;
  const tipHide = () => {
    armed = null;
    if (ui) ui.tip.classList.remove("is-on");
  };
  document.addEventListener("pointerdown", (e) => {
    if (armed && !(e.target instanceof Element && e.target.closest(".lsm-run"))) tipHide();
  }, { passive: true });
  function buildMap() {
    const map = el("div", "lsm-map" + (S.tracks.length > 1 ? " is-multi" : "")), tip = el("div", "lsm-tip"), legend = el("div", "lsm-legend");
    const maxMin = Math.max(1, ...S.tracks.map((T) => T.minutes));
    const runs = [], lanes = [], rows = [], names = [], flat = [], flags = S.lessons.map(() => null);
    map.setAttribute("role", "toolbar");
    map.setAttribute("aria-label", "Every attempt of the session, in order. Arrow keys move between attempts; Enter opens one in the session viewer.");
    tip.setAttribute("aria-hidden", "true");
    map.hidden = !S.tracks.length;
    S.tracks.forEach((T, ti) => {
      const r = el("div", "lsm-track"), name = el("span", "lsm-track-name"), lane = el("div", "lsm-lane"), plot = el("div", "lsm-plot");
      name.append(sr(""));
      if (T.name) name.append(el("b", null, T.name), document.createTextNode(` · ${T.runs.length} attempts`));
      else name.append(document.createTextNode(`All ${T.runs.length} attempts`));
      const share = T.minutes / maxMin * 100, span = el("i", "lsm-span");
      plot.style.width = share + "%";
      plot.append(el("i", "lsm-base"), span);
      const btns = T.runs.map((one) => {
        const b = el("button", `lsm-run ${one.ok ? "ok" : "no"} ${one.kind === "stage" ? "is-stage" : "is-full"}`);
        b.type = "button";
        b.tabIndex = -1;
        b.style.left = one.min / T.minutes * 100 + "%";
        b.setAttribute("aria-label", `${T.name ? T.name + ", " : ""}${one.label}: ${outcome(one)}, ${mm(one.min)} min${one.kind === "stage" ? ", one stage only" : ""}. Open in the session.`);
        let finger = false;
        b.addEventListener("pointerdown", (e) => {
          finger = e.pointerType === "touch";
        });
        b.addEventListener("click", () => {
          const byFinger = finger;
          finger = false;
          if (byFinger && armed !== b) {
            tipShow(b, one);
            armed = b;
            return;
          }
          tipHide();
          openMoment(T.tag, one.s);
        });
        b.addEventListener("mouseenter", () => tipShow(b, one));
        b.addEventListener("mouseleave", tipHide);
        b.addEventListener("focus", () => {
          rove(flat.indexOf(b));
          if (b.matches(":focus-visible")) tipShow(b, one);
        });
        b.addEventListener("blur", tipHide);
        plot.append(b);
        flat.push(b);
        return b;
      });
      const at = {}, lf = [];
      S.lessons.forEach((L, i) => {
        const c = lastClip(L), ri = c ? c.run : null;
        if (trackIx(L) === ti && int(ri) && T.runs[ri]) (at[ri] = at[ri] || []).push(i);
      });
      for (const ri of Object.keys(at)) {
        const f = el("span", "lsm-flag");
        f.setAttribute("aria-hidden", "true");
        f.style.left = T.runs[ri].min / T.minutes * 100 + "%";
        for (const i of at[ri]) {
          const b = flags[i] = el("b", null, String(i + 1));
          b.addEventListener("click", () => select(i));
          f.append(b);
        }
        plot.append(f);
        lf.push({ el: f, ri: +ri });
      }
      plot.append(el("span", "lsm-end", `${T.minutes} min`));
      lane.append(plot);
      r.append(name, lane);
      map.append(r);
      runs.push(btns);
      rows.push(r);
      names.push(name);
      lanes.push({ T, plot, btns, span, flags: lf, pos: null });
    });
    const lg = (cls, text) => {
      const s = el("span");
      s.append(el("i", "lsm-dot " + cls), document.createTextNode(text));
      return s;
    };
    legend.setAttribute("aria-hidden", "true");
    legend.style.setProperty("--rows", S.tracks.length);
    legend.append(lg("ok is-full", "done"), lg("no is-full", "not done"));
    if (S.tracks.some((T) => T.runs.some((r) => r.kind === "stage"))) legend.append(lg("ok is-stage", "one stage only"));
    map.append(legend, tip);
    map.addEventListener("keydown", (e) => {
      const i = flat.indexOf(document.activeElement);
      if (i < 0) return;
      let j = null;
      if (e.key === "ArrowRight") j = Math.min(flat.length - 1, i + 1);
      else if (e.key === "ArrowLeft") j = Math.max(0, i - 1);
      else if (e.key === "Home") j = 0;
      else if (e.key === "End") j = flat.length - 1;
      if (j == null) return;
      e.preventDefault();
      flat[j].focus();
    });
    return { map, tip, runs, lanes, rows, names, flat, flags };
  }
  function select(i, opt) {
    const n = S.lessons.length, o = opt || {}, still = !!o.instant || REDUCED;
    i = Math.max(0, Math.min(n - 1, i | 0));
    const from = idx, was = ui.panels[idx], now = ui.panels[i];
    idx = i;
    picked[key] = i;
    let first = i;
    while (first > 0 && ui.seg[first - 1] === ui.seg[i]) first--;
    ui.tabs.forEach((t, j) => {
      t.setAttribute("aria-selected", String(j === i));
      t.tabIndex = j === i ? 0 : -1;
      t.style.setProperty("--d", (still ? 0 : Math.max(0, i >= from ? j - from : from - 1 - j) * 0.07) + "s");
      t.classList.toggle("is-past", j >= first && j < i);
      if (t._seg) t._seg.classList.toggle("is-on", ui.seg[j] === ui.seg[i]);
    });
    if (was !== now || !now.el.classList.contains("is-on")) {
      if (was && was !== now) {
        rest(was);
        was.el.classList.remove("is-on");
      }
      now.el.classList.add("is-on");
      wake(now);
    }
    ui.prev.setAttribute("aria-disabled", String(i === 0));
    ui.next.setAttribute("aria-disabled", String(i === n - 1));
    const L = S.lessons[i];
    ui.countSeen.textContent = `${i + 1} / ${n}`;
    ui.countSaid.textContent = `Milestone ${i + 1} of ${n}, ${KIND[kindOf(L)].word}: ${L.tab}`;
    const gone = i === 0 && document.activeElement === ui.pgPrev || i === n - 1 && document.activeElement === ui.pgNext;
    ui.pgPrev.hidden = i === 0;
    ui.pgNext.hidden = i === n - 1;
    ui.pgPrev.setAttribute("aria-label", i ? `Previous milestone: ${S.lessons[i - 1].tab}` : "Previous milestone");
    ui.pgTitle.textContent = i < n - 1 ? nb(S.lessons[i + 1].tab) : "";
    ui.pgNext.setAttribute("aria-label", i < n - 1 ? `Next milestone: ${S.lessons[i + 1].tab}` : "Next milestone");
    if (gone) ui.tabs[i].focus({ preventScroll: true });
    mark();
    reveal(!still);
    place(!still);
    if (o.focus) ui.tabs[i].focus();
  }
  function render(k, i) {
    if (ui) {
      for (const p of ui.panels) rest(p);
      if (ui.ro) ui.ro.disconnect();
    }
    live = [];
    ui = null;
    key = k;
    S = DATA.sessions[k];
    if (!S || !S.lessons || !S.lessons.length) {
      S = null;
      box.hidden = true;
      box.replaceChildren();
      return;
    }
    if (!Array.isArray(S.tracks)) S = Object.assign({}, S, { tracks: [] });
    const n = S.lessons.length;
    const head = el("div", "lsm-head"), title = el("div", "lsm-title"), kinds = el("ul", "lsm-kinds"), step = el("div", "lsm-step");
    title.append(el("h3", null, "Milestones"), el("p", null, `${S.label} · what SIMON learned, in order`));
    kinds.setAttribute("aria-label", "Kinds of milestone");
    for (const kk of Object.keys(KIND)) {
      const li = el("li");
      li.append(kindLabel(kk), sr(": "), el("span", null, KIND[kk].gloss));
      kinds.append(li);
    }
    const nav = (dir, label) => {
      const b = el("button", "lsm-nav");
      b.type = "button";
      b.setAttribute("aria-label", label);
      b.append(icon(dir));
      b.addEventListener("click", () => {
        if (b.getAttribute("aria-disabled") !== "true") select(idx + (dir === "next" ? 1 : -1));
      });
      return b;
    };
    const prev = nav("prev", "Previous milestone"), next = nav("next", "Next milestone"), count = el("span", "lsm-count");
    const countSeen = el("span"), countSaid = sr("");
    countSeen.setAttribute("aria-hidden", "true");
    count.setAttribute("aria-live", "polite");
    count.append(countSeen, countSaid);
    step.setAttribute("role", "group");
    step.setAttribute("aria-label", "Step through the milestones");
    step.append(prev, count, next);
    step.hidden = n < 2;
    head.append(title, kinds, step);
    const rail = el("div", "lsm-rail"), tablist = el("div", "lsm-tabs"), thumb = el("span", "lsm-thumb");
    tablist.setAttribute("role", "tablist");
    tablist.setAttribute("aria-label", "Milestones of this session");
    tablist.setAttribute("aria-orientation", "horizontal");
    tablist.style.setProperty("--n", n);
    tablist.dataset.n = n > 6 ? "many" : n;
    thumb.setAttribute("aria-hidden", "true");
    tablist.append(thumb);
    rail.append(tablist);
    const seg = S.lessons.map(trackIx), multi = S.tracks.length > 1;
    tablist.classList.toggle("is-multi", multi);
    const stage = el("div", "lsm-stage"), tabs = [], panels = [];
    S.lessons.forEach((L, j) => {
      const K = kindOf(L), meta = KIND[K], T = trackOf(L), two = L.clips.length > 1;
      const t = el("button", "lsm-ms is-" + K);
      t.type = "button";
      t.id = "lsmTab" + j;
      t.setAttribute("role", "tab");
      t.setAttribute("aria-controls", "lsmPanel" + j);
      const fit = el("span", "lsm-ms-fit"), card = el("span", "lsm-ms-card"), num = el("span", "lsm-ms-num"), runs = el("span", "lsm-ms-runs"), when = el("span", "lsm-ms-when");
      num.append(sr("Milestone "), document.createTextNode(String(j + 1)), sr(": "));
      const kind = kindLabel(K);
      kind.classList.add("lsm-ms-kind");
      kind.append(sr(". "));
      if (T && T.name) runs.append(el("span", "lsm-ms-track", T.name), sr(": "));
      L.clips.forEach((c, ci) => {
        const r = runOf(L, c), one = el("span");
        const state = two ? c.mark === "ok" ? "ok" : "no" : r ? r.ok ? "ok" : "no" : c.mark === "ok" ? "ok" : c.mark === "fail" ? "no" : "na";
        if (two && ci > 0) {
          runs.append(sr(", then "));
          one.append(icon("arrow"));
        }
        one.append(el("i", "lsm-dot " + state), document.createTextNode(r ? r.label : c.label));
        runs.append(one, sr(two ? state === "ok" ? " worked" : " failed" : r ? ` (${outcome(r)})` : ""));
      });
      runs.append(sr(". "));
      if (Number.isFinite(L.min)) when.append(document.createTextNode(`${mm(L.min)} min`), sr(" into the session."));
      card.append(num, kind, el("span", "lsm-ms-title", nb(L.tab)), sr(". "), runs);
      fit.append(card);
      t.append(el("span", "lsm-ms-node"), fit, when);
      if (multi) {
        if (j < n - 1 && seg[j + 1] !== seg[j]) t.classList.add("is-cut");
        if ((j === 0 || seg[j - 1] !== seg[j]) && T && T.name) {
          t._seg = el("span", "lsm-ms-seg", T.name);
          t._seg.setAttribute("aria-hidden", "true");
          t.classList.add("is-start");
          t.append(t._seg);
        }
      }
      t.addEventListener("click", () => select(j));
      tablist.append(t);
      tabs.push(t);
      const p = el("div", "lsm-panel is-" + K), media = el("div", "lsm-media lsm-media--" + (two ? "two" : "one")), text = el("div", "lsm-text");
      p.id = "lsmPanel" + j;
      p.setAttribute("role", "tabpanel");
      p.setAttribute("aria-labelledby", "lsmTab" + j);
      const clips = L.clips.slice(0, 2).map((c) => clip(L, c));
      if (two) {
        const arrow = el("span", "lsm-arrow"), chip = el("i");
        chip.append(icon("arrow"));
        arrow.setAttribute("aria-hidden", "true");
        arrow.append(chip);
        media.append(clips[0].fig, arrow, clips[1].fig);
      } else media.append(clips[0].fig);
      text.append(row("why", meta.why, meta.src ? el("span", "lsm-src", meta.src) : null, L.why));
      const keyPill = el("span", "lsm-key");
      keyPill.append(sr("lesson "), document.createTextNode(L.key || ""));
      text.append(row("learned", "What SIMON learned", L.key ? keyPill : null, L.learned, true));
      if (L.changed) {
        const more = el("details", "lsm-more"), sum = el("summary");
        sum.append(icon("next"), el("span", null, "What changed"));
        more.append(sum, el("p", null, nb(L.changed)));
        text.append(more);
      }
      if (L.note) text.append(el("p", "lsm-note", nb(L.note)));
      p.append(media, text);
      stage.append(p);
      panels.push({ el: p, clips });
    });
    tablist.addEventListener("keydown", (e) => {
      let j = null;
      if (e.key === "ArrowRight") j = Math.min(n - 1, idx + 1);
      else if (e.key === "ArrowLeft") j = Math.max(0, idx - 1);
      else if (e.key === "Home") j = 0;
      else if (e.key === "End") j = n - 1;
      if (j == null) return;
      e.preventDefault();
      select(j, { focus: true });
    });
    const pager = el("div", "lsm-pager"), pgPrev = el("button", "lsm-pg lsm-pg--prev"), pgNext = el("button", "lsm-pg lsm-pg--next"), pgText = el("span"), pgTitle = el("b");
    pgPrev.type = "button";
    pgNext.type = "button";
    pager.hidden = n < 2;
    pgPrev.append(icon("prev"), el("span", null, "Previous"));
    pgText.append(document.createTextNode("Next: "), pgTitle);
    pgNext.append(pgText, icon("next"));
    pgPrev.addEventListener("click", () => {
      select(idx - 1);
      headUp();
    });
    pgNext.addEventListener("click", () => {
      select(idx + 1);
      headUp();
    });
    pager.append(pgPrev, pgNext);
    const m = buildMap();
    ui = Object.assign(m, { tablist, thumb, tabs, panels, seg, prev, next, countSeen, countSaid, pgPrev, pgNext, pgTitle, on: null, ro: null });
    const swap = !REDUCED && !box.hidden && box.childElementCount > 0;
    box.replaceChildren(head, rail, stage, pager, m.map, el("p", "lsm-foot", DATA.footnote));
    box.hidden = false;
    if (swap) {
      box.classList.add("is-fresh");
      void box.offsetWidth;
      box.classList.remove("is-fresh");
    }
    idx = Math.max(0, Math.min(n - 1, i | 0));
    layout();
    select(idx, { instant: true });
    if ("ResizeObserver" in window) {
      ui.ro = new ResizeObserver(() => {
        reveal(false);
        place(false);
        layout();
      });
      ui.ro.observe(tablist);
      ui.ro.observe(m.map);
    }
  }
  const show = (k, i) => {
    try {
      render(k, i);
    } catch (e) {
      ui = null;
      live = [];
      S = null;
      box.hidden = true;
      box.replaceChildren();
      if (window.console) console.warn('Milestones: session "' + k + '" not shown', e);
    }
  };
  const follow = () => {
    const k = activeKey();
    if (k && k !== key) show(k, picked[k] || 0);
  };
  for (const c of cards) new MutationObserver(follow).observe(c, { attributes: true, attributeFilter: ["aria-selected"] });
  box.setAttribute("role", "region");
  box.setAttribute("aria-label", "Milestones of the selected session");
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => {
    place(false);
    layout();
  });
  window.addEventListener("resize", () => layout());
  show(activeKey() || "fridge", 0);
})();
