(() => {
  const root = document.documentElement;
  root.classList.add("ink");
  const ready = () => {
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready);
  else ready();
})();
(() => {
  const SEL = ".run-tab, .hl-card, .film, .kpi-card, .drawer, .mod-tile, .lsm-ms-card";
  let cur = null;
  const leave = () => {
    if (cur) {
      cur.classList.remove("is-inked");
      cur = null;
    }
  };
  document.addEventListener("pointermove", (e) => {
    const el = e.target.closest ? e.target.closest(SEL) : null;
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
})();
(() => {
  const nav = document.getElementById("nav");
  if (!nav) return;
  let bands = [], raf = 0, last = "";
  const collect = () => {
    bands = [...document.querySelectorAll("#top, section.sec, footer.foot")];
  };
  const tone = (el) => el.classList.contains("sec--light") || el.classList.contains("foot") ? 1 : 0;
  const smooth = (s) => s * s * (3 - 2 * s);
  const update = () => {
    raf = 0;
    if (!bands.length) collect();
    const y0 = nav.offsetHeight;
    const F = 24;
    const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
    let i = -1;
    for (let k = 0; k < bands.length; k++) {
      const r = bands[k].getBoundingClientRect();
      if (r.height > 0 && r.top <= y0 && r.bottom > y0) {
        i = k;
        break;
      }
    }
    let p = 0;
    if (i >= 0) {
      const cur = tone(bands[i]);
      p = cur;
      if (!atBottom) {
        for (let k = i + 1; k < bands.length; k++) {
          const t = tone(bands[k]);
          if (t === cur) continue;
          const d = bands[k].getBoundingClientRect().top - y0;
          if (d < F) p = cur + (t - cur) * smooth(Math.min(1, Math.max(0, 1 - d / F)));
          break;
        }
      }
    }
    const v = p.toFixed(3);
    if (v !== last) {
      last = v;
      nav.style.setProperty("--navp", v);
    }
  };
  const queue = () => {
    if (!raf) raf = requestAnimationFrame(update);
  };
  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", () => {
    collect();
    queue();
  });
  window.addEventListener("load", () => {
    collect();
    queue();
  });
  document.addEventListener("DOMContentLoaded", () => {
    collect();
    update();
  });
  let n = 0;
  const boot = () => {
    update();
    if (++n < 40) requestAnimationFrame(boot);
  };
  requestAnimationFrame(boot);
})();
