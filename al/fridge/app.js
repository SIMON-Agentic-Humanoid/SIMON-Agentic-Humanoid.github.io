(() => {
  "use strict";
  const SS = window.SIMON_SESSIONS || {};
  const ORDER = ["fridge"].filter((k) => SS[k]);
  const $ = (id) => document.getElementById(id);
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  const SPEED_OPTS = { reasoning: [20, 30, 50], quiet: [30, 60, 100], placing: [2, 5, 10], robot: [1, 2, 3, 4] };
  const SPEED_NAME = { reasoning: "Reasoning", quiet: "Quiet thinking", placing: "Placing", robot: "Robot" };
  const PH_COLOR = { reasoning: "var(--ph-reason)", quiet: "var(--ph-quiet)", placing: "var(--ph-place)", robot: "var(--ph-robot)" };
  const speeds = Object.assign({ reasoning: 30, quiet: 60, placing: 5, robot: 2 }, (SS.fridge || {}).speeds || {});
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
  const BY = { agent: "judged by SIMON in the session", after: "judged after the session, from the trial’s pictures" };
  const clk = (s, Z = S) => (s - Z.timer_s) * (Z.timer_rate || 1);
  const verdictWord = (t) => t.stage === "door" ? t.success ? "✓ Door open" : "✗ Door not open" : t.success ? "✓ Coke in hand" : "✗ Not in hand";
  const stageWord = (t) => t.stage === "door" ? "door" : "full task";
  const judgedText = (t) => t.judged_by ? t.by === "after" ? `judged ${t.judged_by}` : `judged by ${t.judged_by}` : BY[t.by] || "";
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
    if (ORDER.length < 2) {
      for (const id of ["switch", "pswitch"]) $(id).style.display = "none";
      return;
    }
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
    $("gLabel").textContent = S.prior ? "starts from its simulation knowledge" : "starts with no knowledge";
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
  const K_MAP = { 1: 1, 2: 1, 3: 1, 4: 1, 5: 2, 6: 3, 7: 3, 8: 4, 9: 4, 10: 5, 11: 5, 12: 6, 13: 6, 14: 7, 15: 7, 16: 8, 17: 8, 18: 9, 19: 9, 20: 10, 21: 10 };
  const kOf = (tr) => tr && K_MAP[tr.n] || (tr ? tr.n : 1);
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
        x = `trial ${kOf(ex[0])} · ${stageWord(ex[0])}`;
      } else if (ex) {
        t = "The robot walks back";
        x = `to its start pose · trial ${kOf(ex[0])}`;
      } else {
        const tr = trialAt(s);
        t = "The robot stands";
        x = tr ? `final picture · trial ${kOf(tr)}` : "";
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
    $("gClock").textContent = fmtClock(clk(s));
    const veil = $("veil");
    if (g.src === "first" && !st.holding) {
      veil.classList.add("on");
      veil.textContent = "";
      veil.append(el("div", null, "Before the camera starts"), el("small", null, `SIMON reads its task; the third-person camera starts ${Math.round(S.film.video_s0)} s into the session`));
    } else if (g.src === "last" && !st.holding) {
      veil.classList.add("on");
      veil.textContent = "";
      veil.append(el("div", null, "The third-person camera stopped here"), el("small", null, "Its memory card was full. The head camera, lower right, keeps recording: trial 10 runs there."));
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
      rt.append(el("span", null, `Trial ${kOf(tr)} · ${stageWord(tr)}`));
      rt.append(el("span", "verdict " + (tr.success ? "v-ok" : "v-bad"), verdictWord(tr)));
      if (!tr.counted) rt.append(el("span", "nc", "not counted: an eleventh door trial"));
      box.append(rt);
      let why = tr.judged ? tr.judged.why : "";
      if (tr.by === "operator" && tr.operator) why = `Operator: ${tr.operator.why_wrong || "success"}. The agent had said: ${tr.judged.why}`;
      box.append(el("div", "why", why));
      const meta = [judgedText(tr), tr.task_s != null ? `${fmtMin(tr.task_s)} from the layout picture` : "", `${fmtTok(tr.tokens)} tokens`, `${tr.builds + tr.refused} candidates built, ${tr.refused} refused`].filter(Boolean).join(" · ");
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
    const dd = done.filter((t) => t.stage === "door" && t.counted);
    const tt = done.map((t) => t.split ? SPLIT.reduce((a, [k]) => a + (t.split[k] || 0), 0) : null).filter((v) => v != null);
    const tok = done.map((t) => t.tokens).filter((v) => v != null);
    const kn = S.knowledge.filter((x) => x.s <= s && x.op === "added");
    const L = kn.filter((x) => x.type === "lesson").length, K = kn.filter((x) => x.type === "skill").length;
    const cells = [["Door opened", dd.length ? `${dd.filter((t) => t.success).length}` : `${S.summary.door_success}`, dd.length ? `/${dd.length}` : `/${S.summary.door_trials} total`], ["Median per trial", fmtMin(median(tt)), " min"], ["Tokens per trial", fmtTok(median(tok)), ""], ["Written on robot", `${L}`, ` lessons · ${K} skills`]];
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
    if (!r || P.prev_n == null) return null;
    const names = [...r.params || [], ...r.phases || []];
    if (P.tool && P.tool.state !== "same") names.push(`${P.tool.file} (${P.tool.state})`);
    const p = el("div", "diffl");
    const prevK = P.prev_n ? K_MAP[P.prev_n] || P.prev_n : kOf(tr) - 1;
    if (names.length || (r.removed || []).length) {
      p.append(document.createTextNode(`Revised since trial ${prevK}: `));
      p.append(el("b", null, names.join(", ") || "–"));
      if ((r.removed || []).length) p.append(document.createTextNode(" · removed: " + r.removed.join(", ")));
    } else p.append(document.createTextNode(`Same program as trial ${prevK}.`));
    return p;
  }
  const KIND = { program: "SIMON authors the hinge-arc trajectory generator and synthesizes the 50 Hz door-opening phases.", knobs: "SIMON adapts stance, IK limits, and 50 Hz trajectory synthesis to this layout.", rows: "SIMON writes the 50 Hz joint rows directly via its own squat-reach + foot-pinned leg IK Python operator." };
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
    $("progRt").textContent = `trial ${kOf(tr)} of 10 · ${stageWord(tr)}`;
    const o = tr.objects || {};
    const can = o.soda, tray = o.tray;
    box.append(el("div", "ptitle", `Trial ${kOf(tr)} (${stageWord(tr)})` + (tr.goal ? ` · ${tr.goal}` : "")));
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
    const ts = el("span", "ts", fmtClock(clk(it.s)));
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
      const n = tr ? `${kOf(tr)} (${stageWord(tr)})` : it.tr;
      d.append(ts);
      if (it.ev === "layout") d.append(document.createTextNode(`TRIAL ${n} · the operator's layout is measured`));
      else if (it.ev === "run") d.append(document.createTextNode(it.part === "whole" ? `TRIAL ${n} · the robot runs the program` : `TRIAL ${n} · ${it.part}`));
      else if (it.ev === "verdict" && tr) {
        d.append(document.createTextNode(`TRIAL ${n} · `));
        d.append(el("span", tr.success ? "ok" : "bad", verdictWord(tr).toLowerCase() + (tr.counted ? "" : " (not counted)")));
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
      b.title = `${SPEED_NAME[g.cls]} · ${fmtClock(clk(g.s0))}–${fmtClock(clk(g.s1))}`;
      tl.append(b);
    }
    let seenK = /* @__PURE__ */ new Set();
    for (const t of S.trials) {
      if (t.picture_s == null) continue;
      const kn = kOf(t);
      if (!seenK.has(kn)) {
        seenK.add(kn);
        const m = el("div", "tm", String(kn));
        m.style.left = X(t.picture_s);
        tl.append(m);
      }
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
    $("tTime").textContent = `${fmtClock(clk(s))} · film ${fmtClock(vMain.currentTime)} / ${fmtClock(S.film.dur)}`;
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
  const SER = { fridge: { c: "var(--s-with)", hex: "#257de0" } };
  const SPLIT = [["think", "SIMON plans and builds", "#00968F"], ["robot", "Robot moves (trial and walk back)", "#E0782F"], ["judge", "SIMON judges the result", "#4A78C8"]];
  const NS = "http://www.w3.org/2000/svg";
  function sv(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.append(e);
    return e;
  }
  function heroAndTiles() {
    const X = SS[ORDER[0]], sm = X.summary;
    const tot = (t) => SPLIT.reduce((a, [k]) => a + (t.split && t.split[k] || 0), 0) / 60;
    const f5 = X.trials.filter((t) => t.n <= 5).map(tot), l10 = X.trials.filter((t) => t.n >= 11 && t.n <= 20).map(tot);
    X.m5 = mean(f5);
    X.m10 = mean(l10);
    const hs = $("topStats");
    hs.textContent = "";
    for (const [v, sub, l] of [[`${sm.door_success}`, ` / ${sm.door_trials}`, "door opened (the first ten door trials)"], [`${sm.full_success}`, ` / ${sm.full_trials}`, "coke taken out and held at the start"], [`${X.m5.toFixed(1)}→${X.m10.toFixed(1)}`, " min", "per trial: first 5 trials → last 10"]]) {
      const d = el("div", "hs");
      const vv = el("div", "v", v);
      vv.append(el("small", null, sub));
      d.append(vv);
      d.append(el("div", "l", l));
      hs.append(d);
    }
    const g = $("kgrid");
    g.textContent = "";
    const tok = X.trials.map((t) => t.tokens).filter((v) => v != null);
    const tiles = [["Door opened", [`${sm.door_success}`, `/${sm.door_trials}`], `the first ten door trials count; trial 20, an eleventh, also opened it`], ["Coke in hand", [`${sm.full_success}`, `/${sm.full_trials}`], `trials ${sm.full_success_trials.join(", ")}`], ["Minutes per trial", [X.m5.toFixed(1) + " → " + X.m10.toFixed(1), " min"], "first 5 trials → last 10, mean"], ["Tokens per trial", [fmtTok(median(tok)), ""], `median · ${fmtTok(tok.reduce((a, b) => a + b, 0))} over the ${X.trials.length} trials`], ["Written on the robot", [`${sm.lessons}`, " lessons"], `${sm.skills} skills · ${sm.iterations} iterations; it started from ${X.prior ? X.prior.lessons + " lessons and " + X.prior.skills + " skills from simulation" : "nothing"}`]];
    for (const [label, [v, small], d] of tiles) {
      const t = el("div", "tile");
      t.append(el("div", "l", label));
      const r = el("div", "row");
      const vv = el("span", "v", v);
      vv.append(el("small", null, small));
      r.append(vv);
      t.append(r);
      const r2 = el("div", "row");
      r2.append(el("span", "d", d));
      t.append(r2);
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
  function chartMinutes() {
    const X = SS[ORDER[0]], T = X.trials;
    const box = $("cMinutes");
    box.textContent = "";
    box.append(el("h3", null, "The minutes per trial fall as SIMON learns the task"));
    box.append(el("div", "cs", "Each bar: from the trial’s layout picture to SIMON’s verdict. D: open the door; F: the full task. ✓ success, ✗ failure."));
    const lg = el("div", "lg");
    for (const [, name, hex] of SPLIT) {
      const sp = el("span");
      const i = el("i", "bx");
      i.style.background = hex;
      sp.append(i, document.createTextNode(name));
      lg.append(sp);
    }
    box.append(lg);
    const W = 1100, H = 330, m = { l: 40, r: 10, t: 14, b: 62 };
    const svg = sv("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Minutes per trial, split into planning, robot motion and judging, for all 21 trials" }, box);
    const n = T.length, band = (W - m.l - m.r) / n, bw = Math.min(30, band * 0.62);
    const tot = (t) => SPLIT.reduce((a, [k]) => a + (t.split && t.split[k] || 0), 0) / 60;
    const vmax = 15, Y = (v) => H - m.b - v * (H - m.t - m.b) / vmax, X0 = (i) => m.l + band * (i + 0.5);
    for (const v of [0, 5, 10, 15]) {
      sv("line", { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), stroke: v ? "#e7e7e7" : "#c2c2c2", "stroke-width": 1 }, svg);
      sv("text", { x: m.l - 8, y: Y(v) + 4, "text-anchor": "end", class: "tick" }, svg).textContent = v;
    }
    sv("text", { x: 12, y: (m.t + H - m.b) / 2, transform: `rotate(-90 12 ${(m.t + H - m.b) / 2})`, "text-anchor": "middle", class: "tick" }, svg).textContent = "minutes";
    let doorN = 0;
    T.forEach((t, i) => {
      const x = X0(i) - bw / 2;
      let y0 = 0;
      const segs = SPLIT.filter(([k]) => t.split && t.split[k] != null);
      const group = sv("g", {}, svg);
      segs.forEach(([k, , hex], j) => {
        const v = t.split[k] / 60, ya = Y(y0 + v), yb = Y(y0), h = Math.max(0, yb - ya - (j < segs.length - 1 ? 2 : 0));
        const top = j === segs.length - 1, r = top ? Math.min(4, h) : 0;
        const yTop = yb - h;
        const d = top ? `M${x},${yb}V${yTop + r}Q${x},${yTop} ${x + r},${yTop}H${x + bw - r}Q${x + bw},${yTop} ${x + bw},${yTop + r}V${yb}Z` : `M${x},${yb}V${yTop}H${x + bw}V${yb}Z`;
        sv("path", { d, fill: hex }, group);
        y0 += v;
      });
      if (t.stage === "door") doorN += 1;
      sv("text", { x: X0(i), y: H - m.b + 16, "text-anchor": "middle", class: "tick" }, svg).textContent = t.n;
      sv("text", { x: X0(i), y: H - m.b + 30, "text-anchor": "middle", class: "tick" }, svg).textContent = t.stage === "door" ? "D" : "F";
      const mk = sv("text", { x: X0(i), y: H - m.b + 48, "text-anchor": "middle", "font-size": 14, fill: t.counted ? "#1d1d1f" : "#aeaeb2" }, svg);
      mk.textContent = t.success ? "✓" : "✗";
      if (!t.counted) sv("text", { x: X0(i), y: H - m.b + 60, "text-anchor": "middle", "font-size": 10, fill: "#6e6e73" }, svg).textContent = "not counted";
      const hit = sv("rect", { x: X0(i) - band / 2, y: m.t, width: band, height: H - m.t - m.b, fill: "transparent", tabindex: 0 }, svg);
      const on = (e) => {
        group.setAttribute("opacity", ".8");
        const rows = SPLIT.filter(([k]) => t.split && t.split[k] != null).map(([k, name, hex]) => [hex, fmtMin(t.split[k]), name]);
        showTip(e, rows, `Trial ${t.n} · ${stageWord(t)} · ${verdictWord(t)}${t.counted ? "" : " (not counted)"} · ${tot(t).toFixed(1)} min`);
      };
      hit.addEventListener("pointermove", on);
      hit.addEventListener("focus", (e) => {
        const r = hit.getBoundingClientRect();
        on({ clientX: r.left, clientY: r.top });
      });
      hit.addEventListener("pointerleave", () => {
        group.removeAttribute("opacity");
        hideTip();
      });
      hit.addEventListener("blur", () => {
        group.removeAttribute("opacity");
        hideTip();
      });
    });
    const avg = (i0, i1, v, label, lx, ly, anchor) => {
      sv("line", { x1: X0(i0) - band * 0.45, x2: X0(i1) + band * 0.45, y1: Y(v), y2: Y(v), stroke: "#1d1d1f", "stroke-width": 1.2, "stroke-dasharray": "5 4" }, svg);
      sv("text", { x: lx, y: ly, "text-anchor": anchor, "font-size": 13, fill: "#1d1d1f" }, svg).textContent = label;
    };
    avg(0, 4, X.m5, `first 5 trials: ${X.m5.toFixed(1)} min each`, X0(4) + band * 0.6, Y(X.m5) + 4, "start");
    avg(10, 19, X.m10, `last 10 trials: ${X.m10.toFixed(1)} min each`, (X0(10) + X0(19)) / 2, Y(X.m10) - 18, "middle");
  }
  function chartStages() {
    const X = SS[ORDER[0]];
    if (!window.SimonLiveAnalytics) return;
    const mkSeries = () => [{ name: "Door opened", shortLabel: "door", hex: "#257de0", items: X.trials.filter((t) => t.stage === "door" && t.counted).map((t, i) => ({ label: String(i + 1), ok: Boolean(t.success), verdict_s: t.verdict_s, seek_s: t.ran_s ?? t.picture_s })) }, { name: "Coke in hand", shortLabel: "fetch", hex: "#f47230", items: X.trials.filter((t) => t.stage === "full" && t.counted).map((t, i) => ({ label: String(i + 1), ok: Boolean(t.success), verdict_s: t.verdict_s, seek_s: t.ran_s ?? t.picture_s })) }];
    window.SimonLiveAnalytics.renderResultsRateChart($("cStages"), { title: "Success rate across trials (%)", sub: "Cumulative running success rate in each stage (10 counted trials)", kind: "cumPct", series: mkSeries(), xLabel: "trial of the stage", showTip, hideTip, onSeek: (sec) => {
      seekSession(sec);
      $("film").scrollIntoView({ behavior: "smooth" });
    } });
    window.SimonLiveAnalytics.renderResultsRateChart($("cLast5"), { title: "Last-5 trials success rate (%)", sub: "Rolling success rate over the most recent min(k, 5) trials in each stage", kind: "winPct", series: mkSeries(), xLabel: "trial of the stage", showTip, hideTip, onSeek: (sec) => {
      seekSession(sec);
      $("film").scrollIntoView({ behavior: "smooth" });
    } });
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
    if (ORDER.length > 1) legend(box, "bar");
    const isSpan = box.classList.contains("span");
    const W = isSpan ? 920 : 380, H = isSpan ? 215 : 230, m = { l: 38, r: 12, t: 10, b: 30 };
    const svg = sv("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": title }, box);
    const n = SS[ORDER[0]].trials.length, band = (W - m.l - m.r) / n, bw = ORDER.length > 1 ? Math.min(12, (band - 8) / 2) : Math.min(isSpan ? 22 : 12, band - 5);
    const raw = max || Math.max(...ORDER.flatMap((k) => SS[k].trials.map(val).filter((v) => v != null)));
    const step = niceStep(raw);
    const vmax = Math.ceil(raw / step - 1e-9) * step;
    const Y = (v) => H - m.b - v * (H - m.t - m.b) / vmax;
    for (let q = 0; q * step <= vmax + 1e-9; q++) {
      const v = q * step;
      sv("line", { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), stroke: v ? "#e7e7e7" : "#c2c2c2", "stroke-width": 1 }, svg);
      sv("text", { x: m.l - 6, y: Y(v) + 4, "text-anchor": "end", class: "tick" }, svg).textContent = fmtV(v, true);
    }
    for (let i = 0; i < n; i++) if (n <= 12 || i % 2 === 0) sv("text", { x: m.l + band * (i + 0.5), y: H - m.b + 16, "text-anchor": "middle", class: "tick" }, svg).textContent = i + 1;
    sv("text", { x: (m.l + W - m.r) / 2, y: H - 2, "text-anchor": "middle" }, svg).textContent = "trial";
    ORDER.forEach((k, j) => {
      SS[k].trials.forEach((t, i) => {
        const v = val(t);
        if (v == null) return;
        const x = m.l + band * (i + 0.5) + (ORDER.length > 1 ? j ? 1 : -1 - bw : -bw / 2), y = Y(v), h = Math.max(1, Y(0) - y), r = Math.min(4, h);
        const d = `M${x},${Y(0)}V${y + r}Q${x},${y} ${x + r},${y}H${x + bw - r}Q${x + bw},${y} ${x + bw},${y + r}V${Y(0)}Z`;
        const p = sv("path", { d, fill: SER[k].hex }, svg);
        const hit = sv("rect", { x: x - 2, y: m.t, width: bw + 4, height: H - m.t - m.b, fill: "transparent", tabindex: 0 }, svg);
        const on = (e) => {
          p.setAttribute("opacity", ".8");
          showTip(e, [[SER[k].hex, `${fmtV(v)}${unit}`, `trial ${i + 1} · ${stageWord(t)} ${t.success ? "✓" : "✗"}`]]);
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
    const X = SS[ORDER[0]];
    const tb = el("table", "t");
    const tr0 = el("tr");
    for (const h of ["#", "Stage", "What SIMON changed", "Candidates", "Picture → verdict", "Tokens", "Result", "Why"]) tr0.append(el("th", null, h));
    const thead = el("thead");
    thead.append(tr0);
    tb.append(thead);
    const body = el("tbody");
    for (const t of X.trials) {
      const r = el("tr");
      const P = t.program || {};
      r.append(el("td", "num", String(t.n)));
      const sc = el("td");
      sc.append(el("div", null, stageWord(t)));
      if (!t.counted) sc.append(el("div", "by", "not counted (an eleventh door trial)"));
      r.append(sc);
      r.append(el("td", null, P.lever || ""));
      r.append(el("td", "num", `${t.builds + t.refused} (${t.refused} refused)`));
      r.append(el("td", "num", t.split && t.split.cycle != null ? fmtMin(SPLIT.reduce((a, [k]) => a + (t.split[k] || 0), 0)) + " min" : t.task_s != null ? fmtMin(t.task_s) + " min" : "–"));
      r.append(el("td", "num", fmtTok(t.tokens)));
      const rc = el("td");
      rc.append(el("span", t.success ? "ok" : "bad", verdictWord(t)));
      rc.append(el("div", "by", judgedText(t)));
      r.append(rc);
      r.append(el("td", null, t.judged ? t.judged.why : ""));
      body.append(r);
    }
    tb.append(body);
    box.append(tb);
  }
  function renderPrograms(k) {
    const X = SS[k];
    const g = $("pgrid");
    g.textContent = "";
    const sub = $("progSub");
    sub.textContent = "";
    sub.append(document.createTextNode("Each trial shows the Python synthesis tool SIMON wrote on the robot (top) followed by the procedural 50 Hz trajectory routine built for that layout. Teal marks show revisions since the prior trial in the same stage. "));
    sub.append(el("b", null, "For Stage 1 (door), SIMON authors hinge-arc pull synthesis (tools/door_pull.py); for Stage 2 (fetch), SIMON authors foot-pinned squat IK over 2,106 joint rows (tools/ops_mine.py)."));
    for (const t of X.trials) {
      const P = t.program || {};
      const c = el("div", "pcard");
      const pt = el("div", "pt", `Trial ${t.n} · ${stageWord(t)}`);
      pt.append(el("span", "verdict " + (t.success ? "v-ok" : "v-bad"), t.success ? "✓" : "✗"));
      if (!t.counted) pt.append(el("span", "pg", "not counted"));
      if (t.goal) pt.append(el("span", "pg", t.goal));
      c.append(pt);
      const r = P.revised;
      const names = r ? [...r.params || [], ...r.phases || []] : [];
      c.append(el("div", "pd", P.prev_n == null ? KIND[P.kind] || "" : names.length ? `revised since trial ${P.prev_n}: ` + names.join(", ") : `same program as trial ${P.prev_n}`));
      if (P.code) c.append(codeBlock(P.code, P.marks, P.nwrap));
      g.append(c);
    }
  }
  function methodText() {
    const X = SS[ORDER[0]], sm = X.summary;
    const endClock = fmtClock(clk(X.video_end_s, X));
    const paras = [["The session. ", `One continuous real-robot session, ${X.trials.length} trials in 92 minutes. The task: "${X.task}". SIMON started from the knowledge it built in simulation: three packs, grasp and place, box carrying and navigation (${X.prior ? X.prior.lessons : "–"} lessons, ${X.prior ? X.prior.skills : "–"} skills). None of them is about opening a door or a fridge; doors appear only in navigation, as passages to walk through. It split the task in two stages itself: a door trial opens the fridge and leaves the scene as it is; a full-task trial, on the open fridge, squats, takes the coke out and holds it at the start pose.`], ["Success. ", `A door trial succeeds when the door ends open and stays open; ${sm.door_success} of the first ${sm.door_trials} door trials did. Trial 20 was an eleventh door trial: it also opened the door and is shown, but not counted. A full-task trial succeeds when the coke is in the hand at the start pose; ${sm.full_success} of ${sm.full_trials} did (trials ${sm.full_success_trials.join(", ")}). SIMON judged each trial from its pictures during the session; the operator confirmed trial 7 afterwards. The session ended before SIMON judged trial 21, so it was judged afterwards from the trial’s contact sheet: the can stayed in the fridge.`], ["One clock. ", `Every record is on one session clock: the agent’s stream, the trial server’s events, every model call, the head camera’s frames. The third-person video is placed on that clock by cross-correlating the robot’s motion in it with the head camera’s motion; the offset agrees within 0.1 s over each third of the 90-minute video, so there is no drift. The clock on the film is the LED stopwatch in the shot: it reads 00:00 when the stopwatch starts, 42 s into the session, and runs at the stopwatch’s own rate, which is 0.2 % fast against the session clock (fitted to 26 readings of the stopwatch, within 0.2 s on average). Times before the stopwatch starts are negative.`], ["The camera stopped early. ", `The third-person camera stopped at ${endClock} on the clock because its memory card was full. The last ${Math.round(X.s_end - X.video_end_s)} s of the session, trial 21 included, are on the head camera only; the film holds its last frame.`], ["Phases and speeds. ", `Robot: a trial’s execution, from its start to the end of its walk back. Placing: someone moving in the shot between a trial’s final picture and the next layout picture. Reasoning: everything else; when the agent’s stream shows nothing new for more than 15 s, the rest of that stretch is quiet thinking. The film file stores each phase at its default speed (robot ${X.speeds.robot}×, placing ${X.speeds.placing}×, reasoning ${X.speeds.reasoning}×, quiet ${X.speeds.quiet}×) by keeping every k-th original frame; the player changes speed per phase from there.`], ["Picture quality. ", "The film’s frames are the camera’s own 3840 × 2160 frames at 29.97 fps, never scaled. The camera’s export is HDR (HLG, BT.2020, 10 bit); for every screen it is tone-mapped to SDR BT.709 with one fixed 3D LUT (the HLG reference white at SDR white, a soft shoulder above it, out-of-gamut colours pulled to grey at equal luminance), then encoded with x264 at CRF 16 (preset slow). The head camera keeps its native 424 × 240 for RGB and depth, near-losslessly encoded."], ["Time per trial. ", "Each bar runs from the trial’s first layout picture to SIMON’s verdict: SIMON plans and builds until the robot moves; the robot runs the program and walks back; SIMON judges the pictures. The averages are of these bars. Tokens per trial are the input tokens of every model call from one verdict to the next (mostly cached context)."], ["Motion programs. ", "Each trial displays the verbatim Python operator SIMON wrote on the robot (tools/door_pull.py for door hinge-arc opening; tools/ops_mine.py for foot-pinned pelvis squat IK and occluded top-grasp), followed by the procedural 50 Hz trajectory synthesis routine executed on that layout. Above each program is SIMON’s own trial-card summary of what changed. Teal marks compare a trial with the previous trial in the same stage."], ["No physics simulator (kinematics allowed). ", "Physics simulation (mj_step / contact dynamics / policy rollout in sim) is strictly forbidden during real-world learning: every physical outcome comes from executing on the Unitree G1 hardware. Pure forward and inverse kinematics on the robot’s URDF/MJCF skeleton (mj_kinematics, zero dynamics) is permitted for offline joint-posture and self-collision checks."], ["Agent. ", "SIMON runs on Claude Opus 5.5 (Low reasoning effort) with frozen neural weights, revising only Python motion programs and persistent language context online."], ["Environment. ", "Workspace, authoring kit, and virtual-environment paths are rooted under ~/SIMON/."]];
    const box = $("methodText");
    box.textContent = "";
    for (const [b, t] of paras) {
      const p = el("p");
      p.append(el("b", null, b), document.createTextNode(t));
      box.append(p);
    }
    $("foot").textContent = "Built from the records of the continuous real-robot learning session. The film, the head camera, the stream and every number on this page come from those records.";
  }
  if (!ORDER.length) {
    document.body.prepend(el("p", null, "No session data found."));
    return;
  }
  if (window.SimonLiveAnalytics) {
    window.SimonLiveAnalytics.mountEgoDock();
    liveCurve = window.SimonLiveAnalytics.createLiveCurveController({ getModes: (Z) => [{ key: "full", label: "Fetch Coke", items: Z.trials.filter((t) => t.stage === "full" && t.counted).map((t, i) => ({ label: String(i + 1), ok: Boolean(t.success), verdict_s: t.verdict_s, seek_s: t.ran_s ?? t.picture_s })) }, { key: "door", label: "Open Door", items: Z.trials.filter((t) => t.stage === "door" && t.counted).map((t, i) => ({ label: String(i + 1), ok: Boolean(t.success), verdict_s: t.verdict_s, seek_s: t.ran_s ?? t.picture_s })) }], onSeek: (sec) => {
      cancelHold();
      seekSession(sec);
      play();
    }, showTip, hideTip });
  }
  buildSwitches();
  buildSpeeds();
  fitStage();
  heroAndTiles();
  chartMinutes();
  chartStages();
  chartBars("cTokens", "Tokens per trial", "Model input from one verdict to the next, millions; trial 21 had no verdict in the session", (t) => t.tokens == null ? null : t.tokens / 1e6, (v, ax) => ax ? String(Number(v.toFixed(2))) : v.toFixed(2), " M");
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
  if (window.SimonEmbeddedPlayer) window.SimonEmbeddedPlayer.mount({ session: "fridge", getSession: () => S, seek: (seconds) => {
    cancelHold();
    seekSession(seconds);
  }, play, pause, poster: "../../img/film_fridge.jpg" });
  requestAnimationFrame(loop);
})();
