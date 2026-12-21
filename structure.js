(() => {
  "use strict";
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const make = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const groups = Array.isArray(window.SIMON_HIGHLIGHTS) ? window.SIMON_HIGHLIGHTS : [];
  const away = groups.filter((g) => g && (g.id === "bcc" || g.category && g.category !== "Real-World Learning"));
  if (away.length) {
    const labels = new Set(away.map((g) => String(g.title || "").split(" · ")[0]));
    for (const g of away) {
      const row = document.querySelector('#hlRows > .hl-row[data-task-id="' + String(g.id).replace(/["\\]/g, "") + '"]');
      if (row) {
        row.querySelectorAll("video").forEach((v) => v.pause());
        row.remove();
      }
    }
    const chips = document.getElementById("hlFilters");
    const hide = () => {
      for (const b of chips.children) {
        const h = labels.has(b.textContent.trim());
        if (b.hidden !== h) b.hidden = h;
      }
    };
    if (chips) {
      hide();
      new MutationObserver(hide).observe(chips, { childList: true });
    }
    const more = document.getElementById("hlMoreWrap");
    if (more && groups.length - away.length <= 6) more.classList.add("mod-off");
  }
  const heads = [...document.querySelectorAll("main > section.mod-head[id]")];
  if (!heads.length) return;
  const rail = make("nav", "mod-rail");
  rail.setAttribute("aria-label", "Modules");
  const list = make("ol");
  const railLinks = heads.map((h) => {
    const a = make("a"), num = h.querySelector(".mod-num"), name = h.querySelector(".mod-name");
    a.href = "#" + h.id;
    const n = make("span", "mod-rail-num", num ? num.textContent : "");
    n.setAttribute("aria-hidden", "true");
    a.append(n, make("span", "mod-rail-name", (name || h).textContent.trim().replace(/-/g, "‑")));
    const li = make("li");
    li.append(a);
    list.append(li);
    return a;
  });
  const SUBS = [{ id: "heros", label: "HERO-S" }];
  const subLinks = [];
  for (const sub of SUBS) {
    const target = document.getElementById(sub.id);
    if (!target) continue;
    let head = null;
    for (const h of heads) if (h.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING) head = h;
    const i = head ? heads.indexOf(head) : -1;
    if (i < 0) continue;
    const a = make("a");
    a.href = "#" + sub.id;
    a.dataset.sub = sub.id;
    const dot = make("span", "mod-rail-num mod-rail-dot", "·");
    dot.setAttribute("aria-hidden", "true");
    a.append(dot, make("span", "mod-rail-name", sub.label.replace(/-/g, "‑")));
    const li = make("li", "mod-rail-sub");
    li.append(a);
    railLinks[i].parentElement.after(li);
    subLinks.push(a);
  }
  rail.append(list);
  const bar = document.getElementById("nav");
  if (bar) bar.after(rail);
  else document.body.prepend(rail);
  const sections = [...document.querySelectorAll("main > section[id]")];
  const zone = /* @__PURE__ */ new Map();
  let open = null;
  for (const s of sections) {
    if (s.classList.contains("mod-head")) open = s.id;
    else if (!(open && (s.classList.contains("sec--light") || s.classList.contains("mod-dark")))) open = null;
    zone.set(s, open || s.id);
  }
  const moduleIds = new Set(heads.map((h) => h.id));
  const barLinks = [...document.querySelectorAll('.nav-links a[href^="#"], .nav-sheet a[href^="#"]')];
  let current = null, currentSub = null;
  const set = (a, on) => {
    if (on === (a.getAttribute("aria-current") === "true")) return;
    if (on) a.setAttribute("aria-current", "true");
    else a.removeAttribute("aria-current");
  };
  const mark = () => {
    for (const a of barLinks) set(a, current !== null && a.getAttribute("href") === "#" + current);
    for (const a of railLinks) set(a, a.getAttribute("href") === "#" + current);
    for (const a of subLinks) set(a, a.dataset.sub === currentSub);
    rail.classList.toggle("is-on", moduleIds.has(current));
  };
  const spy = new MutationObserver(mark);
  for (const a of barLinks) spy.observe(a, { attributes: true, attributeFilter: ["aria-current"] });
  const lightAt = (y) => {
    for (const s of sections) {
      const r = s.getBoundingClientRect();
      if (r.top <= y && r.bottom > y) return s.classList.contains("sec--light");
    }
    return false;
  };
  let frame = 0;
  const update = () => {
    frame = 0;
    const top = bar ? bar.offsetHeight : 0, y = top + (innerHeight - top) * 0.3;
    let z = null, zs = null;
    for (const s of sections) {
      const r = s.getBoundingClientRect();
      if (r.top <= y && r.bottom > y) {
        z = zone.get(s);
        zs = s.id;
        break;
      }
    }
    const sub = subLinks.some((a) => a.dataset.sub === zs) ? zs : null;
    if (sub !== currentSub) {
      currentSub = sub;
      mark();
    }
    const end = document.documentElement;
    if (sections.length && scrollY > 0 && scrollY + innerHeight >= end.scrollHeight - 2) z = zone.get(sections[sections.length - 1]);
    if (z !== current) {
      current = z;
      mark();
    }
    const dark = !lightAt(innerHeight / 2);
    if (dark !== rail.classList.contains("is-dark")) rail.classList.toggle("is-dark", dark);
    for (const a of railLinks.concat(subLinks)) {
      const r = a.getBoundingClientRect(), d = r.height ? !lightAt(r.top + r.height / 2) : dark;
      if (d !== a.classList.contains("is-dark")) a.classList.toggle("is-dark", d);
    }
  };
  const later = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  addEventListener("scroll", later, { passive: true });
  addEventListener("resize", later);
  const main = document.querySelector("main");
  if (main && "ResizeObserver" in window) new ResizeObserver(later).observe(main);
  update();
  mark();
  const rows = document.getElementById("hlRows");
  const vvTop = () => window.visualViewport ? Math.round(window.visualViewport.offsetTop) : 0;
  if (rows) rows.addEventListener("click", (e) => {
    if (!(e.target instanceof Element) || !e.target.closest(".hl-jump")) return;
    const tools = document.querySelector("#learning .session-toolbar"), task = document.getElementById("taskDefPanel");
    const head = tools && (!task || task.hidden) ? tools : document.getElementById("learning-panel");
    if (!head) return;
    const go = () => {
      let y = 0;
      for (let n = head; n; n = n.offsetParent) y += n.offsetTop;
      scrollTo({ top: y - 68 - vvTop(), behavior: REDUCED ? "auto" : "smooth" });
    };
    go();
    if (!main || !("ResizeObserver" in window)) return;
    let h = main.offsetHeight;
    const ro = new ResizeObserver(() => {
      if (main.offsetHeight !== h) {
        h = main.offsetHeight;
        go();
      }
    });
    const names = ["wheel", "touchstart", "keydown", "pointerdown"];
    const stop = () => {
      ro.disconnect();
      clearTimeout(timer);
      names.forEach((n) => removeEventListener(n, stop));
    };
    const timer = setTimeout(stop, 2500);
    setTimeout(() => names.forEach((n) => addEventListener(n, stop, { passive: true })), 0);
    ro.observe(main);
  });
  for (const h of heads) {
    let s = h.nextElementSibling;
    while (s && s.tagName !== "SECTION") s = s.nextElementSibling;
    if (!s || !s.id || s.classList.contains("mod-head")) continue;
    for (const a of document.querySelectorAll('a[href="#' + s.id + '"]')) a.setAttribute("href", "#" + h.id);
  }
  const below = () => {
    const panel = document.getElementById("learningLessons");
    if (!panel) return;
    for (const a of document.querySelectorAll('#results a[href="#learningLessons"]')) {
      if (a.compareDocumentPosition(panel) & Node.DOCUMENT_POSITION_FOLLOWING && /\babove\b/.test(a.textContent)) a.textContent = a.textContent.replace(/\babove\b/, "below");
    }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", below, { once: true });
  else below();
})();
