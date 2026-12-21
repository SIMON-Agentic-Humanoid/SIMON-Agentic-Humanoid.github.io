(() => {
  "use strict";
  const SS = window.SIMON_SESSIONS || {};
  const ORDER = ["with_prior", "without_prior"].filter((k) => SS[k]);
  const $ = (id) => document.getElementById(id);
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  const SPEED_OPTS = { reasoning: [10, 5, 2], quiet: [50, 20, 10], placing: [5, 2, 1], robot: [2, 1] };
  const SPEED_NAME = { reasoning: "Reasoning", quiet: "Quiet thinking", placing: "Placing", robot: "Robot" };
  const PH_COLOR = { reasoning: "var(--ph-reason)", quiet: "var(--ph-quiet)", placing: "var(--ph-place)", robot: "var(--ph-robot)" };
  const speeds = { reasoning: 10, quiet: 50, placing: 5, robot: 2 };
  const HOLD_MS = 3500;
  let holdOn = true;
  const fmtClock = (t) => {
    const neg = t < -0.5;
    t = Math.abs(t);
    const m = Math.floor(t / 60), s = Math.floor(t % 60);
    return (neg ? "−" : "") + String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  };
  const fmtMin = (t) => t == null ? "–" : `${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}`;
  const fmtTok = (n) => n == null ? "–" : n >= 1e6 ? (n / 1e6).toFixed(1) + " M" : n >= 1e3 ? Math.round(n / 1e3) + "k" : String(Math.round(n));
  const median = (a) => {
    if (!a.length) return null;
    const b = [...a].sort((x, y) => x - y);
    const m = b.length >> 1;
    return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2;
  };
  const mean = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const BY = { check: "the automatic check and the agent agree", agent: "judged by the agent against the automatic check", operator: "corrected by the operator" };
  for (const k of ORDER) {
    const S2 = SS[k];
    const f = S2.film;
    f.segs = f.segments.map((g) => Object.assign({}, g, { F0: g.f0 / f.fps, F1: (g.f0 + g.n) / f.fps }));
    f.dur = f.frames / f.fps;
    S2.know = {};
    for (const x of S2.knowledge) S2.know[x.key + "@" + x.s] = x;
    S2.holds = [];
    for (const x of S2.knowledge) {
      if (x.type !== "lesson" && x.type !== "skill") continue;
      S2.holds.push(x);
    }
    S2.tools = S2.stream.filter((it) => it.k === "tool");
    S2.toks = S2.stream.filter((it) => it.k === "tok");
    for (const t of S2.trials) {
      t.verdict_s = t.judged ? t.judged.s : null;
      t.ran_s = null;
      const p = t.program || {};
      const ran = (p.candidates || []).find((c) => c.id === p.ran);
      if (ran) t.ran_s = ran.s;
    }
  }
  function segAt(S2, t) {
    const g = S2.film.segs;
    let lo = 0, hi = g.length - 1;
    while (lo < hi) {
      const m = lo + hi + 1 >> 1;
      if (g[m].F0 <= t) lo = m;
      else hi = m - 1;
    }
    return lo;
  }
  function fileToSess(S2, t) {
    const g = S2.film.segs[segAt(S2, t)];
    const u = Math.max(0, Math.min(1, (t - g.F0) / (g.F1 - g.F0)));
    return g.s0 + u * (g.s1 - g.s0);
  }
  function sessToFile(S2, s) {
    const g = S2.film.segs;
    let i = g.findIndex((x2) => s < x2.s1);
    if (i < 0) i = g.length - 1;
    const x = g[i];
    const u = Math.max(0, Math.min(1, (s - x.s0) / (x.s1 - x.s0)));
    return Math.min(S2.film.dur - 1e-3, x.F0 + u * (x.F1 - x.F0));
  }
  const vMain = $("vMain"), vHead = $("vHead");
  let S = null;
  const st = { segIdx: -1, want: false, holding: false, holdT: null, lastS: 0, streamIdx: -1, follow: true, autoScroll: false, progKey: "", progSel: null, lastDom: 0 };
  function fitStage() {
    const box = $("stagebox");
    const k = box.clientWidth / 1920;
    $("stage").style.transform = `scale(${k})`;
  }
  window.addEventListener("resize", fitStage);
  function buildSwitches() {
    for (const [id, onPick] of [["switch", (k) => loadSession(k)], ["pswitch", (k) => renderPrograms(k)]]) {
      const box = $(id);
      box.textContent = "";
      for (const k of ORDER) {
        const b = el("button", null, SS[k].label);
        b.dataset.k = k;
        b.append(el("span", "n", `${SS[k].summary.success}/${SS[k].summary.layouts}`));
        b.onclick = () => {
          for (const x of box.children) x.classList.toggle("on", x === b);
          onPick(k);
        };
        box.append(b);
      }
      box.children[0].classList.add("on");
    }
  }
  const inlineOf = (s) => (s || "").replace(/_4k(_hdr)?\.mp4$/, "_1920$1.mp4");
  let FULLSCREEN = false;
  function filmList() {
    const hdr = typeof CAN_HDR_HEVC !== "undefined" && CAN_HDR_HEVC && S.film.srcHdr ? S.film.srcHdr : "";
    const big = hdr || S.film.src;
    return [...new Set(FULLSCREEN ? [big, S.film.src] : [inlineOf(big), inlineOf(S.film.src), S.film.src])].filter(Boolean);
  }
  function setFilm() {
    const list = filmList();
    let i = 0;
    vMain.onerror = () => {
      if (++i < list.length) {
        vMain.src = list[i];
        vMain.load();
      } else vMain.onerror = null;
    };
    vMain.src = list[0];
  }
  function swapFilm() {
    if (!S || vMain.getAttribute("src") === filmList()[0]) return;
    const t = vMain.currentTime || 0, play2 = !vMain.paused, rate = vMain.playbackRate || 1;
    vMain.addEventListener("loadedmetadata", () => {
      try {
        vMain.currentTime = t;
      } catch (_) {
      }
      vMain.playbackRate = rate;
      if (play2) vMain.play().catch(() => {
      });
    }, { once: true });
    setFilm();
    vMain.load();
  }
  function fsCheck() {
    let f = !!(document.fullscreenElement || document.webkitFullscreenElement);
    try {
      const pd = window.parent && window.parent !== window ? window.parent.document : null;
      const pf = pd && (pd.fullscreenElement || pd.webkitFullscreenElement);
      if (pf && (pf.contentWindow === window || pf.contains && [...pf.querySelectorAll("iframe")].some((x) => x.contentWindow === window))) f = true;
    } catch (_) {
    }
    if (f !== FULLSCREEN) {
      FULLSCREEN = f;
      swapFilm();
    }
  }
  document.addEventListener("fullscreenchange", fsCheck);
  document.addEventListener("webkitfullscreenchange", fsCheck);
  try {
    if (window.parent && window.parent !== window) {
      window.parent.document.addEventListener("fullscreenchange", fsCheck);
      window.parent.document.addEventListener("webkitfullscreenchange", fsCheck);
    }
  } catch (_) {
  }
  function loadSession(k) {
    cancelHold();
    S = SS[k];
    st.want = false;
    st.segIdx = -1;
    st.lastS = 0;
    st.streamIdx = -1;
    st.follow = true;
    st.progKey = "";
    st.progSel = null;
    st.progTrial = null;
    vMain.pause();
    vHead.pause();
    setFilm();
    vHead.src = S.film.head;
    vMain.load();
    vHead.load();
    $("gTask").textContent = S.task;
    $("gLabel").textContent = S.prior ? "with the simulation prior" : "without a prior";
    buildTimeline();
    buildStream();
    $("btnFollow").classList.remove("on");
    renderAll(0, true);
    updatePlayBtn();
  }
  function curSeg() {
    return S.film.segs[Math.max(0, st.segIdx)];
  }
  function applyRate() {
    const g = curSeg();
    let r = speeds[g.cls] / g.k;
    r = Math.max(0.0625, Math.min(16, r));
    vMain.playbackRate = r;
    vHead.playbackRate = r;
  }
  function play() {
    st.want = true;
    if (vMain.ended || vMain.currentTime >= S.film.dur - 0.05) seekSession(0);
    if (!st.holding) {
      if (!$("gToast").classList.contains("off")) cancelHold();
      vMain.play().catch(() => {
      });
      vHead.play().catch(() => {
      });
    }
    updatePlayBtn();
  }
  function pause() {
    st.want = false;
    cancelHold();
    vMain.pause();
    vHead.pause();
    updatePlayBtn();
  }
  function updatePlayBtn() {
    $("btnPlay").textContent = st.want ? "❚❚" : "▶";
    $("btnPlay").setAttribute("aria-label", st.want ? "Pause" : "Play");
  }
  $("btnPlay").onclick = () => st.want ? pause() : play();
  vMain.addEventListener("ended", () => {
    st.want = false;
    updatePlayBtn();
  });
  document.addEventListener("keydown", (e) => {
    if (e.target.closest("input,textarea,button")) return;
    if (e.code === "Space") {
      e.preventDefault();
      st.want ? pause() : play();
    }
  });
  function seekSession(s) {
    cancelHold();
    const f = sessToFile(S, s);
    vMain.currentTime = f;
    vHead.currentTime = f;
    st.lastS = s;
    st.segIdx = segAt(S, f);
    applyRate();
    renderAll(s, true);
  }
  function startHold(items) {
    cancelHold();
    st.holding = true;
    vMain.pause();
    vHead.pause();
    const ms = items.length > 1 ? Math.max(1400, Math.round(6e3 / items.length)) : HOLD_MS;
    let i = 0;
    const step = () => {
      if (!st.holding) return;
      if (i >= items.length) {
        endHold();
        return;
      }
      showToast(items[i], ms, items.length > 1 ? `${i + 1}/${items.length}` : "");
      i += 1;
      st.holdT = setTimeout(step, ms);
    };
    step();
  }
  function endHold() {
    if (st.holdT) clearTimeout(st.holdT);
    st.holding = false;
    st.holdT = null;
    hideToastSoon();
    if (st.want) {
      vMain.play().catch(() => {
      });
      vHead.play().catch(() => {
      });
    }
  }
  function cancelHold() {
    if (st.holdT) clearTimeout(st.holdT);
    st.holdT = null;
    st.holding = false;
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    const gt = $("gToast");
    if (gt) gt.classList.add("off");
  }
  function loop() {
    if (S) {
      const t = vMain.currentTime;
      const gi = segAt(S, t);
      if (gi !== st.segIdx) {
        st.segIdx = gi;
        applyRate();
      }
      const s = fileToSess(S, t);
      if (st.want && !st.holding && !vMain.paused && holdOn) {
        const ks = S.holds.filter((x) => x.s > st.lastS && x.s <= s);
        if (ks.length) startHold(ks);
      }
      if (!vMain.seeking) st.lastS = s;
      if (!vHead.seeking && Math.abs(vHead.currentTime - t) > 0.15) vHead.currentTime = t;
      if (vMain.paused !== vHead.paused) {
        if (vMain.paused) vHead.pause();
        else vHead.play().catch(() => {
        });
      }
      const now = performance.now();
      if (now - st.lastDom > 70) {
        st.lastDom = now;
        renderAll(s, false);
      }
    }
    requestAnimationFrame(loop);
  }
  function trialAt(s) {
    let cur = null;
    for (const t of S.trials) if (t.picture_s != null && t.picture_s <= s + 1e-6) cur = t;
    return cur;
  }
  function execAt(s) {
    for (const t of S.trials) for (const x of t.exec) if (x.start <= s && s < (x.end || x.start)) return [t, x];
    return null;
  }
  function pendingTool(s) {
    let p = null;
    for (const it of S.tools) {
      if (it.s <= s && (it.se == null || it.se > s)) p = it;
      if (it.s > s) break;
    }
    return p;
  }
  function thinkingAt(s) {
    for (const it of S.toks) {
      if (it.s <= s && s <= it.se + 1) return it;
      if (it.s > s) break;
    }
    return null;
  }
  function renderStatus(s) {
    if (!st.holding && !$("gToast").classList.contains("off")) cancelHold();
    else if (st.holding && execAt(s)) {
      cancelHold();
      if (st.want) {
        vMain.play().catch(() => {
        });
        vHead.play().catch(() => {
        });
      }
    }
    const g = curSeg();
    const box = $("gStatus"), dot = box.querySelector(".dot");
    let t = "Reasoning", x = "", col = PH_COLOR.reasoning, pulse = true;
    if (st.holding) {
      t = "New knowledge";
      x = "the film waits while it is written";
      col = "var(--ph-know)";
    } else if (g.cls === "robot") {
      const ex = execAt(s);
      col = PH_COLOR.robot;
      if (ex && ex[1].part === "whole") {
        t = "The robot runs the program";
        x = `trial ${ex[0].n}`;
      } else if (ex) {
        t = "The robot walks back";
        x = `to its start pose · trial ${ex[0].n}`;
      } else {
        const tr = trialAt(s);
        t = "The robot stands";
        x = tr ? `final picture · trial ${tr.n}` : "";
        pulse = false;
      }
    } else if (g.cls === "placing") {
      t = "The operator sets the next layout";
      col = PH_COLOR.placing;
    } else {
      const p = pendingTool(s), th = thinkingAt(s);
      if (p && /rw\.py\s+(go|trial)/.test(p.c || "")) {
        t = "Waiting for the robot side";
        x = p.h.split(" · ")[0];
        col = "var(--ph-quiet)";
      } else if (th) {
        t = "Thinking";
        x = `${fmtTok(th.n * Math.min(1, (s - th.s) / Math.max(0.5, th.se - th.s)))} tokens`;
      } else if (p) {
        t = "Running a command";
        x = p.h;
      }
      if (g.cls === "quiet" && !p && !th) {
        t = "Thinking";
        x = "no new output";
      }
    }
    $("gStatusT").textContent = t;
    $("gStatusX").textContent = x;
    dot.style.background = col;
    box.classList.toggle("pulse", pulse);
    const sp = st.holding ? "1×" : `${speeds[g.cls]}×`;
    $("gSpeed").textContent = sp;
    $("gClock").textContent = fmtClock(s - S.timer_s);
    const veil = $("veil");
    if (g.src === "first" && !st.holding) {
      veil.classList.add("on");
      veil.textContent = "";
      veil.append(el("div", null, "Before the first layout"), el("small", null, "SIMON reads its task and writes its first motion program; the camera starts with the first layout"));
    } else if (g.src === "last" && !st.holding) {
      veil.classList.add("on");
      veil.textContent = "";
      veil.append(el("div", null, "The camera stopped here"), el("small", null, "the last verdict and what it learned from it follow"));
    } else veil.classList.remove("on");
  }
  function renderResult(s) {
    const box = $("gResult");
    const tr = trialAt(s);
    if (!tr || tr.verdict_s == null || s < tr.verdict_s || execAt(s)) {
      box.classList.add("off");
      return;
    }
    const key = tr.id + "|res";
    if (box.dataset.key !== key) {
      box.dataset.key = key;
      box.textContent = "";
      const rt = el("div", "rt");
      rt.append(el("span", null, `Trial ${tr.n}`));
      rt.append(el("span", "verdict " + (tr.success ? "v-ok" : "v-bad"), tr.success ? "✓ Done" : "✗ Not done"));
      box.append(rt);
      let why = tr.judged ? tr.judged.why : "";
      if (tr.by === "operator" && tr.operator) why = `Operator: ${tr.operator.why_wrong || "success"}. The agent had said: ${tr.judged.why}`;
      box.append(el("div", "why", why));
      const meta = [BY[tr.by] || "", tr.task_s != null ? `${fmtMin(tr.task_s)} from the layout picture` : "", `${fmtTok(tr.tokens)} tokens`, `${tr.builds + tr.refused} candidates built, ${tr.refused} refused`].filter(Boolean).join(" · ");
      box.append(el("div", "meta", meta));
    }
    box.classList.remove("off");
  }
  let toastTimer = null;
  function showToast(x, holdMs, seq) {
    const ms = typeof holdMs === "number" ? holdMs : holdMs ? HOLD_MS : 0;
    const box = $("gToast");
    box.textContent = "";
    box.onclick = () => {
      cancelHold();
      if (st.want) {
        vMain.play().catch(() => {
        });
        vHead.play().catch(() => {
        });
      }
    };
    box.title = "Click to dismiss and continue";
    const tag = x.type === "skill" ? "sk" : "le";
    const word = x.type === "skill" ? x.op === "added" ? "NEW SKILL" : "SKILL REFINED" : x.op === "added" ? "NEW LESSON" : "LESSON CHANGED";
    box.append(el("span", "tk " + tag, `${word} · ${x.key}${seq ? ` (${seq})` : ""}`));
    box.append(el("div", null, x.type === "skill" ? x.name || x.summary : x.text || x.summary));
    if (x.type === "skill" && x.text) box.append(el("div", "why", x.text));
    const bar = el("div", "bar");
    box.append(bar);
    box.classList.remove("off");
    if (ms > 0) {
      bar.style.transition = "none";
      bar.style.width = "100%";
      requestAnimationFrame(() => {
        bar.style.transition = `width ${ms}ms linear`;
        bar.style.width = "0";
      });
    }
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => box.classList.add("off"), (ms || HOLD_MS) + 400);
  }
  function hideToastSoon() {
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $("gToast").classList.add("off"), 300);
  }
  let liveCurve = null;
  function renderKpis(s) {
    if (liveCurve) liveCurve.update(S, s);
    const done = S.trials.filter((t) => t.verdict_s != null && t.verdict_s <= s);
    const ok = done.filter((t) => t.success).length;
    const tt = done.map((t) => t.task_s).filter((v) => v != null);
    const tok = done.map((t) => t.tokens);
    const kn = S.knowledge.filter((x) => x.s <= s && x.op === "added");
    const L = kn.filter((x) => x.type === "lesson").length, K = kn.filter((x) => x.type === "skill").length;
    const cells = [["Layouts solved", done.length ? `${ok}` : `${S.summary.success}`, done.length ? `/${done.length}` : `/${S.summary.layouts} total`], ["Median per task", fmtMin(median(tt)), " min"], ["Tokens per task", fmtTok(median(tok)), ""], ["Written on robot", `${L}`, ` lessons · ${K} skills`]];
    const box = $("kpis");
    const key = cells.map((c) => c.join("|")).join("#");
    if (box.dataset.key === key) return;
    box.dataset.key = key;
    box.textContent = "";
    for (const [l, v, sm] of cells) {
      const d = el("div");
      d.append(el("div", "l", l));
      const vv = el("div", "v", v);
      vv.append(el("small", null, sm));
      d.append(vv);
      box.append(d);
    }
  }
  function codeBlock(text, marks, nwrap) {
    const box = el("div", "code");
    const re = /(#.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b(def|return|for|in|if|elif|else|while|import|from|as|and|or|not|lambda|break|continue)\b|\b(True|False|None)\b|(-?\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)(?=\s*=(?!=))|([A-Za-z_][\w.]*)(?=\()|([()\[\]{},:=*])/g;
    let inDoc = false;
    text.split("\n").forEach((line, i) => {
      const ln = el("span", "ln" + (marks && marks[i] ? " chg" : "") + (nwrap && i < nwrap ? " w" : ""));
      const q3 = (line.match(/"""/g) || []).length;
      if (inDoc || line.trimStart().startsWith('"""')) {
        ln.append(el("span", "c", line || " "));
        if (q3 % 2 === 1) inDoc = !inDoc;
        box.append(ln);
        return;
      }
      let last = 0, m;
      re.lastIndex = 0;
      while (m = re.exec(line)) {
        if (!m[0].length) {
          re.lastIndex++;
          continue;
        }
        if (m.index > last) ln.append(document.createTextNode(line.slice(last, m.index)));
        const cls = m[1] ? "c" : m[2] ? "s" : m[3] || m[4] ? "b" : m[5] ? "n" : m[6] ? "k" : m[7] ? "f" : "p";
        ln.append(el("span", cls, m[0]));
        last = re.lastIndex;
      }
      if (last < line.length) ln.append(document.createTextNode(line.slice(last)));
      if (!line.length) ln.append(document.createTextNode(" "));
      box.append(ln);
    });
    return box;
  }
  function revisedLine(tr) {
    const P = tr.program || {};
    const r = P.revised;
    if (!r) return null;
    const names = [...r.params || [], ...r.phases || []];
    if (P.tool && P.tool.state !== "same") names.push(`${P.tool.file} (${P.tool.state})`);
    const p = el("div", "diffl");
    if (names.length || (r.removed || []).length) {
      p.append(document.createTextNode(`Revised since trial ${tr.n - 1}: `));
      p.append(el("b", null, names.join(", ") || "–"));
      if ((r.removed || []).length) p.append(document.createTextNode(" · removed: " + r.removed.join(", ")));
    } else p.append(document.createTextNode(`Same program as trial ${tr.n - 1}.`));
    return p;
  }
  const KIND = { program: "Motion program P(x) from scratch: computes scene parameters from s₀, calls station & IK tools, and composes 50 Hz (R, H).", knobs: "Motion program P(x) with prior context: computes scene parameters from s₀, adapts skill & IK tools, and composes 50 Hz (R, H)." };
  function phaseBar(phases) {
    const wrap = el("div");
    const tot = phases.reduce((a, p) => a + (p.s || 0), 0) || 1;
    const bar = el("div", "phases");
    for (const p of phases) {
      const i = el("i", /walk|carry/.test(p.name) ? "w" : /lead_in|raise|final_hold/.test(p.name) ? "o" : "h");
      i.style.flex = String(Math.max(0.2, p.s || 0) / tot);
      i.title = `${p.name} · ${p.s} s`;
      bar.append(i);
    }
    wrap.append(bar);
    wrap.append(el("div", "ph-l", `${phases.length} phases, ${tot.toFixed(1)} s · ` + phases.map((p) => p.name).join(" › ")));
    return wrap;
  }
  function renderProgram(s, force) {
    const tr = trialAt(s);
    const box = $("prog");
    if (!tr) {
      if (st.progKey === "none" && !force) return;
      st.progKey = "none";
      st.progTrial = null;
      box.textContent = "";
      box.append(el("div", "ptitle", "No layout yet"));
      box.append(el("div", "psub", "SIMON reads its task, the robot API and its knowledge, and writes the motion program it will send with the first layout."));
      $("progRt").textContent = "";
      return;
    }
    const P = tr.program || {};
    const cands = (P.candidates || []).filter((c) => c.s <= s + 1e-6);
    const ranNow = tr.ran_s != null && tr.ran_s <= s + 1e-6;
    if (st.progTrial !== tr.id) st.progSel = null;
    const key = `${tr.id}|${cands.length}|${ranNow}|${st.progSel}`;
    if (st.progKey === key && !force) return;
    const sameTrial = st.progTrial === tr.id;
    st.progKey = key;
    st.progTrial = tr.id;
    const keep = box.scrollTop;
    box.textContent = "";
    $("progRt").textContent = `trial ${tr.n} of ${S.trials.length}`;
    const o = tr.objects || {};
    const can = o.soda, tray = o.tray;
    box.append(el("div", "ptitle", `Trial ${tr.n}` + (tr.goal ? ` · ${tr.goal}` : "")));
    if (can && tray) box.append(el("div", "psub", `Layout: can at ${(can[0] * 100).toFixed(0)}, ${(can[1] * 100).toFixed(0)} cm; tray at ${(tray[0] * 100).toFixed(0)}, ${(tray[1] * 100).toFixed(0)} cm (forward, left of the robot).`));
    if (cands.length) {
      box.append(el("div", "sec", `Programs built on this layout · ${cands.length}` + (ranNow ? "" : " so far")));
      const row = el("div", "cands");
      for (const c of cands) {
        const b = el("span", "cand " + (c.status === "built" ? "b" : "r") + (c.id === P.ran && ranNow ? " ran" : "") + (st.progSel === c.id ? " sel" : ""), `${c.id} ${c.status === "built" ? "✓" : "✗"}${c.id === P.ran && ranNow ? " ran" : ""}`);
        b.title = (c.status === "built" ? "built" : "refused") + (c.name ? ` · ${c.name}` : "") + (c.reason ? ` · ${c.reason}` : "");
        b.onclick = () => {
          st.progSel = st.progSel === c.id ? null : c.id;
          renderProgram(s, true);
        };
        row.append(b);
      }
      box.append(row);
    }
    const sel = st.progSel ? cands.find((c) => c.id === st.progSel) : null;
    if (sel) {
      box.append(el("div", "sec", `Candidate ${sel.id} · ${sel.status}`));
      if (sel.reason) box.append(el("div", "reason", sel.reason));
      if (sel.code) box.append(codeBlock(sel.code));
    } else if (ranNow && P.code) {
      box.append(el("div", "sec", "Ran on the robot" + (P.rows ? ` · ${P.rows.toLocaleString("en-US")} rows at 50 Hz` : "")));
      box.append(el("div", "psub", (KIND[P.kind] || "") + (P.tool ? ` Its values for this layout come from ${P.tool.file}, a function SIMON wrote on the robot at trial ${P.tool.written_trial}; it is shown first.` : "")));
      const rl = revisedLine(tr);
      if (rl) box.append(rl);
      box.append(codeBlock(P.code, P.marks, P.nwrap));
      if (P.phases && P.phases.length) {
        box.append(el("div", "sec", "Phases of the reference"));
        box.append(phaseBar(P.phases));
      }
    } else if (cands.length) {
      const c = cands[cands.length - 1];
      box.append(el("div", "sec", `Latest candidate ${c.id} · ${c.status}`));
      if (c.reason) box.append(el("div", "reason", c.reason));
      if (c.code) box.append(codeBlock(c.code));
    } else {
      box.append(el("div", "psub", "The layout is measured; SIMON prepares the motion program for it."));
    }
    box.scrollTop = sameTrial ? keep : 0;
  }
  function knowText(it) {
    const x = S.know[it.key + "@" + it.s];
    return x ? x.type === "skill" ? `${x.name || x.summary}${x.text ? " — " + x.text : ""}` : x.text || x.summary : it.key;
  }
  function streamItem(it) {
    const d = el("div", "it " + (it.k === "trial" ? "mark" : it.k));
    const ts = el("span", "ts", fmtClock(it.s - S.timer_s));
    ts.title = "Jump here";
    ts.onclick = (e) => {
      e.stopPropagation();
      seekSession(it.s);
    };
    if (it.k === "say") {
      d.append(ts, el("p", null, it.x));
    } else if (it.k === "think") {
      d.append(ts, el("span", "lbl", "Thinking"));
      d.append(el("p", null, it.x));
    } else if (it.k === "tok") {
      d.append(ts, el("span", "tok", `thinking · ${fmtTok(it.n)} tokens`));
    } else if (it.k === "tool") {
      const hd = el("div", "hd", it.h);
      d.append(ts, hd);
      if (it.c) d.append(el("pre", "cmd", it.c));
      d.append(el("pre", "out", it.o != null ? it.o || "(no output)" : "(running)"));
      if (it.img) {
        const im = el("img");
        im.src = it.img;
        im.alt = it.h;
        im.loading = "lazy";
        im.onclick = (e) => {
          e.stopPropagation();
          openLb(it.img);
        };
        d.append(im);
      }
      hd.onclick = () => d.classList.toggle("open");
    } else if (it.k === "trial") {
      const tr = S.trials.find((t) => t.id === it.tr);
      const n = tr ? tr.n : it.tr;
      d.append(ts);
      if (it.ev === "layout") d.append(document.createTextNode(`TRIAL ${n} · the operator's layout is measured`));
      else if (it.ev === "run") d.append(document.createTextNode(it.part === "whole" ? `TRIAL ${n} · the robot runs the program` : `TRIAL ${n} · ${it.part}`));
      else if (it.ev === "verdict" && tr) {
        d.append(document.createTextNode(`TRIAL ${n} · `));
        d.append(el("span", tr.success ? "ok" : "bad", tr.success ? "✓ done" : "✗ not done"));
        d.append(document.createTextNode(` · ${BY[tr.by] || ""}`));
      }
    } else if (it.k === "know") {
      const x = S.know[it.key + "@" + it.s] || {};
      d.append(ts);
      d.append(el("span", "tk " + (it.type === "skill" ? "sk" : "le"), `${it.type === "skill" ? "SKILL" : "LESSON"} ${it.key}${it.op === "added" ? "" : " · " + (x.status || it.op)}`));
      d.append(el("span", "kt", knowText(it)));
    }
    return d;
  }
  function buildStream() {
    const box = $("stream");
    box.textContent = "";
    S.streamEls = S.stream.map((it) => {
      const d = streamItem(it);
      d.classList.add("fut");
      box.append(d);
      return d;
    });
    st.streamIdx = -1;
    $("streamRt").textContent = "Claude Opus 5.5 · Low";
  }
  function renderStream(s) {
    const its = S.stream, els = S.streamEls;
    let lo = -1, hi = its.length - 1;
    while (lo < hi) {
      const m = lo + hi + 1 >> 1;
      if (its[m].s <= s + 1e-6) lo = m;
      else hi = m - 1;
    }
    const idx = lo;
    if (idx !== st.streamIdx) {
      if (st.streamIdx >= 0 && els[st.streamIdx]) els[st.streamIdx].classList.remove("cur");
      if (idx > st.streamIdx) for (let i = st.streamIdx + 1; i <= idx; i++) els[i].classList.remove("fut");
      else for (let i = idx + 1; i <= st.streamIdx; i++) els[i].classList.add("fut");
      st.streamIdx = idx;
      if (idx >= 0) els[idx].classList.add("cur");
      if (st.follow) pinStream();
    }
    if (idx >= 0 && its[idx].k === "tok") {
      const it = its[idx];
      const f = Math.min(1, (s - it.s) / Math.max(0.5, it.se - it.s));
      els[idx].querySelector(".tok").textContent = `thinking · ${fmtTok(it.n * f)} tokens`;
    }
  }
  function pinStream() {
    const b = $("stream");
    b.scrollTop = b.scrollHeight;
  }
  function setFollow(on) {
    st.follow = on;
    $("btnFollow").classList.toggle("on", !on);
    if (on) pinStream();
  }
  const sbox = $("stream");
  sbox.addEventListener("wheel", (e) => {
    if (e.deltaY < 0) setFollow(false);
  }, { passive: true });
  let touchY = null;
  sbox.addEventListener("touchstart", (e) => {
    touchY = e.touches[0].clientY;
  }, { passive: true });
  sbox.addEventListener("touchmove", (e) => {
    if (touchY != null && e.touches[0].clientY > touchY + 4) setFollow(false);
  }, { passive: true });
  sbox.addEventListener("keydown", (e) => {
    if (["ArrowUp", "PageUp", "Home"].includes(e.key)) setFollow(false);
  });
  sbox.addEventListener("scroll", () => {
    if (!st.follow && sbox.scrollHeight - sbox.scrollTop - sbox.clientHeight < 8) setFollow(true);
  });
  sbox.addEventListener("load", () => {
    if (st.follow) pinStream();
  }, true);
  $("btnFollow").onclick = () => setFollow(true);
  function buildTimeline() {
    const tl = $("timeline");
    tl.textContent = "";
    const X = (s) => `${(100 * s / S.s_end).toFixed(3)}%`;
    for (const g of S.film.segs) {
      const b = el("div", "band");
      b.style.left = X(g.s0);
      b.style.width = `${(100 * (g.s1 - g.s0) / S.s_end).toFixed(3)}%`;
      b.style.background = PH_COLOR[g.cls];
      b.title = `${SPEED_NAME[g.cls]} · ${fmtClock(g.s0 - S.timer_s)}–${fmtClock(g.s1 - S.timer_s)}`;
      tl.append(b);
    }
    for (const t of S.trials) {
      if (t.picture_s == null) continue;
      const m = el("div", "tm", String(t.n));
      m.style.left = X(t.picture_s);
      tl.append(m);
      if (t.verdict_s != null) {
        const v = el("div", "vm", t.success ? "✓" : "✗");
        v.style.left = X(t.verdict_s);
        v.style.color = t.success ? "#6be28a" : "#ff8a82";
        tl.append(v);
      }
    }
    for (const x of S.holds) {
      const k = el("div", "km");
      k.style.left = X(x.s);
      k.title = `${x.type} ${x.key}`;
      tl.append(k);
    }
    const h = el("div", "head");
    h.id = "tlHead";
    tl.append(h);
    let drag = false;
    const at = (e) => {
      const r = tl.getBoundingClientRect();
      return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * S.s_end;
    };
    tl.onpointerdown = (e) => {
      drag = true;
      tl.setPointerCapture(e.pointerId);
      seekSession(at(e));
    };
    tl.onpointermove = (e) => {
      if (drag) seekSession(at(e));
    };
    tl.onpointerup = () => {
      drag = false;
    };
    tl.onkeydown = (e) => {
      const s = fileToSess(S, vMain.currentTime);
      if (e.key === "ArrowRight") seekSession(Math.min(S.s_end, s + 10));
      if (e.key === "ArrowLeft") seekSession(Math.max(0, s - 10));
    };
  }
  function buildSpeeds() {
    const box = $("speeds");
    box.textContent = "";
    for (const cls of ["reasoning", "quiet", "placing", "robot"]) {
      const g2 = el("span", "grp");
      const sw2 = el("span", "sw");
      sw2.style.background = PH_COLOR[cls];
      g2.append(sw2, document.createTextNode(SPEED_NAME[cls]));
      for (const v of SPEED_OPTS[cls]) {
        const b = el("button", speeds[cls] === v ? "on" : null, `${v}×`);
        b.onclick = () => {
          speeds[cls] = v;
          buildSpeeds();
          applyRate();
        };
        g2.append(b);
      }
      box.append(g2);
    }
    const g = el("span", "grp");
    const sw = el("span", "sw");
    sw.style.background = "var(--ph-know)";
    sw.style.borderRadius = "50%";
    g.append(sw, document.createTextNode("New knowledge"));
    for (const [v, name] of [[true, "hold 3.5 s"], [false, "off"]]) {
      const b = el("button", holdOn === v ? "on" : null, name);
      b.onclick = () => {
        holdOn = v;
        if (!v && st.holding) {
          cancelHold();
          endHold();
        }
        buildSpeeds();
      };
      g.append(b);
    }
    box.append(g);
  }
  function renderAll(s, force) {
    if (!S) return;
    if (st.segIdx < 0) st.segIdx = segAt(S, sessToFile(S, s));
    renderStatus(s);
    renderResult(s);
    renderKpis(s);
    renderProgram(s, force);
    renderStream(s);
    const h = $("tlHead");
    if (h) h.style.left = `${(100 * s / S.s_end).toFixed(3)}%`;
    $("tTime").textContent = `${fmtClock(s - S.timer_s)} · film ${fmtClock(vMain.currentTime)} / ${fmtClock(S.film.dur)}`;
  }
  function openLb(src) {
    const lb = $("lb");
    lb.querySelector("img").src = src;
    lb.classList.add("on");
  }
  $("lb").onclick = () => $("lb").classList.remove("on");
  const tip = $("tip");
  function showTip(e, rows, title) {
    tip.textContent = "";
    if (title) tip.append(el("div", "tn", title));
    for (const [color, v, name] of rows) {
      const r = el("div");
      const i = el("i");
      i.style.background = color;
      r.append(i, el("span", "tv", v), document.createTextNode(" "), el("span", "tn", name));
      tip.append(r);
    }
    tip.style.display = "block";
    const x = Math.min(window.innerWidth - tip.offsetWidth - 12, e.clientX + 14), y = Math.max(8, e.clientY - tip.offsetHeight - 10);
    tip.style.left = `${x}px`;
    tip.style.top = `${y}px`;
  }
  function hideTip() {
    tip.style.display = "none";
  }
  const SER = { with_prior: { c: "var(--s-with)", hex: "#257de0" }, without_prior: { c: "var(--s-wo)", hex: "#f47230" } };
  const NS = "http://www.w3.org/2000/svg";
  function sv(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.append(e);
    return e;
  }
  function heroAndTiles() {
    const hs = $("topStats");
    hs.textContent = "";
    for (const k of ORDER) {
      const X = SS[k], sm = X.summary;
      const d = el("div", "hs");
      const v = el("div", "v", String(sm.success));
      v.append(el("small", null, ` / ${sm.layouts}`));
      d.append(v);
      const l = el("div", "l");
      const key = el("span", "key");
      key.style.background = SER[k].c;
      l.append(key, document.createTextNode(`layouts done · ${X.label.toLowerCase()}`));
      d.append(l);
      hs.append(d);
    }
    const g = $("kgrid");
    g.textContent = "";
    const tiles = [["Layouts done", (k) => {
      const sm = SS[k].summary;
      return [`${sm.success}`, `/${sm.layouts}`, `${sm.by_check} by the check · ${sm.by_agent} by the agent · ${sm.by_operator} by the operator`];
    }], ["Median time per task", (k) => {
      const tt = SS[k].trials.map((t) => t.task_s);
      return [fmtMin(median(tt)), " min", `mean ${fmtMin(mean(tt))} min`];
    }], ["Tokens per task", (k) => {
      const tk = SS[k].trials.map((t) => t.tokens);
      return [fmtTok(median(tk)), "", `median · ${fmtTok(tk.reduce((a, b) => a + b, 0))} over the ten`];
    }], ["Written on the robot", (k) => {
      const sm = SS[k].summary;
      return [`${sm.lessons}`, " lessons", `${sm.skills} skills · ${sm.iterations} iterations`];
    }], ["Knowledge it started with", (k) => {
      const p = SS[k].prior;
      return p ? [`${p.lessons}`, " lessons", `${p.skills} skills, from simulation`] : ["0", "", "starts empty"];
    }]];
    for (const [label, f] of tiles) {
      const t = el("div", "tile");
      t.append(el("div", "l", label));
      for (const k of ORDER) {
        const [v, sm, dd] = f(k);
        const r = el("div", "row");
        const key = el("span", "key");
        key.style.background = SER[k].c;
        const vv = el("span", "v", v);
        vv.append(el("small", null, sm));
        r.append(key, vv);
        t.append(r);
        const r2 = el("div", "row");
        r2.append(el("span", "d", dd));
        t.append(r2);
      }
      g.append(t);
    }
  }
  function legend(box, kind) {
    const lg = el("div", "lg");
    for (const k of ORDER) {
      const s = el("span");
      const i = el("i", kind === "bar" ? "bx" : null);
      i.style.background = SER[k].c;
      s.append(i, document.createTextNode(SS[k].label));
      lg.append(s);
    }
    box.append(lg);
  }
  function chartSuccess() {
    if (!window.SimonLiveAnalytics) return;
    const mkSeries = () => ORDER.map((k) => ({ name: SS[k].label, shortLabel: k === "with_prior" ? "with prior" : "without", hex: SER[k].hex, items: SS[k].trials.map((t) => ({ label: String(t.n), ok: Boolean(t.success), verdict_s: t.verdict_s, seek_s: t.ran_s ?? t.picture_s })) }));
    window.SimonLiveAnalytics.renderResultsRateChart($("cSuccess"), { title: "Success rate across trials (%)", sub: "Cumulative running success rate after each layout", kind: "cumPct", series: mkSeries(), xLabel: "trial", showTip, hideTip });
    window.SimonLiveAnalytics.renderResultsRateChart($("cLast5"), { title: "Last-5 trials success rate (%)", sub: "Rolling success rate over the most recent min(k, 5) trials", kind: "winPct", series: mkSeries(), xLabel: "trial", showTip, hideTip });
  }
  function niceStep(vmax) {
    const raw = vmax / 4;
    const p = Math.pow(10, Math.floor(Math.log10(raw)));
    for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= raw - 1e-12) return m * p;
    return 10 * p;
  }
  function chartBars(id, title, sub, val, fmtV, unit, max) {
    const box = $(id);
    box.textContent = "";
    box.append(el("h3", null, title));
    box.append(el("div", "cs", sub));
    legend(box, "bar");
    const W = 380, H = 230, m = { l: 34, r: 8, t: 10, b: 30 };
    const svg = sv("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": title }, box);
    const n = 10, band = (W - m.l - m.r) / n, bw = Math.min(12, (band - 8) / 2);
    const raw = max || Math.max(...ORDER.flatMap((k) => SS[k].trials.map(val).filter((v) => v != null)));
    const step = niceStep(raw);
    const vmax = Math.ceil(raw / step - 1e-9) * step;
    const Y = (v) => H - m.b - v * (H - m.t - m.b) / vmax;
    for (let q = 0; q * step <= vmax + 1e-9; q++) {
      const v = q * step;
      sv("line", { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), stroke: v ? "#e7e7e7" : "#c2c2c2", "stroke-width": 1 }, svg);
      sv("text", { x: m.l - 6, y: Y(v) + 4, "text-anchor": "end", class: "tick" }, svg).textContent = fmtV(v, true);
    }
    for (let i = 0; i < n; i++) sv("text", { x: m.l + band * (i + 0.5), y: H - m.b + 16, "text-anchor": "middle", class: "tick" }, svg).textContent = i + 1;
    sv("text", { x: (m.l + W - m.r) / 2, y: H - 2, "text-anchor": "middle" }, svg).textContent = "trial";
    ORDER.forEach((k, j) => {
      SS[k].trials.forEach((t, i) => {
        const v = val(t);
        if (v == null) return;
        const x = m.l + band * (i + 0.5) + (j ? 1 : -1 - bw), y = Y(v), h = Math.max(1, Y(0) - y), r = Math.min(4, h);
        const d = `M${x},${Y(0)}V${y + r}Q${x},${y} ${x + r},${y}H${x + bw - r}Q${x + bw},${y} ${x + bw},${y + r}V${Y(0)}Z`;
        const p = sv("path", { d, fill: SER[k].hex }, svg);
        const hit = sv("rect", { x: x - 2, y: m.t, width: bw + 4, height: H - m.t - m.b, fill: "transparent", tabindex: 0 }, svg);
        const on = (e) => {
          p.setAttribute("opacity", ".8");
          showTip(e, [[SER[k].hex, `${fmtV(v)}${unit}`, `${SS[k].label} · trial ${i + 1} ${t.success ? "✓" : "✗"}`]]);
        };
        hit.addEventListener("pointermove", on);
        hit.addEventListener("focus", (e) => {
          const r2 = hit.getBoundingClientRect();
          on({ clientX: r2.left, clientY: r2.top });
        });
        hit.addEventListener("pointerleave", () => {
          p.removeAttribute("opacity");
          hideTip();
        });
        hit.addEventListener("blur", () => {
          p.removeAttribute("opacity");
          hideTip();
        });
      });
    });
  }
  function tables() {
    const box = $("tables");
    box.textContent = "";
    for (const k of ORDER) {
      const X = SS[k];
      box.append(el("h3", null, X.label));
      const tb = el("table", "t");
      const tr0 = el("tr");
      for (const h of ["#", "Layout (can · tray, cm)", "Motion program", "Candidates", "Picture → verdict", "Tokens", "Result", "Why"]) tr0.append(el("th", null, h));
      const thead = el("thead");
      thead.append(tr0);
      tb.append(thead);
      const body = el("tbody");
      for (const t of X.trials) {
        const r = el("tr");
        const o = t.objects || {};
        const c = o.soda || [0, 0], y = o.tray || [0, 0];
        const P = t.program || {};
        const rv = P.revised;
        const names = rv ? [...rv.params || [], ...rv.phases || []] : [];
        r.append(el("td", "num", String(t.n)));
        r.append(el("td", "num", `${(c[0] * 100).toFixed(0)}, ${(c[1] * 100).toFixed(0)} · ${(y[0] * 100).toFixed(0)}, ${(y[1] * 100).toFixed(0)}`));
        const pc = el("td");
        pc.append(el("div", null, P.kind === "program" ? "own phases" : "default skill, own parameters"));
        if (t.n > 1) pc.append(el("div", "by", "revised: " + (names.join(", ") || "nothing")));
        r.append(pc);
        r.append(el("td", "num", `${t.builds + t.refused} (${t.refused} refused)`));
        r.append(el("td", "num", fmtMin(t.task_s) + " min"));
        r.append(el("td", "num", fmtTok(t.tokens)));
        const rc = el("td");
        rc.append(el("span", t.success ? "ok" : "bad", t.success ? "✓ done" : "✗ not done"));
        rc.append(el("div", "by", BY[t.by] || ""));
        r.append(rc);
        r.append(el("td", null, t.by === "operator" && t.operator ? `Operator: ${t.operator.why_wrong}` : t.judged ? t.judged.why : ""));
        body.append(r);
      }
      tb.append(body);
      box.append(tb);
    }
  }
  function renderPrograms(k) {
    const X = SS[k];
    const g = $("pgrid");
    g.textContent = "";
    const sub = $("progSub");
    sub.textContent = "";
    sub.append(document.createTextNode("The motion program each trial ran. Teal marks show what SIMON revised since the trial before. "));
    sub.append(el("b", null, X.prior ? "With its simulation knowledge, SIMON keeps the default grasp-and-place skill and revises its parameters." : "Without a prior, SIMON composes the phases itself and revises them trial by trial."));
    for (const t of X.trials) {
      const P = t.program || {};
      const c = el("div", "pcard");
      const pt = el("div", "pt", `Trial ${t.n}`);
      pt.append(el("span", "verdict " + (t.success ? "v-ok" : "v-bad"), t.success ? "✓" : "✗"));
      if (t.goal) pt.append(el("span", "pg", t.goal));
      c.append(pt);
      const r = P.revised;
      const names = r ? [...r.params || [], ...r.phases || []] : [];
      if (P.tool && P.tool.state !== "same") names.push(`${P.tool.file} (${P.tool.state})`);
      c.append(el("div", "pd", t.n === 1 ? KIND[P.kind] || "" : names.length ? "revised: " + names.join(", ") : "same program as before"));
      if (P.code) c.append(codeBlock(P.code, P.marks, P.nwrap));
      g.append(c);
    }
  }
  function methodText() {
    const W = SS.with_prior, O = SS.without_prior;
    const paras = [["The two sessions. ", `Same robot, same task, same ten-layout protocol, on the same day. "${W.label}" starts from the knowledge pack SIMON built in simulation (${W.prior ? W.prior.lessons : "–"} lessons and ${W.prior ? W.prior.skills : "–"} skills for grasping and placing); "${O.label}" starts with no knowledge. Neither carries anything over from an earlier real session.`], ["One clock. ", "Every record is on one session clock: the agent's stream (each line), the trial server's events, every model call, the head camera's frames. The iPhone video is placed on that clock by cross-correlating the robot's motion in the video with the head camera's motion: the peak is sharp (correlation 0.84) and the offset agrees within 0.02 s over each third of both videos, so there is no drift. The LED stopwatch in the shot is a separate hand-started clock; it runs about 0.2 % fast, so late in a session it reads a few seconds ahead of the panel."], ["Phases and speeds. ", "Robot: a trial's execution, from its start to the end of its walk back. Placing: someone moving in the shot between a trial's final picture and the next layout picture. Reasoning: everything else; when the agent's stream shows nothing new for more than 15 s, the rest of that stretch is quiet thinking. The film file stores each phase at its default speed (robot 2×, placing 5×, reasoning 10×, quiet 50×) by keeping every k-th original frame; the player changes speed per phase from there. Before the first layout and after the camera stopped, the nearest frame is held while the stream runs on."], ["Picture quality. ", "The film's frames are the iPhone's own 3840 × 2160 frames, never scaled or filtered, re-encoded with x264 at CRF 16 (preset slow) in the source's colour space. Measured against the original frames on a robot stretch: SSIM 0.994, PSNR 49.5 dB on average. The head camera keeps its native 636 × 360 for RGB and depth, near-losslessly encoded."], ["Success. ", `A trial is one layout. It is done when the can ends upright in the tray. The agent judges each trial from the after-picture; the automatic check (perception on the head camera) stands beside it, and its disagreements with the agent are marked. The operator corrected one verdict (with the prior, trial 3: the can stands in the tray leaning on the near rim). By these rules: ${W.summary.success} of ${W.summary.layouts} with the prior, ${O.summary.success} of ${O.summary.layouts} without; the automatic check alone counts ${W.summary.measured_success} and ${O.summary.measured_success}.`], ["Time and tokens per task. ", "Time per task runs from the layout picture to the agent's verdict and counts every trial. Tokens per task are the input tokens of every model call from one verdict to the next (mostly cached context); output tokens are small next to them and are not counted."], ["Motion programs. ", "The motion program shown for a trial is the procedural 50 Hz synthesis routine executed on the robot: coordinate frames and pelvis stations, whole-body arm + waist inverse kinematics keyframes, walking segments, and the timed trajectory builder returning the 50 Hz joint rows. Every coordinate and duration is the recorded value from that trial. Where SIMON wrote its own Python tool during the session (e.g., variant search or adaptive edge-gap station fitting), that function is shown first, verbatim as written on the robot. Teal marks show what SIMON revised since the trial before; layout-derived coordinates are not marked. Candidates are every program built on that layout, refused ones included, with the verifier’s reason."], ["No physics simulator (kinematics allowed). ", "Physics simulation (mj_step / contact dynamics / policy rollout in sim) is strictly forbidden during real-world learning: every physical outcome comes from executing on the Unitree G1 hardware. Pure forward and inverse kinematics on the robot’s URDF/MJCF skeleton (mj_kinematics, zero dynamics) is permitted for offline joint-posture and self-collision checks."], ["Agent. ", "Both sessions run SIMON on Claude Opus 5.5 (Low reasoning effort) with frozen neural weights, differing only in whether the agent starts from simulation knowledge packs or an empty context."], ["Environment. ", "Workspace, authoring kit, and virtual-environment paths are rooted under ~/SIMON/."]];
    const box = $("methodText");
    box.textContent = "";
    for (const [b, t] of paras) {
      const p = el("p");
      p.append(el("b", null, b), document.createTextNode(t));
      box.append(p);
    }
    $("foot").textContent = "Built from the records of the two real-robot learning sessions (with and without simulation context). The film, the head camera, the stream and every number on this page come from those records.";
  }
  if (!ORDER.length) {
    document.body.prepend(el("p", null, "No session data found."));
    return;
  }
  if (window.SimonLiveAnalytics) {
    window.SimonLiveAnalytics.mountEgoDock();
    liveCurve = window.SimonLiveAnalytics.createLiveCurveController({ getModes: (Z) => [{ key: Z.tag, label: Z.label, items: Z.trials.map((t) => ({ label: String(t.n), ok: Boolean(t.success), verdict_s: t.verdict_s, seek_s: t.ran_s ?? t.picture_s })) }], onSeek: (sec) => {
      cancelHold();
      seekSession(sec);
      play();
    }, showTip, hideTip });
  }
  buildSwitches();
  buildSpeeds();
  fitStage();
  heroAndTiles();
  chartSuccess();
  chartBars("cTime", "Time per task", "From the layout picture to the verdict, minutes", (t) => t.task_s == null ? null : t.task_s / 60, (v, ax) => ax ? String(Number(v.toFixed(2))) : v.toFixed(1), " min");
  chartBars("cTokens", "Tokens per task", "Model input from one verdict to the next, millions", (t) => t.tokens / 1e6, (v, ax) => ax ? String(Number(v.toFixed(2))) : v.toFixed(2), " M");
  tables();
  renderPrograms(ORDER[0]);
  methodText();
  const hm = /^#(\w+)@([\d.]+)$/.exec(location.hash || "");
  const first = hm && SS[hm[1]] ? hm[1] : ORDER[0];
  for (const b of $("switch").children) b.classList.toggle("on", b.dataset.k === first);
  loadSession(first);
  if (hm) {
    const go = () => seekSession(Math.min(S.s_end, parseFloat(hm[2])));
    go();
    vMain.addEventListener("loadedmetadata", go, { once: true });
  }
  if (window.SimonEmbeddedPlayer) window.SimonEmbeddedPlayer.mount({ session: "teacan", getSession: () => S, seek: (seconds) => {
    cancelHold();
    seekSession(seconds);
  }, play, pause, poster: "../../img/film_teacan.jpg" });
  requestAnimationFrame(loop);
})();
