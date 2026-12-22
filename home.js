(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  (() => {
    const menu = document.querySelector(".nav-menu");
    const sheet = $("nav-sheet");
    if (menu && sheet) {
      const ul = sheet.querySelector("ul");
      document.querySelectorAll('.nav-links li:not(.keep) a[href^="#"]').forEach((a) => {
        const li = document.createElement("li");
        li.appendChild(a.cloneNode(true));
        ul.appendChild(li);
      });
      const setOpen = (open) => {
        menu.setAttribute("aria-expanded", String(open));
        sheet.hidden = !open;
      };
      menu.addEventListener("click", () => setOpen(sheet.hidden));
      sheet.addEventListener("click", (e) => {
        if (e.target.closest("a")) setOpen(false);
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !sheet.hidden) {
          setOpen(false);
          menu.focus();
        }
      });
      document.addEventListener("pointerdown", (e) => {
        if (!sheet.hidden && !e.target.closest(".nav")) setOpen(false);
      });
      addEventListener("resize", () => {
        if (!sheet.hidden && innerWidth > 900) setOpen(false);
      });
    }
    const links = [...document.querySelectorAll('.nav-links a[href^="#"], .nav-sheet a[href^="#"]')];
    const linkMap = /* @__PURE__ */ new Map();
    links.forEach((a) => {
      const id = a.getAttribute("href").slice(1);
      (linkMap.get(id) || linkMap.set(id, []).get(id)).push(a);
    });
    const spyTargets = [...linkMap.keys()].map((id) => $(id)).filter(Boolean);
    if ("IntersectionObserver" in window && spyTargets.length) {
      const vis = /* @__PURE__ */ new Map();
      const spyIO = new IntersectionObserver((entries) => {
        entries.forEach((e) => vis.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0));
        let best = null, bestR = 0;
        vis.forEach((r, k) => {
          if (r > bestR) {
            bestR = r;
            best = k;
          }
        });
        links.forEach((a) => a.removeAttribute("aria-current"));
        if (best && bestR > 0) linkMap.get(best).forEach((a) => a.setAttribute("aria-current", "true"));
      }, { threshold: [0, 0.12, 0.3, 0.55], rootMargin: "-36% 0px -42% 0px" });
      spyTargets.forEach((s) => spyIO.observe(s));
    }
    const reveals = document.querySelectorAll("[data-reveal]");
    if (REDUCED || !("IntersectionObserver" in window)) {
      reveals.forEach((e) => e.classList.add("in"));
    } else {
      const revIO = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            revIO.unobserve(e.target);
          }
        });
      }, { rootMargin: "0px 0px -5% 0px", threshold: 0.05 });
      reveals.forEach((e) => revIO.observe(e));
    }
    const countEls = document.querySelectorAll("[data-count]");
    if (REDUCED || !("IntersectionObserver" in window)) {
      countEls.forEach((n) => {
        n.textContent = Number(n.dataset.count).toFixed(Number(n.dataset.dec || 0));
      });
    } else {
      const countIO = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const target = entry.target;
          countIO.unobserve(target);
          const goal = Number(target.dataset.count), dec = Number(target.dataset.dec || 0);
          const t0 = performance.now(), dur = 850;
          const step = (now) => {
            const p = clamp((now - t0) / dur, 0, 1);
            target.textContent = (goal * (1 - Math.pow(1 - p, 3))).toFixed(dec);
            if (p < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        });
      }, { threshold: 0.35 });
      countEls.forEach((n) => countIO.observe(n));
    }
    for (const a of document.querySelectorAll("[data-soon]")) {
      a.addEventListener("click", (e) => e.preventDefault());
    }
  })();
  const ClipAnnotations = /* @__PURE__ */ (() => {
    const SVG_NS = "http://www.w3.org/2000/svg";
    const sEl = (tag, attrs) => {
      const n = document.createElementNS(SVG_NS, tag);
      if (attrs) for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v));
      return n;
    };
    const bySrc = /* @__PURE__ */ new Map();
    const ensureIndex = () => {
      if (bySrc.size || !window.SIMON_CLIPS) return;
      for (const c of window.SIMON_CLIPS) if (c && c.src) bySrc.set(c.src, c);
    };
    const lookup = (src) => {
      if (!src) return null;
      ensureIndex();
      if (bySrc.has(src)) return bySrc.get(src);
      for (const [k, v] of bySrc.entries()) if (src.endsWith(k)) return v;
      return null;
    };
    const fmtSec = (s) => {
      s = Math.max(0, Math.round(s || 0));
      return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    };
    const activeStageIndex = (stages, t) => {
      if (!stages || !stages.length) return -1;
      let idx = 0;
      for (let i = 0; i < stages.length; i++) if ((stages[i].t0 || 0) <= t + 0.05) idx = i;
      return idx;
    };
    const interpPos = (goal, t) => {
      const kf = goal.at;
      if (!kf || !kf.length) return [goal.cx || 500, goal.cy || 400];
      if (t <= kf[0][0]) return [kf[0][1], kf[0][2]];
      for (let i = 0; i < kf.length - 1; i++) {
        const a = kf[i], b = kf[i + 1];
        if (t <= b[0]) {
          const u = clamp((t - a[0]) / Math.max(1e-3, b[0] - a[0]), 0, 1);
          return [a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
        }
      }
      const last = kf[kf.length - 1];
      return [last[1], last[2]];
    };
    const isOccluded = (goal, t) => {
      if (!goal.occlude) return false;
      return goal.occlude.some(([a, b]) => t >= a && t <= b);
    };
    const isVisibleAt = (goal, t) => {
      if (!goal.visible) return true;
      return goal.visible.some(([a, b]) => t >= a && t <= b);
    };
    function buildGoalSvg(svg, meta, showInactive = true) {
      svg.textContent = "";
      const goals = meta && meta.goals || [];
      if (!goals.length) return null;
      const nodes = goals.map((g) => {
        const grp = sEl("g", { class: "g-node" });
        let ringHalo = null, ringFill = null, ring = null, arrHalo = null, arr = null, ahHalo = null, ah = null, lbl = null, bBg = null, bNum = null;
        if (g.kind !== "point") {
          ringHalo = sEl("ellipse", { class: "g-ring-halo", rx: g.rx || 46, ry: g.ry || 18 });
          ringFill = sEl("ellipse", { class: "g-ring-fill", rx: g.rx || 46, ry: g.ry || 18 });
          ring = sEl("ellipse", { class: "g-ring", rx: g.rx || 46, ry: g.ry || 18 });
          arrHalo = sEl("line", { class: "g-arrow-halo" });
          ahHalo = sEl("polyline", { class: "g-arrow-halo" });
          arr = sEl("line", { class: "g-arrow" });
          ah = sEl("polyline", { class: "g-arrow" });
          lbl = sEl("text", { class: "g-lbl" });
          lbl.textContent = g.label || "specified navigation goal";
          grp.append(ringHalo, ringFill, ring, arrHalo, ahHalo, arr, ah, lbl);
        }
        if (g.badge != null) {
          bBg = sEl("circle", { class: "g-badge-bg", r: 14.5 });
          bNum = sEl("text", { class: "g-badge-num" });
          bNum.textContent = String(g.badge);
          grp.append(bBg, bNum);
        }
        svg.appendChild(grp);
        return { g, grp, ringHalo, ringFill, ring, arrHalo, arr, ahHalo, ah, lbl, bBg, bNum };
      });
      return function update(t) {
        const stages = meta && meta.stages || [];
        const si = activeStageIndex(stages, t);
        const activeGoalId = si >= 0 ? stages[si].goal_id : null;
        for (const n of nodes) {
          const { g } = n;
          const [cx, cy] = interpPos(g, t);
          const isAct = activeGoalId == null || g.id === activeGoalId || stages.length <= 1;
          const vis = isVisibleAt(g, t);
          const occ = isOccluded(g, t);
          const op = !vis ? 0 : isAct ? occ ? 0.36 : 1 : showInactive ? 0.38 : 0;
          n.grp.style.opacity = String(op);
          if (g.kind !== "point") {
            const rx = g.rx || 46, ry = g.ry || 18;
            for (const e of [n.ringHalo, n.ringFill, n.ring]) {
              e.setAttribute("cx", cx.toFixed(1));
              e.setAttribute("cy", cy.toFixed(1));
            }
            n.ringFill.style.opacity = isAct ? "1" : "0";
            const dir = g.label_dir || (cx > 540 ? "tl" : "tr");
            const dxSign = dir.endsWith("l") ? -1 : 1;
            const dySign = dir.startsWith("t") ? -1 : 1;
            const ax = cx + dxSign * rx * 0.74;
            const ay = cy + dySign * ry * 0.74;
            const anchor = dxSign < 0 ? "end" : "start";
            const tx = clamp(ax + dxSign * 64, anchor === "end" ? 214 : 34, anchor === "end" ? 966 : 750);
            const ty = clamp(ay + dySign * 42, 34, 534);
            for (const ln of [n.arrHalo, n.arr]) {
              ln.setAttribute("x1", tx.toFixed(1));
              ln.setAttribute("y1", ty.toFixed(1));
              ln.setAttribute("x2", ax.toFixed(1));
              ln.setAttribute("y2", ay.toFixed(1));
            }
            const ang = Math.atan2(ay - ty, ax - tx);
            const hl = 10.5, ha = 0.48;
            const p1x = ax - hl * Math.cos(ang - ha), p1y = ay - hl * Math.sin(ang - ha);
            const p2x = ax - hl * Math.cos(ang + ha), p2y = ay - hl * Math.sin(ang + ha);
            const pts = `${p1x.toFixed(1)},${p1y.toFixed(1)} ${ax.toFixed(1)},${ay.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}`;
            n.ahHalo.setAttribute("points", pts);
            n.ah.setAttribute("points", pts);
            const lx = clamp(tx + dxSign * 6, anchor === "end" ? 208 : 22, anchor === "end" ? 978 : 756);
            const ly = clamp(ty + (dySign < 0 ? -6 : 16), 26, 548);
            n.lbl.setAttribute("x", lx.toFixed(1));
            n.lbl.setAttribute("y", ly.toFixed(1));
            n.lbl.setAttribute("text-anchor", anchor);
          }
          if (n.bBg && n.bNum) {
            const bx = cx;
            const by = g.kind === "point" ? cy : Math.max(20, cy - (g.ry || 18) - 16);
            n.bBg.setAttribute("cx", bx.toFixed(1));
            n.bBg.setAttribute("cy", by.toFixed(1));
            n.bNum.setAttribute("x", bx.toFixed(1));
            n.bNum.setAttribute("y", by.toFixed(1));
          }
        }
      };
    }
    const stageColor = (meta, stg, si) => {
      const p = (stg && stg.prompt || "").toLowerCase();
      const grp = meta && meta.group || "";
      if (p.includes("crawl")) return "#BF5AF2";
      if (p.includes("edge of the table")) return "#0A84FF";
      if (grp === "stairs_up" || grp === "stairs_down" || p.includes("stair")) return "#64D2FF";
      if (grp === "obstacle" || p.startsWith("walk ") || p.startsWith("go to ")) return "#FF9F0A";
      if (meta && meta.stages && meta.stages.length > 1 && si === 0) return "#0A84FF";
      return "#30D158";
    };
    const stageLabel = (stages, si) => stages && stages.length > 1 ? `Language Command · Stage ${si + 1} of ${stages.length}` : "Language Command";
    function attachCardOverlay(container, vid, meta, isGalleryClip) {
      if (!meta || !(meta.stages || []).length && !(meta.goals || []).length) return;
      if (isGalleryClip) container.classList.add("has-hud");
      let updateGoals = null;
      if (meta.goals && meta.goals.length) {
        const svg = sEl("svg", { class: "goal-svg", viewBox: "0 0 1000 562.5", preserveAspectRatio: "xMidYMid slice", "aria-hidden": "true" });
        updateGoals = buildGoalSvg(svg, meta, false);
        container.appendChild(svg);
      }
      let cmdIn = null, cmdDot = null, cmdLab = null, cmdTxt = null;
      let curSi = -2, shownSi = -2, swapTimer = 0;
      if (meta.stages && meta.stages.length) {
        const wrap = el("div", "vid-cmd vid-cmd--card");
        if (meta.hud_align === "right") wrap.classList.add("is-right");
        cmdIn = el("div", "in");
        cmdDot = el("div", "dot");
        const body = el("div", "vid-cmd-body");
        cmdLab = el("div", "lab", "Language Command");
        cmdTxt = el("div", "txt", "—");
        body.append(cmdLab, cmdTxt);
        cmdIn.append(cmdDot, body);
        wrap.appendChild(cmdIn);
        container.appendChild(wrap);
      }
      const applyCardStage = (si) => {
        const stg = meta.stages[si];
        if (!stg) return;
        shownSi = si;
        cmdLab.textContent = stageLabel(meta.stages, si);
        cmdTxt.textContent = stg.prompt;
        cmdDot.style.background = stageColor(meta, stg, si);
      };
      const sync = () => {
        const t = vid.currentTime || 0;
        if (updateGoals) updateGoals(t);
        if (cmdIn && meta.stages && meta.stages.length) {
          const si = activeStageIndex(meta.stages, t);
          if (si >= 0 && si !== curSi) {
            curSi = si;
            if (shownSi === -2) {
              applyCardStage(si);
            } else {
              if (swapTimer) clearTimeout(swapTimer);
              cmdIn.classList.add("swap");
              swapTimer = setTimeout(() => {
                swapTimer = 0;
                if (shownSi !== curSi && curSi >= 0) applyCardStage(curSi);
                cmdIn.classList.remove("swap");
              }, 145);
            }
          }
        }
      };
      sync();
      vid.addEventListener("timeupdate", sync);
      vid.addEventListener("seeked", sync);
      vid.addEventListener("loadedmetadata", sync);
    }
    return { lookup, fmtSec, activeStageIndex, stageColor, stageLabel, buildGoalSvg, attachCardOverlay };
  })();
  const SpeedChip = { bind(video, chip, segs) {
    let raf = 0, last = "";
    const show = () => {
      const t = video.currentTime || 0;
      let lab = segs[segs.length - 1][2];
      for (const sg of segs) {
        if (t < sg[1]) {
          lab = sg[2];
          break;
        }
      }
      if (lab !== last) {
        chip.textContent = lab;
        last = lab;
      }
    };
    const loop = () => {
      show();
      raf = video.paused || video.ended ? 0 : requestAnimationFrame(loop);
    };
    const onPlay = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };
    video.addEventListener("play", onPlay);
    video.addEventListener("seeked", show);
    video.addEventListener("timeupdate", show);
    show();
    return () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      video.removeEventListener("play", onPlay);
      video.removeEventListener("seeked", show);
      video.removeEventListener("timeupdate", show);
    };
  } };
  const Lightbox = (() => {
    const dlg = $("lightbox"), lbImg = $("lbImg"), lbStage = $("lbStage"), lbVid = $("lbVid");
    const lbGoalSvg = $("lbGoalSvg"), lbAnnoBtn = $("lbAnnoBtn");
    const lbVidHud = $("lbVidHud"), lbCmdIn = $("lbCmdIn"), lbCmdDot = $("lbCmdDot"), lbCmdLab = $("lbCmdLab"), lbCmdTxt = $("lbCmdTxt");
    const lbStageTabs = $("lbStageTabs");
    const lbCtrl = $("lbCtrl"), lbPlayBtn = $("lbPlayBtn"), lbTime = $("lbTime");
    const lbScrub = $("lbScrub"), lbRateBtn = $("lbRateBtn"), lbFsBtn = $("lbFsBtn");
    const lbCap = $("lbCap"), lbClose = $("lbClose");
    let returnFocus = null;
    let pausedBgVideos = [];
    let activeMeta = null, updateLbGoals = null, stageBtns = [];
    let lbCurSi = -2, lbShownSi = -2, lbSwapTimer = 0;
    let annoOn = true, lbRaf = 0;
    let ctrlIdleTimer = 0, isScrubbing = false;
    const RATES = [1, 0.5, 2];
    const fmtClock = (sec) => {
      if (!Number.isFinite(sec) || sec < 0) return "0:00";
      const s = Math.floor(sec);
      const m = Math.floor(s / 60);
      return `${m}:${String(s % 60).padStart(2, "0")}`;
    };
    const syncPlayClass = () => {
      if (!lbStage || !lbVid) return;
      const playing = !lbVid.paused && !lbVid.ended;
      lbStage.classList.toggle("is-playing", playing);
      if (!playing) {
        if (ctrlIdleTimer) {
          clearTimeout(ctrlIdleTimer);
          ctrlIdleTimer = 0;
        }
        lbStage.classList.remove("ctrl-idle");
      }
    };
    const bumpCtrl = () => {
      if (!lbStage) return;
      lbStage.classList.remove("ctrl-idle");
      if (ctrlIdleTimer) clearTimeout(ctrlIdleTimer);
      if (lbVid && !lbVid.paused && !lbVid.ended && !isScrubbing) {
        ctrlIdleTimer = setTimeout(() => {
          if (lbCtrl && lbCtrl.matches(":hover")) {
            bumpCtrl();
            return;
          }
          if (lbVid && !lbVid.paused && !lbVid.ended && !isScrubbing) lbStage.classList.add("ctrl-idle");
        }, 2200);
      }
    };
    const syncTimeUi = () => {
      if (!lbVid) return;
      const dur = lbVid.duration;
      const cur = lbVid.currentTime || 0;
      const pct = Number.isFinite(dur) && dur > 0 ? Math.max(0, Math.min(100, cur / dur * 100)) : 0;
      if (lbStage) lbStage.style.setProperty("--lb-p", `${pct.toFixed(3)}%`);
      if (lbScrub) lbScrub.setAttribute("aria-valuenow", String(Math.round(pct)));
      if (lbTime) lbTime.textContent = `${fmtClock(cur)} / ${fmtClock(Number.isFinite(dur) ? dur : 0)}`;
    };
    const togglePlay = () => {
      if (!lbVid || lbVid.hidden) return;
      if (lbVid.paused || lbVid.ended) lbVid.play().catch(() => {
      });
      else lbVid.pause();
      bumpCtrl();
    };
    const toggleFs = () => {
      if (!lbStage) return;
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      if (fsEl) {
        if (document.exitFullscreen) document.exitFullscreen().catch(() => {
        });
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
      } else if (lbStage.requestFullscreen) {
        lbStage.requestFullscreen().catch(() => {
        });
      } else if (lbStage.webkitRequestFullscreen) {
        lbStage.webkitRequestFullscreen();
      } else if (lbVid && lbVid.webkitEnterFullscreen) {
        lbVid.webkitEnterFullscreen();
      }
      bumpCtrl();
    };
    if (lbVid) {
      lbVid.addEventListener("click", togglePlay);
      lbVid.addEventListener("dblclick", toggleFs);
      lbVid.addEventListener("play", () => {
        syncPlayClass();
        bumpCtrl();
      });
      lbVid.addEventListener("pause", syncPlayClass);
      lbVid.addEventListener("ended", syncPlayClass);
      lbVid.addEventListener("loadedmetadata", syncTimeUi);
      lbVid.addEventListener("durationchange", syncTimeUi);
      lbVid.addEventListener("timeupdate", syncTimeUi);
    }
    if (lbStage) {
      lbStage.addEventListener("pointermove", bumpCtrl);
      lbStage.addEventListener("pointerdown", bumpCtrl);
    }
    if (lbPlayBtn) lbPlayBtn.addEventListener("click", togglePlay);
    if (lbFsBtn) lbFsBtn.addEventListener("click", toggleFs);
    if (lbRateBtn) {
      lbRateBtn.addEventListener("click", () => {
        if (!lbVid) return;
        const idx = RATES.indexOf(lbVid.playbackRate);
        const next = RATES[(idx + 1) % RATES.length];
        lbVid.playbackRate = next;
        lbRateBtn.textContent = `${next}×`;
        bumpCtrl();
      });
    }
    if (lbScrub) {
      const seekFromEvent = (e) => {
        if (!lbVid || !Number.isFinite(lbVid.duration) || lbVid.duration <= 0) return;
        const rect = lbScrub.getBoundingClientRect();
        if (rect.width <= 0) return;
        const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        lbVid.currentTime = ratio * lbVid.duration;
        syncTimeUi();
      };
      lbScrub.addEventListener("pointerdown", (e) => {
        isScrubbing = true;
        lbScrub.classList.add("is-dragging");
        try {
          lbScrub.setPointerCapture(e.pointerId);
        } catch (_) {
        }
        seekFromEvent(e);
        bumpCtrl();
      });
      lbScrub.addEventListener("pointermove", (e) => {
        if (!isScrubbing) return;
        seekFromEvent(e);
      });
      const endScrub = (e) => {
        if (!isScrubbing) return;
        isScrubbing = false;
        lbScrub.classList.remove("is-dragging");
        try {
          lbScrub.releasePointerCapture(e.pointerId);
        } catch (_) {
        }
        bumpCtrl();
      };
      lbScrub.addEventListener("pointerup", endScrub);
      lbScrub.addEventListener("pointercancel", endScrub);
      lbScrub.addEventListener("keydown", (e) => {
        if (!lbVid || !Number.isFinite(lbVid.duration)) return;
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          lbVid.currentTime = Math.max(0, lbVid.currentTime - 2);
          syncTimeUi();
        }
        if (e.key === "ArrowRight") {
          e.preventDefault();
          lbVid.currentTime = Math.min(lbVid.duration, lbVid.currentTime + 2);
          syncTimeUi();
        }
      });
    }
    const setAnno = (on) => {
      annoOn = on;
      if (lbStage) lbStage.classList.toggle("anno-off", !annoOn);
      if (lbAnnoBtn) lbAnnoBtn.textContent = annoOn ? "Overlays: ON" : "Overlays: OFF";
    };
    if (lbAnnoBtn) lbAnnoBtn.addEventListener("click", () => setAnno(!annoOn));
    const applyLbStage = (si) => {
      if (!activeMeta || !activeMeta.stages) return;
      const stg = activeMeta.stages[si];
      if (!stg) return;
      lbShownSi = si;
      if (lbCmdLab) lbCmdLab.textContent = ClipAnnotations.stageLabel(activeMeta.stages, si);
      if (lbCmdTxt) lbCmdTxt.textContent = stg.prompt;
      if (lbCmdDot) lbCmdDot.style.background = ClipAnnotations.stageColor(activeMeta, stg, si);
    };
    const syncLbOverlay = () => {
      if (!dlg || !dlg.open || !activeMeta) return;
      const t = lbVid.currentTime || 0;
      if (updateLbGoals) updateLbGoals(t);
      const stages = activeMeta.stages || [];
      if (stages.length && lbCmdIn) {
        const si = Math.max(0, ClipAnnotations.activeStageIndex(stages, t));
        if (si !== lbCurSi) {
          lbCurSi = si;
          stageBtns.forEach((b, idx) => b.classList.toggle("is-on", idx === si));
          if (lbShownSi === -2) {
            applyLbStage(si);
          } else {
            if (lbSwapTimer) clearTimeout(lbSwapTimer);
            lbCmdIn.classList.add("swap");
            lbSwapTimer = setTimeout(() => {
              lbSwapTimer = 0;
              if (lbShownSi !== lbCurSi && lbCurSi >= 0) applyLbStage(lbCurSi);
              lbCmdIn.classList.remove("swap");
            }, 150);
          }
        }
      }
      lbRaf = requestAnimationFrame(syncLbOverlay);
    };
    let lbSpeedEl = null, lbSpeedOff = null;
    const bindLbSpeed = (segs) => {
      if (lbSpeedOff) {
        lbSpeedOff();
        lbSpeedOff = null;
      }
      if (lbSpeedEl) lbSpeedEl.hidden = true;
      if (!segs || !segs.length || !lbStage) return;
      if (!lbSpeedEl) {
        lbSpeedEl = el("span", "hl-speed lb-speed");
        lbStage.appendChild(lbSpeedEl);
      }
      lbSpeedEl.hidden = false;
      lbSpeedOff = SpeedChip.bind(lbVid, lbSpeedEl, segs);
    };
    const stopLbLoop = () => {
      bindLbSpeed(null);
      if (lbRaf) {
        cancelAnimationFrame(lbRaf);
        lbRaf = 0;
      }
      if (lbSwapTimer) {
        clearTimeout(lbSwapTimer);
        lbSwapTimer = 0;
      }
      activeMeta = null;
      updateLbGoals = null;
      stageBtns = [];
      lbCurSi = -2;
      lbShownSi = -2;
      if (lbGoalSvg) lbGoalSvg.textContent = "";
      if (lbVidHud) {
        lbVidHud.hidden = true;
        lbVidHud.classList.remove("is-right");
      }
      if (lbCmdIn) lbCmdIn.classList.remove("swap");
      if (lbStageTabs) {
        lbStageTabs.hidden = true;
        lbStageTabs.textContent = "";
      }
      if (lbAnnoBtn) lbAnnoBtn.hidden = true;
    };
    const restoreBgMedia = () => {
      document.documentElement.classList.remove("lb-open");
      const toResume = pausedBgVideos;
      pausedBgVideos = [];
      toResume.forEach((v) => {
        if (v && v.isConnected) v.play().catch(() => {
        });
      });
    };
    const close = () => {
      if (!dlg || !dlg.open) return;
      stopLbLoop();
      lbVid.pause();
      lbVid.removeAttribute("src");
      lbVid.load();
      dlg.close();
    };
    if (dlg) {
      dlg.addEventListener("close", () => {
        stopLbLoop();
        if (ctrlIdleTimer) {
          clearTimeout(ctrlIdleTimer);
          ctrlIdleTimer = 0;
        }
        const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
        if (fsEl && document.exitFullscreen) document.exitFullscreen().catch(() => {
        });
        lbVid.pause();
        restoreBgMedia();
        if (returnFocus && returnFocus.focus) {
          try {
            returnFocus.focus({ preventScroll: true });
          } catch (_) {
            returnFocus.focus();
          }
        }
      });
      dlg.addEventListener("keydown", (e) => {
        if (!lbStage || lbStage.hidden) return;
        if (e.key === " " && !e.target.closest("button")) {
          e.preventDefault();
          togglePlay();
        } else if (e.key === "ArrowLeft" && e.target !== lbScrub) {
          e.preventDefault();
          lbVid.currentTime = Math.max(0, (lbVid.currentTime || 0) - 2);
          syncTimeUi();
          bumpCtrl();
        } else if (e.key === "ArrowRight" && e.target !== lbScrub) {
          e.preventDefault();
          if (Number.isFinite(lbVid.duration)) lbVid.currentTime = Math.min(lbVid.duration, (lbVid.currentTime || 0) + 2);
          syncTimeUi();
          bumpCtrl();
        }
      });
      dlg.addEventListener("click", (e) => {
        if (e.target === dlg || e.target.closest("#lbClose")) close();
      });
      if (lbClose) lbClose.addEventListener("click", close);
    }
    const prepOpen = (trigger) => {
      returnFocus = trigger || document.activeElement;
      pausedBgVideos = [...document.querySelectorAll("main video")].filter((v) => !v.paused && !v.ended);
      pausedBgVideos.forEach((v) => v.pause());
      const frame = $("learningFrame");
      if (frame && frame.contentWindow) {
        try {
          frame.contentWindow.postMessage({ type: "simon:pause" }, "*");
        } catch (_) {
        }
      }
      document.documentElement.classList.add("lb-open");
      if (!dlg.open) dlg.showModal();
    };
    const mountMeta = (meta) => {
      stopLbLoop();
      const hasGoals = Boolean(meta && meta.goals && meta.goals.length);
      const hasStages = Boolean(meta && meta.stages && meta.stages.length);
      if (!hasGoals && !hasStages) return;
      activeMeta = meta;
      setAnno(true);
      if (lbAnnoBtn) lbAnnoBtn.hidden = false;
      if (lbGoalSvg && hasGoals) {
        updateLbGoals = ClipAnnotations.buildGoalSvg(lbGoalSvg, meta);
      }
      if (lbVidHud && hasStages) {
        lbVidHud.hidden = false;
        lbVidHud.classList.toggle("is-right", meta.hud_align === "right");
        if (lbStageTabs && meta.stages.length > 1) {
          lbStageTabs.hidden = false;
          const dur = meta.duration || 60;
          meta.stages.forEach((stg, idx) => {
            const tEnd = idx + 1 < meta.stages.length ? meta.stages[idx + 1].t0 : dur;
            const btn = el("button", "lb-stage-tab");
            btn.type = "button";
            const dot = el("span", "clip-stage-dot");
            dot.style.background = ClipAnnotations.stageColor(meta, stg, idx);
            const stLab = el("span", "st-stage", `Stage ${idx + 1}`);
            const q = el("span", "st-prompt", stg.prompt);
            const tm = el("span", "st-time", `${ClipAnnotations.fmtSec(stg.t0)}–${ClipAnnotations.fmtSec(tEnd)}`);
            btn.append(dot, stLab, q, tm);
            btn.addEventListener("click", () => {
              lbVid.currentTime = Math.max(0, (stg.t0 || 0) + 0.05);
              lbVid.play().catch(() => {
              });
            });
            lbStageTabs.appendChild(btn);
            stageBtns.push(btn);
          });
        }
      }
      lbRaf = requestAnimationFrame(syncLbOverlay);
    };
    return { openVideo(src, poster, caption, trigger, meta) {
      if (!dlg) {
        window.open(src, "_blank");
        return;
      }
      lbImg.hidden = true;
      if (lbStage) {
        lbStage.hidden = false;
        lbStage.classList.remove("ctrl-idle", "is-playing");
        lbStage.style.setProperty("--lb-p", "0%");
      }
      lbVid.hidden = false;
      lbVid.playbackRate = 1;
      if (lbRateBtn) lbRateBtn.textContent = "1×";
      if (lbTime) lbTime.textContent = "0:00 / 0:00";
      lbVid.poster = poster || "";
      lbVid.src = src;
      lbCap.textContent = caption || "";
      mountMeta(meta || ClipAnnotations.lookup(src));
      bindLbSpeed(meta && meta.speedSegments);
      prepOpen(trigger);
      lbVid.play().catch(() => {
      });
      bumpCtrl();
    }, openImage(src, caption, trigger) {
      if (!dlg) {
        window.open(src, "_blank");
        return;
      }
      stopLbLoop();
      lbVid.pause();
      if (lbStage) lbStage.hidden = true;
      lbVid.hidden = true;
      lbImg.hidden = false;
      lbImg.src = src;
      lbImg.alt = caption || "";
      lbCap.textContent = caption || "";
      prepOpen(trigger);
    } };
  })();
  (() => {
    const b = $("heroFilmBtn"), v = $("lbVid"), m = $("lbMuteBtn"), dlg = $("lightbox");
    if (m && v) {
      const icV = m.querySelector(".ic-vol"), icM = m.querySelector(".ic-mute");
      const sync = () => {
        const mu = v.muted || v.volume === 0;
        icV.style.display = mu ? "none" : "";
        icM.style.display = mu ? "" : "none";
        m.setAttribute("aria-pressed", mu ? "true" : "false");
        m.setAttribute("aria-label", mu ? "Unmute" : "Mute");
        m.title = mu ? "Unmute" : "Mute";
      };
      m.addEventListener("click", (e) => {
        e.stopPropagation();
        v.muted = !v.muted;
        if (!v.muted && v.volume === 0) v.volume = 1;
      });
      v.addEventListener("volumechange", sync);
      if (dlg) dlg.addEventListener("close", () => { m.hidden = true; });
      sync();
    }
    if (!b) return;
    b.addEventListener("click", (e) => {
      e.preventDefault();
      if (m) m.hidden = false;
      Lightbox.openVideo(b.dataset.src, b.dataset.poster, b.dataset.cap, b);
    });
  })();
  (() => {
    const RUNS = Array.isArray(window.SIMON_HERO_RUNS) && window.SIMON_HERO_RUNS.length ? window.SIMON_HERO_RUNS : window.SIMON_RUN ? [window.SIMON_RUN] : [];
    if (!RUNS.length || !$("v0")) return;
    let activeIdx = 0;
    let DATA = RUNS[0];
    let D = DATA.duration;
    let P = DATA.prompts || [];
    const v0 = $("v0"), v1 = $("v1"), v2 = $("v2");
    const FOLLOW = [v1, v2];
    const HEVC_OK = (() => {
      try {
        return v0.canPlayType('video/mp4; codecs="hvc1.1.6.L153.B0"') === "probably";
      } catch (_) {
        return false;
      }
    })();
    let hevcFailed = false;
    const mainSrc = (m) => m.third_hevc && HEVC_OK && !hevcFailed ? m.third_hevc : m.third;
    v0.addEventListener("error", () => {
      if (hevcFailed || !DATA.media.third_hevc || mainSrc(DATA.media) !== DATA.media.third_hevc) return;
      hevcFailed = true;
      const t = v0.currentTime || 0, again = want || !v0.paused;
      v0.addEventListener("loadedmetadata", () => {
        try {
          v0.currentTime = t;
        } catch (_) {
        }
        if (again) v0.play().catch(() => {
        });
      }, { once: true });
      v0.src = DATA.media.third;
      v0.load();
    });
    if (DATA.media.poster) v0.poster = DATA.media.poster;
    if (!REDUCED && matchMedia("(max-width: 820px), (hover: none) and (pointer: coarse) and (max-height: 540px)").matches) v0.preload = "metadata";
    v0.src = mainSrc(DATA.media);
    v1.dataset.src = DATA.media.rgb;
    v2.dataset.src = DATA.media.depth;
    const shot = $("shot");
    const viewElements = [...document.querySelectorAll("#views .view")];
    for (const view of viewElements) {
      view.tabIndex = 0;
      view.setAttribute("role", "button");
      view.setAttribute("aria-label", `${view.querySelector(".tag").textContent.replace(/\s+/g, " ").trim()}: enlarge this view`);
      view.setAttribute("aria-pressed", String(view.classList.contains("slot-main")));
      view.addEventListener("click", () => {
        if (view.classList.contains("slot-main")) return;
        const main = document.querySelector("#views .view.slot-main");
        const slot = [...view.classList].find((name) => name.startsWith("slot-"));
        main.classList.replace("slot-main", slot);
        view.classList.replace(slot, "slot-main");
        for (const item of viewElements) item.setAttribute("aria-pressed", String(item === view));
      });
      view.addEventListener("keydown", (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        event.stopPropagation();
        view.click();
      });
    }
    function ensureFollowLoaded() {
      if (!shot.classList.contains("show-views")) return;
      for (const video of FOLLOW) {
        if (!video.getAttribute("src") && video.dataset.src) {
          video.addEventListener("loadedmetadata", () => follow(v0.currentTime, true), { once: true });
          video.src = video.dataset.src;
          video.load();
        }
      }
      follow(v0.currentTime, true);
    }
    $("toggleViews").addEventListener("click", () => {
      const expanded = !shot.classList.contains("show-views");
      if (!expanded) {
        document.querySelector('#views [data-view="third"]').click();
        for (const video of FOLLOW) video.pause();
      }
      shot.classList.toggle("show-views", expanded);
      $("toggleViews").setAttribute("aria-expanded", String(expanded));
      if (expanded) ensureFollowLoaded();
      if (flyEnabled) {
        measureFly();
        queueFly();
      }
    });
    const fmt = (t, dec) => {
      t = Math.max(0, dec ? Math.floor(t * 10 + 1e-6) / 10 : t);
      const m = Math.floor(t / 60), s = t - m * 60;
      return m + ":" + (dec ? s.toFixed(1).padStart(4, "0") : String(Math.floor(s)).padStart(2, "0"));
    };
    const wall = () => "";
    const ICON = { play: '<svg viewBox="0 0 24 24"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z"/></svg>', pause: '<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4.2" height="14" rx="1.2"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.2"/></svg>' };
    const track = $("track"), labels = $("labels"), ticks = $("ticks");
    let segs = [], labs = [], chapBtns = [];
    const fitLabels = () => labs.forEach((a) => {
      a.style.visibility = a.clientWidth < 74 ? "hidden" : "visible";
    });
    addEventListener("resize", fitLabels);
    function mountRunUI() {
      segs.forEach((s) => s.remove());
      segs = [];
      labels.innerHTML = "";
      labs = [];
      const nSeg = P.length;
      P.forEach((p, i) => {
        const end = i + 1 < nSeg ? P[i + 1].t : D, l = p.t / D * 100, w = (end - p.t) / D * 100;
        const isFirst = i === 0, isLast = i === nSeg - 1;
        const isIdle = p.text === "stand still";
        const padL = isFirst ? 3 : 1;
        const padR = isLast ? 3 : 1;
        const cls = "segc" + (isFirst ? " is-first" : "") + (isLast ? " is-last" : "") + (isIdle ? " is-idle" : "");
        const s = el("div", cls);
        s.style.left = `calc(${l}% + ${padL}px)`;
        s.style.width = `max(2px, calc(${w}% - ${padL + padR}px))`;
        s.style.setProperty("--seg", p.color);
        track.appendChild(s);
        segs.push(s);
        const a = el("span", null, p.text);
        a.style.left = `${l}%`;
        a.style.width = `${w}%`;
        a.style.setProperty("--seg", p.color);
        labels.appendChild(a);
        labs.push(a);
      });
      ticks.innerHTML = "";
      const tickStep = DATA.tick_step || (D <= 60 ? 5 : 10);
      let tickN = 0;
      for (let t = 0; t <= D + 1e-6; t += tickStep, tickN++) {
        const x = t / D * 100;
        ticks.insertAdjacentHTML("beforeend", `<i style="left:${x}%"></i><span${tickN % 2 ? ' class="t-odd"' : ""} style="left:${clamp(x, 1.2, 98.8)}%">${fmt(t)}</span>`);
      }
      ticks.classList.toggle("t-many", tickN > 8);
      fitLabels();
      const titleEl = $("run-title");
      if (titleEl && DATA.title_lead) {
        titleEl.innerHTML = `${DATA.title_lead} <span>${DATA.title_accent || ""}</span>`;
      }
      const chapsEl = $("runChapters");
      chapBtns = [];
      if (chapsEl && Array.isArray(DATA.chapters)) {
        chapsEl.innerHTML = "";
        DATA.chapters.forEach((c) => {
          const btn = el("button", "run-chap");
          btn.type = "button";
          btn.dataset.runSeek = String(c.t);
          const col = c.color || "#86DFE9";
          btn.style.setProperty("--chap", col);
          const dot = el("i");
          dot.style.background = col;
          btn.append(dot, document.createTextNode(c.label + " "), el("small", null, fmt(c.t)));
          btn.addEventListener("click", () => {
            seek(Number(c.t));
            want = true;
            play();
          });
          chapsEl.appendChild(btn);
          chapBtns.push({ btn, t: Number(c.t) });
        });
      }
    }
    ["0.5", "1", "2"].forEach((r) => {
      const b = el("button", null, r + "×");
      b.type = "button";
      b.onclick = () => setRate(+r);
      b.dataset.r = r;
      $("speed").appendChild(b);
    });
    let rate = 2, drag = null, icon = "", cur = -2, shown = -2, want = false, cmdTimer = 0;
    const now = () => drag !== null ? drag : v0.currentTime;
    const snap = (t) => {
      const k = +DATA.kf_dt;
      return k > 0 ? clamp(Math.round(t / k) * k + 2e-3, 0, D - 0.02) : clamp(t, 0, D - 0.02);
    };
    let busySince = 0, loading = false;
    function setRate(r) {
      rate = r;
      v0.defaultPlaybackRate = r;
      v0.playbackRate = r;
      for (const b of $("speed").children) b.classList.toggle("on", +b.dataset.r === r);
    }
    function seek(t) {
      t = clamp(t, 0, D - 0.02);
      try {
        v0.currentTime = t;
      } catch (_) {
      }
      follow(t, true);
      paint(t);
    }
    const HEAL = new Map(FOLLOW.map((v) => [v, { t: -1, moved: 0, seek: 0, tries: 0, next: 0, last: 0 }]));
    let healAt = 0;
    for (const [v, h] of HEAL) {
      v.addEventListener("loadstart", () => {
        h.t = -1;
        h.moved = performance.now();
        h.seek = 0;
      });
      v.addEventListener("seeking", () => {
        if (!h.seek) h.seek = performance.now();
      });
      v.addEventListener("seeked", () => {
        h.seek = 0;
      });
    }
    function healClock() {
      const now2 = performance.now();
      if (now2 - healAt > 1e3) for (const h of HEAL.values()) {
        h.moved = now2;
        if (h.seek) h.seek = now2;
      }
      healAt = now2;
    }
    function heal(v, t, playing) {
      const h = HEAL.get(v), now2 = performance.now(), src = v.getAttribute("src");
      if (!src) return false;
      if (Math.abs(v.currentTime - h.t) > 1e-3 || !playing || !(t < (v.duration || Infinity) - 0.1)) {
        if (playing && h.t >= 0 && h.tries && now2 - h.last > 1e4) h.tries = 0;
        h.t = v.currentTime;
        h.moved = now2;
      }
      const stuck = v.error || h.seek && now2 - h.seek > 3e3 || playing && now2 - h.moved > 4e3;
      if (!stuck || now2 < h.next) return false;
      h.tries++;
      h.last = now2;
      h.next = now2 + Math.min(6e4, 4e3 * 2 ** (h.tries - 1));
      v.addEventListener("loadedmetadata", () => follow(v0.currentTime, true), { once: true });
      v.removeAttribute("src");
      v.load();
      v.src = src;
      v.load();
      return true;
    }
    function follow(t, hard) {
      if (document.documentElement.classList.contains("lb-open")) return;
      if (!shot.classList.contains("show-views")) {
        for (const video of FOLLOW) if (!video.paused) video.pause();
        return;
      }
      const playing = !(v0.paused || v0.ended || v0.seeking || v0.readyState < 3 || drag !== null || hard);
      healClock();
      for (const v of FOLLOW) {
        if (heal(v, t, playing)) continue;
        if (!v.duration) continue;
        const w = clamp(t, 0, v.duration - 0.03), err = v.currentTime - w;
        if (!playing) {
          if (!v.paused) v.pause();
          if (Math.abs(err) > 0.012 && !v.seeking) v.currentTime = w;
        } else {
          if (v.paused) v.play().catch(() => {
          });
          const r0 = v0.playbackRate || rate;
          if (Math.abs(err) > 0.3) {
            if (!v.seeking) v.currentTime = w;
            v.playbackRate = r0;
          } else v.playbackRate = clamp(r0 * (1 - 1.6 * err), 0.25, 4);
        }
      }
    }
    function paint(t) {
      const x = clamp(t / D, 0, 1) * 100;
      const xStr = x.toFixed(3) + "%";
      $("head").style.left = xStr;
      $("played").style.width = xStr;
      if ($("bar")) $("bar").style.setProperty("--head-x", xStr);
      $("tcur").innerHTML = fmt(t, true) + " <span>/ " + fmt(D) + "</span>";
      $("twall").textContent = wall(t);
      let k = -1;
      for (let i = 0; i < P.length; i++) if (P[i].t <= t + 1e-6) k = i;
      if (k >= 0 && segs[k]) {
        const segStart = P[k].t;
        const segEnd = k + 1 < P.length ? P[k + 1].t : D;
        const segPct = clamp((t - segStart) / Math.max(0.05, segEnd - segStart), 0, 1) * 100;
        segs[k].style.setProperty("--p", segPct.toFixed(2) + "%");
      }
      if (k !== cur) {
        cur = k;
        const activeCol = k >= 0 ? P[k].color : "#7C8698";
        if ($("bar")) $("bar").style.setProperty("--active-seg", activeCol);
        segs.forEach((s, i) => {
          s.classList.toggle("on", i === k);
          s.classList.toggle("done", i < k);
          if (i !== k) s.style.setProperty("--p", i < k ? "100%" : "0%");
        });
        labs.forEach((s, i) => s.classList.toggle("on", i === k));
        if (chapBtns.length && k >= 0) {
          const activeStart = P[k].t;
          chapBtns.forEach((c) => c.btn.classList.toggle("is-on", Math.abs(c.t - activeStart) < 0.25));
        }
        const box = $("cmd");
        const applyCmd = () => {
          if (shown !== cur) {
            shown = cur;
            $("cmdtxt").textContent = cur < 0 ? "Waiting for first command" : P[cur].text;
            if ($("heroCmdLive")) $("heroCmdLive").textContent = cur >= 0 ? `· “${P[cur].text}”` : "";
            const dotCol = cur < 0 ? "#7C8698" : P[cur].color;
            $("cmddot").style.background = dotCol;
            $("cmddot").style.boxShadow = `0 0 0 4px rgba(255, 255, 255, 0.14), 0 0 12px ${dotCol}99`;
            box.style.setProperty("--cmd-col", dotCol);
            box.classList.toggle("none", cur < 0);
          }
          box.classList.remove("swap");
        };
        clearTimeout(cmdTimer);
        if (shown === -2) {
          applyCmd();
        } else {
          box.classList.add("swap");
          cmdTimer = setTimeout(applyCmd, 140);
        }
      }
      const ic = v0.paused || v0.ended ? "play" : "pause";
      if (ic !== icon) {
        icon = ic;
        $("play").innerHTML = ICON[ic];
      }
    }
    function frame() {
      if (!heroVis && !shotVis && drag === null) {
        requestAnimationFrame(frame);
        return;
      }
      const t = now();
      if (drag !== null && !v0.seeking) {
        const w = snap(t);
        if (Math.abs(v0.currentTime - w) > 4e-3) v0.currentTime = w;
      }
      follow(drag !== null ? snap(t) : t, false);
      paint(t);
      const busy = v0.seeking || !v0.paused && !v0.ended && v0.readyState < 3;
      if (!busy) {
        busySince = 0;
        if (loading) {
          loading = false;
          shot.classList.remove("is-loading");
        }
      } else if (!busySince) busySince = performance.now();
      else if (!loading && performance.now() - busySince > 250) {
        loading = true;
        shot.classList.add("is-loading");
      }
      requestAnimationFrame(frame);
    }
    function play() {
      if (v0.currentTime >= D - 0.05) v0.currentTime = 0;
      v0.play().catch(() => {
      });
    }
    function toggle() {
      if (v0.paused || v0.ended) {
        want = true;
        play();
      } else {
        want = false;
        v0.pause();
      }
    }
    const switcherEl = $("runSwitcher");
    const tabBtns = [];
    function selectRun(idx, userTriggered) {
      if (idx < 0 || idx >= RUNS.length) return;
      if (idx === activeIdx && userTriggered) {
        seek(0);
        want = true;
        play();
        return;
      }
      activeIdx = idx;
      DATA = RUNS[idx];
      window.SIMON_RUN = DATA;
      D = DATA.duration;
      P = DATA.prompts || [];
      tabBtns.forEach((b, i) => {
        const on = i === idx;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
      });
      drag = null;
      clearTimeout(cmdTimer);
      cur = -2;
      shown = -2;
      for (const v of [v0, ...FOLLOW]) v.pause();
      v0.poster = DATA.media.poster || "";
      v0.src = mainSrc(DATA.media);
      v0.load();
      v0.playbackRate = rate;
      v1.dataset.src = DATA.media.rgb;
      v2.dataset.src = DATA.media.depth;
      for (const v of FOLLOW) {
        if (shot.classList.contains("show-views")) {
          v.addEventListener("loadedmetadata", () => follow(v0.currentTime, true), { once: true });
          v.src = v.dataset.src;
          v.load();
        } else {
          v.removeAttribute("src");
        }
      }
      mountRunUI();
      paint(0);
      if (userTriggered) {
        want = true;
        if (flyEnabled && window.scrollY < flyT) {
          window.scrollTo({ top: Math.ceil(flyT + 2), behavior: REDUCED ? "auto" : "smooth" });
        }
        v0.addEventListener("loadedmetadata", () => {
          v0.playbackRate = rate;
          play();
          follow(0, true);
        }, { once: true });
        play();
      }
      if (flyEnabled) {
        measureFly();
        queueFly();
      }
    }
    if (switcherEl && RUNS.length > 1) {
      switcherEl.innerHTML = "";
      RUNS.forEach((r, idx) => {
        const btn = el("button", "run-tab" + (idx === 0 ? " is-active" : ""));
        btn.type = "button";
        btn.setAttribute("role", "tab");
        btn.setAttribute("aria-selected", String(idx === 0));
        btn.dataset.runId = r.id || String(idx);
        const thumb = el("span", "run-tab-thumb");
        if (r.media && r.media.poster) {
          const img = el("img");
          img.src = r.media.poster;
          img.alt = "";
          img.decoding = "async";
          thumb.appendChild(img);
        }
        const playGlyph = el("span", "run-tab-glyph");
        playGlyph.innerHTML = ICON.play;
        const durBadge = el("span", "run-tab-dur", r.duration_str || fmt(r.duration));
        thumb.append(playGlyph, durBadge);
        const body = el("span", "run-tab-body");
        body.append(el("span", "run-tab-kicker", r.kicker || `Featured Demo 0${idx + 1}`), el("span", "run-tab-title", r.label || `Run ${idx + 1}`), el("span", "run-tab-desc", r.desc || r.badge || ""));
        const cta = el("span", "run-tab-cta");
        cta.append(el("span", "run-tab-cta-live", "Now Playing"), el("span", "run-tab-cta-play", "▶ Watch"));
        btn.append(thumb, body, cta);
        btn.addEventListener("click", () => selectRun(idx, true));
        switcherEl.appendChild(btn);
        tabBtns.push(btn);
      });
    }
    mountRunUI();
    $("play").onclick = toggle;
    $("full").onclick = () => document.fullscreenElement ? document.exitFullscreen() : shot.requestFullscreen();
    v0.addEventListener("ended", () => {
      for (const v of FOLLOW) v.pause();
    });
    if (!Array.isArray(DATA.chapters)) {
      document.querySelectorAll("[data-run-seek]").forEach((btn) => {
        btn.addEventListener("click", () => {
          seek(Number(btn.dataset.runSeek));
          want = true;
          play();
        });
      });
    }
    const bar = $("bar"), tip = $("tip");
    const at = (e) => {
      const r = bar.getBoundingClientRect();
      return clamp((e.clientX - r.left) / r.width, 0, 1) * D;
    };
    let resume = false, last = 0;
    bar.addEventListener("pointerdown", (e) => {
      if (e.button) return;
      bar.setPointerCapture(e.pointerId);
      if (drag === null) resume = !v0.paused && !v0.ended;
      v0.pause();
      drag = at(e);
      v0.currentTime = snap(drag);
    });
    bar.addEventListener("pointermove", (e) => {
      const r = bar.getBoundingClientRect();
      bar.style.setProperty("--hover-x", (e.clientX - r.left).toFixed(1) + "px");
      bar.style.setProperty("--hover-op", "1");
      const t = at(e);
      let k = -1;
      for (let i = 0; i < P.length; i++) if (P[i].t <= t) k = i;
      tip.textContent = fmt(t, true) + (k >= 0 ? " · " + P[k].text : "");
      tip.style.display = "block";
      const hw = tip.offsetWidth / 2, bw = bar.clientWidth;
      tip.style.left = clamp(t / D * bw, hw, bw - hw) + "px";
      if (drag === null) return;
      drag = t;
      const n = performance.now();
      if (!v0.seeking || n - last > 250) {
        v0.currentTime = snap(t);
        last = n;
      }
    });
    const drop = () => {
      if (drag === null) return;
      const t = drag;
      drag = null;
      v0.currentTime = clamp(t, 0, D - 0.02);
      follow(t, true);
      if (resume) v0.play().catch(() => {
      });
    };
    bar.addEventListener("pointerup", drop);
    bar.addEventListener("pointercancel", drop);
    bar.addEventListener("lostpointercapture", drop);
    bar.addEventListener("pointerleave", () => {
      tip.style.display = "none";
      bar.style.setProperty("--hover-op", "0");
    });
    document.addEventListener("keydown", (e) => {
      if (e.target.closest('input,textarea,button,a,summary,[role="button"],dialog') || e.metaKey || e.ctrlKey || e.altKey) return;
      const r = shot.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const t = v0.currentTime, f = 1 / DATA.frame_fps;
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) toggle();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        seek(t - (e.shiftKey ? 5 : 1));
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        seek(t + (e.shiftKey ? 5 : 1));
      } else if (e.key === ",") {
        v0.pause();
        seek(t - f);
      } else if (e.key === ".") {
        v0.pause();
        seek(t + f);
      } else if (e.key === "f" && !e.repeat) $("full").onclick();
    });
    const heroEl = $("top");
    let heroVis = true, shotVis = false;
    const PHONE_MQ = matchMedia("(max-width: 820px), (hover: none) and (pointer: coarse) and (max-height: 540px)");
    const heroImg = heroEl && heroEl.querySelector(".hero-bg");
    const makeHeroFilm = () => {
      const v = document.createElement("video");
      v.className = "hero-film";
      v.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none";
      v.muted = true;
      v.defaultMuted = true;
      v.playsInline = true;
      v.loop = true;
      v.preload = "none";
      v.setAttribute("muted", "");
      v.setAttribute("playsinline", "");
      v.setAttribute("aria-hidden", "true");
      v.setAttribute("disableremoteplayback", "");
      return v;
    };
    let heroFilm = heroImg ? makeHeroFilm() : null;
    if (heroFilm) heroImg.after(heroFilm);
    let heroFilmRun = -1, heroFilmRetry = false;
    const heroFilmWanted = () => !!heroFilm && !REDUCED && PHONE_MQ.matches && !document.documentElement.classList.contains("demos-al-hero");
    const passTime = (from, to) => {
      const t = from.currentTime || 0;
      if (t > 0.05 && to.readyState >= 1 && Math.abs((to.currentTime || 0) - t) > 0.3) {
        try {
          to.currentTime = Math.min(t, D - 0.1);
        } catch (_) {
        }
      }
    };
    const PORTRAIT_MQ = matchMedia("(orientation: portrait) and (max-aspect-ratio: 2/3)");
    let heroHevcFailed = false;
    const heroSrc = (m) => PORTRAIT_MQ.matches && m.third_portrait ? m.third_portrait_hevc && HEVC_OK && !heroHevcFailed ? m.third_portrait_hevc : m.third_portrait : m.third_hevc && HEVC_OK && !hevcFailed && !heroHevcFailed ? m.third_hevc : m.third;
    const heroFilmPlay = () => {
      if (heroFilmRun !== activeIdx) {
        heroFilmRun = activeIdx;
        const t = v0.currentTime || 0;
        heroFilm.poster = DATA.media.poster || heroImg.getAttribute("src") || "";
        heroFilm.addEventListener("loadedmetadata", () => {
          if (t > 0.05) {
            try {
              heroFilm.currentTime = t;
            } catch (_) {
            }
          }
        }, { once: true });
        heroFilm.src = heroSrc(DATA.media);
      } else passTime(v0, heroFilm);
      heroFilm.classList.add("is-on");
      heroFilm.defaultPlaybackRate = heroFilm.playbackRate = rate;
      const p = heroFilm.play();
      if (p && p.catch) p.catch(() => {
        if (heroFilmRetry) return;
        heroFilmRetry = true;
        const go = () => {
          removeEventListener("pointerup", go, true);
          heroFilmRetry = false;
          if (heroVis && !shotVis && heroFilmWanted()) heroFilm.play().catch(() => {
          });
        };
        addEventListener("pointerup", go, true);
      });
    };
    const onHeroError = (e) => {
      const v = e.target, cur2 = v.getAttribute("src"), m = DATA.media;
      if (v !== heroFilm || !cur2 || cur2 !== m.third_hevc && cur2 !== m.third_portrait_hevc) return;
      heroHevcFailed = true;
      const t = v.currentTime || 0;
      v.addEventListener("loadedmetadata", () => {
        if (t > 0.05) {
          try {
            v.currentTime = t;
          } catch (_) {
          }
        }
      }, { once: true });
      v.src = heroSrc(m);
      if (heroVis && !shotVis && heroFilmWanted()) v.play().catch(() => {
      });
    };
    if (heroFilm) heroFilm.addEventListener("error", onHeroError);
    const heroFilmSwap = () => {
      const old = heroFilm;
      if (!old || heroFilmRun !== activeIdx || !old.getAttribute("src")) return;
      const next = heroSrc(DATA.media);
      if (old.getAttribute("src") === next) return;
      const playing = !old.paused, v = makeHeroFilm();
      v.poster = old.poster;
      v.preload = "auto";
      v.defaultPlaybackRate = v.playbackRate = rate;
      if (old.classList.contains("is-on")) v.classList.add("is-on");
      v.addEventListener("error", onHeroError);
      old.before(v);
      heroFilm = v;
      let gone = false;
      const drop2 = () => {
        if (gone) return;
        gone = true;
        old.pause();
        old.removeAttribute("src");
        old.load();
        old.remove();
      };
      const sync = (n) => {
        v.addEventListener("seeked", () => {
          if (n < 2 && playing && (old.currentTime || 0) - v.currentTime > 0.25) {
            sync(n + 1);
            return;
          }
          if (playing && heroVis && !shotVis && heroFilmWanted()) v.play().then(drop2, drop2);
          else drop2();
        }, { once: true });
        try {
          v.currentTime = Math.min((old.currentTime || 0) + (playing ? 0.12 : 0), D - 0.1);
        } catch (_) {
          drop2();
        }
      };
      v.addEventListener("loadedmetadata", () => sync(0), { once: true });
      setTimeout(drop2, 8e3);
      v.src = next;
      v.load();
    };
    if (PORTRAIT_MQ.addEventListener) PORTRAIT_MQ.addEventListener("change", heroFilmSwap);
    else if (PORTRAIT_MQ.addListener) PORTRAIT_MQ.addListener(heroFilmSwap);
    const syncAutoPlay = () => {
      if (document.documentElement.classList.contains("lb-open")) return;
      if (heroFilmWanted()) {
        if (heroVis && !shotVis) {
          if (!v0.paused) {
            v0.pause();
            passTime(v0, heroFilm);
          }
          heroFilmPlay();
        } else {
          if (!heroFilm.paused) {
            heroFilm.pause();
            passTime(heroFilm, v0);
          }
          if (shotVis) play();
          else if (!want) v0.pause();
        }
        return;
      }
      if (heroFilm) {
        heroFilm.classList.remove("is-on");
        if (!heroFilm.paused) heroFilm.pause();
      }
      if ((heroVis || shotVis) && !REDUCED) play();
      else if (!want) v0.pause();
    };
    if (PHONE_MQ.addEventListener) PHONE_MQ.addEventListener("change", () => syncAutoPlay());
    if ("IntersectionObserver" in window) {
      if (heroEl) new IntersectionObserver((es) => {
        heroVis = es.some((e) => e.isIntersecting);
        syncAutoPlay();
      }, { threshold: 0.05 }).observe(heroEl);
      new IntersectionObserver((es) => {
        shotVis = es.some((e) => e.isIntersecting);
        syncAutoPlay();
      }, { threshold: 0.05 }).observe(shot);
      let parked = null, parkTimer = 0;
      const near = /* @__PURE__ */ new Set();
      const park = () => {
        if (parked || !v0.getAttribute("src")) return;
        parked = { t: v0.currentTime || 0, play: !v0.paused, srcs: [v0, ...FOLLOW].map((v) => [v, v.getAttribute("src")]) };
        for (const [v, src] of parked.srcs) if (src) {
          v.pause();
          v.removeAttribute("src");
          v.load();
        }
        if (heroFilm && heroFilm.getAttribute("src")) {
          heroFilm.pause();
          heroFilm.classList.remove("is-on");
          heroFilm.removeAttribute("src");
          heroFilm.load();
          heroFilmRun = -1;
        }
      };
      const unpark = () => {
        clearTimeout(parkTimer);
        if (!parked) return;
        const p = parked;
        parked = null;
        v0.addEventListener("loadedmetadata", () => {
          try {
            v0.currentTime = p.t;
          } catch (_) {
          }
          if (p.play || heroVis || shotVis) syncAutoPlay();
        }, { once: true });
        for (const [v, src] of p.srcs) if (src) {
          v.src = src;
          v.load();
        }
      };
      const nearIO = new IntersectionObserver((es) => {
        for (const e of es) {
          if (e.isIntersecting) near.add(e.target);
          else near.delete(e.target);
        }
        if (near.size) unpark();
        else {
          clearTimeout(parkTimer);
          parkTimer = setTimeout(park, 2e3);
        }
      }, { rootMargin: "1400px 0px 1400px 0px" });
      if (heroEl) nearIO.observe(heroEl);
      nearIO.observe(shot);
    }
    const root = document.documentElement;
    const shade = heroEl && heroEl.querySelector(".hero-shade");
    const heroText = $("heroText"), heroCue = $("heroCue"), heroBadge = $("heroBadge");
    const getSlot = () => document.querySelector("#views .view.slot-main") || shot;
    const lerp = (a, b, t) => a + (b - a) * t;
    const easeIO = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    let flyEnabled = false, flyT = 1, flying = false, flyRaf = 0, slotR = 17;
    let flyM = null, followDebounce = 0;
    const docTop = (elem) => elem.getBoundingClientRect().top + window.scrollY;
    const smoothStep = (t) => t * t * (3 - 2 * t);
    function measureFly() {
      const navH = $("nav") && $("nav").offsetHeight || 52;
      const slot = getSlot();
      const sr = slot.getBoundingClientRect();
      const vw = window.innerWidth, vh = window.innerHeight;
      const sw = Math.max(1, sr.width), sh = Math.max(1, sr.height);
      const slotAspect = sw / sh, viewAspect = vw / vh;
      const baseW = viewAspect > slotAspect ? vw : vh * slotAspect;
      const baseH = viewAspect > slotAspect ? vw / slotAspect : vh;
      flyM = { vw, vh, sw, sh, baseW, baseH, startX: (vw - baseW) * 0.5, startY: (vh - baseH) * 0.5, slotDocLeft: sr.left + window.scrollX, slotDocTop: sr.top + window.scrollY, endScale: sw / baseW };
      const runAnchor = docTop($("run") || shot) - navH - 20;
      const shotVisibleY = flyM.slotDocTop + flyM.sh - vh * 0.96;
      flyT = Math.max(vh * 0.24, Math.min(runAnchor, shotVisibleY));
      slotR = parseFloat(getComputedStyle(slot).borderTopLeftRadius) || 17;
      if (flying) {
        v0.style.width = baseW.toFixed(1) + "px";
        v0.style.height = baseH.toFixed(1) + "px";
      }
    }
    function setFlying(yes) {
      if (yes === flying) return;
      flying = yes;
      const slot = getSlot();
      v0.classList.toggle("is-flying", yes);
      slot.classList.toggle("is-away", yes);
      shot.classList.toggle("is-away", yes);
      if (yes && flyM) {
        v0.style.width = flyM.baseW.toFixed(1) + "px";
        v0.style.height = flyM.baseH.toFixed(1) + "px";
      } else if (!yes) {
        for (const k of ["width", "height", "transform", "borderRadius"]) v0.style[k] = "";
      }
    }
    function updateFly() {
      flyRaf = 0;
      if (!flyEnabled || document.fullscreenElement || root.classList.contains("lb-open")) {
        setFlying(false);
        return;
      }
      if (!flyM) measureFly();
      let v0IsMain = v0.parentElement && v0.parentElement.classList.contains("slot-main");
      const sy = window.scrollY;
      const p = clamp(sy / flyT, 0, 1);
      if (!v0IsMain && p < 0.7) {
        const thirdView = document.querySelector('#views [data-view="third"]');
        if (thirdView) {
          thirdView.click();
          v0IsMain = true;
          measureFly();
        }
      }
      const pFade = clamp(p / 0.42, 0, 1);
      const pShrink = clamp((p - 0.06) / 0.94, 0, 1);
      const e = smoothStep(pShrink);
      if (heroText) {
        heroText.style.opacity = String(1 - clamp(pFade * 1.45, 0, 1));
        heroText.style.transform = `translate3d(0,${(-pFade * 14).toFixed(2)}vh,0)`;
      }
      if (heroCue) heroCue.style.opacity = String(1 - clamp(pFade * 2.6, 0, 1));
      if (heroBadge) heroBadge.style.opacity = String(1 - clamp(pFade * 2.1, 0, 1));
      if (shade) shade.style.opacity = String(1 - pFade);
      shot.classList.toggle("cmd-ready", p >= 0.84 || !v0IsMain);
      if (p >= 1 || !v0IsMain) {
        setFlying(false);
        shot.classList.add("cmd-ready");
        ensureFollowLoaded();
        return;
      }
      setFlying(true);
      const targetX = flyM.slotDocLeft - window.scrollX;
      const targetY = flyM.slotDocTop - sy;
      const s = lerp(1, flyM.endScale, e);
      const tx = lerp(flyM.startX, targetX, e);
      const ty = lerp(flyM.startY, targetY, e);
      const br = slotR * e / Math.max(0.15, s);
      v0.style.transform = `translate3d(${tx.toFixed(2)}px,${ty.toFixed(2)}px,0) scale(${s.toFixed(5)})`;
      v0.style.borderRadius = br.toFixed(2) + "px";
    }
    const queueFly = () => {
      if (!flyRaf) flyRaf = requestAnimationFrame(updateFly);
      clearTimeout(followDebounce);
      followDebounce = setTimeout(ensureFollowLoaded, 240);
    };
    function enableFly(on) {
      flyEnabled = on;
      root.classList.toggle("fly-on", on);
      if (on) {
        measureFly();
        updateFly();
      } else {
        setFlying(false);
        for (const elem of [shade, heroText, heroCue, heroBadge]) if (elem) elem.removeAttribute("style");
      }
    }
    addEventListener("scroll", queueFly, { passive: true });
    addEventListener("resize", () => {
      if (flyEnabled) {
        measureFly();
        queueFly();
      }
    });
    addEventListener("load", () => {
      if (flyEnabled) {
        measureFly();
        queueFly();
      }
    });
    if ("ResizeObserver" in window) {
      new ResizeObserver(() => {
        if (flyEnabled) {
          measureFly();
          queueFly();
        }
      }).observe(shot);
    }
    const flyOffMQ = matchMedia("(max-width: 820px), (hover: none) and (pointer: coarse) and (max-height: 540px)");
    const flyWanted = () => !REDUCED && !!heroEl && !flyOffMQ.matches;
    enableFly(flyWanted());
    const onFlyMQ = () => enableFly(flyWanted());
    if (flyOffMQ.addEventListener) flyOffMQ.addEventListener("change", onFlyMQ);
    else if (flyOffMQ.addListener) flyOffMQ.addListener(onFlyMQ);
    if (window.scrollY > flyT || REDUCED) {
      ensureFollowLoaded();
    } else {
      setTimeout(ensureFollowLoaded, 1600);
    }
    setRate(2);
    paint(0);
    syncAutoPlay();
    requestAnimationFrame(frame);
  })();
  (() => {
    const rowsRoot = $("hlRows"), filtersRoot = $("hlFilters"), moreWrap = $("hlMoreWrap"), moreBtn = $("hlMoreBtn");
    const GROUPS = window.SIMON_HIGHLIGHTS || [];
    if (!rowsRoot || !GROUPS.length) return;
    const MAX_DEFAULT_ROWS = 6;
    let activeFilter = "all", showAllRows = false;
    const CAN_HDR_HEVC = (() => {
      try {
        const probe = document.createElement("video");
        const hevc10 = probe.canPlayType('video/mp4; codecs="hvc1.2.4.L150.B0"') || probe.canPlayType('video/mp4; codecs="hvc1.2.4.L153.B0"');
        const hdrScreen = typeof matchMedia === "function" && matchMedia("(dynamic-range: high)").matches;
        return Boolean(hevc10) && hdrScreen;
      } catch (_) {
        return false;
      }
    })();
    const EXPAND_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v2H6v4H4V4zm10 0h6v6h-2V6h-4V4zM4 14h2v4h4v2H4v-6zm14 0h2v6h-6v-2h4v-4z"/></svg>';
    const PREV_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>';
    const NEXT_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>';
    const playSafe = (v) => {
      if (REDUCED) return;
      v.muted = true;
      if (!v.getAttribute("src") && v.dataset.src) {
        v.src = v.dataset.src;
        v.load();
      }
      const p = v.play();
      if (p && typeof p.catch === "function") p.catch(() => {
      });
    };
    const vidObserver = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const v = entry.target;
        if (entry.isIntersecting && !document.documentElement.classList.contains("lb-open")) playSafe(v);
        else v.pause();
      }
    }, { rootMargin: "160px 0px 200px 0px", threshold: 0.25 }) : null;
    const showPosters = (box) => {
      for (const v of box.querySelectorAll("video[data-poster]")) if (!v.getAttribute("poster")) v.poster = v.dataset.poster;
    };
    const posterRows = "IntersectionObserver" in window ? new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) {
        showPosters(entry.target);
        posterRows.unobserve(entry.target);
      }
    }, { rootMargin: "1500px 0px" }) : null;
    const sliders = [];
    const rowMap = /* @__PURE__ */ new Map();
    GROUPS.forEach((group) => {
      const sec = el("section", "hl-row");
      sec.dataset.taskId = group.id;
      const head = el("div", "hl-row-head");
      const left = el("div", "hl-row-left");
      left.appendChild(el("h3", null, group.title));
      if (group.badge) left.appendChild(el("span", "hl-badge", group.badge));
      if (group.prompt) left.appendChild(el("span", "hl-prompt", group.prompt));
      head.appendChild(left);
      if (group.sessionKey) {
        const jump = el("button", "hl-jump", "Inspect learning session →");
        jump.type = "button";
        jump.addEventListener("click", () => {
          const tab = $("session-" + group.sessionKey);
          if (tab) tab.click();
          const target = $("learning");
          if (target) target.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" });
        });
        head.appendChild(jump);
      }
      sec.appendChild(head);
      const slider = el("div", "hl-slider");
      const prevBtn = el("button", "hl-arrow hl-arrow--prev");
      prevBtn.type = "button";
      prevBtn.setAttribute("aria-label", `Previous ${group.title} video`);
      prevBtn.innerHTML = PREV_SVG;
      const nextBtn = el("button", "hl-arrow hl-arrow--next");
      nextBtn.type = "button";
      nextBtn.setAttribute("aria-label", `Next ${group.title} video`);
      nextBtn.innerHTML = NEXT_SVG;
      const track = el("div", "hl-track");
      track.tabIndex = 0;
      track.setAttribute("aria-label", `${group.title} complete runs`);
      (group.clips || []).forEach((clip) => {
        const card = el("button", "hl-card");
        card.type = "button";
        const capText = `${group.title} · ${clip.tag} — ${clip.title}`;
        card.setAttribute("aria-label", `${capText} (open fullscreen)`);
        const activeSrc = CAN_HDR_HEVC && clip.srcHdr ? clip.srcHdr : clip.src;
        const vw = el("div", "hl-vid-wrap");
        const vid = document.createElement("video");
        vid.muted = true;
        vid.loop = true;
        vid.playsInline = true;
        vid.preload = "none";
        if (clip.poster) vid.dataset.poster = clip.poster;
        vid.dataset.src = clip.srcCard || activeSrc;
        vid.dataset.full = activeSrc;
        if (!clip.srcCard && activeSrc !== clip.src && clip.src) {
          vid.addEventListener("error", () => {
            vid.dataset.src = clip.src;
            vid.dataset.full = clip.src;
            vid.src = clip.src;
            playSafe(vid);
          }, { once: true });
        }
        const tag = el("span", "hl-tag");
        tag.append(el("i"), document.createTextNode(clip.tag));
        vw.append(vid, tag);
        if (clip.speed) {
          const sp = el("span", "hl-speed", clip.speedSegments ? clip.speedSegments[0][2] : clip.speed);
          vw.appendChild(sp);
          if (clip.speedSegments) SpeedChip.bind(vid, sp, clip.speedSegments);
        }
        const exp = el("span", "hl-expand");
        exp.innerHTML = EXPAND_SVG;
        vw.appendChild(exp);
        const prog = el("span", "hl-prog");
        const progBar = el("i");
        prog.appendChild(progBar);
        vw.appendChild(prog);
        vid.addEventListener("timeupdate", () => {
          if (vid.duration > 0) progBar.style.width = `${(vid.currentTime / vid.duration * 100).toFixed(1)}%`;
        });
        const copy = el("div", "hl-copy");
        copy.appendChild(el("h4", null, clip.title));
        const clipMeta = ClipAnnotations.lookup(clip.src);
        if (clipMeta) ClipAnnotations.attachCardOverlay(vw, vid, clipMeta, false);
        card.append(vw, copy);
        card.addEventListener("click", () => Lightbox.openVideo(vid.dataset.full || activeSrc, clip.poster, capText, card, clipMeta || (clip.speedSegments ? { speedSegments: clip.speedSegments } : null)));
        track.appendChild(card);
        if (vidObserver) vidObserver.observe(vid);
        else playSafe(vid);
      });
      const syncSlider = () => {
        const maxS = Math.max(0, track.scrollWidth - track.clientWidth);
        slider.dataset.canScroll = String(maxS > 8);
      };
      const stepSlide = (dir) => {
        const first = track.children[0], second = track.children[1];
        const step = second ? second.offsetLeft - first.offsetLeft : track.clientWidth * 0.85;
        const maxS = Math.max(0, track.scrollWidth - track.clientWidth);
        if (maxS <= 8) return;
        let target = track.scrollLeft + dir * step;
        if (dir > 0 && track.scrollLeft >= maxS - 8) target = 0;
        else if (dir < 0 && track.scrollLeft <= 8) target = maxS;
        else target = clamp(target, 0, maxS);
        track.scrollTo({ left: target, behavior: REDUCED ? "auto" : "smooth" });
      };
      prevBtn.addEventListener("click", () => stepSlide(-1));
      nextBtn.addEventListener("click", () => stepSlide(1));
      track.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          stepSlide(e.key === "ArrowLeft" ? -1 : 1);
        }
      });
      slider.append(prevBtn, track, nextBtn);
      sec.appendChild(slider);
      rowsRoot.appendChild(sec);
      if (posterRows) posterRows.observe(sec);
      else showPosters(sec);
      rowMap.set(group.id, sec);
      sliders.push(syncSlider);
    });
    function renderFilterPills() {
      if (!filtersRoot) return;
      filtersRoot.textContent = "";
      const items = [{ id: "all", label: "All Tasks" }, ...GROUPS.map((g) => ({ id: g.id, label: g.title.split(" · ")[0] }))];
      items.forEach((it) => {
        const btn = el("button", "chip-btn" + (it.id === activeFilter ? " on" : ""), it.label);
        btn.type = "button";
        btn.setAttribute("role", "tab");
        btn.setAttribute("aria-selected", String(it.id === activeFilter));
        btn.addEventListener("click", () => {
          activeFilter = it.id;
          renderFilterPills();
          applyVisibility();
        });
        filtersRoot.appendChild(btn);
      });
    }
    function applyVisibility() {
      let idx = 0;
      GROUPS.forEach((g) => {
        const sec = rowMap.get(g.id);
        if (!sec) return;
        let show = activeFilter === "all" || activeFilter === g.id;
        if (show && activeFilter === "all" && !showAllRows && idx >= MAX_DEFAULT_ROWS) show = false;
        if (activeFilter === "all" || activeFilter === g.id) idx++;
        sec.hidden = !show;
        if (!show) sec.querySelectorAll("video").forEach((v) => v.pause());
      });
      if (moreWrap && moreBtn) {
        const needMore = activeFilter === "all" && GROUPS.length > MAX_DEFAULT_ROWS;
        moreWrap.hidden = !needMore;
        if (needMore) {
          moreBtn.textContent = showAllRows ? "Show featured tasks only" : "Show all tasks";
        }
      }
      requestAnimationFrame(() => sliders.forEach((fn) => fn()));
    }
    if (moreBtn) {
      moreBtn.addEventListener("click", () => {
        showAllRows = !showAllRows;
        applyVisibility();
      });
    }
    addEventListener("resize", () => sliders.forEach((fn) => fn()));
    renderFilterPills();
    applyVisibility();
  })();
  (() => {
    const learningFrame = $("learningFrame");
    if (!learningFrame) return;
    const sessionButtons = [...document.querySelectorAll("[data-session-trial]")];
    const sweepButtons = [...document.querySelectorAll("[data-sweep-trial]")];
    const flowerButtons = [...document.querySelectorAll("[data-flower-trial]")];
    const bookButtons = [...document.querySelectorAll("[data-book-trial]")];
    const snackButtons = [...document.querySelectorAll("[data-snack-trial]")];
    const learningSelectors = [...document.querySelectorAll("[data-learning-session]")];
    const standaloneLink = $("standaloneSessionLink");
    const learningSessions = { fridge: { src: "al/fridge/index.html?embed=1#fridge@312.984", standalone: "al/fridge/index.html", agent: "Claude Opus 5.5 · Low", intro: "Egocentric RGB-D & Robot Proprioception · No physics simulator (pure robot kinematics allowed) · SIMON (Claude Opus 5.5 · Low) writes programs, observes physical outcomes, and revises online.", context: "10 fetch + 11 door trials · 92 min · Door 9/10 (first 10) · Fetch from open door 4/10 · synchronized 4K camera, head RGB-D, code & reasoning", title: "Refrigerator real-world learning session", taskDef: { prompt: "open the red refrigerator, grasp the coke inside it and hold it in hand", setup: "The robot starts standing in front of the table. Object positions and orientations vary across trials.", criteria: [["Success:", "in the after-picture at the start pose the coke is held in the robot’s hand; the refrigerator door may remain open; no fall."], ["Time limit:", "45 s per reference motion."], ["Evaluation:", 'judged from the trial’s execution frames and the after-picture at the start pose ("end": "hold" holds the grasped object at the start pose before releasing).'], ["Simulator boundary:", "Physics simulation is strictly forbidden (all dynamics & contact come from the real robot); pure robot kinematics (mj_kinematics / IK without dynamics) is allowed."]], sceneNote: "rw.py scene measures, in robot frame R (x forward, y left, z up, origin on floor under pelvis):", sceneItems: [["objects.soda", '"coke can" — upright cylinder (axis_xy_m, radius_m, height_m, base_z_m, keypoints_R_m)'], ["objects.fridge", '"red refrigerator" — box (center_xy_m, size_xy_m, yaw_deg, rim_height_m, base_z_m, keypoints_R_m)'], ["objects.handle", '"refrigerator door handle" — box (center_xy_m, size_xy_m, yaw_deg, rim_height_m, base_z_m, keypoints_R_m)'], ["table.top_z_m", "measured table-top height in frame R (occluded objects appear only once visible to head RGB-D)"]], raw: `# Task definition, on the real robot

## The task

**open the red refrigerator, grasp the coke inside it and hold it in hand**

The robot starts standing in front of the table. Object positions and orientations vary across trials.

## Success criteria

- **Success:** in the after-picture at the start pose the coke is held in the robot's hand; the refrigerator door may remain open; no fall.
- **Time limit:** 45 s per reference motion.
- **Evaluation:** judged from the trial's execution frames and the after-picture at the start pose (\`"end": "hold"\` holds the grasped object at the start pose for the after-picture before releasing).

## The scene

\`rw.py scene\` measures, in the robot's frame \`R\` (x forward, y left, z up, origin on the floor under the pelvis):

- \`objects.soda\`: "coke can" (upright cylinder: \`axis_xy_m\`, \`radius_m\`, \`height_m\`, \`base_z_m\`; \`keypoints_R_m\` when detected)
- \`objects.fridge\`: "red refrigerator" (box: \`center_xy_m\`, \`size_xy_m\`, \`yaw_deg\`, \`rim_height_m\`, \`base_z_m\`; \`keypoints_R_m\` when detected)
- \`objects.handle\`: "refrigerator door handle" (box: \`center_xy_m\`, \`size_xy_m\`, \`yaw_deg\`, \`rim_height_m\`, \`base_z_m\`; \`keypoints_R_m\` when detected)
- \`table.top_z_m\`: measured table-top height in frame \`R\`
- Unoccluded objects only appear in \`objects\` when visible to the head camera.` } }, sweep: { src: "al/sweep/index.html?embed=1#sweep@3572", standalone: "al/sweep/index.html", agent: "Claude Fable 5.2 · High", intro: "Bimanual dustpan & brush manipulation · starting from single-arm simulation skills only, SIMON (Claude Fable 5.2 · High) authors a two-hand trajectory compiler and discovers a brush-neck finger hook online.", context: "10 full trials (+1 grasp stage) · 106 min (89 min full) · Grasp 9/11 · Sweep ball entry 5/10 (3/10 w/ brush return)", title: "Bimanual dustpan and brush real-world learning session", taskDef: { prompt: "grasp the dustpan and the brush, sweep the paper ball into the dustpan, and place the brush back on the table", setup: "The robot starts standing in front of the table. Object positions and orientations vary across trials.", criteria: [["Success:", "holding the dustpan by its handle and the brush by its handle, the robot sweeps the paper ball into the dustpan and places the brush back on the table before releasing; no fall."], ["Time limit:", "45 s per reference motion."], ["Evaluation:", "judged per stage (grasp and task) from the trial’s execution frames and after-picture."], ["Simulator boundary:", "Physics simulation is strictly forbidden (all dynamics & contact come from the real robot); pure robot kinematics (mj_kinematics / IK without dynamics) is allowed."]], sceneNote: "rw.py scene measures, in robot frame R (x forward, y left, z up, origin on floor under pelvis):", sceneItems: [["objects.paper_ball", '"paper ball" — box (center_xy_m, size_xy_m, yaw_deg, rim_height_m, base_z_m, keypoints_R_m)'], ["objects.dustpan", '"dustpan" — box (center_xy_m, size_xy_m, yaw_deg, rim_height_m, base_z_m, keypoints_R_m)'], ["objects.brush", '"brush" — box (center_xy_m, size_xy_m, yaw_deg, rim_height_m, base_z_m, keypoints_R_m)'], ["table.top_z_m", "measured table-top height in frame R"]], raw: `# Task definition, on the real robot

## The task

**grasp the dustpan and the brush, sweep the paper ball into the dustpan, and place the brush back on the table**

The robot starts standing in front of the table. Object positions and orientations vary across trials.

## Success criteria

- **Success:** holding the dustpan by its handle and the brush by its handle, the robot sweeps the paper ball into the dustpan and places the brush back on the table before releasing; no fall.
- **Time limit:** 45 s per reference motion.
- **Evaluation:** judged per stage (\`grasp\` and \`task\`) from the trial's execution frames and after-picture.

## The scene

\`rw.py scene\` measures, in the robot's frame \`R\` (x forward, y left, z up, origin on the floor under the pelvis):

- \`objects.paper_ball\`: "paper ball" (\`center_xy_m\`, \`size_xy_m\`, \`yaw_deg\`, \`rim_height_m\`, \`base_z_m\`, \`keypoints_R_m\`)
- \`objects.dustpan\`: "dustpan" (\`center_xy_m\`, \`size_xy_m\`, \`yaw_deg\`, \`rim_height_m\`, \`base_z_m\`, \`keypoints_R_m\`)
- \`objects.brush\`: "brush" (\`center_xy_m\`, \`size_xy_m\`, \`yaw_deg\`, \`rim_height_m\`, \`base_z_m\`, \`keypoints_R_m\`)
- \`table.top_z_m\`: measured table-top height in frame \`R\`` } }, flower: { src: "al/flower/index.html?embed=1#flower@6446.3", standalone: "al/flower/index.html", agent: "Claude Fable 5.2 · High", intro: "Precision stem-in-vase insertion · SIMON (Claude Fable 5.2 · High) discovers a CoM tweezer pinch & wrap, authors live 3D depth PCA (stemfind.py) to measure the held stem and vase rim, and generalizes to a mirrored left-hand layout.", context: "9 full trials* (+7 grasp/hold stages) · 132 min · Grasp 14/16 (9/9 full) · Insert 4/9* (4/5 = 80% last 5)", title: "Insert flower into vase real-world learning session", taskDef: { prompt: "grasp the flower lying on the table and insert it stem-first into the vase without knocking the vase over", setup: "The robot starts standing in front of the table. Object positions and orientations vary across trials.", criteria: [["Success:", "the flower is grasped from the table, inserted stem-first through the vase opening so that it remains standing or leaning inside the vase after release, and the vase stays standing on its base throughout the trial; no fall."], ["Time limit:", "58 s per reference motion."], ["Evaluation:", "judged per stage (grasp and task) from the trial’s execution frames and after-picture."], ["Simulator boundary:", "Physics simulation is strictly forbidden (all dynamics & contact come from the real robot); pure robot kinematics (mj_kinematics / IK without dynamics) is allowed."]], sceneNote: "rw.py scene measures, in robot frame R (x forward, y left, z up, origin on floor under pelvis):", sceneItems: [["objects.flower", '"flower" — box (center_xy_m, size_xy_m, yaw_deg, rim_height_m, base_z_m, keypoints_R_m)'], ["objects.vase", '"vase" — cylinder / box (center_xy_m, size_xy_m, yaw_deg, rim_height_m, base_z_m, keypoints_R_m)'], ["table.top_z_m", "measured table-top height in frame R"]], raw: `# Task definition, on the real robot

## The task

**grasp the flower lying on the table and insert it stem-first into the vase without knocking the vase over**

The robot starts standing in front of the table. Object positions and orientations vary across trials.

## Success criteria

- **Success:** the flower is grasped from the table, inserted stem-first through the vase opening so that it remains standing or leaning inside the vase after release, and the vase stays standing on its base throughout the trial; no fall.
- **Time limit:** 58 s per reference motion.
- **Evaluation:** judged per stage (\`grasp\` and \`task\`) from the trial's execution frames and after-picture.

## The scene

\`rw.py scene\` measures, in the robot's frame \`R\` (x forward, y left, z up, origin on the floor under the pelvis):

- \`objects.flower\`: "flower" (\`center_xy_m\`, \`size_xy_m\`, \`yaw_deg\`, \`rim_height_m\`, \`base_z_m\`, \`keypoints_R_m\`)
- \`objects.vase\`: "vase" (\`center_xy_m\`, \`size_xy_m\`, \`yaw_deg\`, \`rim_height_m\`, \`base_z_m\`, \`keypoints_R_m\`)
- \`table.top_z_m\`: measured table-top height in frame \`R\`` } }, book: { src: "al/book/index.html?embed=1#book@3763.1", standalone: "al/book/index.html", agent: "Claude Fable 5.2 · High", intro: "3D depth-guided book shelving · SIMON (Claude Fable 5.2 · High) discovers a top-edge Dex3 pinch, authors 3D depth PCA (scene3d.py), enforces a non-cross-body shoulder-roll bound, and builds an online 3D FK obstacle-sweep checker (sweep.py).", context: "9 full trials (+1 grasp stage) · 93 min · Grasp 9/10 (90%) · Shelve 4/9 (4/6 = 67% default & narrow-gap layouts)", title: "Insert book into bookshelf real-world learning session", taskDef: { prompt: "pick up the standalone book on the table and insert it into the gap between the bookend and the row of books", setup: "The robot starts standing in front of the table. Object positions and orientations vary across trials.", criteria: [["Success:", "the standalone book is grasped from the table, lowered into the gap between the bookend and the row of books so that it remains standing or leaning upright in the gap at least 5 s after release, with the bookend upright and the row of books not collapsed; no fall."], ["Time limit:", "58 s per reference motion."], ["Evaluation:", "judged per stage (grasp and task) from the trial’s execution frames and after-picture."], ["Simulator boundary:", "Physics simulation is strictly forbidden (all dynamics & contact come from the real robot); pure robot kinematics (mj_kinematics / IK without dynamics) is allowed."]], sceneNote: "rw.py scene measures, in robot frame R (x forward, y left, z up, origin on floor under pelvis):", sceneItems: [["objects.book", '"standalone book" — box / cylinder (center_xy_m, size_xy_m, yaw_deg, rim_height_m, base_z_m, keypoints_R_m)'], ["objects.bookend", '"bookend" — box / cylinder (center_xy_m, size_xy_m, yaw_deg, rim_height_m, base_z_m, keypoints_R_m)'], ["objects.books", '"row of books" — box / cylinder (center_xy_m, size_xy_m, yaw_deg, rim_height_m, base_z_m, keypoints_R_m)'], ["table.top_z_m", "measured table-top height in frame R (aligned 16-bit before_depth.png & before_camera.json also provided)"]], raw: `# Task definition, on the real robot

## The task

**pick up the standalone book on the table and insert it into the gap between the bookend and the row of books**

The robot starts standing in front of the table. Object positions and orientations vary across trials.

## Success criteria

- **Success:** the standalone book is grasped from the table, lowered into the gap between the bookend and the row of books so that it remains standing or leaning upright in the gap at least 5 s after release, with the bookend upright and the row of books not collapsed; no fall.
- **Time limit:** 58 s per reference motion.
- **Evaluation:** judged per stage (\`grasp\` and \`task\`) from the trial's execution frames and after-picture.

## The scene

\`rw.py scene\` measures, in the robot's frame \`R\` (x forward, y left, z up, origin on the floor under the pelvis):

- \`objects.book\`: "standalone book" (\`center_xy_m\`, \`size_xy_m\`, \`yaw_deg\`, \`rim_height_m\`, \`base_z_m\`, \`keypoints_R_m\`)
- \`objects.bookend\`: "bookend" (\`center_xy_m\`, \`size_xy_m\`, \`yaw_deg\`, \`rim_height_m\`, \`base_z_m\`, \`keypoints_R_m\`)
- \`objects.books\`: "row of books" (\`center_xy_m\`, \`size_xy_m\`, \`yaw_deg\`, \`rim_height_m\`, \`base_z_m\`, \`keypoints_R_m\`)
- \`table.top_z_m\`: measured table-top height in frame \`R\` (aligned 16-bit \`before_depth.png\` and \`before_camera.json\` also provided per scene)` } }, snack: { src: "al/snack/index.html?embed=1#snack@6446.6", standalone: "al/snack/index.html", agent: "Claude Fable 5.2 · High", intro: "Whole-body floor-to-shelf semantic restocking · SIMON (Claude Fable 5.2 · High) invents a 3-step active perception protocol (trial.py), triangulates rack casters (locate.py) to cancel 7 cm walk drift, squats to 0.42 m with an outboard wrist guard, and restocks 5 snack kinds into matching shelf groups (9/10 = 90%).", context: "10 full trials (+1 grasp stage) · 118 min · Grasp 10/11 (91%) · Shelf 9/9 (100%) · Full Task 9/10 (90%)", title: "Floor-to-shelf semantic snack restocking real-world learning session", taskDef: { prompt: "pick up the snack bag lying on the floor and place it on the top shelf of the wire shelving unit with the other bags of the same kind; after letting go, the hand comes back out without touching the top shelf or anything on it", setup: "The robot starts standing in front of the wire shelving unit with one snack bag lying on the floor. Both the floor snack kind/pose and the shelf category groupings vary across trials.", criteria: [["Success:", "the snack bag on the floor is grasped, carried to the wire shelving unit, placed fully on the top shelf within the group of bags of the same product kind (e.g., Lay’s, Ruffles, Gimme Seaweed, Grandma’s Cookies), and released cleanly without knocking off neighbouring bags or rolling the caster-mounted unit; no fall."], ["Evaluation:", "judged per stage (grasp, shelf, and task) from the trial’s execution frames, grasp/release close-ups, and after-picture."], ["Simulator boundary:", "Physics simulation is strictly forbidden (all dynamics & contact come from the real robot); pure robot kinematics (mj_kinematics / IK without dynamics) is allowed."]], sceneNote: "rw.py scene measures, in robot frame R (x forward, y left, z up, origin on floor under pelvis):", sceneItems: [["objects.item", '"snack bag on the floor" — open box / bag (center_xy_m, size_xy_m, yaw_deg, height_m, keypoints_R_m)'], ["objects.shelf", '"top shelf of the wire shelving unit" — visible once within head-camera downward FOV (aligned 16-bit before_depth.png & before_camera.json provided per step)'], ["objects.group", '"bags on the top shelf of the same kind" — semantic product group on the divider-free wire deck']], raw: `# Task definition, on the real robot

## The task

**pick up the snack bag lying on the floor and place it on the top shelf of the wire shelving unit with the other bags of the same kind; after letting go, the hand comes back out without touching the top shelf or anything on it**

The robot starts standing in front of the wire shelving unit. The snack kind, floor position/orientation, and shelf group locations vary across trials.

## Success criteria

- **Success:** the snack bag that lay on the floor rests fully on the top shelf of the wire shelving unit inside the group of bags of the same product kind (both Lay's flavours form one product group; chips, cookies, seaweed, and Ruffles are distinct groups), with intact packaging, no neighbouring bag knocked off, the caster-mounted unit unmoved, and clean hand retraction; no fall.
- **Evaluation:** judged per stage (\`grasp\`, \`shelf\`, and \`task\`) from the trial's execution frames and after-picture at the start pose.

## The scene

\`rw.py scene\` measures, in the robot's frame \`R\` (x forward, y left, z up, origin on the floor under the pelvis):

- \`objects.item\`: "the snack bag lying on the floor" (\`center_xy_m\`, \`size_xy_m\`, \`yaw_deg\`, \`height_m\`, \`keypoints_R_m\`)
- \`objects.shelf\`: "the top shelf of the wire shelving unit" (visible when within head-camera downward FOV; aligned 16-bit \`before_depth.png\` and \`before_camera.json\` provided per step)
- \`objects.group\`: "the bags on the top shelf of the same kind"` } }, teacan: { src: "al/teacan/index.html?embed=1#with_prior@180", standalone: "al/teacan/index.html", agent: "Claude Opus 5.5 · Low", intro: "Red tea can into tray · comparing simulation context transfer (9/10) vs. learning from scratch (5/10) with Claude Opus 5.5 (Low).", context: "Two sessions · 10 trials each · With simulation context 9/10 (incl. 1 operator-confirmed) vs. Scratch 5/10", title: "Tea can real-world learning sessions", taskDef: { prompt: "grasp the red tea can and put it into the orange tray", setup: "The robot starts standing in front of the table. The layout (table, can, and tray relative to the robot) varies across trials.", criteria: [["Success:", "the object is lifted, released, and inside the container at the end, upright as it started, resting on the container’s floor, with nothing knocked over and no fall."], ["Time limit:", "45 s for the whole reference."], ["Evaluation:", "judged from the head camera’s picture at the end of the reference with the robot back in its standing pose (measured_verdict: in_tray, on_tray_floor, upright)."], ["Simulator boundary:", "Physics simulation is strictly forbidden (all dynamics & contact come from the real robot); pure robot kinematics (mj_kinematics / IK without dynamics) is allowed."]], sceneNote: "rw.py scene measures, in robot frame R (x forward, y left, z up, origin on floor under pelvis):", sceneItems: [["objects.soda", '"red tea can" — upright cylinder (axis_xy_m, radius_m, height_m, base_z_m)'], ["objects.tray", '"orange tray" — open box (center_xy_m, size_xy_m, yaw_deg, floor_height_m, rim_height_m, base_z_m)'], ["table.top_z_m", "measured table-top height and near_edge_x_m in frame R"]], raw: `# Task definition: table to container, on the real robot

## The task

Pick the object up from the table and put it into the container on the table: **grasp the red tea can and put it into the orange tray**.
The robot starts standing in front of the table. The layout (where the table, the object and the container are relative to the robot) varies across trials.

## Success criteria

- **Time limit:** 45 s for the whole reference.
- The object is lifted, released, and inside the container at the end, **upright as it started**, resting on the container's floor, with nothing knocked over and no fall.
- Judged from the head camera's picture at the end of the reference, with the robot back in its standing pose (\`measured_verdict\` of a trial: \`in_tray\`, \`on_tray_floor\`, \`upright\`).

## The scene

\`rw.py scene\` measures, in the robot's frame \`R\` (x forward, y left, z up, origin on the floor under the pelvis):

- \`objects.soda\`: "red tea can" (upright cylinder: \`axis_xy_m\`, \`radius_m\`, \`height_m\`, \`base_z_m\`)
- \`objects.tray\`: "orange tray" (open box: \`center_xy_m\`, \`size_xy_m\`, \`yaw_deg\`, \`floor_height_m\`, \`rim_height_m\`, \`base_z_m\`)
- \`table.top_z_m\`, \`table.near_edge_x_m\`: measured table-top height and near edge in frame \`R\`` } } };
    const taskDefToggle = $("taskDefToggle"), taskDefPanel = $("taskDefPanel"), taskDefSign = $("taskDefSign");
    let taskDefMode = "structured";
    function renderTaskDef(key) {
      if (!taskDefPanel) return;
      const td = (learningSessions[key] || {}).taskDef;
      if (!td) return;
      taskDefPanel.textContent = "";
      const hdr = el("div", "taskdef-hdr");
      const fileInfo = el("div", "taskdef-file");
      const dots = el("span", "taskdef-dots");
      dots.append(el("i"), el("i"), el("i"));
      fileInfo.append(dots, el("span", "taskdef-path", "docs/TASK_DEFINITION.md"), el("span", "taskdef-note", "Human-provided task specification given to SIMON before Trial 1"));
      const tabs2 = el("div", "taskdef-tabs");
      const bStruct = el("button", taskDefMode === "structured" ? "is-on" : "", "Structured");
      bStruct.type = "button";
      const bRaw = el("button", taskDefMode === "raw" ? "is-on" : "", "Raw .md");
      bRaw.type = "button";
      bStruct.addEventListener("click", () => {
        taskDefMode = "structured";
        renderTaskDef(activeLearningSession);
      });
      bRaw.addEventListener("click", () => {
        taskDefMode = "raw";
        renderTaskDef(activeLearningSession);
      });
      tabs2.append(bStruct, bRaw);
      hdr.append(fileInfo, tabs2);
      taskDefPanel.appendChild(hdr);
      if (taskDefMode === "raw") {
        taskDefPanel.appendChild(el("pre", "taskdef-raw", td.raw));
        return;
      }
      const grid = el("div", "taskdef-grid");
      const colL = el("div", "taskdef-col");
      colL.append(el("div", "taskdef-sec-lbl", "## The task & Success criteria"), el("p", "taskdef-prompt", `“${td.prompt}”`), el("p", "taskdef-setup", td.setup));
      const ulC = el("ul", "taskdef-list");
      td.criteria.forEach(([b, rest]) => {
        const li = el("li");
        li.append(el("b", null, b + " "), document.createTextNode(rest));
        ulC.appendChild(li);
      });
      colL.appendChild(ulC);
      const colR = el("div", "taskdef-col");
      colR.append(el("div", "taskdef-sec-lbl", "## The scene (Head RGB-D interface)"), el("p", "taskdef-setup", td.sceneNote));
      const ulS = el("ul", "taskdef-list");
      td.sceneItems.forEach(([codeKey, desc]) => {
        const li = el("li");
        li.append(el("code", null, codeKey), document.createTextNode(" — " + desc));
        ulS.appendChild(li);
      });
      colR.appendChild(ulS);
      grid.append(colL, colR);
      taskDefPanel.appendChild(grid);
    }
    if (taskDefToggle && taskDefPanel) {
      taskDefToggle.addEventListener("click", () => {
        const open = taskDefPanel.hidden;
        taskDefPanel.hidden = !open;
        taskDefToggle.setAttribute("aria-expanded", String(open));
        if (taskDefSign) taskDefSign.textContent = open ? "−" : "+";
        if (open) renderTaskDef(activeLearningSession);
      });
    }
    let activeLearningSession = "snack", learningReady = false, pendingSessionAction = null;
    const sendSessionAction = (action) => {
      if (learningReady && learningFrame.contentWindow) learningFrame.contentWindow.postMessage(action, "*");
      else pendingSessionAction = action;
    };
    function chooseLearningSession(key) {
      const session = learningSessions[key];
      if (!session) return;
      if (key !== activeLearningSession) {
        activeLearningSession = key;
        learningReady = false;
        pendingSessionAction = null;
        learningFrame.style.height = "";
        learningFrame.src = session.src;
      }
      learningFrame.title = session.title;
      $("learningIntro").textContent = session.intro;
      if (standaloneLink) standaloneLink.href = session.standalone;
      $("learningContext").replaceChildren(el("span", "session-live"), el("span", "session-agent-pill", session.agent), el("span", null, session.context));
      $("fridgeChapters").hidden = key !== "fridge";
      if ($("sweepChapters")) $("sweepChapters").hidden = key !== "sweep";
      if ($("flowerChapters")) $("flowerChapters").hidden = key !== "flower";
      if ($("bookChapters")) $("bookChapters").hidden = key !== "book";
      if ($("snackChapters")) $("snackChapters").hidden = key !== "snack";
      if ($("flowerFootnote")) $("flowerFootnote").hidden = key !== "flower";
      $("learning-panel").setAttribute("aria-labelledby", `session-${key}`);
      if (taskDefPanel && !taskDefPanel.hidden) renderTaskDef(key);
      for (const selector of learningSelectors) {
        const selected = selector.dataset.learningSession === key;
        selector.setAttribute("aria-selected", String(selected));
        selector.tabIndex = selected ? 0 : -1;
      }
    }
    function visitTrial(trial, sessionKey = "fridge") {
      chooseLearningSession(sessionKey);
      if (sessionKey === "fridge") {
        for (const button of sessionButtons) button.classList.toggle("on", Number(button.dataset.sessionTrial) === trial);
      } else if (sessionKey === "sweep") {
        for (const button of sweepButtons) button.classList.toggle("on", Number(button.dataset.sweepTrial) === trial);
      } else if (sessionKey === "flower") {
        for (const button of flowerButtons) button.classList.toggle("on", Number(button.dataset.flowerTrial) === trial);
      } else if (sessionKey === "book") {
        for (const button of bookButtons) button.classList.toggle("on", Number(button.dataset.bookTrial) === trial);
      } else if (sessionKey === "snack") {
        for (const button of snackButtons) button.classList.toggle("on", Number(button.dataset.snackTrial) === trial);
      }
      sendSessionAction({ type: "simon:trial", trial, play: true });
    }
    window.addEventListener("message", (event) => {
      if (event.source !== learningFrame.contentWindow || !event.data || event.data.session !== activeLearningSession) return;
      if (event.data.type === "simon:ready") {
        learningReady = true;
        if (pendingSessionAction) {
          learningFrame.contentWindow.postMessage(pendingSessionAction, "*");
          pendingSessionAction = null;
        }
      }
      if (event.data.type === "simon:resize" && Number.isFinite(event.data.height)) {
        const nh = Math.max(420, Math.min(2e4, event.data.height)), fr = learningFrame.getBoundingClientRect();
        const kz = learningFrame.closest(".dk-on") && learningFrame.offsetHeight ? fr.height / learningFrame.offsetHeight : 1;
        const dh = (nh - fr.height / kz) * kz;
        learningFrame.style.height = `${nh}px`;
        if (dh && fr.bottom <= 0 && !(window.CSS && CSS.supports && CSS.supports("overflow-anchor", "auto"))) {
          const de = document.documentElement, sb = de.style.scrollBehavior;
          de.style.scrollBehavior = "auto";
          window.scrollTo(0, window.scrollY + dh);
          de.style.scrollBehavior = sb;
        }
      }
      if (event.data.type === "simon:section" && Number.isFinite(event.data.top)) {
        requestAnimationFrame(() => scrollTo({ top: learningFrame.getBoundingClientRect().top + scrollY + event.data.top - 80, behavior: REDUCED ? "auto" : "smooth" }));
      }
    });
    for (const button of sessionButtons) {
      button.addEventListener("click", () => {
        visitTrial(Number(button.dataset.sessionTrial), "fridge");
        learningFrame.scrollIntoView({ block: "center", behavior: REDUCED ? "auto" : "smooth" });
      });
    }
    for (const button of sweepButtons) {
      button.addEventListener("click", () => {
        visitTrial(Number(button.dataset.sweepTrial), "sweep");
        learningFrame.scrollIntoView({ block: "center", behavior: REDUCED ? "auto" : "smooth" });
      });
    }
    for (const button of flowerButtons) {
      button.addEventListener("click", () => {
        visitTrial(Number(button.dataset.flowerTrial), "flower");
        learningFrame.scrollIntoView({ block: "center", behavior: REDUCED ? "auto" : "smooth" });
      });
    }
    for (const button of bookButtons) {
      button.addEventListener("click", () => {
        visitTrial(Number(button.dataset.bookTrial), "book");
        learningFrame.scrollIntoView({ block: "center", behavior: REDUCED ? "auto" : "smooth" });
      });
    }
    for (const button of snackButtons) {
      button.addEventListener("click", () => {
        visitTrial(Number(button.dataset.snackTrial), "snack");
        learningFrame.scrollIntoView({ block: "center", behavior: REDUCED ? "auto" : "smooth" });
      });
    }
    for (const selector of learningSelectors) {
      selector.addEventListener("click", () => chooseLearningSession(selector.dataset.learningSession));
    }
    for (const button of document.querySelectorAll("[data-session-section]")) {
      button.addEventListener("click", () => {
        if (button.dataset.sessionTarget) chooseLearningSession(button.dataset.sessionTarget);
        sendSessionAction({ type: "simon:section", section: button.dataset.sessionSection });
        if (button.dataset.sessionTarget) $("learning").scrollIntoView({ behavior: REDUCED ? "auto" : "smooth" });
      });
    }
    new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting) && learningReady && learningFrame.contentWindow) {
        learningFrame.contentWindow.postMessage({ type: "simon:pause" }, "*");
      }
    }, { threshold: 0.01 }).observe(learningFrame);
    window.addEventListener("simon:visit-trial", (event) => {
      visitTrial(event.detail);
      $("learning-panel").scrollIntoView({ block: "start", behavior: REDUCED ? "auto" : "smooth" });
    });
    chooseLearningSession("snack");
    const drawer = $("revisionDrawer");
    if (!drawer || !$("story")) return;
    let wantsPlayback = !REDUCED, cur = null, userCut = false, running = false;
    const CLK = (s) => {
      const t = Math.max(0, (s - 42.353) * 1.001986);
      return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
    };
    const STORIES = { door: { kind: "door", fail: ["t001", "Door 1", 1], fix: ["t002", "Door 2", 2], speed: 3, thread: [["bad", 506.2, "✗ Door Attempt 1 · Verdict", "door was pulled wide open (can visible) but returning hand swept it back ajar"], ["change", 564.8, "Program revision", "hand leaves up and over the inner side of the door; carried pose tucked inward"], ["good", 657.1, "✓ Door Attempt 2 · Verdict", "the door is open wide and stays open, coke clearly visible inside"], ["write", 2662.3, "Lesson E002", "Start every door program with a tuck step and end with a clear step over the inner side."]] }, grasp: { kind: "grasp", fail: ["t004", "Trial 1", 1], fix: ["t005", "Trial 2", 2], speed: 2, thread: [["bad", 2274.8, "✗ Trial 1 · Verdict", "hand reached the can in the fridge but came down on top of it and tipped it over"], ["change", 2498.9, "Program revision", "same squat reach as Trial 1 with palm target shifted 5.5 cm closer to the robot"], ["write", 2662.3, "Lesson E005", "In the squat reach the hand lands ~5 cm farther forward than walk odometry predicts."], ["good", 2778.9, "✓ Trial 2 · Verdict", "fridge is empty and the coke is held under the right palm at the start pose"]] }, grip: { kind: "grip", fail: ["t009", "Trial 4", 4], fix: ["t011", "Trial 5", 5], speed: 2, thread: [["bad", 3656.3, "✗ Trial 4 · Verdict", "can was lifted out of the fridge but slipped before standing up"], ["write", 3656.9, "Updated E005", "Top grasp holds securely when palm lands 1–4 cm short of can axis; plan 7.5 cm short."], ["change", 3976.7, "Program revision", "palm planned 7.5 cm short of the can axis (revised from 5.5 cm)"], ["good", 4083.6, "✓ Trial 5 · Verdict", "at the start pose the coke remains firmly in the right hand"]] } };
    const TRIALS = [[1, 4, 0], [2, 5, 1], [3, 7, 0], [4, 9, 0], [5, 11, 1], [6, 13, 1], [7, 15, 0], [8, 17, 0], [9, 19, 1], [10, 21, 0]];
    const vFail = $("vFail"), vFix = $("vFix"), eFail = $("eFail"), eFix = $("eFix"), wipe = $("wipe");
    const FOLLOW = [vFix, eFail, eFix];
    const mediaSrc = (S, which, ego) => `media/story/${S.kind}_${S[which][0]}${ego ? "_ego" : ""}.mp4`;
    function buildStrip() {
      const box = $("tstrip");
      box.textContent = "";
      const dots = el("div", "dots");
      for (const [k, rawN, ok] of TRIALS) {
        const d = el("button", `d full${ok ? "" : " x"}`, ok ? `T${k} ✓` : `T${k}`);
        d.type = "button";
        d.title = `Jump to Trial ${k} in session player`;
        d.onclick = () => window.dispatchEvent(new CustomEvent("simon:visit-trial", { detail: rawN }));
        if (cur && cur.kind !== "door" && (k === cur.fail[2] || k === cur.fix[2])) d.classList.add("hl");
        dots.append(d);
      }
      const lg = el("div", "lg");
      lg.innerHTML = '<span><i style="background:#ffb340"></i>10 Trials (Fetch 4/10 · Door 9/10)</span><span>Click any trial (T1–T10) to jump above</span>';
      box.append(dots, lg);
    }
    function loadStory(key) {
      const S = STORIES[key];
      cur = S;
      vFail.src = mediaSrc(S, "fail");
      vFix.src = mediaSrc(S, "fix");
      eFail.src = mediaSrc(S, "fail", true);
      eFix.src = mediaSrc(S, "fix", true);
      vFail.poster = mediaSrc(S, "fail").replace(".mp4", ".jpg");
      vFix.poster = mediaSrc(S, "fix").replace(".mp4", ".jpg");
      $("wlFail").innerHTML = `${S.fail[1]} <b>✗</b>`;
      $("wlFix").innerHTML = `${S.fix[1]} <b>✓</b>`;
      $("wSpeed").textContent = `${S.speed}× · fixed camera`;
      $("etFail").innerHTML = `Head RGB · ${S.fail[1]} <b class="x">✗</b>`;
      $("etFix").innerHTML = `Head RGB · ${S.fix[1]} <b class="ok">✓</b>`;
      const th = $("thread");
      th.textContent = "";
      for (const [cls, s, h, q] of S.thread) {
        const li = el("li", cls);
        li.append(el("span", "h", `${h} · ${CLK(s)}`), el("q", null, q));
        th.append(li);
      }
      buildStrip();
      if (drawer.open && wantsPlayback) {
        for (const v of [vFail, ...FOLLOW]) v.play().catch(() => {
        });
      }
      $("storyPlay").textContent = wantsPlayback ? "Pause" : "Play";
    }
    const setCut = (u) => wipe.style.setProperty("--cut", `${(u * 100).toFixed(2)}%`);
    wipe.addEventListener("pointerdown", (e) => {
      userCut = true;
      wipe.setPointerCapture(e.pointerId);
      const r = wipe.getBoundingClientRect();
      const mv = (ev) => setCut(clamp((ev.clientX - r.left) / r.width, 0, 1));
      mv(e);
      wipe.onpointermove = mv;
      wipe.onpointerup = () => {
        wipe.onpointermove = null;
      };
    });
    document.querySelectorAll("[data-wipe-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        userCut = true;
        setCut(Number(btn.dataset.wipePreset));
      });
    });
    const tabs = $("stabs"), ind = $("stabInd");
    const placeInd = () => {
      const on = tabs.querySelector('[aria-selected="true"]');
      if (on && ind) {
        ind.style.left = `${on.offsetLeft}px`;
        ind.style.width = `${on.offsetWidth}px`;
      }
    };
    const storyButtons = [...tabs.querySelectorAll("button")];
    storyButtons.forEach((button) => {
      button.onclick = () => {
        storyButtons.forEach((b) => b.setAttribute("aria-selected", String(b === button)));
        placeInd();
        loadStory(button.dataset.story);
      };
    });
    addEventListener("resize", () => {
      if (drawer.open) placeInd();
    });
    $("storyPlay").addEventListener("click", () => {
      wantsPlayback = !wantsPlayback;
      for (const v of [vFail, ...FOLLOW]) {
        if (wantsPlayback) v.play().catch(() => {
        });
        else v.pause();
      }
      $("storyPlay").textContent = wantsPlayback ? "Pause" : "Play";
    });
    function tick() {
      if (!running) return;
      if (cur) {
        const d = vFail.duration || 13, t = vFail.currentTime || 0;
        for (const v of FOLLOW) {
          if (v.duration && !v.seeking && Math.abs(v.currentTime - t) > 0.12) v.currentTime = Math.min(t, v.duration - 0.05);
        }
        if (!userCut) setCut(0.5);
        const k = Math.min(3, Math.floor(4 * t / d));
        const items = $("thread").children;
        for (let i = 0; i < items.length; i++) items[i].classList.toggle("on", i === k);
      }
      requestAnimationFrame(tick);
    }
    drawer.addEventListener("toggle", () => {
      if (drawer.open) {
        requestAnimationFrame(placeInd);
        if (!cur) loadStory("door");
        else if (wantsPlayback) for (const v of [vFail, ...FOLLOW]) v.play().catch(() => {
        });
        if (!running) {
          running = true;
          requestAnimationFrame(tick);
        }
      } else {
        running = false;
        for (const v of [vFail, ...FOLLOW]) v.pause();
      }
    });
  })();
  (() => {
    const box = $("taskChips"), grid = $("galleryGrid"), note = $("railNote");
    if (!box || !grid) return;
    const CLIPS = (window.SIMON_CLIPS || []).filter((clip) => !clip.backup);
    const matchTask = (c, key) => {
      if (key === "bcc_gg") return c.group === "box_carry" && c.subgroup === "floor_to_floor";
      if (key === "bcc_ft") return c.group === "box_carry" && c.subgroup === "floor_to_table";
      if (key === "bcc_tf") return c.group === "box_carry" && c.subgroup === "table_to_floor";
      return c.group === key;
    };
    const TASKS = [{ key: "all", name: "All Highlights", note: "Auto-playing 4K runs · hover for placing/navigation goals & language commands · click for 4K theater" }, { key: "bcc_gg", name: "Floor → Floor (Goals)", note: "1× real-time · 2-goal sequential & single-goal bimanual carrying to floor placing goals" }, { key: "bcc_ft", name: "Floor → Table", note: "1× real-time · bimanual floor pickup onto coffee tables, pedestal tables & desks" }, { key: "bcc_tf", name: "Table → Floor", note: "1× real-time · tabletop pickup to floor placing goals & beside-table set-down" }, { key: "obstacle", name: "Obstacle & Crawl", note: "1× real-time · 3-stage obstacle goal navigation, table approach & under-table crawling" }, { key: "stairs_up", name: "Stairs Up", note: "1× real-time · egocentric stereo-depth staircase ascent" }, { key: "stairs_down", name: "Stairs Down", note: "1× real-time · controlled step-by-step stair descent" }];
    const CAN_GAL_HDR = (() => {
      try {
        const probe = document.createElement("video");
        const hevc10 = probe.canPlayType('video/mp4; codecs="hvc1.2.4.L150.B0"') || probe.canPlayType('video/mp4; codecs="hvc1.2.4.L153.B0"');
        const hdrScreen = typeof matchMedia === "function" && matchMedia("(dynamic-range: high)").matches;
        return Boolean(hevc10) && hdrScreen;
      } catch (_) {
        return false;
      }
    })();
    const pickHighlights = () => {
      const byName = (grp, nm) => CLIPS.find((c) => c.group === grp && c.name === nm);
      return [byName("box_carry", "box1"), byName("box_carry", "tub_1"), byName("box_carry", "ft_ball_0051"), byName("box_carry", "ft_bucket_0044"), byName("box_carry", "ft_tub_0053"), byName("box_carry", "IMG_0772"), byName("box_carry", "IMG_0798"), byName("box_carry", "tf_box_0061"), byName("obstacle", "6"), byName("obstacle", "IMG_0946"), byName("stairs_up", "3"), byName("stairs_down", "1"), byName("obstacle", "8"), byName("stairs_up", "new1") || byName("stairs_up", "7"), byName("box_carry", "IMG_0779"), byName("box_carry", "ball1"), byName("obstacle", "7"), byName("stairs_down", "3"), byName("box_carry", "IMG_0836"), byName("obstacle", "9")].filter(Boolean);
    };
    let galObserver = null;
    const resetGalObserver = () => {
      if (galObserver) galObserver.disconnect();
      if (!("IntersectionObserver" in window) || REDUCED) {
        galObserver = null;
        return;
      }
      const GAL_PLAY = 2, seen = /* @__PURE__ */ new Map();
      galObserver = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) seen.set(entry.target, entry.intersectionRatio);
          else seen.delete(entry.target);
        }
        const open = document.documentElement.classList.contains("lb-open");
        const pick = new Set(open ? [] : [...seen.entries()].sort((a, b) => b[1] - a[1]).slice(0, GAL_PLAY).map((x) => x[0]));
        for (const card of grid.querySelectorAll(".clip")) {
          const v = card.querySelector("video");
          if (!v) continue;
          if (pick.has(card)) {
            if (!v.getAttribute("src") && v.dataset.src) {
              v.src = v.dataset.src;
              v.load();
            }
            v.play().then(() => card.classList.add("playing")).catch(() => {
            });
          } else if (!card.matches(":hover") && !v.paused) {
            v.pause();
          }
        }
      }, { rootMargin: "140px 0px 180px 0px", threshold: [0, 0.2, 0.4, 0.6, 0.8, 1] });
    };
    let activeTask = "all";
    function renderChips() {
      box.textContent = "";
      for (const t of TASKS) {
        const btn = el("button", "chip-btn" + (t.key === activeTask ? " on" : ""), t.name);
        btn.type = "button";
        btn.setAttribute("role", "tab");
        btn.setAttribute("aria-selected", String(t.key === activeTask));
        btn.onclick = () => {
          activeTask = t.key;
          renderChips();
          renderGrid();
        };
        box.append(btn);
      }
    }
    function renderGrid() {
      resetGalObserver();
      grid.textContent = "";
      const t = TASKS.find((x) => x.key === activeTask);
      const list = activeTask === "all" ? pickHighlights() : CLIPS.filter((c) => matchTask(c, activeTask));
      if (note) note.textContent = t.note;
      list.forEach((c, i) => {
        const shortTitle = c.title || `${c.subgroup_label || c.group_label} · #${i + 1}`;
        const cornerLabel = c.subgroup_label || (c.stages && c.stages.length > 1 ? `${c.group_label} · ${c.stages.length} Stages` : c.group_label);
        const card = el("button", "clip");
        card.type = "button";
        card.setAttribute("aria-label", `${shortTitle}: hover for command & goal, click for 4K theater`);
        const activeSrc = CAN_GAL_HDR && c.srcHdr ? c.srcHdr : c.src;
        const img = el("img");
        img.src = c.poster;
        img.alt = shortTitle;
        img.loading = "lazy";
        const v = el("video");
        v.muted = true;
        v.playsInline = true;
        v.loop = true;
        v.preload = "none";
        v.dataset.src = c.srcCard || activeSrc;
        v.dataset.full = activeSrc;
        if (!c.srcCard && activeSrc !== c.src && c.src) {
          v.addEventListener("error", () => {
            v.dataset.src = c.src;
            v.dataset.full = c.src;
            v.src = c.src;
          }, { once: true });
        }
        card.append(img, v, el("span", "ct glass", shortTitle), el("span", "cx glass", "1×"));
        if (c.goals && c.goals.length) {
          const gp = el("span", "clip-goal-pill glass");
          const nGoals = c.goals.filter((g) => g.kind !== "point").length;
          const isPlacing = c.group === "box_carry";
          const baseWord = isPlacing ? "Placing Goal" : "Nav Goal";
          const multiWord = isPlacing ? "Placing Goals" : "Nav Goals";
          const pillTxt = c.stages && c.stages.length > 1 ? nGoals > 1 ? `${nGoals} ${multiWord}` : `${c.stages.length} Stages · ${baseWord}` : nGoals > 1 ? `${nGoals} ${multiWord}` : baseWord;
          gp.append(el("i"), document.createTextNode(pillTxt));
          card.appendChild(gp);
        }
        ClipAnnotations.attachCardOverlay(card, v, c, true);
        const ensurePlay = () => {
          if (REDUCED) return;
          if (!v.getAttribute("src") && v.dataset.src) {
            v.src = v.dataset.src;
            v.load();
          }
          v.play().then(() => card.classList.add("playing")).catch(() => {
          });
        };
        card.addEventListener("mouseenter", ensurePlay);
        card.addEventListener("focus", ensurePlay);
        card.addEventListener("click", () => {
          v.pause();
          Lightbox.openVideo(v.dataset.full || activeSrc, c.poster, `${cornerLabel} — ${shortTitle} · Real Unitree G1 (4K 1×, egocentric depth)`, card, c);
        });
        grid.append(card);
        if (galObserver) galObserver.observe(card);
      });
    }
    renderChips();
    renderGrid();
  })();
  (() => {
    const fig = $("ditFig"), stackPanel = $("ditStackPanel");
    const wireCv = $("ditWireCanvas"), denCv = $("ditDenoiseCanvas"), radCv = $("ditRadarCanvas");
    if (!fig || !stackPanel || !wireCv || !denCv) return;
    const wctx = wireCv.getContext("2d");
    const dctx = denCv.getContext("2d");
    const rctx = radCv ? radCv.getContext("2d") : null;
    const vDepth = $("ditDepthVid"), vExec = $("ditExecVid");
    const dmemImgs = [$("ditDmem0"), $("ditDmem1"), $("ditDmem2"), $("ditDmem3")];
    const histCvs = [$("ditHistCv0"), $("ditHistCv1"), $("ditHistCv2")];
    const memCvs = [$("ditMemCv0"), $("ditMemCv1"), $("ditMemCv2"), $("ditMemCv3")];
    const memPtags = [$("ditPtag0"), $("ditPtag1"), $("ditPtag2"), $("ditPtag3")];
    const promptEl = $("ditPrompt"), goalEl = $("ditGoalSpec");
    const modStateEl = $("ditModState"), goalFootEl = $("ditGoalFoot"), encStateEl = $("ditEncState");
    const tauSlider = $("ditTauSlider"), tauReadout = $("ditTauReadout");
    const stepBadge = $("ditStepBadge"), flowStageLbl = $("ditFlowStageLbl");
    const statePill = $("ditStatePill"), execClock = $("ditExecClock");
    const barPast = $("ditBarPast"), barCom = $("ditBarCom"), barHor = $("ditBarHor");
    const playBtn = $("ditPlayBtn");
    const buildGemGrid = (id) => {
      const g = $(id);
      if (!g) return [];
      g.textContent = "";
      const gems = [];
      for (let i = 0; i < 10; i++) {
        const cell = document.createElement("i");
        g.appendChild(cell);
        gems.push(cell);
      }
      return gems;
    };
    const gemsNoise = buildGemGrid("ditGridNoise");
    const gemsFlow = buildGemGrid("ditGridFlow");
    const gemsOut = buildGemGrid("ditGridOut");
    const rulerBox = $("ditRulerTicks");
    const rulerTicks = [];
    if (rulerBox) {
      rulerBox.textContent = "";
      for (let i = 0; i < 75; i++) {
        const tk = document.createElement("i");
        if (i < 3) tk.classList.add("is-rtc");
        rulerBox.appendChild(tk);
        rulerTicks.push(tk);
      }
    }
    const TRACES = window.SIMON_DIT_TRACES || {};
    const DIT_EXEC_SFX = window.SIMON_UNMASKED ? "_unmasked" : "";
    const DIT_CASES = { box: { prompt: "place the box on top of the coffee table", dur: 40.5, goalValid: false, depth: "media/dit/depth_box.mp4", depthPoster: "media/dit/depth_box.jpg", exec: `media/dit/exec_box${DIT_EXEC_SFX}.mp4`, execPoster: `media/dit/exec_box${DIT_EXEC_SFX}.jpg`, dmem: ["media/dit/dmem_box_0.jpg", "media/dit/dmem_box_1.jpg", "media/dit/dmem_box_2.jpg", "media/dit/dmem_box_3.jpg"], atlas: "media/dit/poses/atlas_box.webp", capTitle: "Box Carry to Coffee Table" }, nav: { prompt: "walk to the destination location", dur: 12.5, goalValid: true, depth: "media/dit/depth_nav.mp4", depthPoster: "media/dit/depth_nav.jpg", exec: `media/dit/exec_nav${DIT_EXEC_SFX}.mp4`, execPoster: `media/dit/exec_nav${DIT_EXEC_SFX}.jpg`, dmem: ["media/dit/dmem_nav_0.jpg", "media/dit/dmem_nav_1.jpg", "media/dit/dmem_nav_2.jpg", "media/dit/dmem_nav_3.jpg"], atlas: "media/dit/poses/atlas_nav.webp", capTitle: "Goal-Directed Waypoint Navigation" }, crawl: { prompt: "crawl on hands and knees beneath the table", dur: 31, goalValid: false, depth: "media/dit/depth_crawl.mp4", depthPoster: "media/dit/depth_crawl.jpg", exec: `media/dit/exec_crawl${DIT_EXEC_SFX}.mp4`, execPoster: `media/dit/exec_crawl${DIT_EXEC_SFX}.jpg`, dmem: ["media/dit/dmem_crawl_0.jpg", "media/dit/dmem_crawl_1.jpg", "media/dit/dmem_crawl_2.jpg", "media/dit/dmem_crawl_3.jpg"], atlas: "media/dit/poses/atlas_crawl.webp", capTitle: "Low-Clearance Under-Table Crawl" }, stairs: { prompt: "climb up the staircase to the next storey", dur: 10.8, goalValid: false, depth: "media/dit/depth_stairs.mp4", depthPoster: "media/dit/depth_stairs.jpg", exec: `media/dit/exec_stairs${DIT_EXEC_SFX}.mp4`, execPoster: `media/dit/exec_stairs${DIT_EXEC_SFX}.jpg`, dmem: ["media/dit/dmem_stairs_0.jpg", "media/dit/dmem_stairs_1.jpg", "media/dit/dmem_stairs_2.jpg", "media/dit/dmem_stairs_3.jpg"], atlas: "media/dit/poses/atlas_stairs.webp", capTitle: "Multi-Storey Staircase Ascent" }, sofa: { prompt: "place the item on top of the sofa", dur: 39.5, goalValid: false, depth: "media/dit/depth_sofa.mp4", depthPoster: "media/dit/depth_sofa.jpg", exec: `media/dit/exec_sofa${DIT_EXEC_SFX}.mp4`, execPoster: `media/dit/exec_sofa${DIT_EXEC_SFX}.jpg`, dmem: ["media/dit/dmem_sofa_0.jpg", "media/dit/dmem_sofa_1.jpg", "media/dit/dmem_sofa_2.jpg", "media/dit/dmem_sofa_3.jpg"], atlas: "media/dit/poses/atlas_sofa.webp", capTitle: "Floor Pick & Sofa Placement" } };
    const atlasCache = {};
    const depthAtlasCache = {};
    function ensureAtlas(key) {
      if (atlasCache[key]) return atlasCache[key];
      const im = new Image();
      im.decoding = "async";
      im.src = DIT_CASES[key].atlas;
      atlasCache[key] = im;
      return im;
    }
    function ensureDepthAtlas(key) {
      if (depthAtlasCache[key]) return depthAtlasCache[key];
      const im = new Image();
      im.decoding = "async";
      im.addEventListener("load", () => {
        if (curKey === key) {
          lastRenderedMemKey = "";
          updateDepthBuffers(vExec && vExec.currentTime || 0);
        }
      }, { once: true });
      im.src = `media/dit/poses/depth_atlas_${key}.webp`;
      depthAtlasCache[key] = im;
      return im;
    }
    ensureAtlas("box");
    ensureDepthAtlas("box");
    let curKey = "box";
    let playing = !REDUCED;
    let inView = false;
    let spdMode = "live";
    let manualTau = null;
    let cycleSeed = 1;
    let lastCycleIdx = -1;
    let wW = 0, wH = 0, wDpr = 1;
    let dW = 0, dH = 0, dDpr = 1;
    let rW = 0, rH = 0, rDpr = 1;
    const MEM_OFFSETS = [15, 8, 3, 1];
    let lastRenderedMemKey = "";
    function drawDepthAtlasCell(cv, dAtlas, meta, frameIdx) {
      if (!cv || !dAtlas || !dAtlas.complete || !dAtlas.naturalWidth) return false;
      const cols = meta.d_cols || 12;
      const cw = meta.d_cw || 116, ch = meta.d_ch || 92;
      const k = Math.max(0, Math.min((meta.d_n || 1) - 1, frameIdx));
      const sx = k % cols * cw, sy = Math.floor(k / cols) * ch;
      const ctx = cv.getContext("2d");
      ctx.drawImage(dAtlas, sx, sy, cw, ch, 0, 0, cv.width, cv.height);
      return true;
    }
    function seedHistoryFromStatic() {
      lastRenderedMemKey = "";
      ensureDepthAtlas(curKey);
      memCvs.forEach((cv, i) => {
        if (cv) cv.hidden = true;
        if (dmemImgs[i]) dmemImgs[i].hidden = false;
      });
      updateDepthBuffers(0);
    }
    function updateDepthBuffers(curT) {
      const meta = TRACES[curKey];
      const dAtlas = ensureDepthAtlas(curKey);
      if (!meta || !meta.d_n || !dAtlas || !dAtlas.complete || !dAtlas.naturalWidth) return;
      const dPre = meta.d_pre ?? 15.2;
      const dDt = meta.d_dt || 0.2;
      const idxAt = (tSec) => Math.max(0, Math.min(meta.d_n - 1, Math.round((dPre + tSec) / dDt)));
      const curIdx = idxAt(curT);
      const stateKey = `${curKey}:${curIdx}`;
      if (stateKey === lastRenderedMemKey) return;
      lastRenderedMemKey = stateKey;
      [0.2, 0.4, 0.6].forEach((lag, idx) => {
        drawDepthAtlasCell(histCvs[idx], dAtlas, meta, idxAt(curT - lag));
      });
      const poses = meta.d_pose;
      const pNow = poses && poses[curIdx];
      MEM_OFFSETS.forEach((off, idx) => {
        const mcv = memCvs[idx], mim = dmemImgs[idx], ptag = memPtags[idx];
        const pastIdx = idxAt(curT - off);
        if (drawDepthAtlasCell(mcv, dAtlas, meta, pastIdx)) {
          mcv.hidden = false;
          if (mim) mim.hidden = true;
        }
        if (ptag && pNow && poses && poses[pastIdx]) {
          const pOld = poses[pastIdx];
          const dist = Math.hypot(pOld[0] - pNow[0], pOld[1] - pNow[1]);
          ptag.textContent = `Δ${dist.toFixed(1)}m`;
        }
      });
    }
    function mulberry32(a) {
      return function() {
        let t = a += 1831565813;
        t = Math.imul(t ^ t >>> 15, t | 1);
        t ^= t + Math.imul(t ^ t >>> 7, t | 61);
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
    }
    function makeNoiseBank(seed) {
      const rng = mulberry32(seed * 6151 + 91813);
      const gauss = () => {
        const u = Math.max(1e-6, rng()), v = rng();
        return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
      };
      const chNoise = Array.from({ length: 6 }, () => Array.from({ length: 75 }, () => gauss()));
      const poseJit = Array.from({ length: 5 }, () => [gauss(), gauss()]);
      return { chNoise, poseJit };
    }
    let noiseBank = makeNoiseBank(cycleSeed);
    function resizeCanvases() {
      const sr = stackPanel.getBoundingClientRect();
      wDpr = Math.min(window.devicePixelRatio || 1, 2);
      if (sr.width > 0 && sr.height > 0) {
        wW = sr.width;
        wH = sr.height;
        wireCv.width = Math.round(wW * wDpr);
        wireCv.height = Math.round(wH * wDpr);
      }
      const dr = denCv.parentElement.getBoundingClientRect();
      dDpr = Math.min(window.devicePixelRatio || 1, 2);
      if (dr.width > 0 && dr.height > 0) {
        dW = dr.width;
        dH = dr.height;
        denCv.width = Math.round(dW * dDpr);
        denCv.height = Math.round(dH * dDpr);
      }
      if (radCv) {
        const rr = radCv.parentElement.getBoundingClientRect();
        rDpr = Math.min(window.devicePixelRatio || 1, 2);
        if (rr.width > 0 && rr.height > 0) {
          rW = rr.width;
          rH = rr.height;
          radCv.width = Math.round(rW * rDpr);
          radCv.height = Math.round(rH * rDpr);
        }
      }
      drawStackWires();
    }
    const ro = new ResizeObserver(resizeCanvases);
    ro.observe(stackPanel);
    ro.observe(denCv.parentElement);
    resizeCanvases();
    function syncPlayState() {
      const vids = [vDepth, vExec];
      if (playing && inView) {
        vids.forEach((v) => v && v.play().catch(() => {
        }));
        playBtn?.classList.remove("is-paused");
        playBtn?.setAttribute("aria-label", "Pause animation");
      } else {
        vids.forEach((v) => v && v.pause());
        playBtn?.classList.add("is-paused");
        playBtn?.setAttribute("aria-label", "Play animation");
      }
    }
    function selectCase(key) {
      if (!DIT_CASES[key]) return;
      curKey = key;
      ensureAtlas(key);
      const c = DIT_CASES[key];
      fig.querySelectorAll("[data-dit-case]").forEach((btn) => {
        const on = btn.dataset.ditCase === key;
        btn.classList.toggle("on", on);
        btn.setAttribute("aria-selected", String(on));
      });
      if (promptEl) promptEl.textContent = c.prompt;
      const gOn = Boolean(c.goalValid);
      modStateEl?.classList.toggle("is-goal-off", !gOn);
      if (goalEl) goalEl.textContent = gOn ? "active" : "masked";
      if (goalFootEl) goalFootEl.innerHTML = gOn ? "yaw-frame <em>g</em><sub>xy</sub>" : "<em>g</em><sub>xy</sub> = ∅ (nav only)";
      dmemImgs.forEach((im, i) => {
        if (im && c.dmem[i]) {
          im.hidden = false;
          im.src = c.dmem[i];
        }
      });
      const swap = (v, s, poster) => {
        if (!v) return;
        v.poster = poster;
        if (v.getAttribute("src") !== s) {
          v.src = s;
          v.currentTime = 0;
        }
      };
      swap(vDepth, c.depth, c.depthPoster);
      swap(vExec, c.exec, c.execPoster);
      seedHistoryFromStatic();
      cycleSeed++;
      noiseBank = makeNoiseBank(cycleSeed);
      syncPlayState();
      drawStackWires();
    }
    seedHistoryFromStatic();
    fig.querySelectorAll("[data-dit-case]").forEach((btn) => {
      btn.addEventListener("click", () => selectCase(btn.dataset.ditCase));
    });
    fig.querySelectorAll("[data-dit-spd]").forEach((btn) => {
      btn.addEventListener("click", () => {
        spdMode = btn.dataset.ditSpd;
        manualTau = null;
        fig.querySelectorAll("[data-dit-spd]").forEach((b) => b.classList.toggle("is-on", b === btn));
        if (!playing) {
          playing = true;
          syncPlayState();
        }
      });
    });
    if (tauSlider) {
      tauSlider.addEventListener("input", () => {
        manualTau = Number(tauSlider.value) / 100;
      });
    }
    if (playBtn) {
      playBtn.addEventListener("click", () => {
        playing = !playing;
        if (playing && manualTau !== null) manualTau = null;
        syncPlayState();
      });
    }
    const execCard = $("ditExecCard");
    const demoBar = execCard?.querySelector(".dit-demo-bar");
    if (demoBar) {
      let scrubbing = false;
      const seekAt = (ev) => {
        const r = demoBar.getBoundingClientRect();
        const u = Math.max(0, Math.min(0.995, (ev.clientX - r.left) / Math.max(1, r.width)));
        const d = vExec && vExec.duration && isFinite(vExec.duration) ? vExec.duration : DIT_CASES[curKey].dur;
        if (vExec) vExec.currentTime = u * d;
        if (vDepth && vDepth.duration) vDepth.currentTime = Math.min(u * d, vDepth.duration - 0.04);
      };
      demoBar.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        scrubbing = true;
        demoBar.setPointerCapture(e.pointerId);
        seekAt(e);
      });
      demoBar.addEventListener("pointermove", (e) => {
        if (scrubbing) seekAt(e);
      });
      demoBar.addEventListener("pointerup", (e) => {
        e.stopPropagation();
        scrubbing = false;
      });
      demoBar.addEventListener("click", (e) => e.stopPropagation());
    }
    if (execCard) {
      const open = () => {
        const c = DIT_CASES[curKey];
        Lightbox.openVideo(c.exec, c.execPoster, `${c.capTitle} — Autonomous Unitree G1 (“${c.prompt}”)`, execCard, { duration: c.dur, stages: [{ t0: 0, prompt: c.prompt }] });
      };
      execCard.addEventListener("click", open);
      execCard.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          open();
        }
      });
    }
    function drawRadar(curT, now) {
      if (!rctx || !rW || !rH) return;
      rctx.save();
      rctx.scale(rDpr, rDpr);
      rctx.clearRect(0, 0, rW, rH);
      const cx = rW * 0.44, cy = rH * 0.58;
      rctx.strokeStyle = "rgba(215, 225, 235, 0.14)";
      rctx.lineWidth = 1;
      for (const r of [14, 26]) {
        rctx.beginPath();
        rctx.arc(cx, cy, r, 0, Math.PI * 2);
        rctx.stroke();
      }
      const ang = -Math.PI * 0.32, halfFov = 0.48;
      rctx.fillStyle = "rgba(110, 200, 207, 0.18)";
      rctx.beginPath();
      rctx.moveTo(cx, cy);
      rctx.arc(cx, cy, 28, ang - halfFov, ang + halfFov);
      rctx.closePath();
      rctx.fill();
      rctx.strokeStyle = "rgba(134, 223, 233, 0.45)";
      rctx.stroke();
      const meta = TRACES[curKey];
      let gVec = [1.2, 0.4], trail = [[-0.8, -0.2], [-0.4, -0.1], [0, 0]];
      if (meta && meta.radar && meta.radar.length) {
        const rf = curT / (meta.radar_dt || 0.5);
        const i0 = Math.max(0, Math.min(meta.radar.length - 1, Math.floor(rf)));
        const i1 = Math.min(meta.radar.length - 1, i0 + 1);
        const w = rf - i0;
        const A = meta.radar[i0], B = meta.radar[i1];
        gVec = [A.g[0] * (1 - w) + B.g[0] * w, A.g[1] * (1 - w) + B.g[1] * w];
        trail = A.tr;
      }
      const mapPt = (rx, ry) => {
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const px = cx + (rx * ca - -ry * sa) * 10.5;
        const py = cy + (rx * sa + -ry * ca) * 10.5;
        return [Math.max(6, Math.min(rW - 6, px)), Math.max(6, Math.min(rH - 6, py))];
      };
      const mappedTrail = trail.map((pt) => mapPt(pt[0], pt[1]));
      if (mappedTrail.length > 1) {
        rctx.strokeStyle = "rgba(214, 184, 142, 0.36)";
        rctx.lineWidth = 1.15;
        rctx.beginPath();
        mappedTrail.forEach(([px, py], idx) => {
          if (idx === 0) rctx.moveTo(px, py);
          else rctx.lineTo(px, py);
        });
        rctx.lineTo(cx, cy);
        rctx.stroke();
      }
      mappedTrail.forEach(([px, py], idx) => {
        const u = (idx + 1) / mappedTrail.length;
        const isShort = idx >= mappedTrail.length - 3;
        rctx.fillStyle = isShort ? `rgba(248, 224, 180, ${(0.72 + 0.26 * u).toFixed(2)})` : `rgba(208, 178, 140, ${(0.22 + 0.5 * u).toFixed(2)})`;
        rctx.beginPath();
        rctx.arc(px, py, isShort ? 1.85 : 1.1 + 0.7 * u, 0, Math.PI * 2);
        rctx.fill();
      });
      rctx.fillStyle = "#e8dccb";
      rctx.beginPath();
      rctx.arc(cx, cy, 2.9, 0, Math.PI * 2);
      rctx.fill();
      if (DIT_CASES[curKey]?.goalValid) {
        const [gx, gy] = mapPt(gVec[0], gVec[1]);
        rctx.save();
        rctx.setLineDash([2.2, 2.4]);
        rctx.strokeStyle = "rgba(229, 159, 178, 0.55)";
        rctx.lineWidth = 1.1;
        rctx.beginPath();
        rctx.moveTo(cx, cy);
        rctx.lineTo(gx, gy);
        rctx.stroke();
        rctx.restore();
        const pulse = 6.5;
        rctx.fillStyle = "rgba(223, 163, 180, 0.28)";
        rctx.beginPath();
        rctx.arc(gx, gy, pulse, 0, Math.PI * 2);
        rctx.fill();
        rctx.fillStyle = "#eb9fb4";
        rctx.beginPath();
        rctx.arc(gx, gy, 3.2, 0, Math.PI * 2);
        rctx.fill();
        if (goalEl) {
          const dist = Math.hypot(gVec[0], gVec[1]);
          goalEl.textContent = `${dist.toFixed(1)}m · on`;
        }
      } else {
        rctx.font = "600 7.2px ui-monospace, SFMono-Regular, Menlo, monospace";
        rctx.fillStyle = "rgba(164, 174, 190, 0.50)";
        rctx.textAlign = "right";
        rctx.fillText("g:OFF", rW - 4.5, 9.5);
      }
      rctx.restore();
    }
    function sampleRefCh(chArr, refDt, tSec) {
      if (!chArr || !chArr.length) return 0;
      const f = Math.max(0, Math.min(chArr.length - 1, tSec / refDt));
      const i0 = Math.floor(f), i1 = Math.min(chArr.length - 1, i0 + 1);
      return chArr[i0] + (chArr[i1] - chArr[i0]) * (f - i0);
    }
    function drawAtlasPose(atlas, meta, poseIdx, dx, dy, dw, dh, alpha) {
      if (!atlas || !atlas.complete || !atlas.naturalWidth || alpha <= 0.01) return;
      const cols = meta.cols || 10;
      const cw = meta.cell_w || 220, ch = meta.cell_h || 286;
      const k = Math.max(0, Math.min((meta.pose_n || 1) - 1, poseIdx));
      const sx = k % cols * cw, sy = Math.floor(k / cols) * ch;
      dctx.globalAlpha = alpha;
      dctx.drawImage(atlas, sx, sy, cw, ch, dx, dy, dw, dh);
    }
    function drawHorizon(curT, tau) {
      if (!dW || !dH) return;
      dctx.save();
      dctx.scale(dDpr, dDpr);
      dctx.clearRect(0, 0, dW, dH);
      dctx.imageSmoothingEnabled = true;
      dctx.imageSmoothingQuality = "high";
      const padX = 12;
      const spanW = dW - padX * 2;
      const rtcW = 3 / 75 * spanW;
      const gRtc = dctx.createLinearGradient(padX, 0, padX + rtcW * 3.5, 0);
      gRtc.addColorStop(0, "rgba(239, 180, 92, 0.14)");
      gRtc.addColorStop(1, "rgba(239, 180, 92, 0)");
      dctx.fillStyle = gRtc;
      dctx.fillRect(padX, 6, rtcW * 3.5, dH - 10);
      dctx.fillStyle = "rgba(255, 255, 255, 0.08)";
      dctx.fillRect(padX, dH - 6, spanW, 1);
      const meta = TRACES[curKey];
      const refCh = meta?.ref_ch || [];
      const refDt = meta?.ref_dt || 0.04;
      const nCh = Math.min(6, refCh.length);
      const noiseAmt = Math.pow(1 - tau, 1.15);
      const midY = dH * 0.54;
      const ampY = dH * 0.27;
      const atlas = ensureAtlas(curKey);
      if (meta && atlas && atlas.complete && atlas.naturalWidth > 0) {
        const nSlots = 5;
        const slotH = Math.min(164, dH - 2);
        const slotW = slotH * ((meta.cell_w || 220) / (meta.cell_h || 286));
        const poseDt = meta.pose_dt || 0.4;
        for (let si = 0; si < nSlots; si++) {
          const u = si / (nSlots - 1);
          const tTarget = curT + u * 1.5;
          const fIdx = Math.max(0, Math.min((meta.pose_n || 1) - 1.001, tTarget / poseDt));
          const kNearest = Math.round(fIdx);
          const cx = padX + slotW * 0.44 + u * (spanW - slotW * 0.88);
          const baseDx = cx - slotW * 0.5;
          const baseDy = dH - slotH;
          const isRtc = si === 0;
          dctx.save();
          if (isRtc) {
            drawAtlasPose(atlas, meta, kNearest, baseDx, baseDy, slotW, slotH, 1);
          } else {
            const rem = Math.pow(1 - tau, 1.2);
            const jx = noiseBank.poseJit[si][0] * 10 * rem;
            const jy = noiseBank.poseJit[si][1] * 7 * rem;
            const mainA = 0.28 + 0.72 * tau;
            if (rem > 0.08) {
              drawAtlasPose(atlas, meta, kNearest, baseDx - jx * 0.9, baseDy - jy * 0.9, slotW, slotH, 0.24 * rem);
            }
            drawAtlasPose(atlas, meta, kNearest, baseDx + jx, baseDy + jy, slotW, slotH, mainA);
          }
          dctx.restore();
        }
      }
      dctx.restore();
    }
    function centerOf(elNode, sr) {
      if (!elNode) return null;
      const r = elNode.getBoundingClientRect();
      return { cx: r.left - sr.left + r.width * 0.5, top: r.top - sr.top, bot: r.bottom - sr.top };
    }
    function drawStackWires() {
      if (!wW || !wH || wW < 520) {
        wctx.clearRect(0, 0, wireCv.width, wireCv.height);
        return;
      }
      wctx.save();
      wctx.scale(wDpr, wDpr);
      wctx.clearRect(0, 0, wW, wH);
      const sr = stackPanel.getBoundingClientRect();
      const core = centerOf($("ditCoreBlock"), sr);
      const hor = centerOf($("ditHorizonCard"), sr);
      const trk = centerOf($("ditTrackerBridge"), sr);
      if (!core || !hor) {
        wctx.restore();
        return;
      }
      const seg = (x, y0, y1, head) => {
        wctx.beginPath();
        wctx.moveTo(x, y0);
        wctx.lineTo(x, y1);
        wctx.stroke();
        if (head) {
          wctx.beginPath();
          wctx.moveTo(x - 4, y1 - 6);
          wctx.lineTo(x, y1 - 1);
          wctx.lineTo(x + 4, y1 - 6);
          wctx.stroke();
        }
      };
      wctx.lineWidth = 1.2;
      wctx.lineCap = "round";
      wctx.lineJoin = "round";
      wctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
      [["ditCardLang", "ditEncLang"], ["ditCardState", "ditEncState"]].forEach(([cid, eid]) => {
        const c = centerOf($(cid), sr), e = centerOf($(eid), sr);
        if (!c) return;
        if (e) {
          seg(c.cx, c.bot, e.top, false);
          seg(c.cx, e.bot, core.top, true);
        } else seg(c.cx, c.bot, core.top, true);
      });
      const cHist = centerOf($("ditCardDepthHist"), sr);
      const cMem = centerOf($("ditCardDepthMem"), sr);
      const eDep = centerOf($("ditEncDepth"), sr);
      if (cHist && cMem && eDep) {
        wctx.strokeStyle = "rgba(150, 212, 232, 0.30)";
        [[cHist, eDep.cx - 18], [cMem, eDep.cx + 18]].forEach(([src, dstX]) => {
          const y0 = src.bot, y1 = eDep.top, ym = (y0 + y1) * 0.5;
          wctx.beginPath();
          wctx.moveTo(src.cx, y0);
          wctx.bezierCurveTo(src.cx, ym, dstX, ym, dstX, y1);
          wctx.stroke();
        });
        wctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
        seg(eDep.cx, eDep.bot, core.top, true);
      }
      wctx.strokeStyle = "rgba(134, 223, 233, 0.45)";
      wctx.lineWidth = 1.5;
      seg(core.cx, core.bot, hor.top, true);
      if (trk) seg(core.cx, hor.bot, trk.top, true);
      wctx.restore();
    }
    function tick(now) {
      if (!inView) return;
      const c = DIT_CASES[curKey];
      const dur = vExec && vExec.duration && isFinite(vExec.duration) ? vExec.duration : c.dur;
      const curT = vExec && vExec.currentTime ? vExec.currentTime : 0;
      if (vDepth && vDepth.duration && !vDepth.seeking && Math.abs(vDepth.currentTime - curT) > 0.15) {
        vDepth.currentTime = Math.min(curT, vDepth.duration - 0.04);
      }
      const periodMs = spdMode === "slow" ? 5400 : 2100;
      const cycIdx = Math.floor(now / periodMs);
      if (playing && manualTau === null && cycIdx !== lastCycleIdx) {
        lastCycleIdx = cycIdx;
        cycleSeed++;
        noiseBank = makeNoiseBank(cycleSeed);
      }
      const cycleU = playing ? now % periodMs / periodMs : 0.9;
      const tau = 1;
      const stepNum = Math.min(10, Math.max(0, Math.round(tau * 10)));
      if (manualTau === null && tauSlider) tauSlider.value = String(Math.round(tau * 100));
      if (tauReadout) tauReadout.textContent = `${stepNum} / 10 Euler`;
      if (stepBadge) stepBadge.textContent = tau < 0.98 && playing ? `5 Hz · Step ${Math.max(1, stepNum)} / 10` : "5 Hz · 10 Euler steps";
      if (flowStageLbl) flowStageLbl.innerHTML = `flow <em>v<sub>&#x1D703;</sub></em> · <em>&#x1D70F;</em>=${tau.toFixed(1)}`;
      if (statePill) {
        statePill.textContent = tau < 0.14 ? "Prior z₀ ~ 𝒩(0, I)" : tau < 0.95 ? `Denoising · ${stepNum}/10` : `t=${curT.toFixed(1)}s → +1.5s`;
      }
      gemsNoise.forEach((g, i) => {
        const sh = 0.55 + 0.42 * Math.sin(now * 5e-3 + i * 1.3);
        g.style.opacity = sh.toFixed(2);
      });
      gemsFlow.forEach((g, i) => {
        const localT = Math.max(0, Math.min(1, tau * 1.15 - i % 5 * 0.04));
        const r1 = Math.round(162 + (108 - 162) * localT);
        const g1 = Math.round(158 + (202 - 158) * localT);
        const b1 = Math.round(190 + (210 - 190) * localT);
        const r2 = Math.round(108 + (52 - 108) * localT);
        const g2 = Math.round(104 + (130 - 104) * localT);
        const b2 = Math.round(136 + (138 - 136) * localT);
        g.style.background = `linear-gradient(180deg, rgb(${r1},${g1},${b1}), rgb(${r2},${g2},${b2}))`;
        g.style.opacity = (0.68 + 0.32 * localT).toFixed(2);
      });
      gemsOut.forEach((g, i) => {
        const lit = tau >= (i + 1) / 11;
        g.style.opacity = lit ? "1" : "0.35";
        g.style.transform = lit && tau > 0.9 ? "scale(1.03)" : "scale(1)";
      });
      const litCount = Math.round(3 + 72 * tau);
      rulerTicks.forEach((tk, i) => {
        if (i >= 3) tk.classList.toggle("is-lit", i < litCount);
      });
      const normT = dur > 0 ? Math.min(1, curT / dur) : 0;
      const pct = normT * 100;
      const comW = Math.min(100 - pct, 2.2);
      const horW = Math.min(100 - pct - comW, 1.5 / dur * 100);
      if (barPast) barPast.style.width = `${pct.toFixed(2)}%`;
      if (barCom) {
        barCom.style.left = `${pct.toFixed(2)}%`;
        barCom.style.width = `${comW.toFixed(2)}%`;
      }
      if (barHor) {
        barHor.style.left = `${(pct + comW).toFixed(2)}%`;
        barHor.style.width = `${Math.max(3, horW).toFixed(2)}%`;
      }
      if (execClock) execClock.textContent = `${curT.toFixed(1)} / ${dur.toFixed(1)} s`;
      drawRadar(curT, now);
      updateDepthBuffers(curT);
      drawHorizon(curT, tau);
      requestAnimationFrame(tick);
    }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        inView = e.isIntersecting;
        syncPlayState();
        if (inView) {
          resizeCanvases();
          requestAnimationFrame(tick);
        }
      }
    }, { threshold: 0.08 });
    io.observe(fig);
  })();
  (() => {
    document.querySelectorAll("[data-open-img]").forEach((btn) => {
      btn.addEventListener("click", () => {
        Lightbox.openImage(btn.dataset.openImg, btn.dataset.openCap || "", btn);
      });
    });
    const stage = $("rsiStage"), cv = $("rsiCanvas");
    if (!stage || !cv) return;
    const ctx = cv.getContext("2d");
    const CASES = { door: { prompt: "pass the door", p0Ver: "p₀ · no side-steps", p1Ver: "p₁ · S01 side-steps ✓", p0Lines: ['<span class="c-com"># initial: face-forward (no side-steps)</span>', 'h = gap[<span class="c-kw">"yaw"</span>]  <span class="c-com"># straight ahead</span>', 'via = [<span class="c-fn">P</span>(u) + [h] <span class="c-kw">for</span> u <span class="c-kw">in</span> (-<span class="c-kw">.5</span>, <span class="c-kw">0</span>, <span class="c-kw">.5</span>)]', 'rows = <span class="c-fn">bank_walk</span>(goal, via)', '<span class="c-com"># 0.48 m shoulders hit 0.43 m door</span>'], p1Lines: ['<span class="c-com"># revised (S01): turn 90° &amp; side-step</span>', 'h = gap[<span class="c-kw">"yaw"</span>] + side * pi / <span class="c-kw">2</span>', 'via = [<span class="c-fn">P</span>(u) + [h] <span class="c-kw">for</span> u <span class="c-kw">in</span> (-<span class="c-kw">.5</span>, <span class="c-kw">0</span>, <span class="c-kw">.5</span>)]', 'rows = <span class="c-fn">bank_walk</span>(goal, via)', 'rows = <span class="c-own">gap_warp2</span>(body, rows, gap, side)'], kinBadge0: "No Side-Steps · Blocked", kinBadge1: "90° Side-Steps · S01 ✓", kin0: { img: "img/paper/overview/ref_strip_nosidestep.png", alt: "Iter j: 50 Hz face-forward reference without side-steps, blocked at the 0.43 m doorway", dash: "M 176 380.4 C 260 383.5, 368 387.5, 468.6 400.3", unreached: "M 468.6 400.3 L 705 416", stop: [468.6, 400.3], maxSweep: 0.65, wps: [[187.8, 380.6, 0.16, 22, 7.5], [344.3, 386.7, 0.56, 22, 7.5], [468.6, 400.3, 0.92, 24, 8.5]] }, kin1: { img: "img/paper/overview/ref_strip_sidestep.png", alt: "Iter j+1: 50 Hz revised reference rotating 90 degrees and side-stepping cleanly through the 0.43 m doorway", dash: "M 175 381 C 255 383.5, 390 388, 466.0 408.9 C 510 420, 548 428.5, 583.1 429.9 S 650 432.5, 696 434.5", unreached: "", stop: [468.6, 400.3], maxSweep: 1, wps: [[186.4, 381.4, 0.14, 22, 7.5], [329.8, 386, 0.34, 22, 7.5], [466, 408.9, 0.56, 22, 7.5], [583.1, 429.9, 0.78, 22, 7.5], [684.1, 434, 0.94, 22, 7.5]] }, exec0: { src: "media/rsi/door_exec_fail.mp4", poster: "media/rsi/door_exec_fail.jpg", tag: "651 N Collision · Fall", sub: "MuJoCo 500 Hz · HERO-S → Cycles", cap: "Iter j (No Side-Steps) — Closed-loop HERO-S 50 Hz walk collides with 0.43 m doorway (651 N) & physically falls" }, exec1: { src: "media/rsi/door_exec_pass.mp4", poster: "media/rsi/door_exec_pass.jpg", tag: "0.0 N Side-Step ✓", sub: "MuJoCo 500 Hz · HERO-S → Cycles", cap: "Iter j+1 (With Side-Steps S01 + gap_warp2) — Closed-loop HERO-S rotates 90° & side-steps cleanly through 0.43 m gap (0.0 N contact)" }, toolPending: "hypothesis queued: rotate 90° side-on & author gap_warp2", toolActive: "own tool gap_warp2: centers side-on body in 0.43 m doorway", badVerdict: "y = 0 · 651 N collision", okVerdict: "y = 1 · 0.0 N cleared ✓", badDiag: '"FAILED: face-forward walk hit 0.43 m door leaf (650.6 N) -> fell"', okDiag: '"PASSED: 90 deg side-step clearance through 0.43 m gap · 0.0 N contact"', L0: '"face-forward walk hits 0.43 m door (651 N) -> rotate pi/2 & side-step"', L1: '"90 deg side-steps + gap_warp2 clear 0.43 m doorway (0.0 N contact)"', F0: "PD_door → none (doorway impact 650.6 N at t = 2.1 s, fell)", F1: "PD_door → p_sidestep ✓ (kept: 0.0 N zero-contact passage)", E0: '"measuring 0.48 m shoulder span vs 0.43 m half-open door gap..."', E1: '"E012: gaps < 0.56 m require 90 deg side-on heading + 1.5 cm bias"', S0: "awaiting verified passage before distilling skill...", S1: 'S01 sidestep_gap: "narrow passage < ~0.56 m"' }, grasp: { prompt: "pick up the food box", p0Ver: "p₀ · raw side reach", p1Ver: "p₁ · envelope hook ✓", p0Lines: ['<span class="c-com"># initial: lateral reach, no lag offset</span>', 'via = [box.p - [<span class="c-kw">.12</span>, <span class="c-kw">0</span>, <span class="c-kw">0</span>], box.p]', 'rows = <span class="c-fn">arm_ik</span>(body, via, box.n)', 'rows = <span class="c-fn">close_hand</span>(rows, row=<span class="c-kw">80</span>)', '<span class="c-com"># lateral graze tips 4.5 cm box flat</span>'], p1Lines: ['<span class="c-com"># revised: far-face hook + EE lag comp.</span>', 'p = box.p - <span class="c-kw">.028</span> * box.n + d.ee_err', 'via = [p + [<span class="c-kw">0</span>, <span class="c-kw">0</span>, <span class="c-kw">.08</span>], p]  <span class="c-com"># top-in</span>', 'rows = <span class="c-own">envelope_hook</span>(body, via, box.n)', 'rows += <span class="c-fn">dwell_close</span>(<span class="c-kw">.35</span>) + <span class="c-fn">lift_z</span>(<span class="c-kw">.38</span>)'], kinBadge0: "Side Graze · Knocked 90°", kinBadge1: "Envelope Hook · Lifted ✓", kin0: { img: "img/paper/overview/ref_strip_grasp_fail.png", alt: "Iter j: 50 Hz unaligned side reach grazing the narrow food box flat onto the tabletop", dash: "M 412.4 206.8 L 417.2 209.8 L 433.2 207.9 L 433.9 218.7 L 430.9 204.5 L 405.7 200.5 L 407.7 185.6 L 414.5 163.7", unreached: "", stop: [433.9, 218.7], maxSweep: 0.96, wps: [[412.4, 206.8, 0.15, 8.5, 8.5], [433.9, 218.7, 0.52, 9.5, 9.5], [414.5, 163.7, 0.9, 8.5, 8.5]] }, kin1: { img: "img/paper/overview/ref_strip_grasp_pass.png", alt: "Iter j+1: 50 Hz palm-aligned envelope hook acquiring and lifting the narrow food box cleanly off the table", dash: "M 412.1 206.8 L 417.3 211.4 L 426.5 219.6 L 422.7 222.2 L 410.2 223.7 L 405.5 213.9 L 387.3 206.2 L 398.5 175.8", unreached: "", stop: [433.9, 218.7], maxSweep: 1, wps: [[412.1, 206.8, 0.14, 8.5, 8.5], [424.5, 217, 0.48, 9.5, 9.5], [398.5, 175.8, 0.92, 9.5, 9.5]] }, exec0: { src: "media/rsi/grasp_exec_fail.mp4", poster: "media/rsi/grasp_exec_fail.jpg", tag: "Knocked Flat 90° ✗", sub: "MuJoCo 500 Hz · G1 + Dex-3 → Cycles", cap: "Iter j (Raw Side Reach, G1 + Dex-3) — Closed-loop HERO-S grazes the narrow 4.5 cm upright box with an unaligned Dex-3 reach, knocking it 90° flat onto the tabletop" }, exec1: { src: "media/rsi/grasp_exec_pass.mp4", poster: "media/rsi/grasp_exec_pass.jpg", tag: "Dex-3 Lifted 1.07 m ✓", sub: "MuJoCo 500 Hz · G1 + Dex-3 → Cycles", cap: "Iter j+1 (Dex-3 Envelope Hook + 6D Wrist ILC) — Closed-loop HERO-S aligns the Dex-3 palm normal, closes thumb & fingers around the narrow box during 0.35 s settle, and lifts it cleanly to z = 1.07 m" }, toolPending: "diagnosing narrow-box topple on first lateral finger contact...", toolActive: "own tool envelope_hook: aligns palm normal & 0.35 s pre-lift wrap", badVerdict: "y = 0 · knocked flat", okVerdict: "y = 1 · lifted +0.38 m ✓", badDiag: '"FAILED: lateral finger graze tipped 4.5 cm upright box 90 deg onto table; hand rose empty"', okDiag: '"PASSED: palm-aligned envelope hook acquired box cleanly & lifted to z = 1.08 m"', L0: '"lateral approach pushes thin upright box before thumb opposes -> wrap from far face"', L1: '"envelope_hook + 6D wrist ILC acquires thin tabletop box & lifts +0.38 m cleanly"', F0: "pickup_boxed_food → p_raw (knocked flat 90°, z = 0.65 m)", F1: "pickup_boxed_food → p_envelope ✓ (lifted to z = 1.08 m)", E0: '"measuring HERO-S wrist tracking lag & thin-box topple threshold..."', E1: '"E015: 0.35 s settle dwell + 2.8 cm far-face wrap prevents thin-box topple"', S0: "awaiting verified tabletop lift before distilling skill...", S1: 'S06 tabletop_grasp: "far-face envelope wrap + 6D wrist ILC"' }, socp: { prompt: "place box upright", p0Ver: "p₀ · IK stitch", p1Ver: "p₁ · 14-DoF SOCP ✓", p0Lines: ['<span class="c-com"># initial: joint-space IK interpolation</span>', 'q1 = <span class="c-fn">ik_pair</span>(body, box.faces(table))', '<span class="c-kw">for</span> u, r <span class="c-kw">in</span> <span class="c-fn">zip</span>(<span class="c-fn">lin</span>(<span class="c-kw">0</span>, <span class="c-kw">1</span>), rel_rows):', '  r[arms] = (<span class="c-kw">1</span> - u) * q0 + u * q1', '<span class="c-com"># 49.2° wrist skew tips box onto side</span>'], p1Lines: ['<span class="c-com"># Clarabel 14-DoF SOCP (2 mm EE cone)</span>', '<span class="c-kw">for</span> r, xd <span class="c-kw">in</span> <span class="c-fn">zip</span>(rel_rows, ee_path):', '  J, dx = <span class="c-fn">jac_14d</span>(q), xd - <span class="c-fn">fk_ee</span>(q)', '  cone = [<span class="c-fn">norm</span>(J @ dq - dx) &lt;= <span class="c-kw">2e-3</span>]', '  r[arms] = q + <span class="c-own">solve_socp</span>(dq, cone)'], kinBadge0: "IK Stitch · Skewed", kinBadge1: "14-DoF SOCP · ≤ 2 mm ✓", kin0: { img: "img/paper/overview/ref_strip_socp_fail.png", alt: "Iter j: 50 Hz bimanual box release with 49.2 degree wrist skew tipping the cube onto its side", dash: "M 581.4 330.6 L 578.2 331.4 L 568.1 334.9 L 542.5 352.5", unreached: "", stop: [542.5, 352.5], maxSweep: 0.96, wps: [[581.4, 330.6, 0.16, 8.5, 8.5], [568.1, 334.9, 0.54, 8.5, 8.5], [542.5, 352.5, 0.92, 9.5, 9.5]] }, kin1: { img: "img/paper/overview/ref_strip_socp_pass.png", alt: "Iter j+1: 50 Hz Clarabel 14-DoF SOCP trajectory releasing the box at 0.4 degree tilt to settle upright", dash: "M 578.5 333.6 L 568.6 338.8 L 557.2 346.4 L 552.6 350.8", unreached: "", stop: [542.5, 352.5], maxSweep: 1, wps: [[578.5, 333.6, 0.16, 8.5, 8.5], [562.5, 342.6, 0.54, 8.5, 8.5], [552.6, 350.8, 0.92, 9.5, 9.5]] }, exec0: { src: "media/rsi/socp_exec_fail.mp4", poster: "media/rsi/socp_exec_fail.jpg", tag: "Tipped 90° ✗", sub: "MuJoCo 500 Hz · HERO-S → Cycles", cap: "Iter j (IK Stitch) — Closed-loop HERO-S releases box at 49.2° wrist skew; cube tips onto 90° side under gravity" }, exec1: { src: "media/rsi/socp_exec_pass.mp4", poster: "media/rsi/socp_exec_pass.jpg", tag: "0.4° Upright ✓", sub: "MuJoCo 500 Hz · HERO-S → Cycles", cap: "Iter j+1 (14-DoF SOCP) — Self-authored Clarabel SOCP rotates wrists to 0.4° before release; cube settles 0.0° upright" }, toolPending: "diagnosing asymmetric wrist drift at release (49° tilt)...", toolActive: "own tool solve_socp: Clarabel 14-DoF SOCP keeps wrists ≤ 2 mm", badVerdict: "y = 0 · tilt 90°", okVerdict: "y = 1 · 0.4° upright ✓", badDiag: '"FAILED: box released at 49.2 deg skew -> tipped 90 deg onto side"', okDiag: '"PASSED: release tilt 0.4 deg -> settled 0.0 deg upright (≤ 2 mm EE error)"', L0: '"open-loop IK stitch skews palms -> formulate 14-DoF Clarabel SOCP"', L1: '"Clarabel 14-DoF SOCP cuts release tilt 49.2° → 0.4° (settles 0.0° upright)"', F0: "box_table_04 → p_stitch (49.2° skew, tipped 90°)", F1: "box_table_04 → p_socp ✓ (0.4° release, upright)", E0: '"measuring 2.5 cm inward palm squeeze & release skew..."', E1: '"E008: 2.5 cm inward target raises carry contact 0 → 99.9%"', S0: "awaiting verified upright placement...", S1: 'S09 socp_place: "bimanual box release w/ 2 mm cone bound"' }, teacan: { prompt: "place tea can in tray", p0Ver: "p₀ · 5 cm short", p1Ver: "p₁ · Dex3 wrap ✓", p0Lines: ['<span class="c-com"># real G1 RGB-D: fixed stance &amp; reach</span>', 'can, tray, e = <span class="c-fn">perceive</span>(head_rgbd)', 'via = [can.p - [<span class="c-kw">.10</span>, <span class="c-kw">0</span>, <span class="c-kw">0</span>], can.p]', 'rows = <span class="c-fn">walk</span>(<span class="c-kw">.43</span>) + <span class="c-fn">dex3_ik</span>(via)', '<span class="c-com"># closes 5 cm short on deep tabletop can</span>'], p1Lines: ['<span class="c-com"># revised: fit_station + deep-can offset</span>', 'can, tray, e = <span class="c-fn">perceive</span>(head_rgbd)', 'st = <span class="c-own">fit_station</span>(can.x, e)  <span class="c-com"># edge gap</span>', 'g = can.p + [<span class="c-kw">.05</span>*(can.x - e &gt; <span class="c-kw">.2</span>), <span class="c-kw">0</span>, <span class="c-kw">0</span>]', 'rows = <span class="c-fn">walk</span>(st) + <span class="c-fn">thumb_place</span>(g, tray)'], kinBadge0: "5 cm Short · Missed Can", kinBadge1: "Calibrated Wrap · Placed ✓", kin0: { img: "img/paper/overview/ref_strip_teacan_fail.png", alt: "Iter j: Real G1 tea-can reference closing 5 cm short of the red cylindrical tea can", dash: "M 412.4 206.8 L 417.2 209.8 L 433.2 207.9 L 433.9 218.7 L 430.9 204.5 L 405.7 200.5 L 414.5 163.7", unreached: "", stop: [433.9, 218.7], maxSweep: 0.96, wps: [[412.4, 206.8, 0.15, 8.5, 8.5], [433.9, 218.7, 0.52, 9.5, 9.5], [414.5, 163.7, 0.9, 8.5, 8.5]] }, kin1: { img: "img/paper/overview/ref_strip_teacan_pass.png", alt: "Iter j+1: Calibrated +5.2 cm reach + thumb-first Dex3 closure grasping the red tea can into the orange tray", dash: "M 412.1 206.8 L 417.3 211.4 L 426.5 219.6 L 422.7 222.2 L 410.2 223.7 L 405.5 213.9 L 398.5 175.8", unreached: "", stop: [433.9, 218.7], maxSweep: 1, wps: [[412.1, 206.8, 0.14, 8.5, 8.5], [424.5, 217, 0.48, 9.5, 9.5], [398.5, 175.8, 0.92, 9.5, 9.5]] }, exec0: { src: "media/rsi/teacan_exec_fail.mp4", poster: "media/rsi/teacan_exec_fail.jpg", tag: "Closed 5 cm Short ✗", sub: "Real Unitree G1 · 4K Camera", cap: "Iter j (Real Unitree G1 Tea-Can Grasp) — Uncalibrated forward reach closes the Dex3 hand 5 cm short in front of the red tea can and lifts empty-handed" }, exec1: { src: "media/rsi/teacan_exec_pass.mp4", poster: "media/rsi/teacan_exec_pass.jpg", tag: "Can Placed in Tray ✓", sub: "Real Unitree G1 · 4K Camera", cap: "Iter j+1 (Real Unitree G1 Tea-Can Grasp) — Online +5.2 cm reach calibration + thumb-first Dex3 closure grasps the red tea can cleanly and places it upright into the orange tray" }, toolPending: "head RGB-D verdict: Dex3 fingers closed 5 cm in front of red tea can...", toolActive: "own tool fit_station: fits stance to table edge + 5 cm deep-can offset", badVerdict: "y = 0 · missed tea can", okVerdict: "y = 1 · upright in tray ✓", badDiag: '"FAILED (G1 RGB-D): Dex3 closed 5 cm short of red tea can; can stayed at start"', okDiag: '"PASSED (G1 RGB-D): red tea can grasped cleanly & placed upright inside orange tray"', L0: '"HERO-S upper-body reach under-extends ~5 cm at table height -> add +5.2 cm dx"', L1: '"Calibrated +5.2 cm reach + thumb-first Dex3 closure places tea can upright in tray"', F0: "real_teacan → trial_short (missed can by 5 cm)", F1: "real_teacan → trial_wrap ✓ (grasped & placed upright in tray)", E0: '"measuring real G1 wrist steady-state shortfall on 0.74 m table..."', E1: '"E004: +5.2 cm forward offset + thumb-first wrap centers 7.2 cm cylinder"', S0: "distilling hardware cylinder-grasp & tray-place skill...", S1: 'S_teacan: "calibrated +5 cm wrap → thumb-first → upright tray place"' }, fridge: { prompt: "open fridge, fetch coke", p0Ver: "p₀ · G1 trial 1", p1Ver: "p₁ · revised G1 ✓", p0Lines: ['<span class="c-com"># real G1 RGB-D: hinge arc, direct exit</span>', "h, p0 = s0.hinge, s0.handle", 'arc = [h + <span class="c-fn">Rz</span>(a) @ (p0 - h) <span class="c-kw">for</span> a <span class="c-kw">in</span> th]', 'rows = <span class="c-fn">walk_hook</span>(p0) + <span class="c-fn">pull_arc</span>(arc)', '<span class="c-com"># direct retreat sweeps open door shut</span>'], p1Lines: ['<span class="c-com"># revised: inner clear + squat leg IK</span>', 'arc = [h + <span class="c-fn">Rz</span>(a) @ (p0 - h) <span class="c-kw">for</span> a <span class="c-kw">in</span> th]', 'rows = <span class="c-fn">pull_arc</span>(arc) + <span class="c-fn">clear_inner</span>(door)', 'R = <span class="c-fn">top_grasp</span>(<span class="c-fn">perceive_rgbd</span>().soda)', 'rows += <span class="c-own">leg_ik_rows</span>(body, R, s * <span class="c-kw">.19</span>)'], kinBadge0: "Untucked Retreat · Swept", kinBadge1: "Inner-Side Tuck · Clear ✓", kin0: { img: "img/paper/overview/ref_strip_fridge_fail.png", alt: "Iter j: Untucked retreat sweeping across the mini-fridge door leaf and pushing it back ajar", dash: "M 447.9 246.9 L 437.1 243.5 L 427.5 239.7 L 419.0 235.6 L 413.6 232.3", unreached: "M 413.6 232.3 L 402.0 199.9 L 415.5 187.7", stop: [413.6, 232.3], maxSweep: 0.96, wps: [[447.9, 246.9, 0.16, 8.5, 8.5], [427.5, 239.7, 0.54, 8.5, 8.5], [413.6, 232.3, 0.9, 9.5, 9.5]] }, kin1: { img: "img/paper/overview/ref_strip_fridge_pass.png", alt: "Iter j+1: Coordinated backward step + inner-side wrist tuck keeping the mini-fridge door wide open", dash: "M 447.9 246.9 L 430.2 240.9 L 415.9 233.8 L 405.7 225.8 L 399.8 217.3 L 398.6 208.6 L 402.0 199.9 L 415.5 187.7", unreached: "", stop: [413.6, 232.3], maxSweep: 1, wps: [[447.9, 246.9, 0.14, 8.5, 8.5], [399.8, 217.3, 0.54, 9, 9], [415.5, 187.7, 0.92, 9.5, 9.5]] }, exec0: { src: "media/story/door_t001.mp4", poster: "media/story/door_t001.jpg", tag: "Door Swept Shut ✗", sub: "Real Unitree G1 · 4K Camera", cap: "Iter j (Real Unitree G1) — Door pulled wide open, but returning arm sweeps it back ajar" }, exec1: { src: "media/story/door_t002.mp4", poster: "media/story/door_t002.jpg", tag: "95° Stays Open ✓", sub: "Real Unitree G1 · 4K Camera", cap: "Iter j+1 (Real Unitree G1) — Revised inner-side wrist tuck keeps fridge door 95° open" }, toolPending: "head RGB-D verdict: returning arm swept open door shut...", toolActive: "own tool leg_ik_rows: inner door exit + 19 cm squat IK", badVerdict: "y = 0 · door swept shut", okVerdict: "y = 1 · Coke held ✓", badDiag: '"FAILED (G1 RGB-D): door pulled open, but returning hand swept it ajar"', okDiag: '"PASSED (G1 RGB-D): door stays 95° open · Coke held upright at start"', L0: '"retreat path crosses door leaf -> lift over inner side + tuck wrist"', L1: '"Door stays 95° open & Coke fetched upright · agent time 10.3 → 3.0 min (3.4×)"', F0: "real_fridge → door_a01 (swept ajar on retreat)", F1: "real_fridge → trial5_p03 ✓ (full 2-stage fetch)", E0: '"calibrating real G1 squat reach overshoot (+5 cm forward)..."', E1: '"E002 & E005: tuck on door exit; plan palm 7.5 cm short in squat"', S0: "distilling hardware door-open & occluded-fetch routines...", S1: 'S_fridge: "2-stage open → re-sense → squat top-grasp"' } };
    const stEls = { a: stage.querySelector('[data-st="a"]'), b: stage.querySelector('[data-st="b"]'), c: stage.querySelector('[data-st="c"]'), d: stage.querySelector('[data-st="d"]') };
    const caseBtns = [...document.querySelectorAll("[data-rsi-case]")];
    const iterBtns = [...document.querySelectorAll("[data-rsi-iter]")];
    const playBtn = $("rsiPlayBtn");
    const kinStage = $("rsiKinStage");
    const refGhost = $("rsiRefGhost");
    const refImg = $("rsiRefImg");
    const kinBadge = $("rsiKinBadge");
    const kinUnreached = $("rsiKinUnreached");
    const kinDash = $("rsiKinDash");
    const kinSolid = $("rsiKinSolid");
    const kinStop = $("rsiKinStop");
    const wpNodes = [...stage.querySelectorAll(".rsi-wp")];
    const execBtn = $("rsiExecBtn");
    const execVid = $("rsiExecVid");
    const execTag = $("rsiExecTag");
    const execTagTxt = $("rsiExecTagTxt");
    const execSub = $("rsiExecSub");
    let curCase = "door";
    let playing = !REDUCED;
    let inView = false;
    let pinned = null;
    let manualIterHold = false;
    let curIter = REDUCED ? 1 : 0;
    let curHalf = REDUCED ? 0.84 : 0;
    let lastNow = 0, rafId = 0, dpr = 1, W = 0, H = 0;
    let ports = null;
    let renderedIter = -1, renderedCase = "";
    let execStartedForHalf = false;
    let execPlayStartMs = 0;
    const preloadStrips = () => Object.values(CASES).forEach((c) => {
      [c.kin0.img, c.kin1.img].forEach((u) => {
        const im = new Image();
        im.src = u;
      });
    });
    if ("IntersectionObserver" in window && stage) {
      const stripIO = new IntersectionObserver((es) => {
        if (es.some((e) => e.isIntersecting)) {
          stripIO.disconnect();
          preloadStrips();
        }
      }, { rootMargin: "1500px 0px" });
      stripIO.observe(stage);
    } else preloadStrips();
    function renderCode(lines) {
      const box = $("rsiCodeBody");
      box.innerHTML = lines.map((ln, idx) => `<div class="rsi-ln"><i>${idx + 1}</i><span>${ln}</span></div>`).join("");
    }
    function syncKinematicStrip(iter, C) {
      const K = iter === 1 ? C.kin1 : C.kin0;
      kinStage.classList.toggle("is-fail", iter === 0);
      if (refGhost && refGhost.getAttribute("src") !== K.img) refGhost.src = K.img;
      if (refImg && refImg.getAttribute("src") !== K.img) {
        refImg.src = K.img;
        refImg.alt = K.alt;
      }
      if (kinBadge) {
        kinBadge.textContent = iter === 1 ? C.kinBadge1 : C.kinBadge0;
        kinBadge.classList.toggle("is-bad", iter === 0);
        kinBadge.classList.toggle("is-ok", iter === 1);
      }
      if (kinDash) kinDash.setAttribute("d", K.dash);
      if (kinSolid) kinSolid.setAttribute("d", K.dash);
      if (kinUnreached) {
        kinUnreached.setAttribute("d", K.unreached || "M0 0");
        kinUnreached.style.display = K.unreached ? "" : "none";
      }
      if (kinStop && K.stop) {
        kinStop.setAttribute("transform", `translate(${K.stop[0]} ${K.stop[1]})`);
      }
      wpNodes.forEach((wp, idx) => {
        const spec = K.wps[idx];
        if (!spec) {
          wp.setAttribute("hidden", "");
        } else {
          wp.removeAttribute("hidden");
          wp.setAttribute("transform", `translate(${spec[0]} ${spec[1]})`);
          wp.dataset.wp = String(spec[2]);
          const ell = wp.querySelector("ellipse");
          if (ell) {
            ell.setAttribute("rx", String(spec[3] ?? 22));
            ell.setAttribute("ry", String(spec[4] ?? 7.5));
          }
        }
      });
    }
    function syncExecMedia(iter, C) {
      if (!execVid) return;
      const E = iter === 1 ? C.exec1 : C.exec0;
      if (execTag) {
        execTag.classList.toggle("is-bad", iter === 0);
        execTag.classList.toggle("is-ok", iter === 1);
      }
      if (execTagTxt) execTagTxt.textContent = E.tag;
      if (execSub) execSub.textContent = E.sub;
      if (execVid.dataset.activeSrc !== E.src) {
        execVid.dataset.activeSrc = E.src;
        execVid.poster = E.poster;
        execVid.src = E.src;
        execVid.load();
      }
      execStartedForHalf = false;
      if (REDUCED || !playing) {
        execVid.loop = false;
        execVid.pause();
      } else if (pinned || manualIterHold) {
        execVid.loop = true;
        if (inView) execVid.play().catch(() => {
        });
      } else {
        execVid.loop = false;
        execVid.pause();
        try {
          execVid.currentTime = 0.02;
        } catch (_) {
        }
      }
    }
    if (execBtn && execVid) {
      execBtn.addEventListener("click", () => {
        const C = CASES[curCase];
        const E = curIter === 1 ? C.exec1 : C.exec0;
        Lightbox.openVideo(E.src, E.poster, E.cap, execBtn);
      });
    }
    function applySemanticState(iter, half) {
      const C = CASES[curCase];
      if (iter !== renderedIter || curCase !== renderedCase) {
        renderedIter = iter;
        renderedCase = curCase;
        $("rsiPrompt").textContent = C.prompt;
        renderCode(iter === 1 ? C.p1Lines : C.p0Lines);
        const ver = $("rsiCodeVer");
        ver.textContent = iter === 1 ? C.p1Ver : C.p0Ver;
        ver.classList.toggle("is-ok", iter === 1);
        const tc = $("rsiToolCallout");
        tc.classList.toggle("is-muted", iter === 0);
        $("rsiToolText").textContent = iter === 1 ? C.toolActive : C.toolPending;
        const vc = $("rsiVerdictChip");
        vc.textContent = iter === 1 ? C.okVerdict : C.badVerdict;
        vc.classList.toggle("is-bad", iter === 0);
        vc.classList.toggle("is-ok", iter === 1);
        const dc = $("rsiDiagCapsule");
        dc.classList.toggle("is-bad", iter === 0);
        dc.classList.toggle("is-ok", iter === 1);
        $("rsiDiagBadge").textContent = iter === 1 ? "y = 1 · Iter j+1" : "d · Iter j";
        $("rsiDiagText").textContent = iter === 1 ? C.okDiag : C.badDiag;
        $("rsiQuoteL").textContent = iter === 1 ? C.L1 : C.L0;
        $("rsiQuoteF").textContent = iter === 1 ? C.F1 : C.F0;
        $("rsiQuoteE").textContent = iter === 1 ? C.E1 : C.E0;
        $("rsiQuoteS").textContent = iter === 1 ? C.S1 : C.S0;
        iterBtns.forEach((b) => b.classList.toggle("is-on", Number(b.dataset.rsiIter) === iter));
        syncKinematicStrip(iter, C);
        syncExecMedia(iter, C);
      }
      if (execVid && inView && !document.documentElement.classList.contains("lb-open")) {
        if (!playing || REDUCED) {
          if (!execVid.paused) execVid.pause();
        } else if (pinned || manualIterHold) {
          execVid.loop = true;
          if (execVid.paused) execVid.play().catch(() => {
          });
        } else {
          execVid.loop = false;
          if (half >= 0.36 && !execStartedForHalf) {
            execStartedForHalf = true;
            execPlayStartMs = performance.now();
            try {
              execVid.currentTime = 0;
            } catch (_) {
            }
            execVid.play().catch(() => {
            });
          } else if (half < 0.2 && execStartedForHalf) {
            execStartedForHalf = false;
          }
        }
      }
      let activeSt = "a";
      if (half >= 0.16 && half < 0.36) activeSt = "b";
      else if (half >= 0.36 && half < 0.78) activeSt = "c";
      else if (half >= 0.78) activeSt = "d";
      for (const [k, node] of Object.entries(stEls)) {
        if (node) node.classList.toggle("is-hot", pinned ? pinned === k : activeSt === k);
      }
      let sweep = 1;
      let sweeping = false;
      const K = iter === 1 ? C.kin1 : C.kin0;
      const maxSweep = K.maxSweep ?? 1;
      if (!pinned && !manualIterHold && playing) {
        if (half < 0.14) {
          sweep = 0.08;
        } else if (half < 0.36) {
          const sp = clamp((half - 0.14) / 0.22, 0, 1);
          sweep = 0.08 + sp * (maxSweep - 0.08);
          sweeping = true;
        } else {
          sweep = maxSweep;
        }
      } else {
        sweep = maxSweep;
      }
      const pathProgress = maxSweep > 0.08 ? clamp((sweep - 0.08) / (maxSweep - 0.08), 0, 1) : 1;
      kinStage.style.setProperty("--sweep", sweep.toFixed(3));
      if (kinSolid) kinSolid.style.strokeDashoffset = String((1 - pathProgress).toFixed(3));
      kinStage.classList.toggle("is-sweeping", sweeping);
      wpNodes.forEach((wp) => {
        if (!wp.hasAttribute("hidden")) wp.classList.toggle("is-lit", pathProgress >= Number(wp.dataset.wp));
      });
      if (kinStop) kinStop.classList.toggle("is-lit", iter === 0 && pathProgress >= 0.88);
      const writing = half >= 0.78;
      $("rsiCardL").classList.toggle("is-writing", writing);
      $("rsiCardE").classList.toggle("is-writing", writing);
      $("rsiCardF").classList.toggle("is-writing", writing && iter === 1);
      $("rsiCardS").classList.toggle("is-writing", writing && iter === 1);
      $("rsiCardG").classList.toggle("is-writing", writing && iter === 1 && half >= 0.87);
      $("rsiNextLabel").classList.toggle("is-pulsing", writing && iter === 0);
    }
    function measurePorts() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      const sr = stage.getBoundingClientRect();
      W = sr.width;
      H = sr.height;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      if (W < 100 || getComputedStyle(cv).display === "none") {
        ports = null;
        return;
      }
      const pt = (name) => {
        const n = stage.querySelector(`[data-port="${name}"]`);
        if (!n) return { x: 0, y: 0 };
        const r = n.getBoundingClientRect();
        return { x: r.left - sr.left, y: r.top - sr.top };
      };
      const corr = stage.querySelector(".rsi-corridor");
      const cr = corr ? corr.getBoundingClientRect() : sr;
      ports = { abOut: pt("ab-out"), abIn: pt("ab-in"), bcOut: pt("bc-out"), bcIn: pt("bc-in"), fbOut: pt("fb-out"), fbIn: pt("fb-simon"), ctxT: pt("ctx-top"), ctxB: pt("ctx-bot"), corrY: (cr.top + cr.bottom) / 2 - sr.top };
    }
    function drawArrow(x, y, ang, col) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-7, -3.4);
      ctx.lineTo(-7, 3.4);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.restore();
    }
    function drawPhoton(x, y, colCore, colHalo) {
      const g = ctx.createRadialGradient(x, y, 0.5, x, y, 13);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.35, colCore);
      g.addColorStop(1, colHalo);
      ctx.beginPath();
      ctx.arc(x, y, 13, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x, y, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
    }
    function evalPolyline(pts, u) {
      let total = 0;
      const segs = [];
      for (let i = 1; i < pts.length; i++) {
        const len = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
        segs.push(len);
        total += len;
      }
      let target = clamp(u, 0, 1) * total;
      for (let i = 0; i < segs.length; i++) {
        if (target <= segs[i] || i === segs.length - 1) {
          const f = segs[i] > 0 ? target / segs[i] : 0;
          return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * f, y: pts[i].y + (pts[i + 1].y - pts[i].y) * f };
        }
        target -= segs[i];
      }
      return pts[pts.length - 1];
    }
    function strokeRoundedPath(pts, r) {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        ctx.arcTo(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, r);
      }
      ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
    }
    function drawRails(iter, half) {
      if (!ports) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const colSyn = "#86dfe9";
      const colExec = "#efb45c";
      const colFb = iter === 1 ? "#86dfe9" : "#ff6961";
      const pAB = [ports.abOut, { x: ports.abIn.x - 2, y: ports.abOut.y }];
      ctx.save();
      ctx.strokeStyle = "rgba(134, 223, 233, 0.34)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      strokeRoundedPath(pAB, 6);
      ctx.stroke();
      ctx.setLineDash([]);
      if (half >= 0.13 && half <= 0.42) {
        ctx.strokeStyle = colSyn;
        ctx.lineWidth = 2.2;
        strokeRoundedPath(pAB, 6);
        ctx.stroke();
      }
      drawArrow(ports.abIn.x, ports.abOut.y, 0, colSyn);
      if (playing && half >= 0.13 && half <= 0.25) {
        const ph = evalPolyline(pAB, (half - 0.13) / 0.12);
        drawPhoton(ph.x, ph.y, "rgba(134, 223, 233, 0.85)", "rgba(134, 223, 233, 0)");
      }
      ctx.restore();
      const pBC = [ports.bcOut, { x: ports.bcIn.x - 2, y: ports.bcOut.y }];
      ctx.save();
      ctx.strokeStyle = "rgba(239, 180, 92, 0.34)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      strokeRoundedPath(pBC, 6);
      ctx.stroke();
      ctx.setLineDash([]);
      if (half >= 0.33 && half <= 0.78) {
        ctx.strokeStyle = colExec;
        ctx.lineWidth = 2.2;
        strokeRoundedPath(pBC, 6);
        ctx.stroke();
      }
      drawArrow(ports.bcIn.x, ports.bcOut.y, 0, colExec);
      if (playing && half >= 0.33 && half <= 0.43) {
        const ph = evalPolyline(pBC, (half - 0.33) / 0.1);
        drawPhoton(ph.x, ph.y, "rgba(239, 180, 92, 0.85)", "rgba(239, 180, 92, 0)");
      }
      ctx.restore();
      const fbPath = [{ x: ports.fbOut.x, y: ports.fbOut.y + 2 }, { x: ports.fbOut.x, y: ports.corrY }, { x: ports.fbIn.x, y: ports.corrY }, { x: ports.fbIn.x, y: ports.fbIn.y + 4 }];
      ctx.save();
      ctx.strokeStyle = iter === 1 ? "rgba(134, 223, 233, 0.28)" : "rgba(255, 105, 97, 0.28)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 5]);
      strokeRoundedPath(fbPath, 10);
      ctx.stroke();
      ctx.setLineDash([]);
      if (half >= 0.78) {
        ctx.strokeStyle = colFb;
        ctx.lineWidth = 2.2;
        strokeRoundedPath(fbPath, 10);
        ctx.stroke();
      }
      drawArrow(ports.fbIn.x, ports.fbIn.y + 2, -Math.PI / 2, colFb);
      if (playing && half >= 0.78) {
        const ph = evalPolyline(fbPath, (half - 0.78) / 0.22);
        drawPhoton(ph.x, ph.y, iter === 1 ? "rgba(134, 223, 233, 0.9)" : "rgba(255, 105, 97, 0.9)", iter === 1 ? "rgba(134, 223, 233, 0)" : "rgba(255, 105, 97, 0)");
      }
      ctx.restore();
      const cx = ports.ctxT.x;
      const pCtx = [{ x: cx, y: ports.ctxT.y + 4 }, { x: cx, y: ports.ctxB.y - 4 }];
      ctx.save();
      ctx.strokeStyle = "rgba(134, 223, 233, 0.42)";
      ctx.lineWidth = 1.7;
      strokeRoundedPath(pCtx, 4);
      ctx.stroke();
      drawArrow(cx, ports.ctxT.y + 2, -Math.PI / 2, colSyn);
      drawArrow(cx, ports.ctxB.y - 2, Math.PI / 2, colSyn);
      if (playing && (half < 0.16 || half >= 0.78)) {
        const up = half < 0.16;
        const t = up ? 1 - half / 0.16 : (half - 0.78) / 0.22;
        const py = pCtx[0].y + (pCtx[1].y - pCtx[0].y) * clamp(t, 0, 1);
        drawPhoton(cx, py, "rgba(134, 223, 233, 0.85)", "rgba(134, 223, 233, 0)");
      }
      ctx.restore();
    }
    function tick(now) {
      rafId = 0;
      const dt = lastNow ? Math.min(80, now - lastNow) : 16;
      lastNow = now;
      if (playing && inView && !pinned && !manualIterHold) {
        if (curHalf < 0.36) {
          curHalf += dt / 7500;
        } else if (curHalf < 0.78) {
          const dur = execVid && Number.isFinite(execVid.duration) && execVid.duration > 0.4 ? execVid.duration : 0;
          const elapsedMs = execPlayStartMs ? now - execPlayStartMs : 0;
          if (execVid && execVid.ended) {
            curHalf = 0.78;
          } else if (dur > 0 && execStartedForHalf && !execVid.paused) {
            if (elapsedMs > dur * 1e3 + 1200) {
              curHalf = 0.78;
            } else {
              curHalf = 0.361 + 0.417 * clamp(execVid.currentTime / dur, 0, 0.998);
            }
          } else if (elapsedMs > 9500) {
            curHalf = 0.78;
          } else {
            curHalf = Math.min(0.45, curHalf + dt / 11e3);
          }
        } else {
          curHalf += dt / 8600;
        }
        if (curHalf >= 1) {
          curIter = (curIter + 1) % 2;
          curHalf = 0;
          execStartedForHalf = false;
        }
      }
      applySemanticState(curIter, curHalf);
      drawRails(curIter, curHalf);
      if (playing && inView && !document.hidden) {
        rafId = requestAnimationFrame(tick);
      }
    }
    function ensureLoop() {
      if (!rafId && playing && inView) {
        lastNow = performance.now();
        rafId = requestAnimationFrame(tick);
      } else {
        applySemanticState(curIter, curHalf);
        drawRails(curIter, curHalf);
      }
    }
    caseBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        curCase = btn.dataset.rsiCase;
        manualIterHold = false;
        caseBtns.forEach((b) => {
          const on = b === btn;
          b.classList.toggle("on", on);
          b.setAttribute("aria-selected", String(on));
        });
        renderedCase = "";
        curIter = 0;
        curHalf = 0.04;
        execStartedForHalf = false;
        ensureLoop();
      });
    });
    iterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetIter = Number(btn.dataset.rsiIter);
        manualIterHold = false;
        curIter = targetIter;
        curHalf = 0.26;
        execStartedForHalf = false;
        ensureLoop();
        if (!playing && execVid && !REDUCED) {
          execVid.loop = false;
          try {
            execVid.currentTime = 0;
          } catch (_) {
          }
          execVid.play().catch(() => {
          });
        }
      });
    });
    stage.querySelectorAll("[data-rsi-pin]").forEach((hd) => {
      hd.addEventListener("click", () => {
        const k = hd.dataset.rsiPin;
        pinned = pinned === k ? null : k;
        if (pinned) stage.dataset.pin = pinned;
        else delete stage.dataset.pin;
        stage.querySelectorAll("[data-rsi-pin]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.rsiPin === pinned)));
        if (pinned === "a") {
          curIter = 1;
          curHalf = 0.12;
        } else if (pinned === "b") {
          curIter = 1;
          curHalf = 0.4;
        } else if (pinned === "c") {
          curIter = 1;
          curHalf = 0.56;
        } else if (pinned === "d") {
          curIter = 1;
          curHalf = 0.88;
        }
        ensureLoop();
      });
    });
    if (playBtn) {
      if (!playing) playBtn.classList.add("is-paused");
      playBtn.addEventListener("click", () => {
        playing = !playing;
        manualIterHold = false;
        if (pinned && playing) {
          pinned = null;
          delete stage.dataset.pin;
          stage.querySelectorAll("[data-rsi-pin]").forEach((b) => b.setAttribute("aria-pressed", "false"));
        }
        playBtn.classList.toggle("is-paused", !playing);
        playBtn.setAttribute("aria-pressed", String(playing));
        playBtn.setAttribute("aria-label", playing ? "Pause closed-loop animation" : "Resume closed-loop animation");
        if (!playing && execVid) execVid.pause();
        ensureLoop();
      });
    }
    new ResizeObserver(() => {
      measurePorts();
      drawRails(curIter, curHalf);
    }).observe(stage);
    new IntersectionObserver((entries) => {
      inView = entries.some((e) => e.isIntersecting);
      if (inView) {
        measurePorts();
        ensureLoop();
      } else if (execVid) {
        execVid.pause();
      }
    }, { threshold: 0.08 }).observe(stage);
    measurePorts();
    applySemanticState(curIter, curHalf);
    drawRails(curIter, curHalf);
  })();
  (() => {
    const kpiBand = $("kpiBand");
    const kpiDots = $("kpiDots") ? [...$("kpiDots").children] : [];
    const kpiNums = kpiBand ? [...kpiBand.querySelectorAll("[data-kpi-num]")] : [];
    let kpiRaf = 0, dotTimers = [];
    function resetKpis() {
      if (!kpiBand) return;
      cancelAnimationFrame(kpiRaf);
      dotTimers.forEach(clearTimeout);
      dotTimers = [];
      kpiBand.classList.remove("is-live");
      kpiNums.forEach((n) => {
        const from = Number(n.dataset.kpiFrom || 0), dec = Number(n.dataset.dec || 0);
        n.textContent = from.toFixed(dec);
      });
      kpiDots.forEach((d) => d.classList.remove("lit", "miss"));
    }
    function playKpis() {
      if (!kpiBand) return;
      if (REDUCED) {
        kpiBand.classList.add("is-live");
        kpiNums.forEach((n) => {
          n.textContent = Number(n.dataset.kpiNum).toFixed(Number(n.dataset.dec || 0));
        });
        kpiDots.forEach((d, i) => d.classList.add(i < 9 ? "lit" : "miss"));
        return;
      }
      resetKpis();
      requestAnimationFrame(() => {
        kpiBand.classList.add("is-live");
        const t0 = performance.now(), dur = 1550;
        const step = (now) => {
          const p = clamp((now - t0) / dur, 0, 1);
          const e = 1 - Math.pow(1 - p, 3);
          kpiNums.forEach((n) => {
            const from = Number(n.dataset.kpiFrom || 0), to = Number(n.dataset.kpiNum), dec = Number(n.dataset.dec || 0);
            n.textContent = (from + (to - from) * e).toFixed(dec);
          });
          if (p < 1) kpiRaf = requestAnimationFrame(step);
        };
        kpiRaf = requestAnimationFrame(step);
        kpiDots.forEach((d, i) => {
          dotTimers.push(setTimeout(() => d.classList.add(i < 9 ? "lit" : "miss"), 110 + i * 135));
        });
      });
    }
    if (kpiBand && "IntersectionObserver" in window) {
      let kpiVis = false;
      new IntersectionObserver((es) => {
        const vis = es.some((e) => e.isIntersecting);
        if (vis && !kpiVis) {
          kpiVis = true;
          playKpis();
        } else if (!vis && kpiVis && es.every((e) => e.intersectionRatio === 0)) {
          kpiVis = false;
          resetKpis();
        }
      }, { threshold: [0, 0.35] }).observe(kpiBand);
    } else {
      playKpis();
    }
    const cv = $("curveCanvas"), wrap = $("curveWrap"), stageEl = $("curveStage");
    if (!cv || !wrap) return;
    const ctx = cv.getContext("2d");
    const bigVal = $("curveBigVal"), titleEl = $("curveTitle"), subEl = $("curveSub"), keysEl = $("curveKeys");
    const gainPill = $("curveGainPill"), autoBtn = $("curveAutoBtn");
    const ORDER = ["synth", "transfer", "real"];
    const VIEWS = { synth: { title: "Online Self-Improving Synthesis · 1,856 Tasks", xMax: 4, yMax: 100, cmpIdx: 2, xUnit: "h", yUnit: "%", xTicks: [[0, "0 h"], [1, "1 h"], [2, "2 h"], [3, "3 h"], [4, "4 h"]], yTicks: [0, 25, 50, 75, 100], fmtBig: (y) => `${y.toFixed(1)}%`, fmtSub: (x, y) => `${x.toFixed(2)} h / 4.0 h · ${Math.round(1856 * y / 100).toLocaleString()} of 1,856 tasks solved · 0 weight updates`, fmtGain: (d) => `${d >= 0 ? "+" : ""}${d.toFixed(1)}% vs. no-memory`, fmtDeltaTag: (d) => `+${d.toFixed(1)} pts memory gain`, band: [[0, 0, 0], [0.25, 2.5, 15.7], [0.5, 20.2, 36], [0.75, 42.4, 59.4], [1, 51.9, 71.8], [1.25, 65.8, 84.7], [1.5, 73.1, 89.2], [2, 83.1, 91.8], [2.5, 87.3, 97.1], [3, 90.5, 99.9], [3.5, 96.2, 99.9], [4, 96.6, 99.9]], milestones: [{ x: 0.55, label: "Skills distilled" }, { x: 1.35, label: "SOCP & gap_warp2 authored" }, { x: 2.6, label: "94.4% solved" }], series: [{ name: "SIMON (1.0× tok)", hero: true, col: "#86dfe9", pts: [[0, 0], [0.15, 0.7], [0.25, 10.4], [0.35, 19.6], [0.5, 27.4], [0.65, 39.1], [0.75, 50.8], [0.9, 59.6], [1.1, 71.1], [1.3, 78.5], [1.5, 82], [1.85, 87.3], [2.1, 91.1], [2.5, 93.5], [2.9, 95.7], [3.25, 97.4], [3.6, 98.3], [4, 98.4]] }, { name: "ASPIRE + AGILE (1.8×)", col: "#2997ff", pts: [[0, 0], [0.25, 0.8], [0.5, 6.2], [0.75, 11.4], [1, 16.7], [1.3, 24], [1.6, 36.6], [2, 46.9], [2.5, 58.8], [3, 69.4], [3.5, 73.6], [4, 76.5]] }, { name: "w/o Shared Context (22×)", col: "#ffb340", dash: [5, 4], pts: [[0, 0], [0.25, 4.3], [0.5, 10], [0.75, 16.5], [1, 21.8], [1.5, 32.2], [2, 42.3], [2.5, 50.7], [3, 57.6], [3.5, 62.6], [4, 67.2]] }, { name: "SIMON w/ SONIC", col: "#bf5af2", pts: [[0, 0], [0.25, 2.5], [0.5, 8.3], [0.75, 15.8], [1, 21.8], [1.5, 27], [2, 36.9], [2.5, 42.3], [3, 47.4], [3.5, 53.4], [4, 56.6]] }, { name: "CapAgent0 + WB", col: "#ff6961", dash: [3, 4], pts: [[0, 0], [0.5, 3.4], [1, 7.1], [1.5, 10.1], [2, 13.4], [2.5, 16.4], [3, 18.9], [3.5, 21.6], [4, 24.2]] }] }, transfer: { title: "Transferable Context · 64 Unseen Objects (2,560 Tasks)", xMax: 704, yMax: 100, cmpIdx: 1, xUnit: " iter", yUnit: "%", xTicks: [[0, "Iter 0"], [176, "176"], [352, "352"], [528, "528"], [704, "Iter 704"]], yTicks: [0, 25, 50, 75, 100], fmtBig: (y) => `${y.toFixed(1)}%`, fmtSub: (x, y) => `Iteration ${Math.round(x)} / 704 · ${Math.round(2560 * y / 100).toLocaleString()} of 2,560 unseen-object tasks`, fmtGain: (d, x) => x > 620 ? `+${d.toFixed(1)}% · 8× faster to 60%` : `${d >= 0 ? "+" : ""}${d.toFixed(1)}% vs. scratch`, fmtDeltaTag: (d) => `+${d.toFixed(1)}% transfer lead`, milestones: [{ x: 12, label: "Iter 12 · 48.8% rapid jump" }, { x: 228, label: "Iter 228 · 71.6%" }], series: [{ name: "64 Novel Objects (w/ Shared Context)", hero: true, col: "#86dfe9", pts: [[0, 0], [1, 11.7], [2, 24.5], [3, 29.4], [5, 31.9], [8, 41.4], [12, 48.8], [17, 53], [26, 56.6], [49, 60], [71, 61.8], [157, 62.5], [194, 65.4], [218, 69.7], [239, 73], [276, 75.3], [342, 77.5], [422, 79.8], [459, 81.2], [568, 82.3], [624, 84], [704, 84.9]] }, { name: "16 Initial Objects (Discovery from Scratch)", col: "#2997ff", dash: [5, 4], pts: [[0, 0], [4, 4.1], [12, 6.6], [17, 14.7], [28, 18.4], [59, 23.9], [100, 30.3], [182, 34.2], [231, 39.1], [267, 45.3], [343, 50.9], [389, 61.1], [448, 67], [586, 68.4], [643, 72.7], [666, 80.9], [704, 83.1]] }] }, real: { title: "Real-Robot Online Learning · Red Tea Can on Unitree G1", xMax: 30, yMax: 10, cmpIdx: 1, xUnit: " min", yUnit: "/10", xTicks: [[0, "0 min"], [10, "10 min"], [20, "20 min"], [30, "30 min"]], yTicks: [0, 2, 4, 6, 8, 10], fmtBig: (y) => `${Math.round(y)}/10`, fmtSub: (x, y) => `${x.toFixed(1)} min · ${Math.round(y)} of 10 layouts solved (0.57M vs. 1.04M tok/solved)`, fmtGain: (d) => `+${Math.max(0, Math.round(d))} layouts vs. scratch`, fmtDeltaTag: (d) => `+${Math.round(d)} real layouts`, milestones: [{ x: 5.89, label: "3/3 layouts in 5.9m" }, { x: 17.47, label: "7/7 streak" }], series: [{ name: "SIMON w/ Sim Context (0.57M tok/solved)", hero: true, step: true, col: "#86dfe9", pts: [[0, 0], [1.22, 1], [3.2, 2], [5.89, 3], [8.36, 4], [10.89, 5], [14.45, 6], [17.47, 7], [20.9, 8], [23.76, 8], [28.15, 9], [30, 9]] }, { name: "From Scratch w/o Prior (1.04M tok/solved)", step: true, col: "#ff6961", dash: [5, 4], pts: [[0, 0], [2.45, 0], [4.19, 0], [6.08, 0], [7.94, 1], [10.72, 2], [14.18, 3], [16.85, 4], [19.53, 5], [22.64, 5], [25.38, 5], [30, 5]] }] } };
    let curKey = "synth", dpr = 1, W = 0, H = 0;
    let animStart = 0, animDur = 3400, prog = REDUCED ? 1 : 0, playingAnim = false;
    let autoCycle = !REDUCED, stageHovered = false, holdElapsed = 0, holdDur = 3300, lastTick = 0;
    let hoverU = null, pulseRaf = 0, inView = false;
    const evalSeries = (s, x) => {
      const pts = s.pts;
      if (x <= pts[0][0]) return pts[0][1];
      if (x >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
      let i = 0;
      while (i + 1 < pts.length && pts[i + 1][0] <= x) i++;
      if (s.step) return pts[i][1];
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
      return y0 + (y1 - y0) * ((x - x0) / (x1 - x0 || 1));
    };
    const tabBtns = [...document.querySelectorAll("#curveTabs [data-curve]")];
    const kpiCurveCards = [...document.querySelectorAll("[data-kpi-curve]")];
    function syncActiveHighlights() {
      tabBtns.forEach((b) => {
        const sel = b.dataset.curve === curKey;
        b.setAttribute("aria-selected", String(sel));
        if (!sel) b.style.setProperty("--tab-prog", "0");
      });
      kpiCurveCards.forEach((c) => c.classList.toggle("is-active", c.dataset.kpiCurve === curKey));
    }
    function renderLegend() {
      const V = VIEWS[curKey];
      keysEl.textContent = "";
      V.series.forEach((s) => {
        const sp = el("span");
        const sw = el("i");
        sw.style.background = s.dash ? `repeating-linear-gradient(90deg,${s.col} 0 5px,transparent 5px 8px)` : s.col;
        const label = el(s.hero ? "b" : "span", null, s.name);
        if (s.hero) label.style.color = "#fff";
        sp.append(sw, label);
        keysEl.appendChild(sp);
      });
    }
    function resize() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = wrap.clientWidth;
      H = wrap.clientHeight;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      draw(performance.now());
    }
    function tracePartial(pts, xLim, isStep, xPx, yPx) {
      ctx.beginPath();
      ctx.moveTo(xPx(pts[0][0]), yPx(pts[0][1]));
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
        if (x1 <= xLim) {
          if (isStep) ctx.lineTo(xPx(x1), yPx(y0));
          ctx.lineTo(xPx(x1), yPx(y1));
        } else {
          if (xLim > x0) {
            if (isStep) {
              ctx.lineTo(xPx(xLim), yPx(y0));
            } else {
              const f = (xLim - x0) / (x1 - x0 || 1);
              ctx.lineTo(xPx(xLim), yPx(y0 + (y1 - y0) * f));
            }
          }
          break;
        }
      }
    }
    function roundRect(x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
    function draw(now) {
      if (!W || !H) return;
      const V = VIEWS[curKey];
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const padL = W < 520 ? 38 : 48, padR = W < 520 ? 18 : 28, padT = 24, padB = 34;
      const pW = W - padL - padR, pH = H - padT - padB;
      const xPx = (x) => padL + x / V.xMax * pW;
      const yPx = (y) => padT + pH - y / V.yMax * pH;
      ctx.font = '500 11px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
      ctx.textBaseline = "middle";
      for (const yt of V.yTicks) {
        const py = yPx(yt);
        ctx.beginPath();
        ctx.moveTo(padL, py);
        ctx.lineTo(padL + pW, py);
        ctx.strokeStyle = yt === 0 ? "rgba(255,255,255,0.18)" : "rgba(255,255,255,0.06)";
        ctx.lineWidth = 1;
        ctx.setLineDash(yt === 0 ? [] : [3, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "rgba(245,245,247,0.44)";
        ctx.textAlign = "right";
        ctx.fillText(V.yUnit === "%" ? `${yt}%` : `${yt}`, padL - 9, py);
      }
      ctx.textBaseline = "top";
      for (const [xt, xlab] of V.xTicks) {
        const px = xPx(xt);
        ctx.fillStyle = "rgba(245,245,247,0.46)";
        ctx.textAlign = xt === 0 ? "left" : xt === V.xMax ? "right" : "center";
        ctx.fillText(xlab, px, padT + pH + 10);
      }
      const xLim = V.xMax * prog;
      const heroS = V.series[0];
      const cmpS = V.series[V.cmpIdx || 1];
      const activeX = hoverU !== null ? hoverU * V.xMax : xLim;
      const heroY = evalSeries(heroS, activeX);
      const cmpY = cmpS ? evalSeries(cmpS, activeX) : 0;
      const deltaY = heroY - cmpY;
      titleEl.textContent = V.title;
      bigVal.textContent = V.fmtBig(heroY);
      subEl.textContent = V.fmtSub(activeX, heroY);
      if (gainPill && V.fmtGain) gainPill.textContent = V.fmtGain(deltaY, activeX);
      if (V.band && xLim > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(padL, padT - 10, xLim / V.xMax * pW, pH + 20);
        ctx.clip();
        ctx.beginPath();
        V.band.forEach(([bx, lo], i) => {
          const px = xPx(bx), py = yPx(lo);
          i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        });
        for (let i = V.band.length - 1; i >= 0; i--) ctx.lineTo(xPx(V.band[i][0]), yPx(V.band[i][2]));
        ctx.closePath();
        ctx.fillStyle = "rgba(134, 223, 233, 0.09)";
        ctx.fill();
        ctx.restore();
      }
      if (cmpS && xLim > 0) {
        const N = 48;
        ctx.save();
        ctx.beginPath();
        for (let k = 0; k <= N; k++) {
          const xk = xLim * k / N;
          const px = xPx(xk), py = yPx(evalSeries(heroS, xk));
          k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
        }
        for (let k = N; k >= 0; k--) {
          const xk = xLim * k / N;
          ctx.lineTo(xPx(xk), yPx(evalSeries(cmpS, xk)));
        }
        ctx.closePath();
        const gapGrad = ctx.createLinearGradient(0, padT, 0, padT + pH);
        gapGrad.addColorStop(0, "rgba(134, 223, 233, 0.18)");
        gapGrad.addColorStop(1, "rgba(106, 174, 255, 0.03)");
        ctx.fillStyle = gapGrad;
        ctx.fill();
        ctx.restore();
      }
      if (xLim > 0) {
        ctx.save();
        tracePartial(heroS.pts, xLim, heroS.step, xPx, yPx);
        ctx.lineTo(xPx(xLim), yPx(0));
        ctx.lineTo(xPx(0), yPx(0));
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, padT, 0, padT + pH);
        grad.addColorStop(0, "rgba(134, 223, 233, 0.15)");
        grad.addColorStop(0.65, "rgba(106, 174, 255, 0.04)");
        grad.addColorStop(1, "rgba(134, 223, 233, 0.0)");
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.restore();
      }
      for (let i = V.series.length - 1; i >= 1; i--) {
        const s = V.series[i];
        if (xLim <= 0) continue;
        ctx.save();
        if (s.dash) ctx.setLineDash(s.dash);
        tracePartial(s.pts, xLim, s.step, xPx, yPx);
        ctx.strokeStyle = s.col;
        ctx.globalAlpha = 0.84;
        ctx.lineWidth = 2;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.stroke();
        ctx.setLineDash([]);
        const tipY = evalSeries(s, xLim);
        ctx.beginPath();
        ctx.arc(xPx(xLim), yPx(tipY), 3.4, 0, Math.PI * 2);
        ctx.fillStyle = s.col;
        ctx.fill();
        ctx.restore();
      }
      if (xLim > 0) {
        ctx.save();
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        tracePartial(heroS.pts, xLim, heroS.step, xPx, yPx);
        ctx.strokeStyle = "rgba(134, 223, 233, 0.24)";
        ctx.lineWidth = 9;
        ctx.stroke();
        const lineGrad = ctx.createLinearGradient(padL, 0, padL + pW, 0);
        lineGrad.addColorStop(0, "#6aaeff");
        lineGrad.addColorStop(0.42, "#86dfe9");
        lineGrad.addColorStop(1, "#e8fbfe");
        tracePartial(heroS.pts, xLim, heroS.step, xPx, yPx);
        ctx.strokeStyle = lineGrad;
        ctx.lineWidth = 3;
        ctx.stroke();
        if (!REDUCED && prog > 0.18) {
          const phU = now / 1900 % 1;
          const phX = xLim * phU;
          const px = xPx(phX), py = yPx(evalSeries(heroS, phX));
          const phG = ctx.createRadialGradient(px, py, 0.5, px, py, 13);
          phG.addColorStop(0, "rgba(255, 255, 255, 0.96)");
          phG.addColorStop(0.35, "rgba(182, 241, 248, 0.52)");
          phG.addColorStop(1, "rgba(134, 223, 233, 0)");
          ctx.beginPath();
          ctx.arc(px, py, 13, 0, Math.PI * 2);
          ctx.fillStyle = phG;
          ctx.fill();
        }
        const heroTipY = evalSeries(heroS, xLim);
        const cmpTipY = cmpS ? evalSeries(cmpS, xLim) : 0;
        const tipDelta = heroTipY - cmpTipY;
        const tx = xPx(xLim), ty = yPx(heroTipY), cy = yPx(cmpTipY);
        if (hoverU === null && cmpS && prog > 0.22 && cy - ty > 28 && W >= 560) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(tx, ty + 7);
          ctx.lineTo(tx, cy - 5);
          ctx.strokeStyle = "rgba(196, 244, 249, 0.52)";
          ctx.setLineDash([3, 3]);
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.setLineDash([]);
          if (V.fmtDeltaTag && tipDelta > (V.yUnit === "%" ? 5 : 1)) {
            const dtxt = V.fmtDeltaTag(tipDelta);
            ctx.font = "600 10.5px -apple-system, BlinkMacSystemFont, sans-serif";
            const dw = ctx.measureText(dtxt).width + 14;
            const midY = (ty + cy) / 2;
            const dx = tx - dw - 10 > padL + 8 ? tx - dw - 10 : tx + 10;
            roundRect(dx, midY - 10.5, dw, 21, 10.5);
            ctx.fillStyle = "rgba(9, 14, 20, 0.92)";
            ctx.fill();
            ctx.lineWidth = 1;
            ctx.strokeStyle = "rgba(134, 223, 233, 0.45)";
            ctx.stroke();
            ctx.fillStyle = "#d4f6fa";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(dtxt, dx + dw / 2, midY);
          }
          ctx.restore();
        }
        const pulse = 0.5 + 0.5 * Math.sin(now / 220);
        const haloR = 12 + pulse * 6.5;
        const radG = ctx.createRadialGradient(tx, ty, 1, tx, ty, haloR);
        radG.addColorStop(0, "rgba(218, 251, 254, 0.92)");
        radG.addColorStop(0.45, "rgba(134, 223, 233, 0.36)");
        radG.addColorStop(1, "rgba(134, 223, 233, 0)");
        ctx.beginPath();
        ctx.arc(tx, ty, haloR, 0, Math.PI * 2);
        ctx.fillStyle = radG;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(tx, ty, 4.6, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#86dfe9";
        ctx.stroke();
        ctx.restore();
      }
      if (hoverU === null && V.milestones && W >= 560) {
        V.milestones.forEach((m) => {
          if (xLim < m.x) return;
          const age = clamp((xLim - m.x) / (V.xMax * 0.08), 0, 1);
          const mx = xPx(m.x), my = yPx(evalSeries(heroS, m.x));
          ctx.save();
          ctx.globalAlpha = age;
          ctx.beginPath();
          ctx.arc(mx, my, 3.5, 0, Math.PI * 2);
          ctx.fillStyle = "#07090d";
          ctx.fill();
          ctx.lineWidth = 1.8;
          ctx.strokeStyle = "#d4f6fa";
          ctx.stroke();
          ctx.font = "550 11px -apple-system, BlinkMacSystemFont, sans-serif";
          const tw = ctx.measureText(m.label).width + 18;
          const bx = clamp(mx - tw / 2, padL + 4, padL + pW - tw - 4);
          const by = my > padT + 48 ? my - 34 - (1 - age) * 6 : my + 12 + (1 - age) * 6;
          roundRect(bx, by, tw, 23, 11.5);
          ctx.fillStyle = "rgba(11, 14, 20, 0.90)";
          ctx.fill();
          ctx.lineWidth = 1;
          ctx.strokeStyle = "rgba(134, 223, 233, 0.32)";
          ctx.stroke();
          ctx.fillStyle = "#dffcf8";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(m.label, bx + tw / 2, by + 11.5);
          ctx.restore();
        });
      }
      if (hoverU !== null) {
        const sx = padL + hoverU * pW;
        const xv = hoverU * V.xMax;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(sx, padT);
        ctx.lineTo(sx, padT + pH);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.34)";
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.setLineDash([]);
        V.series.forEach((s) => {
          const sy = yPx(evalSeries(s, xv));
          ctx.beginPath();
          ctx.arc(sx, sy, s.hero ? 5 : 3.8, 0, Math.PI * 2);
          ctx.fillStyle = s.hero ? "#fff" : s.col;
          ctx.fill();
          if (s.hero) {
            ctx.lineWidth = 2;
            ctx.strokeStyle = s.col;
            ctx.stroke();
          }
        });
        const rows = V.series.map((s) => [s.col, s.name.split(" (")[0], V.yUnit === "%" ? `${evalSeries(s, xv).toFixed(1)}%` : `${Math.round(evalSeries(s, xv))}/10`]);
        const cardW = 198, cardH = 30 + rows.length * 19;
        const cardX = sx + 14 + cardW > padL + pW ? sx - cardW - 14 : sx + 14;
        const cardY = padT + 8;
        roundRect(cardX, cardY, cardW, cardH, 12);
        ctx.fillStyle = "rgba(14, 17, 24, 0.93)";
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
        ctx.stroke();
        ctx.font = "700 11px -apple-system, BlinkMacSystemFont, sans-serif";
        ctx.fillStyle = "rgba(245,245,247,0.6)";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(V.xUnit === " iter" ? `Iteration ${Math.round(xv)}` : `${xv.toFixed(1)}${V.xUnit}`, cardX + 12, cardY + 16);
        rows.forEach(([col, nm, val], idx) => {
          const ry = cardY + 35 + idx * 19;
          ctx.beginPath();
          ctx.arc(cardX + 15, ry, 3.5, 0, Math.PI * 2);
          ctx.fillStyle = col;
          ctx.fill();
          ctx.font = idx === 0 ? "600 11.5px -apple-system, sans-serif" : "450 11px -apple-system, sans-serif";
          ctx.fillStyle = idx === 0 ? "#fff" : "rgba(245,245,247,0.78)";
          ctx.textAlign = "left";
          ctx.fillText(nm, cardX + 24, ry);
          ctx.font = "650 11.5px -apple-system, sans-serif";
          ctx.fillStyle = idx === 0 ? "#38d6c8" : "#fff";
          ctx.textAlign = "right";
          ctx.fillText(val, cardX + cardW - 12, ry);
        });
        ctx.restore();
      }
    }
    function setTabProgress(val) {
      const activeBtn = tabBtns.find((b) => b.dataset.curve === curKey);
      if (activeBtn) activeBtn.style.setProperty("--tab-prog", val.toFixed(3));
    }
    function switchCurve(nextKey) {
      curKey = nextKey;
      hoverU = null;
      syncActiveHighlights();
      renderLegend();
      triggerGrow();
    }
    function loopAnim(now) {
      pulseRaf = 0;
      const dt = lastTick ? Math.min(80, now - lastTick) : 16;
      lastTick = now;
      if (playingAnim) {
        const raw = clamp((now - animStart) / animDur, 0, 1);
        const s = raw < 0.5 ? 2 * raw * raw : 1 - Math.pow(-2 * raw + 2, 2) / 2;
        prog = 0.35 * raw + 0.65 * s;
        setTabProgress(autoCycle ? prog * 0.55 : 0);
        if (raw >= 1) {
          prog = 1;
          playingAnim = false;
          holdElapsed = 0;
        }
      } else if (autoCycle && inView && !stageHovered && hoverU === null && !REDUCED) {
        holdElapsed += dt;
        setTabProgress(0.55 + 0.45 * clamp(holdElapsed / holdDur, 0, 1));
        if (holdElapsed >= holdDur) {
          const nextIdx = (ORDER.indexOf(curKey) + 1) % ORDER.length;
          switchCurve(ORDER[nextIdx]);
          return;
        }
      } else if (!autoCycle) {
        setTabProgress(0);
      }
      draw(now);
      if ((playingAnim || inView && !REDUCED) && !document.hidden) {
        pulseRaf = requestAnimationFrame(loopAnim);
      }
    }
    function triggerGrow() {
      holdElapsed = 0;
      lastTick = performance.now();
      if (REDUCED) {
        prog = 1;
        playingAnim = false;
        draw(performance.now());
        return;
      }
      prog = 0;
      animStart = performance.now();
      playingAnim = true;
      if (!pulseRaf) pulseRaf = requestAnimationFrame(loopAnim);
    }
    tabBtns.forEach((btn) => {
      btn.addEventListener("click", () => switchCurve(btn.dataset.curve));
    });
    kpiCurveCards.forEach((card) => {
      card.addEventListener("click", () => switchCurve(card.dataset.kpiCurve));
    });
    if (autoBtn) {
      autoBtn.addEventListener("click", () => {
        autoCycle = !autoCycle;
        autoBtn.setAttribute("aria-pressed", String(autoCycle));
        autoBtn.textContent = autoCycle ? "⏸ Auto" : "▶ Auto";
        holdElapsed = 0;
        if (autoCycle && !playingAnim && prog >= 1) triggerGrow();
        else if (!pulseRaf && inView) pulseRaf = requestAnimationFrame(loopAnim);
      });
    }
    if ($("curveReplay")) $("curveReplay").addEventListener("click", () => {
      hoverU = null;
      triggerGrow();
    });
    if (stageEl) {
      stageEl.addEventListener("pointerenter", () => {
        stageHovered = true;
      });
      stageEl.addEventListener("pointerleave", () => {
        stageHovered = false;
        lastTick = performance.now();
      });
    }
    const updateHover = (e) => {
      if (playingAnim && prog < 0.85) return;
      const r = wrap.getBoundingClientRect();
      const padL = W < 520 ? 38 : 48, padR = W < 520 ? 18 : 28;
      const x = e.clientX - r.left;
      hoverU = clamp((x - padL) / Math.max(1, W - padL - padR), 0, 1);
      if (!playingAnim) prog = 1;
      draw(performance.now());
    };
    wrap.addEventListener("pointermove", updateHover);
    wrap.addEventListener("pointerleave", () => {
      hoverU = null;
      draw(performance.now());
    });
    new ResizeObserver(resize).observe(wrap);
    syncActiveHighlights();
    renderLegend();
    resize();
    new IntersectionObserver((es) => {
      const vis = es.some((e) => e.isIntersecting);
      if (vis && !inView) {
        inView = true;
        triggerGrow();
      } else if (!vis && inView && es.every((e) => e.intersectionRatio === 0)) {
        inView = false;
        playingAnim = false;
        prog = 0;
      }
    }, { threshold: [0, 0.42] }).observe(stageEl || wrap);
  })();
  (() => {
    const retTabs = $("retTabs");
    if (retTabs) {
      const STAGES = [{ pose: "img/retarget034_initial.png", foot: "img/paper/retarget_foot/r0.jpg", box: "img/paper/retarget_box_offset/r0.jpg", succ: "75.0%", slide: "26.1 cm", dist: "54.3 cm" }, { pose: "img/retarget034_iter1.png", foot: "img/paper/retarget_foot/r1.jpg", box: "img/paper/retarget_box_offset/r1.jpg", succ: "86.7%", slide: "3.9 cm", dist: "45.2 cm" }, { pose: "img/retarget034_iter2.png", foot: "img/paper/retarget_foot/r2.jpg", box: "img/paper/retarget_box_offset/r2.jpg", succ: "90.8%", slide: "1.1 cm", dist: "39.1 cm" }];
      const btns = [...retTabs.querySelectorAll("[data-ret]")];
      btns.forEach((btn) => {
        btn.addEventListener("click", () => {
          const st = STAGES[Number(btn.dataset.ret)];
          if (!st) return;
          btns.forEach((b) => b.setAttribute("aria-selected", String(b === btn)));
          $("retImgPose").src = st.pose;
          $("retImgFoot").src = st.foot;
          $("retImgBox").src = st.box;
          $("retValSucc").textContent = st.succ;
          $("retValFoot").textContent = st.slide;
          $("retValBox").textContent = st.dist;
        });
      });
    }
    if ($("copyBib")) {
      $("copyBib").onclick = async () => {
        const text = $("bib").textContent;
        try {
          if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
          await navigator.clipboard.writeText(text);
          $("copyBib").textContent = "Copied ✓";
        } catch {
          const area = el("textarea");
          area.value = text;
          area.style.cssText = "position:fixed;left:-9999px";
          document.body.append(area);
          area.select();
          document.execCommand("copy");
          area.remove();
          $("copyBib").textContent = "Copied ✓";
        }
        setTimeout(() => {
          $("copyBib").textContent = "Copy";
        }, 1800);
      };
    }
  })();
})();
(() => {
  const PHONE = matchMedia("(max-width: 860px)");
  const deskOf = (isl) => isl.desk || 1280, deskH = (w) => Math.round(w * 0.625);
  const ISLANDS = [{ sel: "#system .mod-tiles", w: 760 }, { sel: "#rsiStage", w: 1240 }, { sel: "#runSwitcher", w: 880 }, { sel: "#shot .views", w: 1120 }, { sel: "#results2a", w: 1280 }, { sel: "#results .pb-grid", w: 1240 }, { sel: "#heros .hs2-what", w: 960 }, { sel: "#heros .hs2-trk-legend", w: 1320, desk: 1440 }, { sel: "#heros .hs2-trk-pair", w: 1320, desk: 1440 }, { sel: "#herosFilms .hs2-row", w: 1100 }, { sel: "#learning .session-cards", w: 1e3 }, { sel: "#learningLessons", w: 1200 }, { sel: "#learning-panel", w: 1280 }, { sel: "#hlRows .hl-slider", w: 900 }, { sel: "#plannerFig .pv2a-body", w: 1240, adopt: "pv2a" }, { sel: "#galleryGrid", w: 1100 }];
  const WIDTHS = [...new Set(ISLANDS.map(deskOf))];
  const ADOPT = ISLANDS.filter((i) => i.adopt).map((i, k) => Object.assign(i, { k }));
  const scope = (ws) => ws.map((w) => ".dk-d" + w + ", .dk-d" + w + " *").join(", ");
  const px = (v) => {
    const m = /^(-?\d*\.?\d+)(px|em|rem)?$/.exec(String(v).trim());
    return m ? parseFloat(m[1]) * (m[2] === "em" || m[2] === "rem" ? 16 : 1) : NaN;
  };
  let SIZE = null;
  const cmp = (a, op, b) => op === "<" ? a < b : op === "<=" ? a <= b : op === ">" ? a > b : op === ">=" ? a >= b : a === b;
  const ratio = (v) => {
    const m = /^(\d*\.?\d+)\s*\/\s*(\d*\.?\d+)$/.exec(v.trim());
    return m ? m[1] / m[2] : parseFloat(v);
  };
  const sized = /\b(width|height|inline-size|block-size|orientation|aspect-ratio)\b/;
  function feature(f) {
    let m = /^\s*(min-|max-)?(width|inline-size|height|block-size|aspect-ratio)\s*:\s*(.+?)\s*$/.exec(f);
    if (m) {
      if (m[2] === "inline-size") m[2] = "width";
      else if (m[2] === "block-size") m[2] = "height";
      const val = m[2] === "aspect-ratio" ? ratio(m[3]) : px(m[3]);
      if (isNaN(val)) return null;
      const have = SIZE[m[2]];
      return m[1] === "min-" ? have >= val : m[1] === "max-" ? have <= val : have === val;
    }
    m = /^\s*orientation\s*:\s*(\w+)\s*$/.exec(f);
    if (m) return m[1] === "landscape";
    m = /^\s*(?:([\d.]+\w*)\s*(<=|<|>=|>|=)\s*)?(width|height)\s*(?:(<=|<|>=|>|=)\s*([\d.]+\w*))?\s*$/.exec(f);
    if (m && (m[1] || m[5])) {
      const have = SIZE[m[3]];
      if (m[1] && !cmp(px(m[1]), m[2], have)) return false;
      if (m[5] && !cmp(have, m[4], px(m[5]))) return false;
      return true;
    }
    if (sized.test(f)) return null;
    try {
      return matchMedia("(" + f + ")").matches;
    } catch (_) {
      return null;
    }
  }
  function splitTop(s, sepRe) {
    const out = [];
    let depth = 0, cur = "";
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === "(") depth++;
      else if (c === ")") depth--;
      if (depth === 0) {
        const m = sepRe.exec(s.slice(i));
        if (m && m.index === 0) {
          out.push(cur);
          cur = "";
          i += m[0].length - 1;
          continue;
        }
      }
      cur += c;
    }
    out.push(cur);
    return out;
  }
  function holdsAt(text, w) {
    SIZE = { width: w, height: deskH(w), "aspect-ratio": w / deskH(w) };
    return holds(text);
  }
  function holds(text) {
    const qs = splitTop(text, /^\s*,\s*|^\s+or\s+/i);
    let any = false;
    for (let q of qs) {
      q = q.trim();
      if (!q) continue;
      let neg = false;
      if (/^not\s+/i.test(q)) {
        neg = true;
        q = q.replace(/^not\s+/i, "");
      }
      q = q.replace(/^only\s+/i, "");
      let ok = true;
      for (let part of splitTop(q, /^\s+and\s+/i)) {
        part = part.trim();
        if (!part) continue;
        if (/^(all|screen)$/i.test(part)) continue;
        if (/^(print|speech)$/i.test(part)) {
          ok = false;
          continue;
        }
        const m = /^\((.*)\)$/.exec(part);
        if (!m) return null;
        const inner = m[1].trim();
        if (/^not\s+\(/i.test(inner) || /\band\b|\bor\b/i.test(inner.replace(/\([^()]*\)/g, ""))) {
          const r2 = holds(inner.replace(/^not\s+/i, ""));
          if (r2 === null) return null;
          if (!(/^not\s+/i.test(inner) ? !r2 : r2)) ok = false;
          continue;
        }
        const r = feature(inner);
        if (r === null) return null;
        if (!r) ok = false;
      }
      if (neg) ok = !ok;
      if (ok) any = true;
    }
    return any;
  }
  function splitList(sel) {
    const out = [];
    let depth = 0, q = "", cur = "";
    for (const c of sel) {
      if (q) {
        if (c === q) q = "";
        cur += c;
        continue;
      }
      if (c === '"' || c === "'") {
        q = c;
        cur += c;
        continue;
      }
      if (c === "(" || c === "[") depth++;
      else if (c === ")" || c === "]") depth--;
      if (c === "," && depth === 0) {
        out.push(cur.trim());
        cur = "";
        continue;
      }
      cur += c;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  function pseudoAt(s) {
    let depth = 0, last = -1;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === "(" || c === "[") depth++;
      else if (c === ")" || c === "]") depth--;
      else if (depth === 0 && c === ":" && s[i + 1] === ":") {
        last = i;
        break;
      }
    }
    if (last >= 0) return last;
    const m = /:(before|after|first-line|first-letter)$/i.exec(s);
    return m ? m.index : s.length;
  }
  const outside = (sel, ws) => splitList(sel).map((p) => {
    const i = pseudoAt(p);
    return p.slice(0, i) + ":not(:where(" + scope(ws) + "))" + p.slice(i);
  }).join(", ");
  const inside = (sel, ws) => splitList(sel).map((p) => {
    const i = pseudoAt(p);
    const b = p.slice(0, i).trim();
    return (b ? ":is(" + b + ")" : "") + ":where(" + scope(ws) + ")" + p.slice(i);
  }).join(", ");
  const VP = /(-?\d*\.?\d+)(vw|vh|svh|lvh|dvh|svw|lvw|dvw|vmin|vmax)\b/g;
  const deskUnits = (t) => t.replace(VP, (m, n, u) => "calc(" + n + " * var(" + (/w$|vmax/.test(u) ? "--dk-vw" : "--dk-vh") + "))");
  let nRules = 0;
  const done = /* @__PURE__ */ new WeakSet();
  function rewrite() {
    const sheets = [...document.styleSheets].filter((sh) => !done.has(sh));
    const walk = (list, owner, chain) => {
      const ins = [];
      for (let i = 0; i < list.length; i++) {
        const r = list[i];
        if (r.type === CSSRule.MEDIA_RULE) {
          const txt = r.media.mediaText;
          if (sized.test(txt)) {
            const at = WIDTHS.map((w) => holdsAt(txt, w));
            if (at.includes(null)) continue;
            const copies = [];
            collect(r.cssRules, at, copies, []);
            if (copies.length) ins.push([i + 1, copies]);
          } else {
            walk(r.cssRules, r, chain);
          }
        } else if (r.type === CSSRule.SUPPORTS_RULE) {
          walk(r.cssRules, r, chain);
        } else if (r.conditionText !== void 0 && /^\s*[a-z_-][\w-]*\s*\(/i.test(r.conditionText) && ADOPT.length && r.cssRules) {
          const m = /^\s*([a-z_-][\w-]*)\s+(.*)$/i.exec(r.conditionText), copies = [];
          for (const isl of ADOPT) {
            if (!m || m[1] !== isl.adopt) continue;
            const at = holdsAt(m[2], isl.w), cls = ".dk-c" + isl.k;
            if (at === null) continue;
            for (let j = 0; j < r.cssRules.length; j++) {
              const sr = r.cssRules[j];
              if (sr.type !== CSSRule.STYLE_RULE) continue;
              if (at) copies.push(splitList(sr.selectorText).map((p) => {
                const q = pseudoAt(p), b = p.slice(0, q).trim();
                return (b ? ":is(" + b + ")" : "") + ":where(" + cls + ")" + p.slice(q);
              }).join(", ") + " { " + deskUnits(sr.style.cssText) + " }");
              else {
                try {
                  sr.selectorText = splitList(sr.selectorText).map((p) => {
                    const q = pseudoAt(p);
                    return p.slice(0, q) + ":not(:where(" + cls + "))" + p.slice(q);
                  }).join(", ");
                } catch (_) {
                }
              }
            }
          }
          if (copies.length) ins.push([i + 1, copies]);
        } else if (r.type === CSSRule.IMPORT_RULE) {
          try {
            if (r.styleSheet) walk(r.styleSheet.cssRules, r.styleSheet, chain);
          } catch (_) {
          }
        } else if (r.type === CSSRule.STYLE_RULE && VP.test(r.style.cssText)) {
          VP.lastIndex = 0;
          ins.push([i + 1, [inside(r.selectorText, WIDTHS) + " { " + deskUnits(r.style.cssText) + " }"]]);
        }
        VP.lastIndex = 0;
      }
      for (let k = ins.length - 1; k >= 0; k--) {
        const [at, texts] = ins[k];
        for (let j = texts.length - 1; j >= 0; j--) {
          try {
            owner.insertRule(texts[j], at);
            nRules++;
          } catch (_) {
          }
        }
      }
    };
    const collect = (list, at, copies, wrap) => {
      const no = WIDTHS.filter((w, k) => !at[k]), yes = WIDTHS.filter((w, k) => at[k]);
      for (let i = 0; i < list.length; i++) {
        const r = list[i];
        if (r.type === CSSRule.STYLE_RULE) {
          const sel = r.selectorText;
          if (yes.length) {
            let t = inside(sel, yes) + " { " + deskUnits(r.style.cssText) + " }";
            for (let k = wrap.length - 1; k >= 0; k--) t = wrap[k] + " { " + t + " }";
            copies.push(t);
          }
          if (no.length) {
            try {
              r.selectorText = outside(sel, no);
            } catch (_) {
            }
          }
        } else if (r.type === CSSRule.MEDIA_RULE) {
          const txt = r.media.mediaText;
          if (sized.test(txt)) {
            const a2 = WIDTHS.map((w) => holdsAt(txt, w));
            collect(r.cssRules, at.map((v, k) => v && a2[k] === true), copies, wrap);
          } else collect(r.cssRules, at, copies, wrap.concat("@media " + txt));
        } else if (r.type === CSSRule.SUPPORTS_RULE) {
          collect(r.cssRules, at, copies, wrap.concat("@supports " + r.conditionText));
        }
      }
    };
    for (const sh of sheets) {
      let list;
      try {
        list = sh.cssRules;
      } catch (_) {
        done.add(sh);
        continue;
      }
      if (!list) continue;
      done.add(sh);
      walk(list, sh, []);
    }
  }
  const saved = /* @__PURE__ */ new Map();
  const PROPS = ["width", "max-width", "min-width", "zoom", "transform", "transform-origin", "margin-left", "margin-right", "margin-bottom", "flex-shrink", "--dk-vw", "--dk-vh", "container-name", "container-type"];
  function off(el) {
    if (!saved.has(el)) return;
    const s = saved.get(el);
    saved.delete(el);
    if (ro) ro.unobserve(el);
    el.classList.remove("dk-on", ...WIDTHS.map((w) => "dk-d" + w), ...ADOPT.map((i) => "dk-c" + i.k));
    for (const p of PROPS) {
      if (s[p]) el.style.setProperty(p, s[p][0], s[p][1]);
      else el.style.removeProperty(p);
    }
  }
  function on(el, w, avail, desk, isl) {
    if (!saved.has(el)) {
      const s = {};
      for (const p of PROPS) {
        const v = el.style.getPropertyValue(p);
        if (v) s[p] = [v, el.style.getPropertyPriority(p)];
      }
      saved.set(el, s);
      el.classList.add("dk-on", "dk-d" + desk);
      el.style.setProperty("--dk-vw", desk / 100 + "px");
      el.style.setProperty("--dk-vh", deskH(desk) / 100 + "px");
      el.style.setProperty("max-width", "none");
      el.style.setProperty("min-width", "0");
      el.style.setProperty("flex-shrink", "0");
      el.style.setProperty("transform-origin", "0 0");
      if (ro) ro.observe(el);
      if (isl && isl.adopt) {
        const cs0 = getComputedStyle(el), names = cs0.containerName === "none" ? [] : cs0.containerName.split(/\s+/);
        if (!names.includes(isl.adopt)) el.style.setProperty("container-name", names.concat(isl.adopt).join(" "));
        if (cs0.containerType === "normal") el.style.setProperty("container-type", "inline-size");
        el.classList.add("dk-c" + isl.k);
      }
    }
    el.style.setProperty("width", w + "px");
    const own = saved.get(el), set = (p, v) => {
      if (el.style.getPropertyValue(p) !== v) el.style.setProperty(p, v);
    };
    for (const p of ["margin-left", "margin-right", "margin-bottom"]) {
      if (own[p]) el.style.setProperty(p, own[p][0], own[p][1]);
      else el.style.removeProperty(p);
    }
    const cs = getComputedStyle(el), n = (v) => parseFloat(v) || 0;
    const box = cs.boxSizing === "border-box" ? w : w + n(cs.paddingLeft) + n(cs.paddingRight) + n(cs.borderLeftWidth) + n(cs.borderRightWidth);
    const ml = Math.max(0, n(cs.marginLeft));
    const z = Math.max(0.05, Math.min(1, (avail - 2 * ml) / box));
    const h = el.offsetHeight, par = el.parentElement, inFlow = !/flex|grid/.test(par ? getComputedStyle(par).display : "block");
    const nx = el.nextElementSibling, mtN = inFlow && nx ? Math.max(0, n(getComputedStyle(nx).marginTop)) : 0, mbR = n(cs.marginBottom);
    const mb = (inFlow ? Math.max(0, mbR - mtN) : mbR) - h * (1 - z);
    set("margin-left", ml + "px");
    set("margin-right", (avail - ml - box).toFixed(2) + "px");
    set("margin-bottom", mb.toFixed(2) + "px");
    set("transform", "scale(" + z.toFixed(4) + ")");
  }
  const contentWidth = (p) => {
    const cs = getComputedStyle(p);
    return p.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
  };
  let raf = 0;
  const ro = "ResizeObserver" in window ? new ResizeObserver(() => queue()) : null, watched = /* @__PURE__ */ new WeakSet();
  function fit() {
    raf = 0;
    const phone = PHONE.matches;
    if (phone) rewrite();
    for (const isl of ISLANDS) {
      for (const el of document.querySelectorAll(isl.sel)) {
        const par = el.parentElement;
        if (ro && par && !watched.has(par)) {
          watched.add(par);
          ro.observe(par);
        }
        const avail = par ? contentWidth(par) : 0;
        if (!phone || avail <= 0) off(el);
        else on(el, Math.max(isl.w, Math.floor(avail)), avail, deskOf(isl), isl);
      }
    }
    document.documentElement.classList.toggle("dk-phone", phone);
  }
  const queue = () => {
    if (!raf) raf = requestAnimationFrame(fit);
  };
  fit();
  addEventListener("resize", queue);
  addEventListener("orientationchange", queue);
  addEventListener("load", queue);
  if (PHONE.addEventListener) PHONE.addEventListener("change", queue);
  if ("MutationObserver" in window) {
    const ALL = ISLANDS.map((i) => i.sel).join(", ");
    new MutationObserver((recs) => {
      for (const r of recs) for (const n of r.addedNodes) if (n.nodeType === 1 && (n.matches(ALL) || n.querySelector(ALL))) {
        queue();
        return;
      }
    }).observe(document.body, { childList: true, subtree: true });
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(queue);
  window.__simonIslands = { fit, count: () => nRules, islands: ISLANDS };
})();
(() => {
  const row = document.querySelector("#method .im-guide");
  if (!row) return;
  const cards = [...row.querySelectorAll(":scope > .im-gcard")];
  if (cards.length < 2) return;
  const dots = document.createElement("div");
  dots.className = "im-guide-dots";
  dots.setAttribute("aria-hidden", "true");
  for (let i = 0; i < cards.length; i++) dots.appendChild(document.createElement("i"));
  row.after(dots);
  let raf = 0;
  const mark = () => {
    raf = 0;
    const x = row.scrollLeft, step = cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : 1;
    const k = row.scrollWidth - row.clientWidth - x < 4 ? cards.length - 1 : Math.max(0, Math.min(cards.length - 1, Math.round(x / (step || 1))));
    [...dots.children].forEach((d, i) => d.classList.toggle("on", i === k));
  };
  row.addEventListener("scroll", () => {
    if (!raf) raf = requestAnimationFrame(mark);
  }, { passive: true });
  addEventListener("resize", () => {
    if (!raf) raf = requestAnimationFrame(mark);
  });
  mark();
})();
