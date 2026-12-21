(() => {
  const ME = document.currentScript && document.currentScript.src;
  const inViewer = window.parent !== window && /\/al\/[^/]+\//.test(location.pathname);
  if (inViewer) viewer();
  else page();
  function page() {
    const CSS = ME ? ME.replace(/\.js(\?.*)?$/, ".css$1") : "inkwash_learning.css";
    const $ = (id) => document.getElementById(id);
    const mk = (tag, cls) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      return e;
    };
    const FR = $("learningFrame");
    let primed = null;
    const prime = () => {
      if (!FR) return true;
      let d;
      try {
        d = FR.contentDocument;
      } catch (e) {
        return true;
      }
      if (!d || !d.documentElement || d === primed) return d === primed;
      if (!/\/al\/[^/]+\//.test(d.location.pathname)) return false;
      d.documentElement.classList.add("ink-frame");
      if (!d.body) {
        if (!d._inkWait) {
          d._inkWait = 1;
          d.addEventListener("DOMContentLoaded", prime, { once: true });
        }
        return false;
      }
      if (!d.getElementById("inkLearningCss")) {
        const l = d.createElement("link");
        l.id = "inkLearningCss";
        l.rel = "stylesheet";
        l.href = CSS;
        d.head.append(l);
      }
      if (ME && !d.getElementById("inkLearningJs")) {
        const s = d.createElement("script");
        s.id = "inkLearningJs";
        s.src = ME;
        d.head.append(s);
      }
      primed = d;
      return true;
    };
    let burst = 0;
    const watch = () => {
      clearInterval(burst);
      let n = 0;
      burst = setInterval(() => {
        if (prime() && ++n > 4 || n++ > 400) clearInterval(burst);
      }, 25);
    };
    if (FR) {
      new MutationObserver(watch).observe(FR, { attributes: true, attributeFilter: ["src"] });
      FR.addEventListener("load", prime);
      watch();
    }
    const cards = () => {
      for (const card of document.querySelectorAll("#learning .session-cards .film")) {
        const body = card.querySelector(".fbody");
        if (!body || body.querySelector(".ink-fmeta")) continue;
        const meta = mk("div", "ink-fmeta");
        for (const s of card.querySelectorAll(".fposter .fagent, .fposter .fplay")) meta.append(s);
        if (meta.children.length) body.prepend(meta);
      }
    };
    const drawer = () => {
      const wipe = $("wipe");
      if (wipe && !wipe.parentElement.classList.contains("ink-wipe-col")) {
        const col = mk("div", "ink-wipe-col"), row = mk("div", "ink-wipe-labels");
        wipe.before(col);
        col.append(row, wipe);
        for (const id of ["wlFail", "wSpeed", "wlFix"]) {
          const e = $(id);
          if (e) row.append(e);
        }
      }
      for (const ego of document.querySelectorAll("#revisionDrawer .egos-stack .ego")) {
        const tag = ego.querySelector(".etag");
        if (tag) ego.before(tag);
      }
    };
    const highlights = () => {
      for (const card of document.querySelectorAll("#hlRows .hl-card")) {
        if (card.dataset.inkMoved) continue;
        const vw = card.querySelector(".hl-vid-wrap"), copy = card.querySelector(".hl-copy");
        if (!vw || !copy) continue;
        const meta = mk("div", "ink-hlmeta");
        for (const s of vw.querySelectorAll(":scope > .hl-tag, :scope > .hl-speed")) meta.append(s);
        copy.prepend(meta);
        const exp = vw.querySelector(":scope > .hl-expand");
        if (exp) copy.append(exp);
        const prog = vw.querySelector(":scope > .hl-prog");
        if (prog) vw.after(prog);
        card.dataset.inkMoved = "1";
      }
      for (const row of document.querySelectorAll("#hlRows .hl-row")) {
        const head = row.querySelector(".hl-row-head");
        if (!head || head.querySelector(".ink-hlnav")) continue;
        const prev = row.querySelector(".hl-slider > .hl-arrow--prev"), next = row.querySelector(".hl-slider > .hl-arrow--next");
        if (!prev || !next) continue;
        const nav = mk("div", "ink-hlnav");
        nav.append(prev, next);
        const right = mk("div", "ink-hlright");
        const jump = head.querySelector(":scope > .hl-jump");
        if (jump) right.append(jump);
        right.append(nav);
        head.append(right);
      }
    };
    const all = () => {
      cards();
      drawer();
      highlights();
    };
    const boot = () => {
      all();
      const rows = $("hlRows");
      if (rows) new MutationObserver(highlights).observe(rows, { childList: true, subtree: false });
      const egos = document.querySelector("#revisionDrawer .egos-stack");
      if (egos) new MutationObserver(drawer).observe(egos, { childList: true, subtree: true });
      setTimeout(all, 600);
      setTimeout(all, 2500);
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
    else boot();
  }
  function viewer() {
    const root = document.documentElement;
    root.classList.add("ink-frame");
    const $ = (id) => document.getElementById(id);
    const mk = (tag, cls, text) => {
      const e = document.createElement(tag);
      if (cls) e.className = cls;
      if (text != null) e.textContent = text;
      return e;
    };
    const session = (location.pathname.match(/\/al\/([^/]+)\//) || [])[1] || "";
    try {
      const ps = window.parent.getComputedStyle(window.parent.document.documentElement);
      const names = [];
      for (const p of ["mal", "azu", "och", "cin", "gam", "dai"]) {
        names.push(`--pg-${p}`, `--pg-${p}-deep`, `--pg-${p}-wash`, `--pgd-${p}`, `--pgd-${p}-wash`, `--wc-${p}`, `--wcd-${p}`);
      }
      names.push("--pg-paper-card", "--r-chip", "--r-btn", "--r-seg", "--r-seg-in", "--r-card", "--r-media", "--r-tip", "--r-in");
      for (const n of names) {
        const v = ps.getPropertyValue(n).trim();
        if (v) root.style.setProperty(n, v);
      }
    } catch (e) {
    }
    let capTop = null, capBot = null;
    const arrange = () => {
      const box = $("stagebox");
      if (!box) return;
      if (!capTop) {
        capTop = mk("div", "ink-cap ink-cap--top");
        capBot = mk("div", "ink-cap ink-cap--bot");
        const notes = mk("div", "ink-notes");
        const top = document.querySelector(".stage .g-top"), clock = document.querySelector(".stage .g-clock");
        if (top) capTop.append(top);
        if (clock) capTop.append(clock);
        const status = $("gStatus"), toast = $("gToast"), result = $("gResult");
        if (status) capBot.append(status);
        if (result) notes.append(result);
        if (toast) notes.append(toast);
        const veil = $("veil");
        if (veil) notes.prepend(veil);
        capBot.append(notes);
      }
      if (capTop.nextElementSibling !== box) box.before(capTop);
      if (box.nextElementSibling !== capBot) box.after(capBot);
      root.classList.add("ink-caps");
    };
    const PV_BASE = new URL("media/program_view/", ME || location.href.replace(/\/al\/[^/]+\/[^/]*$/, "/")).href;
    const pvMeta = /* @__PURE__ */ new Map();
    const pvKeyNow = () => {
      const keys = document.querySelectorAll("#switch button[data-k]");
      const on = document.querySelector("#switch button.on[data-k]");
      return keys.length > 1 && on ? `${session}_${on.dataset.k}` : session;
    };
    const pvMetaFor = (key) => {
      if (!pvMeta.has(key)) {
        pvMeta.set(key, fetch(PV_BASE + key + "_program.json", { cache: "no-cache" }).then((r) => r.ok ? r.json() : null).catch(() => null));
      }
      return pvMeta.get(key);
    };
    let pvKey = null, pvCard = null;
    const pvDrop = () => {
      if (pvCard) {
        pvCard.remove();
        pvCard = null;
      }
      root.classList.remove("has-pv");
    };
    const programView = () => {
      const main = $("vMain");
      if (!session || !main || !main.getAttribute("src")) return;
      const key = pvKeyNow();
      if (key === pvKey) return;
      pvKey = key;
      pvMetaFor(key).then((meta) => {
        if (pvKey !== key) return;
        pvDrop();
        if (meta) pvCard = pvMount(key, meta);
        requestAnimationFrame(() => requestAnimationFrame(repin));
      });
    };
    const pvMount = (key, meta) => {
      const inner = document.querySelector("aside.side.prog .inner"), hdr = inner && inner.querySelector(".hdr");
      const main = $("vMain");
      if (!hdr || !main) return null;
      const jsonUrl = new URL(PV_BASE + key + "_program.json", location.href);
      const src = new URL(meta.src || key + "_program.mp4", jsonUrl).href;
      const card = mk("section", "ink-pv");
      card.id = "inkPv";
      card.dataset.key = key;
      card.setAttribute("aria-label", "SIMON's motion program, drawn in step with the film");
      const hd = mk("div", "ink-pv-hd");
      hd.append(mk("span", "ink-pv-t", "SIMON’s motion program"), mk("span", "ink-pv-s", "in step with the film"));
      const fr = mk("div", "ink-pv-fr");
      const w = Number(meta.width) || 4, h = Number(meta.height) || 3;
      fr.style.aspectRatio = `${w} / ${h}`;
      const v = document.createElement("video");
      v.muted = true;
      v.playsInline = true;
      v.preload = "auto";
      v.loop = false;
      v.tabIndex = -1;
      v.setAttribute("muted", "");
      v.setAttribute("playsinline", "");
      v.setAttribute("aria-hidden", "true");
      v.disablePictureInPicture = true;
      v.disableRemotePlayback = true;
      v.addEventListener("error", () => {
        if (pvCard === card) pvDrop();
      }, { once: true });
      v.src = src;
      fr.append(v);
      card.append(fr, hd);
      hdr.after(card);
      root.classList.add("has-pv");
      follow(v, main, Number(meta.duration) || 0, Number(meta.offset) || 0, card);
      return card;
    };
    const pvWatch = () => {
      const sw = $("switch");
      if (sw) new MutationObserver(programView).observe(sw, { subtree: true, attributes: true, attributeFilter: ["class"] });
      const main = $("vMain");
      if (main) main.addEventListener("loadstart", programView);
    };
    const follow = (v, main, dur, offset, card) => {
      const loop = () => {
        if (!card.isConnected) return;
        const end = dur > 0 ? dur : v.duration || 0;
        const t = main.currentTime + offset;
        const target = Math.max(0, end > 0 ? Math.min(end - 0.04, t) : t);
        const tol = main.paused ? 0.03 : 0.15;
        if (v.readyState >= 1 && !v.seeking && Math.abs(v.currentTime - target) > tol) v.currentTime = target;
        const r = main.playbackRate || 1;
        if (Math.abs(v.playbackRate - r) > 1e-3) {
          try {
            v.playbackRate = r;
          } catch (e) {
          }
        }
        const run = !main.paused && !main.ended && t >= 0 && (end <= 0 || t < end - 0.04);
        if (run && v.paused) v.play().catch(() => {
        });
        else if (!run && !v.paused) v.pause();
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    };
    const repin = () => {
      const b = $("stream"), f = $("btnFollow");
      if (b && !(f && f.classList.contains("on"))) b.scrollTop = b.scrollHeight;
    };
    const sheetReady = () => {
      const l = document.getElementById("inkLearningCss");
      if (!l || l.sheet) {
        requestAnimationFrame(repin);
        return;
      }
      l.addEventListener("load", () => requestAnimationFrame(repin), { once: true });
    };
    const start = () => {
      arrange();
      programView();
      pvWatch();
      sheetReady();
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => requestAnimationFrame(repin));
      if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", () => requestAnimationFrame(repin));
      const sb = $("stream");
      if (sb && window.ResizeObserver) new ResizeObserver(repin).observe(sb);
      const col = document.querySelector(".stagecol");
      if (col) new MutationObserver(arrange).observe(col, { childList: true });
      window.addEventListener("load", arrange);
      setTimeout(arrange, 400);
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
  }
})();
