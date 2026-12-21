(() => {
  if (!document.documentElement.classList.contains("ink")) return;
  const defs = `<svg width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false">
  <defs>
    <filter id="imBrush" filterUnits="userSpaceOnUse" x="-200" y="-200" width="2400" height="2400" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.9 0.25" numOctaves="2" seed="4" result="n"/>
      <feDisplacementMap in="SourceGraphic" in2="n" scale="2.4" xChannelSelector="R" yChannelSelector="G" result="d"/>
      <feTurbulence type="fractalNoise" baseFrequency="0.30 1.5" numOctaves="2" seed="9" result="s"/>
      <feColorMatrix in="s" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.3 1.62" result="m"/>
      <feComposite in="d" in2="m" operator="in"/>
    </filter>
  </defs>
</svg>`;
  document.body.insertAdjacentHTML("afterbegin", defs);
  const cv = document.getElementById("rsiCanvas");
  if (cv) {
    const ctx = cv.getContext("2d");
    const P = CanvasRenderingContext2D.prototype;
    const MAP = [[[134, 223, 233], [35, 145, 122], 1.25], [[239, 180, 92], [47, 111, 186], 1.25], [[255, 105, 97], [194, 48, 47], 1.25], [[255, 255, 255], [29, 27, 23], 1]];
    const hex = (s) => {
      const m = /^#([0-9a-f]{6})$/i.exec(s);
      if (!m) return null;
      const n = parseInt(m[1], 16);
      return [n >> 16 & 255, n >> 8 & 255, n & 255, 1];
    };
    const rgba = (s) => {
      const m = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(s);
      return m ? [+m[1], +m[2], +m[3], m[4] === void 0 ? 1 : +m[4]] : null;
    };
    const near = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 24;
    const mapCol = (v) => {
      if (typeof v !== "string") return v;
      const c = hex(v.trim()) || rgba(v.trim());
      if (!c) return v;
      for (const [src, dst, gain] of MAP) {
        if (near(c, src)) return `rgba(${dst[0]}, ${dst[1]}, ${dst[2]}, ${Math.min(1, c[3] * gain).toFixed(3)})`;
      }
      return v;
    };
    for (const prop of ["strokeStyle", "fillStyle"]) {
      const d = Object.getOwnPropertyDescriptor(P, prop);
      Object.defineProperty(ctx, prop, { configurable: true, get() {
        return d.get.call(this);
      }, set(v) {
        d.set.call(this, mapCol(v));
      } });
    }
    ctx.createRadialGradient = function(x0, y0, r0, x1, y1, r1) {
      const rr = r1 >= 12 ? 7.5 : r1;
      const g = P.createRadialGradient.call(this, x0, y0, r0, x1, y1, rr);
      const add = g.addColorStop.bind(g);
      g.addColorStop = (o, c) => {
        const mapped = mapCol(c);
        const parsed = typeof mapped === "string" ? rgba(mapped) : null;
        if (parsed && r1 >= 12) {
          const a = o === 0 ? Math.min(0.45, parsed[3] * 0.45) : Math.min(0.42, parsed[3] * 0.42);
          return add(o, `rgba(${parsed[0]}, ${parsed[1]}, ${parsed[2]}, ${a.toFixed(3)})`);
        }
        return add(o, mapped);
      };
      return g;
    };
    let dotted = false;
    ctx.setLineDash = function(seg) {
      dotted = !!(seg && seg.length);
      if (dotted) {
        P.setLineDash.call(this, [0.1, Math.max(6, (seg[0] || 4) + (seg[1] || 4) + 1)]);
        this.lineWidth = Math.max(this.lineWidth, 2.3);
      } else P.setLineDash.call(this, []);
      this.lineCap = "round";
      this.lineJoin = "round";
    };
    ctx.stroke = function(...a) {
      if (!dotted && this.lineWidth >= 2) {
        this.save();
        this.globalAlpha *= 0.16;
        this.lineWidth *= 3.6;
        this.lineCap = "round";
        P.stroke.apply(this, a);
        this.restore();
      }
      return P.stroke.apply(this, a);
    };
  }
  const fig = document.getElementById("rsiFig");
  if (fig) {
    let host = null;
    const SEL = ".rsi-doc, .rsi-plate, .rsi-cases .chip-btn";
    const set = (el, e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--imx", (e.clientX - r.left).toFixed(1) + "px");
      el.style.setProperty("--imy", (e.clientY - r.top).toFixed(1) + "px");
    };
    fig.addEventListener("pointermove", (e) => {
      const el = e.target.closest(SEL);
      if (el !== host) {
        if (host) host.classList.remove("im-pointer");
        host = el;
        if (host) host.classList.add("im-pointer");
      }
      if (host) set(host, e);
    }, { passive: true });
    fig.addEventListener("pointerleave", () => {
      if (host) host.classList.remove("im-pointer");
      host = null;
    });
  }
  const storyBox = document.getElementById("imStory");
  const storyPhase = document.getElementById("imStoryPhase");
  const storyEnv = document.getElementById("imStoryEnv");
  const storyText = document.getElementById("imStoryText");
  if (fig && storyBox && storyPhase && storyEnv && storyText) {
    const STORIES = { door: { env: "Sim · MuJoCo Verifier", t0: "<b>Why kinematics alone fails:</b> Face&#8209;forward walking in <code>p&#8320;</code> clears the centerline geometrically, but G1&#8217;s <b>0.48&nbsp;m shoulders</b> strike the <b>0.43&nbsp;m</b> half&#8209;open door leaf under HERO&#8209;S (<b>651&nbsp;N</b> impact &#8594; fall at <em>t</em>&#8202;=&#8202;2.1&nbsp;s). <b>Queued hypothesis:</b> rotate pelvis 90&#176; side&#8209;on and author a gap&#8209;centering path warp.", t1: "<b>How code fixes it:</b> SIMON authors <code>gap_warp2</code> (<b>A</b>) to turn 90&#176; side&#8209;on, center the torso across the gap, and add a <b>+1.5&nbsp;cm</b> lead for tracker lag (<b>B</b>). HERO&#8209;S clears the 0.43&nbsp;m doorway with <b>0.0&nbsp;N contact</b> (<b>C</b>), distilling reusable skill <code>S01 sidestep_gap</code> (<b>D</b>)." }, grasp: { env: "Sim · G1 + Dex-3 Verifier", t0: "<b>Why kinematics alone fails:</b> A direct lateral Dex&#8209;3 reach in <code>p&#8320;</code> grazes the narrow <b>4.5&nbsp;cm</b> upright food box before the thumb opposes, tipping it 90&#176; flat onto the table (<b>C</b>). <b>Queued hypothesis:</b> wrap from the far face and offset measured wrist lag.", t1: "<b>How code fixes it:</b> SIMON authors <code>envelope_hook</code> (<b>A</b>) to compensate wrist residual <code>d.ee_err</code>, descend onto the far face, and dwell <b>0.35&nbsp;s</b> during finger closure (<b>B</b>). G1 lifts the thin box cleanly to <b><em>z</em>&#8202;=&#8202;1.08&nbsp;m</b> (<b>C</b>), saving <code>S06 tabletop_grasp</code> (<b>D</b>)." }, socp: { env: "Sim · MuJoCo Verifier", t0: "<b>Why kinematics alone fails:</b> Linear joint&#8209;space IK interpolation in <code>p&#8320;</code> skews the two palms asymmetrically at release, tilting the box <b>49.2&#176;</b> so it topples onto its side (<b>C</b>). <b>Queued hypothesis:</b> enforce palm parallelity via trajectory optimization.", t1: "<b>How code fixes it:</b> Offline without web search, SIMON formulates a <b>14&#8209;DoF sequential SOCP</b> (<code>solve_socp</code> via Clarabel, <b>A</b>) bounding relative wrist error to <b>&#8804;&nbsp;2&nbsp;mm</b> (<b>B</b>), cutting release tilt from <b>49.2&#176; to 0.4&#176;</b> upright (<b>C</b>) and distilling <code>S09 socp_place</code> (<b>D</b>)." }, teacan: { env: "Real Hardware · Unitree G1 RGB-D (No Sim)", t0: "<b>What fails on real G1:</b> Sensing geometry solely from head RGB&#8209;D, fixed&#8209;stance reach in <code>p&#8320;</code> under&#8209;extends by <b>~5&nbsp;cm</b> at table height under hardware HERO&#8209;S tracking, closing Dex&#8209;3 fingers in empty air (<b>C</b>). <b>Queued hypothesis:</b> anchor stance to table edge and add +5.2&nbsp;cm reach offset.", t1: "<b>How code fixes it:</b> SIMON authors <code>fit_station</code> (<b>A</b>) to fit stance distance to the perceived table edge and adds <b>+5.2&nbsp;cm</b> deep&#8209;can compensation with thumb&#8209;first closure (<b>B</b>). On hardware, G1 grasps the tea can and places it upright in the tray (<b>C,&thinsp;D</b>)." }, fridge: { env: "Real Hardware · Unitree G1 RGB-D (No Sim)", t0: "<b>What fails on real G1:</b> Pulling along the RGB&#8209;D hinge arc in <code>p&#8320;</code> opens the mini&#8209;fridge door, but the untucked returning arm sweeps across the leaf and pushes it back ajar (<b>C</b>). <b>Queued hypothesis:</b> exit over the inner door edge with a wrist tuck before squatting.", t1: "<b>How code fixes it:</b> SIMON adds <code>clear_inner</code> to tuck the retreating wrist clear of the open leaf and writes <code>leg_ik_rows</code> for a <b>19&nbsp;cm whole&#8209;body squat</b> (<b>A,&thinsp;B</b>). Real G1 keeps the door <b>95&#176; open</b> and fetches the Coke upright&#8212;cutting deliberation <b>3.5&#215;</b> by Trial&nbsp;10 (<b>C,&thinsp;D</b>)." } };
    let lastKey = "";
    const syncStory = () => {
      const cBtn = fig.querySelector(".rsi-cases .chip-btn.on");
      const iBtn = fig.querySelector(".rsi-iter-btn.is-on");
      const cKey = cBtn && cBtn.dataset.rsiCase || "door";
      const iter = iBtn && iBtn.dataset.rsiIter === "1" ? 1 : 0;
      const key = cKey + ":" + iter;
      if (key === lastKey) return;
      lastKey = key;
      const S = STORIES[cKey] || STORIES.door;
      storyBox.classList.toggle("is-bad", iter === 0);
      storyBox.classList.toggle("is-ok", iter === 1);
      storyPhase.innerHTML = iter === 1 ? "&#10003;&nbsp;Iter <em>j</em>+1 &#183; Code Revision &amp; Verified" : "&#10007;&nbsp;Iter <em>j</em> &#183; Physical Diagnosis";
      storyEnv.textContent = S.env;
      storyText.innerHTML = iter === 1 ? S.t1 : S.t0;
    };
    syncStory();
    const mo = new MutationObserver(syncStory);
    fig.querySelectorAll(".rsi-cases .chip-btn, .rsi-iter-btn").forEach((el) => {
      mo.observe(el, { attributes: true, attributeFilter: ["class"] });
    });
  }
})();
