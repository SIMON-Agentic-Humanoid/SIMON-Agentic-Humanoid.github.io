(() => {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const $ = (id) => document.getElementById(id);
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function sv(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.append(e);
    return e;
  }
  function computeRates(items) {
    let cumOk = 0;
    return items.map((it, idx) => {
      cumOk += it.ok ? 1 : 0;
      const win = items.slice(Math.max(0, idx - 4), idx + 1);
      const winOk = win.reduce((a, x) => a + (x.ok ? 1 : 0), 0);
      return Object.assign({}, it, { idx: idx + 1, cumOk, cumTot: idx + 1, cumPct: 100 * cumOk / (idx + 1), winOk, winTot: win.length, winPct: 100 * winOk / win.length });
    });
  }
  const TASK_DEFS = { fridge: { prompt: "open the red refrigerator, grasp the coke inside it and hold it in hand", setup: "The robot starts standing in front of the table. Object positions and orientations vary across trials.", criteria: [["Success:", "in the after-picture at the start pose the coke is held in the robot’s hand; the refrigerator door may remain open; no fall."], ["Time limit:", "45 s per reference motion."], ["Evaluation:", 'judged from the trial’s execution frames and the after-picture at the start pose ("end": "hold" holds the grasped object at the start pose before releasing).'], ["Simulator boundary:", "Physics simulation is strictly forbidden (all dynamics & contact come from the real robot); pure robot kinematics (mj_kinematics / IK without dynamics) is allowed."]], sceneNote: "rw.py scene measures, in robot frame R (x forward, y left, z up, origin on floor under pelvis):", sceneItems: [["objects.soda", '"coke can" — upright cylinder (axis_xy_m, radius_m, height_m, base_z_m, keypoints_R_m)'], ["objects.fridge", '"red refrigerator" — box (center_xy_m, size_xy_m, yaw_deg, rim_height_m, base_z_m, keypoints_R_m)'], ["objects.handle", '"refrigerator door handle" — box (center_xy_m, size_xy_m, yaw_deg, rim_height_m, base_z_m, keypoints_R_m)'], ["table.top_z_m", "measured table-top height in frame R (occluded objects appear only once visible to head RGB-D)"]], raw: `# Task definition, on the real robot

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
- Unoccluded objects only appear in \`objects\` when visible to the head camera.` }, sweep: { prompt: "grasp the dustpan and the brush, sweep the paper ball into the dustpan, and place the brush back on the table", setup: "The robot starts standing in front of the table. Object positions and orientations vary across trials.", criteria: [["Success:", "holding the dustpan by its handle and the brush by its handle, the robot sweeps the paper ball into the dustpan and places the brush back on the table before releasing; no fall."], ["Time limit:", "45 s per reference motion."], ["Evaluation:", "judged per stage (grasp and task) from the trial’s execution frames and after-picture."], ["Simulator boundary:", "Physics simulation is strictly forbidden (all dynamics & contact come from the real robot); pure robot kinematics (mj_kinematics / IK without dynamics) is allowed."]], sceneNote: "rw.py scene measures, in robot frame R (x forward, y left, z up, origin on floor under pelvis):", sceneItems: [["objects.paper_ball", '"paper ball" — box (center_xy_m, size_xy_m, yaw_deg, rim_height_m, base_z_m, keypoints_R_m)'], ["objects.dustpan", '"dustpan" — box (center_xy_m, size_xy_m, yaw_deg, rim_height_m, base_z_m, keypoints_R_m)'], ["objects.brush", '"brush" — box (center_xy_m, size_xy_m, yaw_deg, rim_height_m, base_z_m, keypoints_R_m)'], ["table.top_z_m", "measured table-top height in frame R"]], raw: `# Task definition, on the real robot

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
- \`table.top_z_m\`: measured table-top height in frame \`R\`` }, flower: { prompt: "grasp the flower lying on the table and insert it stem-first into the vase without knocking the vase over", setup: "The robot starts standing in front of the table. Object positions and orientations vary across trials.", criteria: [["Success:", "the flower is grasped from the table, inserted stem-first through the vase opening so that it remains standing or leaning inside the vase after release, and the vase stays standing on its base throughout the trial; no fall."], ["Time limit:", "58 s per reference motion."], ["Evaluation:", "judged per stage (grasp and task) from the trial’s execution frames and after-picture."], ["Simulator boundary:", "Physics simulation is strictly forbidden (all dynamics & contact come from the real robot); pure robot kinematics (mj_kinematics / IK without dynamics) is allowed."]], sceneNote: "rw.py scene measures, in robot frame R (x forward, y left, z up, origin on floor under pelvis):", sceneItems: [["objects.flower", '"flower" — box (center_xy_m, size_xy_m, yaw_deg, rim_height_m, base_z_m, keypoints_R_m)'], ["objects.vase", '"vase" — cylinder / box (center_xy_m, size_xy_m, yaw_deg, rim_height_m, base_z_m, keypoints_R_m)'], ["table.top_z_m", "measured table-top height in frame R"]], raw: `# Task definition, on the real robot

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
- \`table.top_z_m\`: measured table-top height in frame \`R\`` }, book: { prompt: "pick up the standalone book on the table and insert it into the gap between the bookend and the row of books", setup: "The robot starts standing in front of the table. Object positions and orientations vary across trials.", criteria: [["Success:", "the standalone book is grasped from the table, lowered into the gap between the bookend and the row of books so that it remains standing or leaning upright in the gap at least 5 s after release, with the bookend upright and the row of books not collapsed; no fall."], ["Time limit:", "58 s per reference motion."], ["Evaluation:", "judged per stage (grasp and task) from the trial’s execution frames and after-picture."], ["Simulator boundary:", "Physics simulation is strictly forbidden (all dynamics & contact come from the real robot); pure robot kinematics (mj_kinematics / IK without dynamics) is allowed."]], sceneNote: "rw.py scene measures, in robot frame R (x forward, y left, z up, origin on floor under pelvis):", sceneItems: [["objects.book", '"standalone book" — box / cylinder (center_xy_m, size_xy_m, yaw_deg, rim_height_m, base_z_m, keypoints_R_m)'], ["objects.bookend", '"bookend" — box / cylinder (center_xy_m, size_xy_m, yaw_deg, rim_height_m, base_z_m, keypoints_R_m)'], ["objects.books", '"row of books" — box / cylinder (center_xy_m, size_xy_m, yaw_deg, rim_height_m, base_z_m, keypoints_R_m)'], ["table.top_z_m", "measured table-top height in frame R (aligned 16-bit before_depth.png & before_camera.json also provided)"]], raw: `# Task definition, on the real robot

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
- \`table.top_z_m\`: measured table-top height in frame \`R\` (aligned 16-bit \`before_depth.png\` and \`before_camera.json\` also provided per scene)` }, snack: { prompt: "pick up the snack bag lying on the floor and place it on the top shelf of the wire shelving unit with the other bags of the same kind; after letting go, the hand comes back out without touching the top shelf or anything on it", setup: "The robot starts standing in front of the wire shelving unit with one snack bag lying on the floor. Both the floor snack kind/pose and the shelf category groupings vary across trials.", criteria: [["Success:", "the snack bag on the floor is grasped, carried to the wire shelving unit, placed fully on the top shelf within the group of bags of the same product kind (e.g., Lay’s, Ruffles, Gimme Seaweed, Grandma’s Cookies), and released cleanly without knocking off or disturbing neighbouring bags or rolling the caster-mounted unit; no fall."], ["Stages:", "evaluated per stage (grasp, shelf, and full task) from the trial execution frames, grasp/release close-ups, and after-picture."], ["Simulator boundary:", "Physics simulation is strictly forbidden (all dynamics & contact come from the real robot); pure robot kinematics (mj_kinematics / IK without dynamics) is allowed."]], sceneNote: "rw.py scene measures, in robot frame R (x forward, y left, z up, origin on floor under pelvis):", sceneItems: [["objects.item", '"snack bag on the floor" — open box / bag (center_xy_m, size_xy_m, yaw_deg, height_m, keypoints_R_m)'], ["objects.shelf", '"top shelf of the wire shelving unit" — visible once within head-camera vertical FOV (aligned 16-bit before_depth.png & before_camera.json provided per step)'], ["objects.group", '"bags on the top shelf of the same kind" — semantic product group on the divider-free wire deck']], raw: `# Task definition, on the real robot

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
- \`objects.group\`: "the bags on the top shelf of the same kind"` }, teacan: { prompt: "grasp the red tea can and put it into the orange tray", setup: "The robot starts standing in front of the table. The layout (table, can, and tray relative to the robot) varies across trials.", criteria: [["Success:", "the object is lifted, released, and inside the container at the end, upright as it started, resting on the container’s floor, with nothing knocked over and no fall."], ["Time limit:", "45 s for the whole reference."], ["Evaluation:", "judged from the head camera’s picture at the end of the reference with the robot back in its standing pose (measured_verdict: in_tray, on_tray_floor, upright)."], ["Simulator boundary:", "Physics simulation is strictly forbidden (all dynamics & contact come from the real robot); pure robot kinematics (mj_kinematics / IK without dynamics) is allowed."]], sceneNote: "rw.py scene measures, in robot frame R (x forward, y left, z up, origin on floor under pelvis):", sceneItems: [["objects.soda", '"red tea can" — upright cylinder (axis_xy_m, radius_m, height_m, base_z_m)'], ["objects.tray", '"orange tray" — open box (center_xy_m, size_xy_m, yaw_deg, floor_height_m, rim_height_m, base_z_m)'], ["table.top_z_m", "measured table-top height and near_edge_x_m in frame R"]], raw: `# Task definition: table to container, on the real robot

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
- \`table.top_z_m\`, \`table.near_edge_x_m\`: measured table-top height and near edge in frame \`R\`` } };
  function detectTaskKey() {
    const ss = window.SIMON_SESSIONS || {};
    if (ss.fridge) return "fridge";
    if (ss.sweep) return "sweep";
    if (ss.flower) return "flower";
    if (ss.book) return "book";
    if (ss.snack) return "snack";
    if (ss.with_prior || ss.without_prior) return "teacan";
    return null;
  }
  function mountStandaloneTaskDef() {
    if (document.documentElement.classList.contains("simon-embedded")) return;
    if (document.querySelector(".al-taskdef")) return;
    const hero = document.querySelector("header.hero");
    const key = detectTaskKey();
    if (!hero || !key || !TASK_DEFS[key]) return;
    const td = TASK_DEFS[key];
    const det = el("details", "al-taskdef");
    const sum = el("summary");
    const sumLeft = el("span", "al-taskdef-sum");
    sumLeft.append(document.createTextNode("Input instruction · "), el("code", null, "docs/TASK_DEFINITION.md"), el("small", null, "Human task specification given to SIMON before Trial 1"));
    sum.append(sumLeft, el("span", "al-taskdef-plus"));
    det.append(sum);
    const body = el("div", "al-taskdef-body");
    let mode = "structured";
    const renderBody = () => {
      body.textContent = "";
      const bar = el("div", "al-taskdef-bar");
      const tabs = el("div", "al-taskdef-tabs");
      const bS = el("button", mode === "structured" ? "on" : "", "Structured");
      bS.type = "button";
      const bR = el("button", mode === "raw" ? "on" : "", "Raw .md");
      bR.type = "button";
      bS.onclick = () => {
        mode = "structured";
        renderBody();
      };
      bR.onclick = () => {
        mode = "raw";
        renderBody();
      };
      tabs.append(bS, bR);
      bar.append(tabs);
      body.append(bar);
      if (mode === "raw") {
        body.append(el("pre", "al-taskdef-raw", td.raw));
        return;
      }
      const grid = el("div", "al-taskdef-grid");
      const colL = el("div", "al-taskdef-col");
      colL.append(el("div", "al-taskdef-lbl", "## The task & Success criteria"), el("p", "al-taskdef-prompt", `“${td.prompt}”`), el("p", "al-taskdef-note", td.setup));
      const ulC = el("ul", "al-taskdef-ul");
      td.criteria.forEach(([b, r]) => {
        const li = el("li");
        li.append(el("b", null, b + " "), document.createTextNode(r));
        ulC.append(li);
      });
      colL.append(ulC);
      const colR = el("div", "al-taskdef-col");
      colR.append(el("div", "al-taskdef-lbl", "## The scene (Head RGB-D interface)"), el("p", "al-taskdef-note", td.sceneNote));
      const ulS = el("ul", "al-taskdef-ul");
      td.sceneItems.forEach(([k, desc]) => {
        const li = el("li");
        li.append(el("code", null, k), document.createTextNode(" — " + desc));
        ulS.append(li);
      });
      colR.append(ulS);
      grid.append(colL, colR);
      body.append(grid);
    };
    renderBody();
    det.append(body);
    hero.append(det);
  }
  function annotateKinematicPoseCards() {
    const stream = $("stream");
    if (!stream) return;
    const cards = stream.querySelectorAll(".it.tool");
    cards.forEach((card) => {
      if (card.dataset.fkChecked) return;
      card.dataset.fkChecked = "1";
      const hd = card.querySelector(".hd");
      const img = card.querySelector("img");
      const hdTxt = hd ? hd.textContent : "";
      const imgSrc = img ? img.getAttribute("src") || "" : "";
      const isPoseImg = /pose_\d{4}_|poses_sq\.jpg/i.test(imgSrc) || /\/poses\/pose_\d{4}_|poses_sq\.jpg|^Read sq\/poses$/i.test(hdTxt);
      if (!isPoseImg) return;
      const note = el("div", "fk-pose-note");
      note.append(el("b", null, "mj_kinematics · NO PHYSICS"), document.createTextNode("Static robot forward-kinematics pose render only — physics simulator & dynamics are strictly forbidden."));
      card.append(note);
    });
    const lb = $("lb");
    if (lb && !lb.dataset.fkHooked) {
      lb.dataset.fkHooked = "1";
      const lbImg = lb.querySelector("img");
      if (lbImg) {
        const syncLbCap = () => {
          let cap = lb.querySelector(".fk-lb-caption");
          const src = lbImg.getAttribute("src") || "";
          if (/pose_\d{4}_|poses_sq\.jpg/i.test(src)) {
            if (!cap) {
              cap = el("div", "fk-lb-caption");
              cap.innerHTML = "<code>mj_kinematics</code> · Pure robot forward-kinematics pose visualization (zero physics or dynamics simulation)";
              lb.append(cap);
            }
          } else if (cap) {
            cap.remove();
          }
        };
        new MutationObserver(syncLbCap).observe(lbImg, { attributes: true, attributeFilter: ["src"] });
      }
    }
  }
  function mountKinematicObserver() {
    annotateKinematicPoseCards();
    const stream = $("stream");
    if (stream && !stream.dataset.fkObserved) {
      stream.dataset.fkObserved = "1";
      new MutationObserver(() => annotateKinematicPoseCards()).observe(stream, { childList: true });
    }
    setTimeout(annotateKinematicPoseCards, 120);
  }
  function mountEgoDock() {
    mountStandaloneTaskDef();
    mountKinematicObserver();
    const stagebox = $("stagebox");
    const vHead = $("vHead");
    if (!stagebox || !vHead || $("egoDock")) return;
    const oldGHead = vHead.closest(".g-head");
    const dock = el("div", "ego-dock");
    dock.id = "egoDock";
    const hdr = el("div", "ego-dock-hdr");
    const leftLab = el("span");
    leftLab.append(el("i", "rgb-dot"), document.createTextNode("Egocentric Head RGB"));
    const rightLab = el("span");
    rightLab.append(el("i", "dep-dot"), document.createTextNode("Egocentric Head Depth "), el("em", null, "· near is bright"));
    hdr.append(leftLab, rightLab);
    const vidWrap = el("div", "ego-dock-vid");
    vidWrap.append(vHead);
    dock.append(hdr, vidWrap);
    stagebox.after(dock);
    if (oldGHead) oldGHead.remove();
  }
  function createLiveCurveController(cfg) {
    const kpis = $("kpis");
    if (!kpis) return { update() {
    } };
    let deck = kpis.closest(".live-deck");
    if (!deck) {
      deck = el("div", "live-deck");
      kpis.before(deck);
    }
    const card = el("div", "live-rates");
    card.id = "liveRates";
    deck.prepend(card);
    deck.append(kpis);
    const head = el("div", "lr-head");
    const titleGrp = el("div", "lr-title-group");
    titleGrp.append(el("span", "lr-title", "Success Rate"));
    const tabsBox = el("div", "lr-tabs");
    titleGrp.append(tabsBox);
    const badgesBox = el("div", "lr-badges");
    const bAll = el("span", "lr-badge");
    const swAll = el("i");
    swAll.style.background = "#64d2ff";
    const valAll = el("b", null, "–");
    const subAll = el("small", null, "");
    bAll.append(swAll, document.createTextNode("Overall "), valAll, subAll);
    const bL5 = el("span", "lr-badge");
    const swL5 = el("i");
    swL5.style.background = "#30d158";
    const valL5 = el("b", null, "–");
    const subL5 = el("small", null, "");
    bL5.append(swL5, document.createTextNode("Last 5 "), valL5, subL5);
    badgesBox.append(bAll, bL5);
    head.append(titleGrp, badgesBox);
    card.append(head);
    const W = 430, H = 118, m = { l: 30, r: 12, t: 10, b: 20 };
    const svg = sv("svg", { viewBox: `0 0 ${W} ${H}`, class: "lr-svg", role: "img", "aria-label": "Live overall and rolling last-5 success rate curves" }, card);
    let activeModeKey = null;
    let lastRenderSig = "";
    let lastS = 0;
    let lastSession = null;
    function renderStaticAndDynamic(S, s, force) {
      if (!S) return;
      lastSession = S;
      lastS = s;
      const modes = cfg.getModes(S) || [];
      if (!modes.length) return;
      if (!activeModeKey || !modes.some((x) => x.key === activeModeKey)) activeModeKey = modes[0].key;
      const mode = modes.find((x) => x.key === activeModeKey) || modes[0];
      const pts = computeRates(mode.items);
      const donePts = pts.filter((p) => p.verdict_s != null && p.verdict_s <= s + 1e-6);
      const doneCount = donePts.length;
      const sig = `${S.tag}|${activeModeKey}|${pts.length}|${doneCount}`;
      if (sig === lastRenderSig && !force) return;
      lastRenderSig = sig;
      if (modes.length > 1) {
        tabsBox.style.display = "inline-flex";
        tabsBox.textContent = "";
        for (const md of modes) {
          const btn = el("button", md.key === activeModeKey ? "on" : "", md.label);
          btn.type = "button";
          btn.onclick = () => {
            activeModeKey = md.key;
            renderStaticAndDynamic(lastSession, lastS, true);
          };
          tabsBox.append(btn);
        }
      } else {
        tabsBox.style.display = "none";
      }
      const refPt = doneCount > 0 ? donePts[doneCount - 1] : pts[pts.length - 1];
      if (doneCount > 0 && refPt) {
        valAll.textContent = `${Math.round(refPt.cumPct)}%`;
        subAll.textContent = `(${refPt.cumOk}/${refPt.cumTot})`;
        valL5.textContent = `${Math.round(refPt.winPct)}%`;
        subL5.textContent = `(${refPt.winOk}/${refPt.winTot})`;
      } else if (refPt) {
        const peakL5 = Math.round(Math.max(...pts.map((p) => p.winPct)));
        valAll.textContent = `${Math.round(refPt.cumPct)}%`;
        subAll.textContent = `(final ${refPt.cumOk}/${refPt.cumTot})`;
        valL5.textContent = `${peakL5}%`;
        subL5.textContent = "(peak last-5)";
      }
      svg.textContent = "";
      const defs = sv("defs", {}, svg);
      const grad = sv("linearGradient", { id: "lrAllGrad", x1: "0", y1: "0", x2: "0", y2: "1" }, defs);
      sv("stop", { offset: "0%", "stop-color": "#64d2ff", "stop-opacity": "0.24" }, grad);
      sv("stop", { offset: "100%", "stop-color": "#64d2ff", "stop-opacity": "0.0" }, grad);
      const gradL5 = sv("linearGradient", { id: "lrL5Grad", x1: "0", y1: "0", x2: "0", y2: "1" }, defs);
      sv("stop", { offset: "0%", "stop-color": "#30d158", "stop-opacity": "0" }, gradL5);
      sv("stop", { offset: "100%", "stop-color": "#30d158", "stop-opacity": "0" }, gradL5);
      const n = Math.max(2, pts.length);
      const XP = (i) => m.l + (i - 1) * (W - m.l - m.r) / (n - 1);
      const YP = (pct) => H - m.b - pct * (H - m.t - m.b) / 100;
      for (const yv of [0, 50, 100]) {
        sv("line", { x1: m.l, x2: W - m.r, y1: YP(yv), y2: YP(yv), class: yv === 0 ? "grid-zero" : "grid", "stroke-dasharray": yv === 50 ? "3 3" : "" }, svg);
        sv("text", { x: m.l - 5, y: YP(yv) + 3, "text-anchor": "end", class: "ax-txt" }, svg).textContent = `${yv}%`;
      }
      pts.forEach((p, idx) => {
        sv("text", { x: XP(idx + 1), y: H - 4, "text-anchor": "middle", class: "ax-txt" }, svg).textContent = p.label;
      });
      const pathOf = (arr, key) => arr.map((p, i) => `${i ? "L" : "M"}${XP(p.idx).toFixed(1)},${YP(p[key]).toFixed(1)}`).join("");
      if (pts.length >= 2) {
        sv("path", { d: pathOf(pts, "cumPct"), fill: "none", stroke: "#64d2ff", "stroke-width": 1.5, "stroke-dasharray": "4 3", opacity: doneCount > 0 ? "0.28" : "0.68" }, svg);
        sv("path", { d: pathOf(pts, "winPct"), fill: "none", stroke: "#30d158", "stroke-width": 1.5, "stroke-dasharray": "4 3", opacity: doneCount > 0 ? "0.28" : "0.68" }, svg);
      }
      if (doneCount >= 1) {
        if (doneCount >= 2) {
          const dArea = `${pathOf(donePts, "cumPct")}L${XP(donePts[doneCount - 1].idx).toFixed(1)},${YP(0).toFixed(1)}L${XP(1).toFixed(1)},${YP(0).toFixed(1)}Z`;
          sv("path", { d: dArea, fill: "url(#lrAllGrad)" }, svg);
          sv("path", { d: `${pathOf(donePts, "winPct")}L${XP(donePts[doneCount - 1].idx).toFixed(1)},${YP(0).toFixed(1)}L${XP(1).toFixed(1)},${YP(0).toFixed(1)}Z`, fill: "url(#lrL5Grad)", class: "lr-area-l5" }, svg);
          sv("path", { d: pathOf(donePts, "cumPct"), fill: "none", stroke: "#64d2ff", "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round" }, svg);
          sv("path", { d: pathOf(donePts, "winPct"), fill: "none", stroke: "#30d158", "stroke-width": 2.3, "stroke-linecap": "round", "stroke-linejoin": "round" }, svg);
        }
        const cur = donePts[doneCount - 1];
        sv("circle", { cx: XP(cur.idx), cy: YP(cur.winPct), r: 6.5, fill: "none", stroke: "#30d158", "stroke-width": 1.5, class: "lr-pulse" }, svg);
      }
      pts.forEach((p) => {
        const isDone = p.idx <= doneCount;
        const alpha = isDone || doneCount === 0 ? "1" : "0.35";
        sv("circle", { cx: XP(p.idx), cy: YP(p.cumPct), r: isDone ? 2.8 : 2.2, fill: "#64d2ff", opacity: alpha }, svg);
        sv("circle", { cx: XP(p.idx), cy: YP(p.winPct), r: isDone ? 3.2 : 2.3, fill: p.ok ? "#30d158" : "#ff6961", stroke: "#0d1017", "stroke-width": 1, opacity: alpha }, svg);
        const bw = (W - m.l - m.r) / Math.max(1, n - 1);
        const hit = sv("rect", { x: XP(p.idx) - bw / 2, y: m.t - 4, width: bw, height: H - m.t - m.b + 10, fill: "transparent", class: "node-hit" }, svg);
        hit.addEventListener("pointermove", (e) => {
          if (cfg.showTip) {
            cfg.showTip(e, [["#64d2ff", `${Math.round(p.cumPct)}% (${p.cumOk}/${p.cumTot})`, "Overall success rate"], ["#30d158", `${Math.round(p.winPct)}% (${p.winOk}/${p.winTot})`, `Last-${p.winTot} rolling rate`]], `Trial ${p.label} · ${p.ok ? "✓ Success" : "✗ Missed"} (click to jump)`);
          }
        });
        hit.addEventListener("pointerleave", () => {
          if (cfg.hideTip) cfg.hideTip();
        });
        hit.addEventListener("click", () => {
          if (cfg.onSeek && p.seek_s != null) cfg.onSeek(p.seek_s);
        });
      });
    }
    return { update(S, s, force) {
      renderStaticAndDynamic(S, s, force);
    } };
  }
  function renderResultsRateChart(box, opts) {
    if (!box) return;
    box.textContent = "";
    box.append(el("h3", null, opts.title));
    box.append(el("div", "cs", opts.sub));
    const lg = el("div", "lg");
    for (const s of opts.series) {
      const sp = el("span");
      const i = el("i");
      i.style.background = s.hex;
      sp.append(i, document.createTextNode(s.name));
      lg.append(sp);
    }
    box.append(lg);
    const W = 380, H = 230, m = { l: 36, r: 84, t: 12, b: 30 };
    const svg = sv("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": opts.title }, box);
    const computed = opts.series.map((s) => Object.assign({}, s, { pts: computeRates(s.items) }));
    const n = Math.max(2, ...computed.map((s) => s.pts.length));
    const XP = (i) => m.l + (i - 1) * (W - m.l - m.r) / (n - 1);
    const YP = (v) => H - m.b - v * (H - m.t - m.b) / 100;
    for (const v of [0, 20, 40, 60, 80, 100]) {
      sv("line", { x1: m.l, x2: W - m.r, y1: YP(v), y2: YP(v), stroke: v ? "#e7e7e7" : "#c2c2c2", "stroke-width": 1 }, svg);
      sv("text", { x: m.l - 6, y: YP(v) + 4, "text-anchor": "end", class: "tick" }, svg).textContent = `${v}%`;
    }
    const labels = computed[0].pts.map((p) => p.label);
    for (let i = 1; i <= n; i++) {
      sv("text", { x: XP(i), y: H - m.b + 16, "text-anchor": "middle", class: "tick" }, svg).textContent = labels[i - 1] || i;
    }
    sv("text", { x: (m.l + W - m.r) / 2, y: H - 2, "text-anchor": "middle" }, svg).textContent = opts.xLabel || "trial";
    const endYs = [];
    for (const s of computed) {
      const pts = s.pts;
      if (!pts.length) continue;
      const d = pts.map((p, idx) => `${idx ? "L" : "M"}${XP(p.idx).toFixed(1)},${YP(p[opts.kind]).toFixed(1)}`).join("");
      sv("path", { d, fill: "none", stroke: s.hex, "stroke-width": 2.3, "stroke-linejoin": "round", "stroke-linecap": "round" }, svg);
      pts.forEach((p) => {
        sv("circle", { cx: XP(p.idx), cy: YP(p[opts.kind]), r: 2.6, fill: s.hex }, svg);
      });
      const last = pts[pts.length - 1];
      let ly = YP(last[opts.kind]);
      for (const prevY of endYs) {
        if (Math.abs(ly - prevY) < 22) ly = ly >= prevY ? prevY + 22 : prevY - 22;
      }
      endYs.push(ly);
      sv("circle", { cx: XP(last.idx), cy: YP(last[opts.kind]), r: 4, fill: s.hex, stroke: "#fff", "stroke-width": 2 }, svg);
      const frac = opts.kind === "cumPct" ? `${last.cumOk}/${last.cumTot}` : `${last.winOk}/${last.winTot}`;
      sv("text", { x: XP(last.idx) + 8, y: ly + 3, class: "dl" }, svg).textContent = `${Math.round(last[opts.kind])}% (${frac})`;
      if (s.shortLabel) sv("text", { x: XP(last.idx) + 8, y: ly + 15 }, svg).textContent = s.shortLabel;
    }
    const cross = sv("line", { y1: m.t, y2: H - m.b, stroke: "#c2c2c2", "stroke-width": 1, visibility: "hidden" }, svg);
    const hit = sv("rect", { x: m.l - 10, y: 0, width: W - m.l - m.r + 20, height: H, fill: "transparent", style: "cursor:pointer" }, svg);
    hit.addEventListener("pointermove", (e) => {
      const r = svg.getBoundingClientRect();
      const x = (e.clientX - r.left) * W / r.width;
      const i = Math.max(1, Math.min(n, Math.round((x - m.l) / ((W - m.l - m.r) / (n - 1)) + 1)));
      cross.setAttribute("x1", XP(i));
      cross.setAttribute("x2", XP(i));
      cross.setAttribute("visibility", "visible");
      if (opts.showTip) {
        const rows = computed.map((s) => {
          const p = s.pts[Math.min(i - 1, s.pts.length - 1)];
          const pct = Math.round(p[opts.kind]);
          const frac = opts.kind === "cumPct" ? `${p.cumOk}/${p.cumTot}` : `${p.winOk}/${p.winTot}`;
          return [s.hex, `${pct}% (${frac})`, `${s.name} · Trial ${p.label} ${p.ok ? "✓" : "✗"}`];
        });
        opts.showTip(e, rows, `After Trial ${labels[i - 1] || i}`);
      }
    });
    hit.addEventListener("pointerleave", () => {
      cross.setAttribute("visibility", "hidden");
      if (opts.hideTip) opts.hideTip();
    });
    hit.addEventListener("click", (e) => {
      if (!opts.onSeek) return;
      const r = svg.getBoundingClientRect();
      const x = (e.clientX - r.left) * W / r.width;
      const i = Math.max(1, Math.min(n, Math.round((x - m.l) / ((W - m.l - m.r) / (n - 1)) + 1)));
      const p = computed[0].pts[Math.min(i - 1, computed[0].pts.length - 1)];
      if (p && p.seek_s != null) opts.onSeek(p.seek_s);
    });
  }
  function initLiquidGlassTimeline() {
    const tl = $("timeline");
    const sp = $("speeds");
    const PH_MAP = { "ph-reason": ["reasoning", "#74B0F7"], "ph-robot": ["robot", "#E4AF6E"], "ph-place": ["placing", "#6CD6BE"], "ph-quiet": ["quiet", "#6A7385"], "ph-know": ["know", "#F2CD7A"] };
    const matchPhase = (bgStr) => {
      const s = String(bgStr || "");
      for (const [k, val] of Object.entries(PH_MAP)) {
        if (s.includes(k)) return val;
      }
      return ["reasoning", "#74B0F7"];
    };
    let bandMeta = [];
    let headObs = null;
    let syncing = false;
    function syncPlayhead() {
      const h = $("tlHead");
      if (!tl || !h || !bandMeta.length) return;
      const pct = parseFloat(h.style.left) || 0;
      tl.style.setProperty("--tl-x", pct.toFixed(3) + "%");
      let activeIdx = 0;
      for (let i = 0; i < bandMeta.length; i++) {
        if (pct + 1e-4 >= bandMeta[i].l) activeIdx = i;
        else break;
      }
      const act = bandMeta[activeIdx];
      if (act) tl.style.setProperty("--tl-col", act.col);
      for (let i = 0; i < bandMeta.length; i++) {
        const bm = bandMeta[i];
        const isOn = i === activeIdx;
        const isDone = i < activeIdx;
        bm.el.classList.toggle("is-on", isOn);
        bm.el.classList.toggle("is-done", isDone);
        if (isOn) {
          const localP = Math.max(0, Math.min(100, (pct - bm.l) / Math.max(0.05, bm.w) * 100));
          bm.el.style.setProperty("--p", localP.toFixed(1) + "%");
        }
      }
    }
    function upgradeBands() {
      if (!tl || syncing) return;
      const bands = Array.from(tl.querySelectorAll(":scope > .band"));
      if (!bands.length) return;
      syncing = true;
      try {
        if (!tl.querySelector(":scope > .tl-well")) {
          const well = el("div", "tl-well");
          well.setAttribute("aria-hidden", "true");
          tl.prepend(well);
        }
        bandMeta = [];
        bands.forEach((b, idx) => {
          if (!b.classList.contains("tl-glass")) {
            const [ph, col] = matchPhase(b.getAttribute("style"));
            const l = parseFloat(b.style.left) || 0;
            const w = parseFloat(b.style.width) || 0;
            b.classList.add("tl-glass");
            if (idx === 0) b.classList.add("is-first");
            if (idx === bands.length - 1) b.classList.add("is-last");
            b.dataset.ph = ph;
            b.style.background = "";
            b.style.setProperty("--seg", col);
            if (idx === 0 && l < 0.25) {
              b.style.left = "2px";
              b.style.width = `max(1.5px, calc(${w.toFixed(3)}% - 2.6px))`;
            } else if (idx === bands.length - 1 && l + w > 99.7) {
              b.style.left = `calc(${l.toFixed(3)}% + 0.4px)`;
              b.style.width = `max(1.5px, calc(${w.toFixed(3)}% - 2.4px))`;
            } else if (w >= 0.55) {
              b.style.left = `calc(${l.toFixed(3)}% + 0.45px)`;
              b.style.width = `max(1.5px, calc(${w.toFixed(3)}% - 0.9px))`;
            }
            bandMeta.push({ el: b, l, w, col });
          } else {
            bandMeta.push({ el: b, l: parseFloat(b.dataset.origL || b.style.left) || 0, w: parseFloat(b.dataset.origW || b.style.width) || 0, col: b.style.getPropertyValue("--seg") || "#74B0F7" });
          }
          b.dataset.origL = String(bandMeta[idx].l);
          b.dataset.origW = String(bandMeta[idx].w);
        });
        tl.querySelectorAll(":scope > .vm").forEach((v) => {
          const ok = (v.textContent || "").includes("✓");
          v.style.color = ok ? "#74e2b4" : "#f58b84";
        });
        const h = $("tlHead");
        if (h) {
          if (headObs) headObs.disconnect();
          headObs = new MutationObserver(syncPlayhead);
          headObs.observe(h, { attributes: true, attributeFilter: ["style"] });
        }
        syncPlayhead();
      } finally {
        syncing = false;
      }
    }
    function upgradeSwatches() {
      if (!sp) return;
      sp.querySelectorAll(".sw:not(.sw-glass)").forEach((sw) => {
        const st = sw.getAttribute("style") || "";
        const [ph, col] = matchPhase(st);
        sw.classList.add("sw-glass");
        if (ph === "know" || st.includes("50%")) sw.classList.add("is-pearl");
        sw.style.background = "";
        sw.style.setProperty("--sw", col);
      });
    }
    if (tl) {
      upgradeBands();
      new MutationObserver(() => {
        if (!tl.querySelector(":scope > .band:not(.tl-glass)")) return;
        upgradeBands();
      }).observe(tl, { childList: true });
      tl.addEventListener("pointermove", (e) => {
        const r = tl.getBoundingClientRect();
        tl.style.setProperty("--hover-x", (e.clientX - r.left).toFixed(1) + "px");
        tl.style.setProperty("--hover-op", "1");
      });
      tl.addEventListener("pointerleave", () => {
        tl.style.setProperty("--hover-op", "0");
      });
    }
    if (sp) {
      upgradeSwatches();
      new MutationObserver(upgradeSwatches).observe(sp, { childList: true, subtree: true });
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(initLiquidGlassTimeline, 0));
  } else {
    setTimeout(initLiquidGlassTimeline, 0);
  }
  window.SimonLiveAnalytics = { mountEgoDock, createLiveCurveController, renderResultsRateChart };
})();
