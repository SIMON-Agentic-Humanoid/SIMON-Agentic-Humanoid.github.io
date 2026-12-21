(() => {
  "use strict";
  const fig = document.getElementById("plannerFig");
  if (!fig || !window.SIMON_PLANNER) return;
  const body = fig.querySelector(".pv2a-body"), cap = fig.querySelector(".pv2a-cap");
  if (!body) return;
  const M = "media/planner/";
  const twin = location.port === "8791" && (location.hostname === "127.0.0.1" || location.hostname === "localhost") ? location.hostname === "127.0.0.1" ? "localhost" : "127.0.0.1" : null;
  const X = (u) => twin && u && !/^(blob:|data:|[a-z]+:)/.test(u) ? location.protocol + "//" + twin + ":" + location.port + "/" + u.replace(/^\/+/, "") : u;
  const BACKS = [0, 5, 7, 10, 15, 25, 40, 60, 75];
  const NAME = { 0: "depth_now", 5: "mem_01_0", 7: "mem_01_4", 10: "mem_02_0", 15: "mem_03_0", 25: "mem_05_0", 40: "mem_08_0", 60: "mem_12_0", 75: "mem_15_0" };
  const SECS = { 5: "1 second", 7: "1.4 seconds", 10: "2 seconds", 15: "3 seconds", 25: "5 seconds", 40: "8 seconds", 60: "12 seconds", 75: "15 seconds" };
  const vid = fig.querySelector(".pv2a-film video");
  const boxStills = {};
  fig.querySelectorAll(".pv2a-pic[data-t]").forEach((pic) => {
    const img = pic.querySelector("img"), now = pic.classList.contains("pv2a-now");
    const t = parseFloat(pic.dataset.t), back = now ? 0 : Math.round((20.0225 - t) / 0.2);
    if (img) boxStills[back] = { src: X(img.getAttribute("src")), alt: img.getAttribute("alt") || "", empty: false };
  });
  const refImg = fig.querySelector(".pv2a-ref img");
  const instr = fig.querySelector(".pv2a-instr q");
  const BOX = { key: "box", label: "Onto the coffee table", command: instr ? instr.textContent : "place the box on top of the coffee table", film: X("media/dit/exec_box_c960.mp4"), filmFull: "media/dit/exec_box.mp4", first: X(M + "robot_first.jpg"), poster: X(M + "robot_poster.jpg"), depthSteps: fig.dataset.depthSteps, referenceSteps: M + "box/reference_steps.avif", referenceStepsAlt: fig.dataset.referenceSteps, refStill: X(refImg ? refImg.getAttribute("src") : M + "reference_step.webp"), refAlt: refImg ? refImg.getAttribute("alt") : "", lead: 1.3775, steps: 210, firstStep: 6, len: 40.5, stillT: 20.0225, stills: boxStills, filmLabel: vid ? vid.getAttribute("aria-label") : "", note: "" };
  const T = (key, label, command, len, lead, steps, firstStep, stillT, emptyBacks, extra) => {
    const stills = {};
    for (const b of BACKS) {
      const empty = emptyBacks.includes(b);
      stills[b] = { src: X(M + key + "/" + NAME[b] + ".png"), empty, alt: b === 0 ? "Depth picture from the head camera at this step." : empty ? "No memory frame yet: the planner’s session is younger than " + SECS[b] + "." : "Depth frame of the head camera " + SECS[b] + " before this step." };
    }
    return Object.assign({ key, label, command, film: X("media/dit/exec_" + key + "_c960.mp4"), filmFull: "media/dit/exec_" + key + ".mp4", first: X(M + key + "/robot_first.jpg"), poster: X(M + key + "/robot_poster.jpg"), depthSteps: M + key + "/depth_steps.webp", referenceSteps: M + key + "/reference_steps.avif", referenceStepsAlt: M + key + "/reference_steps.webp", refStill: X(M + key + "/reference_step.webp"), refAlt: "The reference, drawn as the robot at two moments in one picture: at this step and 1.5 seconds later.", lead, steps, firstStep, len, stillT, stills, filmLabel: "Film of the real robot carrying out the instruction “" + command + "”.", note: "" }, extra || {});
  };
  const TASKS = [T("sofa", "Onto the sofa", "place the item on top of the sofa", 39.5, 6.1574, 229, 30, 23.4426, []), BOX, T("nav", "Walk to the goal", "walk to the destination location", 12.5, 1.4774, 70, 7, 9.9226, [60, 75]), T("crawl", "Crawl under the table", "crawl on hands and knees beneath the table", 31, 0.5572, 158, 2, 14.4428, []), T("stairs", "Up the stairs", "climb up the staircase to the next storey", 10.8, 0.5368, 57, 2, 6.4632, [40, 60, 75], { refAlt: "The reference, drawn as the robot at two moments in one picture, seen from the side: at this step and 1.5 seconds later, the later pose standing higher, at its measured height.", note: " Here the poses are seen from the side, and the later one stands at its measured height." })];
  const capStill = cap && cap.querySelector(".pv2a-cap-still"), capLive = cap && cap.querySelector(".pv2a-cap-live");
  const R = '<i class="m-var">r</i>';
  const words = (cfg) => " The two poses are the reference " + R + " at that step and 1.5&nbsp;s later: its joints, drawn at the robot’s measured base pose; HERO-S tracks " + R + " at 50&nbsp;Hz." + (cfg.note || "");
  const caption = (cfg) => {
    if (capStill) capStill.innerHTML = "The pictures show one planning step of this film." + words(cfg);
    if (capLive) capLive.innerHTML = "The pictures follow the film, one planning step every 0.2&nbsp;s." + words(cfg);
  };
  const row = document.createElement("div");
  row.className = "pv2a-tasks";
  row.setAttribute("role", "tablist");
  row.setAttribute("aria-label", "Tasks shown by the planner figure");
  if (!body.id) body.id = "pv2aBody";
  const tabs = TASKS.map((cfg) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "pv2a-task";
    b.id = "pv2aTask-" + cfg.key;
    b.setAttribute("role", "tab");
    b.setAttribute("aria-controls", body.id);
    b.dataset.task = cfg.key;
    b.innerHTML = '<i aria-hidden="true"></i><span></span>';
    b.querySelector("span").textContent = cfg.label;
    row.appendChild(b);
    return b;
  });
  body.insertAdjacentElement("afterend", row);
  let cur = "box";
  fig.dataset.referenceSteps = BOX.referenceSteps;
  fig.dataset.referenceStepsAlt = BOX.referenceStepsAlt;
  fig.dataset.depthSteps = BOX.depthSteps;
  if (vid && vid.readyState === 0 && vid.preload === "none") {
    vid.dataset.full = BOX.filmFull;
    vid.setAttribute("src", BOX.film);
  }
  const mark = (key) => tabs.forEach((b) => {
    const on = b.dataset.task === key;
    b.setAttribute("aria-selected", on ? "true" : "false");
    b.tabIndex = on ? 0 : -1;
  });
  mark(cur);
  caption(BOX);
  const choose = (key) => {
    if (key === cur) return;
    const cfg = TASKS.find((c) => c.key === key);
    if (!cfg) return;
    cur = key;
    mark(key);
    caption(cfg);
    window.SIMON_PLANNER.setTask(cfg);
    readout.dataset.task = key;
    data = null;
  };
  const conn = navigator.connection, lean = !!(conn && conn.saveData) || navigator.deviceMemory && navigator.deviceMemory < 4;
  const cfgOf = (key) => TASKS.find((c) => c.key === key);
  const ahead = (key) => {
    if (key !== cur) window.SIMON_PLANNER.prefetch(cfgOf(key), !lean);
  };
  const idle = window.requestIdleCallback ? (fn, o) => window.requestIdleCallback(fn, o) : (fn) => setTimeout(fn, 400);
  let warmed = false;
  const warm = (first) => {
    if (warmed || lean) return;
    warmed = true;
    const keys = TASKS.map((c) => c.key), at = keys.indexOf(cur);
    const order = keys.map((k, i) => [Math.abs(i - at) + (i < at ? 0.5 : 0), k]).sort((x, y) => x[0] - y[0]).map((x) => x[1]).filter((k) => first || k !== cur);
    const slow = !!conn && /^(slow-2g|2g|3g)$/.test(conn.effectiveType || "");
    if (slow) order.splice(1);
    if (first) {
      idle(() => order.forEach((k) => window.SIMON_PLANNER.prefetch(cfgOf(k), false)), { timeout: 400 });
      return;
    }
    const nextOne = () => {
      const k = order.shift();
      if (!k) return;
      idle(() => window.SIMON_PLANNER.prefetch(cfgOf(k), false).then(nextOne, nextOne), { timeout: 2e3 });
    };
    nextOne();
  };
  if (twin) {
    if (document.readyState === "complete") warm(true);
    else window.addEventListener("load", () => warm(true), { once: true });
  } else {
    fig.addEventListener("pv2a:atlases", () => warm(false));
  }
  tabs.forEach((b, i) => {
    b.addEventListener("pointerenter", () => ahead(b.dataset.task));
    b.addEventListener("focus", () => ahead(b.dataset.task));
    b.addEventListener("click", () => choose(b.dataset.task));
    b.addEventListener("keydown", (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const k = e.key, n = tabs.length;
      const to = k === "ArrowRight" ? (i + 1) % n : k === "ArrowLeft" ? (i - 1 + n) % n : k === "Home" ? 0 : k === "End" ? n - 1 : -1;
      if (to < 0) return;
      e.preventDefault();
      tabs.forEach((t) => {
        t.tabIndex = -1;
      });
      tabs[to].tabIndex = 0;
      tabs[to].focus();
    });
  });
  row.addEventListener("focusout", (e) => {
    if (!row.contains(e.relatedTarget)) mark(cur);
  });
  const sub = fig.querySelector(".pv2a-ref .pv2a-sub");
  const readout = document.createElement("p");
  readout.className = "pv2a-readout";
  readout.hidden = true;
  readout.dataset.task = cur;
  readout.dataset.source = "measured base motion over the next 1.5 s";
  if (sub) sub.insertAdjacentElement("afterend", readout);
  let data = null, asked = "";
  const fmt = (v) => (v >= 0 ? "+" : "−") + Math.abs(v).toFixed(2) + "&nbsp;m";
  fig.addEventListener("pv2a:step", (e) => {
    readout.dataset.step = e.detail.step;
    if (readout.hidden) return;
    const key = e.detail.task;
    if (!data || data.task !== key) {
      if (asked !== key) {
        asked = key;
        fetch(M + key + "/steps.json").then((r) => r.json()).then((j) => {
          data = j;
        }).catch(() => {
        });
      }
      return;
    }
    const s = data.by_step && data.by_step[e.detail.step];
    readout.innerHTML = s ? "Base motion over the next 1.5&nbsp;s (measured): " + fmt(s.f) + " forward · " + fmt(s.u) + " up" : "";
  });
})();
