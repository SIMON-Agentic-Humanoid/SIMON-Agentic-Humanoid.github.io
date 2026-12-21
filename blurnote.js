(() => {
  "use strict";
  const LONG = "Background blurred: this apartment is temporarily confidential under company policy. We expect to remove the blur in mid-January 2027.";
  const SHORT = "Background blurred";
  const COMPACT = "Blurred";
  const BLURRED = [/\/media\/hero\/apartment_(?:4k|poster)[^/]*$/, /\/media\/hero\/walk_person_\d+_(?:4k|poster)[^/]*$/, /\/media\/dit\/exec_[a-z0-9]+\.(?:mp4|jpe?g|webp)$/, /\/media\/planner\/robot_(?:first|poster)[^/]*$/, /_blur(?:_hdr)?\.(?:mp4|jpe?g|webp)$/];
  const pathOf = (u) => {
    try {
      return decodeURIComponent(new URL(u, location.href).pathname);
    } catch (_) {
      return String(u);
    }
  };
  const isBlurred = (u) => {
    if (!u || typeof u !== "string") return false;
    const p = pathOf(u);
    return !/unmasked/i.test(p) && BLURRED.some((r) => r.test(p));
  };
  const srcOf = (v) => v ? v.getAttribute("src") || v.currentSrc || v.dataset && v.dataset.src || "" : "";
  const $ = (id) => document.getElementById(id);
  const html = document.documentElement;
  const handled = /* @__PURE__ */ new WeakSet();
  const icon = () => {
    const i = document.createElement("i");
    i.className = "bn-ico";
    i.setAttribute("aria-hidden", "true");
    return i;
  };
  const KEEP = "mid-January 2027";
  const noteLine = (tag, cls, id) => {
    const n = document.createElement(tag);
    n.className = "bn-note " + cls;
    if (id) n.id = id;
    const i = LONG.indexOf(KEEP);
    const keep = document.createElement("span");
    keep.className = "bn-nw";
    keep.textContent = KEEP;
    if (i < 0) n.append(icon(), document.createTextNode(LONG));
    else n.append(icon(), document.createTextNode(LONG.slice(0, i)), keep, document.createTextNode(LONG.slice(i + KEEP.length)));
    return n;
  };
  const span = (cls, text) => {
    const s = document.createElement("span");
    s.className = cls;
    s.textContent = text;
    return s;
  };
  const pill = (cls) => {
    const p = document.createElement("span");
    p.className = "bn-pill glass " + (cls || "");
    p.title = LONG;
    const full = span("bn-pill-full", SHORT), compact = span("bn-pill-compact", COMPACT);
    full.setAttribute("aria-hidden", "true");
    compact.setAttribute("aria-hidden", "true");
    p.append(icon(), full, compact, span("bn-sr", LONG));
    return p;
  };
  const watch = (node, opts, fn) => {
    if (node && "MutationObserver" in window) new MutationObserver(fn).observe(node, opts);
  };
  let raf = 0;
  const later = (fn) => {
    requestAnimationFrame(fn);
  };
  function runPlayer() {
    const v0 = $("v0"), shot = $("shot");
    if (!v0 || !shot) return;
    handled.add(v0);
    const runs = Array.isArray(window.SIMON_HERO_RUNS) ? window.SIMON_HERO_RUNS : [];
    const any = isBlurred(srcOf(v0)) || runs.some((r) => r && r.media && (isBlurred(r.media.third) || isBlurred(r.media.third_hevc)));
    if (!any) return;
    const note = noteLine("p", "bn-note--run bn-off", "bnRunNote");
    const chapters = $("runChapters");
    const after = chapters && chapters.parentElement === shot.parentElement ? chapters : shot;
    after.after(note);
    const shown = () => {
      if (shot.hidden || !shot.getClientRects().length) return false;
      return getComputedStyle(shot).visibility !== "hidden";
    };
    const update = () => note.classList.toggle("bn-off", !(isBlurred(srcOf(v0)) && shown()));
    update();
    watch(v0, { attributes: true, attributeFilter: ["src"] }, update);
    watch(shot, { attributes: true, attributeFilter: ["class", "style", "hidden"] }, update);
    watch($("run"), { attributes: true, attributeFilter: ["class"] }, update);
    v0.addEventListener("loadstart", update);
    const sw = $("runSwitcher");
    if (sw) sw.addEventListener("click", () => later(update));
  }
  function hero() {
    const top = $("top") || document.querySelector("header.hero");
    if (!top) return;
    const v0 = $("v0"), bg = top.querySelector(".hero-bg"), badge = $("heroBadge");
    const media = () => html.classList.contains("fly-on") ? srcOf(v0) : bg ? bg.currentSrc || bg.getAttribute("src") : "";
    const runs = Array.isArray(window.SIMON_HERO_RUNS) ? window.SIMON_HERO_RUNS : [];
    const any = isBlurred(media()) || isBlurred(srcOf(v0)) || bg && isBlurred(bg.getAttribute("src")) || runs.some((r) => r && r.media && (isBlurred(r.media.third) || isBlurred(r.media.poster)));
    if (!any) return;
    const note = document.createElement("p");
    note.className = "bn-hero bn-off";
    note.title = LONG;
    note.setAttribute("aria-hidden", "true");
    note.append(icon(), document.createTextNode(SHORT));
    top.appendChild(note);
    const update = () => note.classList.toggle("bn-off", !isBlurred(media()));
    update();
    watch(html, { attributes: true, attributeFilter: ["class"] }, update);
    watch(v0, { attributes: true, attributeFilter: ["src"] }, update);
    watch(bg, { attributes: true, attributeFilter: ["src"] }, update);
    if (badge) {
      const fade = () => {
        note.style.opacity = badge.style.opacity;
      };
      fade();
      watch(badge, { attributes: true, attributeFilter: ["style"] }, fade);
    }
  }
  function planner() {
    const vid = $("pv2aVid");
    if (!vid) return;
    handled.add(vid);
    const fig = $("plannerFig") || vid.closest("figure");
    const cap = fig && fig.querySelector("figcaption");
    let line = null;
    const update = () => {
      const want = isBlurred(srcOf(vid));
      if (want && !line) {
        line = noteLine("span", "bn-note--cap", "bnCapNote");
        if (cap) cap.appendChild(line);
        else (vid.closest(".pv2a-bot") || vid.parentElement).after(line);
      } else if (line) {
        line.classList.toggle("bn-off", !want);
      }
      document.dispatchEvent(new Event("bn:planner"));
    };
    update();
    watch(vid, { attributes: true, attributeFilter: ["src"] }, update);
  }
  function gallery() {
    const grid = $("galleryGrid");
    if (!grid) return;
    const clips = Array.isArray(window.SIMON_CLIPS) ? window.SIMON_CLIPS : [];
    const block = grid.parentElement;
    const toolbar = block && block.querySelector(".gal-toolbar") || $("taskChips") && $("taskChips").parentElement;
    const capAbove = () => {
      const prev = block && block.previousElementSibling;
      const line = $("bnCapNote");
      return !!(prev && line && prev.contains(line) && !line.classList.contains("bn-off")) ? line : null;
    };
    let note = null;
    const ensureNote = () => {
      if (note) return;
      note = noteLine("p", "bn-note--gal bn-off", "bnGalNote");
      if (toolbar && toolbar.parentElement === block) toolbar.after(note);
      else grid.before(note);
    };
    const tileBlurred = (card) => {
      const v = card.querySelector("video");
      if (v) {
        handled.add(v);
        if (isBlurred(srcOf(v)) || isBlurred(v.dataset.src)) return true;
      }
      const img = card.querySelector("img");
      return !!(img && isBlurred(img.getAttribute("src")));
    };
    const fit = (p) => {
      const card = p.parentElement;
      if (!card) return;
      p.classList.remove("bn-pill--compact");
      const cx = card.querySelector(".cx");
      const room = card.clientWidth - 19 - (cx ? cx.offsetWidth + 8 : 0);
      p.classList.toggle("bn-pill--compact", p.offsetWidth > room);
    };
    const describe = (card, id) => {
      const d = (card.getAttribute("aria-describedby") || "").split(/\s+/).filter((t) => t && t !== "bnGalNote" && t !== "bnCapNote");
      if (id) d.push(id);
      if (d.length) card.setAttribute("aria-describedby", d.join(" "));
      else card.removeAttribute("aria-describedby");
    };
    const inManifest = clips.some((c) => c && !c.backup && (isBlurred(c.src) || isBlurred(c.srcHdr)));
    const scan = () => {
      let shown = 0;
      const cap = capAbove();
      const id = cap ? cap.id : "bnGalNote";
      for (const card of grid.children) {
        if (!(card instanceof HTMLElement) || !card.classList.contains("clip")) continue;
        let p = card.querySelector(":scope > .bn-pill");
        if (tileBlurred(card)) {
          shown++;
          if (!p) {
            p = pill(card.querySelector(":scope > .clip-goal-pill") ? "bn-pill--tile bn-pill--low" : "bn-pill--tile");
            card.appendChild(p);
          }
          describe(card, id);
          fit(p);
        } else if (p) {
          p.remove();
          describe(card, null);
        }
      }
      if (!cap && (shown || inManifest)) ensureNote();
      if (note) note.classList.toggle("bn-off", !shown || !!cap);
    };
    scan();
    watch(grid, { childList: true }, scan);
    document.addEventListener("bn:planner", scan);
    if ("ResizeObserver" in window) {
      let w = grid.clientWidth;
      new ResizeObserver(() => {
        if (grid.clientWidth === w) return;
        w = grid.clientWidth;
        for (const p of grid.querySelectorAll(".clip > .bn-pill")) fit(p);
      }).observe(grid);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => {
      for (const p of grid.querySelectorAll(".clip > .bn-pill")) fit(p);
    });
  }
  function theater() {
    const dlg = $("lightbox"), vid = $("lbVid"), cap = $("lbCap");
    if (!dlg || !vid || !cap) return;
    handled.add(vid);
    const line = noteLine("span", "bn-note--lb");
    const update = () => {
      const stage = $("lbStage");
      const want = dlg.open && !vid.hidden && !(stage && stage.hidden) && isBlurred(srcOf(vid));
      const has = line.parentNode === cap;
      if (want && !has) cap.appendChild(line);
      else if (!want && has) line.remove();
    };
    watch(cap, { childList: true }, update);
    watch(vid, { attributes: true, attributeFilter: ["src", "hidden"] }, update);
    watch(dlg, { attributes: true, attributeFilter: ["open"] }, update);
    update();
  }
  function others() {
    const scan = () => {
      raf = 0;
      for (const v of document.querySelectorAll("video")) {
        if (handled.has(v) || v.classList.contains("hero-film") || v.closest("#galleryGrid, #lightbox")) continue;
        const box = v.parentElement;
        const has = box && box.querySelector(":scope > .bn-pill--other");
        if (isBlurred(srcOf(v)) || isBlurred(v.dataset.src)) {
          if (!has && box && getComputedStyle(box).position !== "static") box.appendChild(pill("bn-pill--other"));
        } else if (has) {
          has.remove();
        }
      }
    };
    scan();
    const touchesFilm = (recs) => recs.some((r) => r.type === "attributes" ? r.target.tagName === "VIDEO" : [...r.addedNodes].some((n) => n.nodeType === 1 && (n.tagName === "VIDEO" || n.firstElementChild && n.querySelector("video"))));
    watch(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["src", "data-src"] }, (recs) => {
      if (!raf && touchesFilm(recs)) raf = requestAnimationFrame(scan);
    });
  }
  function init() {
    for (const f of [runPlayer, hero, planner, gallery, theater, others]) {
      try {
        f();
      } catch (e) {
      }
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
