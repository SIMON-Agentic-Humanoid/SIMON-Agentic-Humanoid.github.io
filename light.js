(() => {
  "use strict";
  const root = document.documentElement;
  const LIGHT = "lt-nav-light", STILL = "lt-nav-still", BOOT = "lt-boot";
  const bands = document.getElementsByClassName("sec--light");
  let bar = null, meta = null, theme = null;
  const FAST = 40, HOLD = 800, LINK = 1200;
  let light = false, barH = 0, lastY = 0, fastAt = -1e9, booting = true, wait = 0;
  const release = () => {
    cancelAnimationFrame(wait);
    wait = requestAnimationFrame(() => {
      wait = requestAnimationFrame(() => {
        if (!booting) root.classList.remove(STILL);
      });
    });
  };
  const touching = () => {
    for (const b of bands) {
      const r = b.getBoundingClientRect();
      if (r.height > 0 && r.top <= barH + 0.5 && r.bottom > 0) return true;
    }
    return false;
  };
  function sync() {
    if (!bar && !(bar = document.getElementById("nav"))) return;
    if (!barH) barH = bar.offsetHeight;
    const y = window.scrollY, t = performance.now();
    if (Math.abs(y - lastY) > FAST) fastAt = Math.max(fastAt, t);
    lastY = y;
    const now = touching();
    if (now === light) return;
    light = now;
    if (t - fastAt < HOLD) {
      root.classList.add(STILL);
      release();
    }
    root.classList.toggle(LIGHT, light);
    if (!meta) meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      if (!theme) theme = { dark: meta.getAttribute("content"), light: getComputedStyle(bands[0]).backgroundColor };
      meta.setAttribute("content", light ? theme.light : theme.dark);
    }
  }
  root.classList.add(BOOT, STILL);
  let aimed = false;
  const aim = () => {
    if (aimed || location.hash.length < 2) return;
    let t = null;
    try {
      t = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    } catch (e) {
      aimed = true;
    }
    if (!t) return;
    aimed = true;
    const n = performance.getEntriesByType("navigation")[0];
    if (!n || n.type === "navigate") t.scrollIntoView();
  };
  const everyFrame = () => {
    aim();
    sync();
    if (booting) requestAnimationFrame(everyFrame);
  };
  requestAnimationFrame(everyFrame);
  const booted = () => {
    if (!booting) return;
    booting = false;
    sync();
    root.classList.remove(BOOT);
    release();
  };
  const onLoad = () => {
    sync();
    setTimeout(booted, 300);
  };
  if (document.readyState === "complete") onLoad();
  else addEventListener("load", onLoad);
  setTimeout(booted, 8e3);
  addEventListener("scroll", sync, { passive: true });
  addEventListener("click", (e) => {
    if (e.target && e.target.closest && e.target.closest('a[href^="#"]')) fastAt = performance.now() + LINK;
  }, true);
  addEventListener("resize", () => {
    barH = 0;
    sync();
  });
  addEventListener("pageshow", sync);
  const ready = () => {
    sync();
    const main = document.querySelector("main");
    if (main && "ResizeObserver" in window) new ResizeObserver(sync).observe(main);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready);
  else ready();
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target instanceof Element && e.target.closest('a[href^="#"]');
    if (!a || !("ResizeObserver" in window)) return;
    const t = document.getElementById(a.getAttribute("href").slice(1)), main = document.querySelector("main");
    if (!t || !main) return;
    let h = main.offsetHeight;
    const ro = new ResizeObserver(() => {
      if (main.offsetHeight !== h) {
        h = main.offsetHeight;
        t.scrollIntoView();
      }
    });
    const names = ["wheel", "touchstart", "keydown", "pointerdown"];
    const inner = (on) => {
      for (const f of document.querySelectorAll("iframe")) {
        try {
          names.forEach((n) => f.contentWindow[on ? "addEventListener" : "removeEventListener"](n, stop, { passive: true }));
        } catch (_) {
        }
      }
    };
    const look = setInterval(inner, 200, true);
    const stop = () => {
      ro.disconnect();
      clearTimeout(timer);
      clearInterval(look);
      inner(false);
      names.forEach((n) => removeEventListener(n, stop));
    };
    const timer = setTimeout(stop, 4e3);
    names.forEach((n) => addEventListener(n, stop, { passive: true }));
    inner(true);
    ro.observe(main);
  });
})();
