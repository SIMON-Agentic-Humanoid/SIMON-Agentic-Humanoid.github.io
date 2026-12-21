(() => {
  const root = document.documentElement;
  const NS = "http://www.w3.org/2000/svg";
  const depthFilter = () => {
    if (document.getElementById("is-depth-ink")) return;
    const lo = 0.0667, hi = 0.8737, a = 1 / (hi - lo), b = -lo * a;
    const row = [0.2126 * a, 0.7152 * a, 0.0722 * a, 0, b].map((v) => v.toFixed(4)).join(" ");
    const ramp = [[27, 31, 39], [53, 60, 73], [96, 104, 118], [152, 158, 170], [216, 218, 223]];
    const tv = (c) => ramp.map((s) => (s[c] / 255).toFixed(3)).join(" ");
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none";
    const f = document.createElementNS(NS, "filter");
    f.setAttribute("id", "is-depth-ink");
    f.setAttribute("color-interpolation-filters", "sRGB");
    f.setAttribute("x", "0");
    f.setAttribute("y", "0");
    f.setAttribute("width", "1");
    f.setAttribute("height", "1");
    const m = document.createElementNS(NS, "feColorMatrix");
    m.setAttribute("type", "matrix");
    m.setAttribute("values", [row, row, row, "0 0 0 1 0"].join(" "));
    const ct = document.createElementNS(NS, "feComponentTransfer");
    ["R", "G", "B"].forEach((ch, i) => {
      const fn = document.createElementNS(NS, "feFunc" + ch);
      fn.setAttribute("type", "table");
      fn.setAttribute("tableValues", tv(i));
      ct.appendChild(fn);
    });
    f.append(m, ct);
    svg.appendChild(f);
    document.body.appendChild(svg);
    root.classList.add("is-depth-ink");
  };
  const wash = () => {
    const SEL = "#results .rs2-more, #results .rs2-card, #heros .hs2-what, #sim2real .pv2a-box, #cite .bib";
    let cur = null;
    const leave = () => {
      if (cur) {
        cur.classList.remove("is-inked");
        cur = null;
      }
    };
    document.addEventListener("pointermove", (e) => {
      const el = e.target && e.target.closest ? e.target.closest(SEL) : null;
      if (el !== cur) {
        leave();
        if (el) {
          cur = el;
          el.classList.add("is-inked");
        }
      }
      if (el) {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--ix", (e.clientX - r.left).toFixed(0) + "px");
        el.style.setProperty("--iy", (e.clientY - r.top).toFixed(0) + "px");
      }
    }, { passive: true });
    document.addEventListener("pointerleave", leave);
    window.addEventListener("blur", leave);
  };
  const bib = () => {
    const pre = document.getElementById("bib");
    if (!pre || pre.dataset.inked) return;
    const text = pre.textContent;
    const span = (cls, s) => {
      const e = document.createElement("span");
      e.className = cls;
      e.textContent = s;
      return e;
    };
    const frag = document.createDocumentFragment();
    text.split("\n").forEach((line, i, all) => {
      let m;
      if (m = /^(@)(\w+)(\{)([^,]*)(,?)$/.exec(line)) {
        frag.append(span("is-bk", m[1] + m[2]), span("is-bp", m[3]), span("is-bkey", m[4]), span("is-bp", m[5]));
      } else if (m = /^(\s*)(\w+)(\s*=\s*)(\{)(.*)(\})(,?)$/.exec(line)) {
        frag.append(document.createTextNode(m[1]), span("is-bf", m[2]), span("is-bp", m[3] + m[4]), document.createTextNode(m[5]), span("is-bp", m[6] + m[7]));
      } else if (/^\s*\}\s*$/.test(line)) {
        frag.append(span("is-bp", line));
      } else {
        frag.append(document.createTextNode(line));
      }
      if (i < all.length - 1) frag.append(document.createTextNode("\n"));
    });
    pre.textContent = "";
    pre.appendChild(frag);
    if (pre.textContent !== text) {
      pre.textContent = text;
      return;
    }
    pre.dataset.inked = "1";
  };
  const strip = () => {
    const cards = Array.prototype.slice.call(document.querySelectorAll("#heros .hs2-card[data-film]"));
    if (!cards.length || !("IntersectionObserver" in window)) return;
    const rm = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    if (rm && rm.matches || navigator.connection && navigator.connection.saveData) return;
    const films = /* @__PURE__ */ new Map();
    cards.forEach((card) => {
      const img = card.querySelector(".hs2-thumb > img");
      const src = img ? (img.getAttribute("src") || "").replace(/\.jpg$/i, ".mp4") : "";
      if (!/\.mp4$/i.test(src) || card.querySelector(".is-cardfilm")) return;
      const v = document.createElement("video");
      v.className = "is-cardfilm";
      v.muted = true;
      v.defaultMuted = true;
      v.loop = true;
      v.playsInline = true;
      v.preload = "metadata";
      ["muted", "playsinline", "disablepictureinpicture", "disableremoteplayback"].forEach((a) => v.setAttribute(a, ""));
      v.setAttribute("aria-hidden", "true");
      v.tabIndex = -1;
      v.poster = img.getAttribute("src");
      v.dataset.src = card.dataset.proxy || src.replace(/\.mp4$/i, "_c960.mp4");
      v.dataset.full = src;
      v.addEventListener("error", () => {
        if (v.dataset.full && v.getAttribute("src") !== v.dataset.full) {
          v.src = v.dataset.full;
          delete v.dataset.full;
          if (card.dataset.inView === "1") {
            const p = v.play();
            if (p && p.catch) p.catch(() => {
            });
          }
        }
      });
      img.insertAdjacentElement("afterend", v);
      v.addEventListener("playing", () => card.classList.add("has-frame", "is-playing"));
      v.addEventListener("pause", () => card.classList.remove("is-playing"));
      films.set(card, v);
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const v = films.get(en.target);
        if (!v) return;
        const on = en.isIntersecting && en.intersectionRatio >= 0.35;
        en.target.dataset.inView = on ? "1" : "0";
        if (on && !root.classList.contains("hs2-lb-open")) {
          if (!v.getAttribute("src")) v.src = v.dataset.src;
          const p = v.play();
          if (p && p.catch) p.catch(() => {
          });
        } else if (!v.paused) v.pause();
      });
    }, { threshold: [0, 0.35, 0.7] });
    films.forEach((v, card) => io.observe(card));
    if (rm && rm.addEventListener) rm.addEventListener("change", () => {
      if (!rm.matches) return;
      io.disconnect();
      films.forEach((v, card) => {
        v.pause();
        card.classList.remove("is-playing", "has-frame");
      });
    });
  };
  const goalMarks = () => {
    const clips = Array.isArray(window.SIMON_CLIPS) ? window.SIMON_CLIPS : [];
    const WRONG = { "media/gallery/box_carry/box1.mp4": { 1: [[0, 550, 342], [70, 550, 342], [73, 549, 383]], 2: [[0, 832, 485], [70, 832, 485], [73, 832, 526]] }, "media/gallery/box_carry/tub_1.mp4": { 1: [[0, 648, 544], [43, 648, 544], [47, 675, 530]] } };
    const EARLY = { "media/gallery/obstacle/7.mp4": { 1: [[[18, 22.5]], [[20.5, 22.5]]] }, "media/gallery/obstacle/8.mp4": { 1: [[[26.5, 32]], [[28, 32]]] }, "media/gallery/box_carry/box4.mp4": { 1: [[[36, 56]], [[35, 56]]], 2: [[[75, 87]], [[77, 87]]] } };
    clips.forEach((c) => {
      if (!c || !Array.isArray(c.goals)) return;
      const w = WRONG[c.src], e = EARLY[c.src];
      c.goals.forEach((g) => {
        const bad = w && w[g.id];
        if (bad && JSON.stringify(g.at) === JSON.stringify(bad)) g.at = [[0, bad[0][1], bad[0][2]]];
        const occ = e && e[g.id];
        if (occ && JSON.stringify(g.occlude) === JSON.stringify(occ[0])) g.occlude = occ[1];
      });
    });
  };
  const MOTTO = { "自强不息": { en: "ceaseless self-improvement", lang: "zh-Hans" }, "厚德載物": { en: "virtue that carries all things", lang: "zh-Hant" } };
  const motto = (m, rest) => {
    const f = document.createDocumentFragment();
    const sp = document.createElement("span");
    sp.className = "is-cjk";
    sp.lang = MOTTO[m].lang;
    sp.textContent = m;
    const em = document.createElement("em");
    em.className = "is-sense";
    em.textContent = "“" + MOTTO[m].en + "”";
    f.append(sp, " (", em, ")" + (rest ? ", " + rest : ""));
    return f;
  };
  const OWN = [{ key: "zqbx", base: "media/heros/zqbx_1080", proxy: "media/heros/zqbx_1080_c960.mp4", motto: "自强不息", title: "written by walking", cap: "Four robots, one character each.", theater: "written by walking with HERO-S." }, { key: "hdzw", base: "media/heros/hdzw_1080", proxy: "media/heros/hdzw_1080_c960.mp4", motto: "厚德載物", title: "written by the end-effector", cap: "One robot writes four characters with its fingertip, in the air.", theater: "written by the end-effector with HERO-S." }];
  const CJK = /([\u3400-\u9fff\uf900-\ufaff]+)/;
  const cjk = (txt) => {
    const f = document.createDocumentFragment();
    txt.split(CJK).forEach((part) => {
      if (!part) return;
      if (CJK.test(part)) {
        const sp = document.createElement("span");
        sp.className = "is-cjk";
        sp.lang = (MOTTO[part] || {}).lang || "zh";
        sp.textContent = part;
        f.append(sp);
      } else f.append(document.createTextNode(part));
    });
    return f;
  };
  const mottoTitles = () => {
    document.querySelectorAll("#heros .hs2-card-title, .hs2-dlg-cap").forEach((el) => {
      const txt = el.textContent;
      Object.keys(MOTTO).forEach((m) => {
        if (!txt.includes(m) || el.querySelector("em.is-sense") || txt.includes(MOTTO[m].en)) return;
        const i = txt.indexOf(m), rest = txt.slice(i + m.length).replace(/^\s*[·,:—-]?\s*/, "");
        el.textContent = "";
        if (i) el.append(cjk(txt.slice(0, i)));
        el.append(motto(m, rest));
      });
    });
  };
  let zdlg = null, zvid = null, zcap = null, zresume = [], zopener = null;
  const zTheater = () => {
    if (zdlg) return;
    zdlg = document.createElement("dialog");
    zdlg.className = "hs2-dlg is-own";
    zdlg.setAttribute("aria-label", "Film viewer");
    const fig = document.createElement("figure");
    fig.className = "hs2-dlg-box";
    const stage = document.createElement("div");
    stage.className = "hs2-dlg-stage";
    zvid = document.createElement("video");
    zvid.controls = true;
    zvid.playsInline = true;
    zvid.muted = true;
    zvid.loop = true;
    zvid.preload = "auto";
    stage.append(zvid);
    zcap = document.createElement("figcaption");
    zcap.className = "hs2-dlg-cap";
    fig.append(stage, zcap);
    const x = document.createElement("button");
    x.type = "button";
    x.className = "hs2-dlg-close";
    x.setAttribute("aria-label", "Close viewer");
    x.innerHTML = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3.5 3.5 9 9m0-9-9 9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
    zdlg.append(fig, x);
    document.body.append(zdlg);
    x.addEventListener("click", () => zdlg.close());
    zdlg.addEventListener("click", (e) => {
      if (e.target === zdlg) zdlg.close();
    });
    zdlg.addEventListener("close", () => {
      zvid.pause();
      zvid.removeAttribute("src");
      zvid.load();
      root.classList.remove("hs2-lb-open");
      zresume.forEach((v) => {
        const p = v.play();
        if (p && p.catch) p.catch(() => {
        });
      });
      zresume = [];
      if (zopener && zopener.focus) {
        try {
          zopener.focus({ preventScroll: true });
        } catch (_) {
          zopener.focus();
        }
      }
    });
  };
  const zOpen = (btn, f) => {
    zTheater();
    zopener = btn;
    zdlg.dataset.film = f.key;
    zcap.textContent = "";
    zcap.append(motto(f.motto, f.theater));
    zresume = Array.prototype.filter.call(document.querySelectorAll("main video"), (v) => !v.paused && !v.ended);
    zresume.forEach((v) => v.pause());
    zvid.poster = f.base + ".jpg";
    zvid.src = f.base + ".mp4";
    zvid.load();
    root.classList.add("hs2-lb-open");
    if (!zdlg.open) zdlg.showModal();
    const p = zvid.play();
    if (p && p.catch) p.catch(() => {
    });
  };
  const ownCards = () => {
    const row = document.querySelector("#heros .hs2-row");
    if (!row) return;
    let prev = null;
    OWN.forEach((f) => {
      let li = row.querySelector('.hs2-card[data-film="' + f.key + '"]');
      if (!li) {
        li = document.createElement("li");
        li.className = "hs2-card is-own is-" + f.key;
        li.dataset.film = f.key;
        li.dataset.proxy = f.proxy;
        const b = document.createElement("button");
        b.type = "button";
        b.className = "hs2-open";
        b.setAttribute("aria-labelledby", "hs2-" + f.key + "-t");
        b.setAttribute("aria-describedby", "hs2-" + f.key + "-c");
        const th = document.createElement("span");
        th.className = "hs2-thumb";
        const img = document.createElement("img");
        img.src = f.base + ".jpg";
        img.width = 1920;
        img.height = 1080;
        img.loading = "lazy";
        img.alt = "";
        const lab = document.createElement("span");
        lab.className = "hs2-lab hs2-lab--t";
        lab.textContent = "HERO-S";
        const gl = document.createElement("span");
        gl.className = "hs2-glyph";
        gl.setAttribute("aria-hidden", "true");
        gl.innerHTML = '<svg viewBox="0 0 20 20"><path d="M6.4 4.2v11.6L16 10z" fill="currentColor"/></svg>';
        th.append(img, lab, gl);
        const t = document.createElement("span");
        t.className = "hs2-card-title";
        t.id = "hs2-" + f.key + "-t";
        t.append(motto(f.motto, f.title));
        const c = document.createElement("span");
        c.className = "hs2-card-cap";
        c.id = "hs2-" + f.key + "-c";
        c.append(cjk(f.cap));
        b.append(th, t, c);
        li.append(b);
        b.addEventListener("click", (e) => {
          e.stopPropagation();
          zOpen(b, f);
        });
      }
      if (prev) prev.insertAdjacentElement("afterend", li);
      else row.prepend(li);
      prev = li;
    });
    const home = () => {
      try {
        row.scrollTo({ left: 0, behavior: "instant" });
      } catch (_) {
        row.scrollLeft = 0;
      }
    };
    home();
    requestAnimationFrame(home);
    setTimeout(home, 300);
  };
  goalMarks();
  const ready = () => {
    depthFilter();
    wash();
    bib();
    ownCards();
    strip();
    mottoTitles();
    const hs = document.getElementById("heros");
    if (hs && "MutationObserver" in window) {
      let q = 0;
      const mo = new MutationObserver(() => {
        if (!q) q = requestAnimationFrame(() => {
          q = 0;
          mo.disconnect();
          mottoTitles();
          mo.observe(hs, { childList: true, subtree: true });
          mo.observe(document.body, { childList: true });
        });
      });
      mo.observe(hs, { childList: true, subtree: true });
      mo.observe(document.body, { childList: true });
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready);
  else ready();
})();
