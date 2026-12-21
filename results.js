(() => {
  "use strict";
  const D = window.SIMON_RESULTS_V2A, root = document.getElementById("results2a");
  if (!D || !root) return;
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const sv = (tag, attrs, text) => {
    const e = document.createElementNS(NS, tag);
    if (attrs) for (const k of Object.keys(attrs)) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  };
  const nb = (s) => String(s == null ? "" : s).replace(/(\d) (?=(?:h|min|cm|mm|m|kg|deg|N|s)\b)/g, "$1 ").replace(/\(E, S\)/g, "(E, S)").replace(/(\d\u2013)(?=\d)/g, "$1⁠").replace(/(\d) to (?=\d)/g, "$1 to ").replace(/\brun (?=\d)/g, "run ").replace(/RGB-D/g, "RGB-⁠D");
  const clampInt = (v, a, b) => Math.round(Math.min(b, Math.max(a, v)));
  const SYM = /(\(E,[ \u00a0]S\)|\binto E\b)/;
  const vars = (node, text, svg) => {
    const v = (c) => svg ? sv("tspan", { class: "rs2-var" }, c) : el("i", "rs2-var", c);
    String(text).split(SYM).forEach((part, k) => {
      if (!(k % 2)) {
        if (part) node.append(document.createTextNode(part));
      } else if (part.charAt(0) === "(") node.append(document.createTextNode("("), v("E"), document.createTextNode("," + part.charAt(3)), v("S"), document.createTextNode(")"));
      else node.append(document.createTextNode("into "), v("E"));
    });
    return node;
  };
  const PATHS = { close: "M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6", prev: "M9.75 3.5 5.25 8l4.5 4.5", next: "M6.25 3.5 10.75 8l-4.5 4.5" };
  const icon = (name) => {
    const s = sv("svg", { viewBox: "0 0 16 16", "aria-hidden": "true", focusable: "false" });
    s.append(sv("path", { d: PATHS[name] }));
    return s;
  };
  const P1 = D.p1, P2 = D.p2, M = D.marks, N = M.length, T = D.card;
  const quoted = (q) => "“" + (q.lead ? "… " : "") + q.quote.join(" … ") + (q.tail ? " …" : "") + "”";
  const UNIT = /((?:[~+\-]?\d[\d.]*[\-\u2013])?[~+\-]?\d[\d.]*\s(?:m|cm|mm|kg|N|deg|rad|s|h|min)\b)/;
  const setQuote = (node, text) => {
    node.textContent = "";
    text.split(UNIT).forEach((part, k) => {
      if (k % 2) node.append(el("span", "rs2-nw", part));
      else if (part) node.append(document.createTextNode(part));
    });
  };
  const grid = el("div", "rs2-grid"), main = el("div", "rs2-main"), side = el("div", "rs2-side");
  const fig1 = el("figure", "rs2-fig rs2-fig--p1"), head1 = el("div", "rs2-fig-head");
  const title1 = el("h3", "rs2-title", P1.title);
  title1.id = "rs2-p1-title";
  fig1.setAttribute("aria-labelledby", title1.id);
  const key = el("ul", "rs2-key");
  {
    const a = el("li"), ga = sv("svg", { width: 26, height: 12, viewBox: "0 0 26 12", "aria-hidden": "true" });
    ga.append(sv("rect", { x: 0, y: 1, width: 26, height: 10, rx: 2, class: "rs2-band" }), sv("path", { d: "M0 6H26", class: "rs2-ln rs2-ln--simon" }));
    a.append(ga, document.createTextNode(P1.key.mean));
    const b = el("li"), gb = sv("svg", { width: 34, height: 20, viewBox: "0 0 34 20", "aria-hidden": "true" });
    gb.append(sv("path", { d: "M0 10H34", class: "rs2-ln rs2-ln--run" }), sv("circle", { cx: 17, cy: 10, r: 7.75, class: "rs2-keymark" }), sv("text", { x: 17, y: 13.7, "text-anchor": "middle", class: "rs2-keynum" }, "1"));
    const tb = el("span");
    tb.append(document.createTextNode(P1.key.run + ": "), el("b", null, P1.key.ask));
    b.append(gb, tb);
    key.append(a, b);
  }
  head1.append(title1, key);
  const plot1 = el("div", "rs2-plot"), legend1 = el("ul", "rs2-legend"), stage1 = el("div", "rs2-stage");
  P1.series.forEach((s) => {
    const li = el("li"), g = sv("svg", { width: 22, height: 10, viewBox: "0 0 22 10", "aria-hidden": "true" });
    g.append(sv("path", { d: "M0 5H22", class: "rs2-ln " + lineClass(s.key) }));
    li.append(g, el("b", null, s.value), vars(el("span"), s.name));
    legend1.append(li);
  });
  const svg1 = sv("svg", { class: "rs2-svg", role: "img", "aria-label": P1.aria });
  const marksBox = el("div", "rs2-marks");
  marksBox.setAttribute("role", "group");
  marksBox.setAttribute("aria-label", T.marks);
  const markBtns = M.map((m, i) => {
    const b = el("button", "rs2-mark");
    b.type = "button";
    b.tabIndex = i ? -1 : 0;
    b.setAttribute("aria-label", "Lesson " + m.n + " of " + N + ": " + m.group + ", " + m.family);
    b.setAttribute("aria-expanded", "false");
    b.setAttribute("aria-controls", "rs2-card");
    const s = el("span", null, String(m.n));
    s.setAttribute("aria-hidden", "true");
    b.append(s);
    marksBox.append(b);
    return b;
  });
  const card = el("div", "rs2-card");
  card.id = "rs2-card";
  card.hidden = true;
  card.setAttribute("role", "group");
  const cNum = el("span", "rs2-num");
  cNum.setAttribute("aria-hidden", "true");
  const cWhere = el("p", "rs2-where"), cGroup = el("b"), cFamily = el("span");
  cWhere.append(cGroup, document.createTextNode(" "), cFamily);
  const tools = el("div", "rs2-tools"), step = el("span", "rs2-step");
  const toolBtn = (name, label, cls) => {
    const b = el("button", "rs2-tool" + (cls ? " " + cls : ""));
    b.type = "button";
    b.setAttribute("aria-label", label);
    b.append(icon(name));
    return b;
  };
  const bPrev = toolBtn("prev", T.prev), bNext = toolBtn("next", T.next), bClose = toolBtn("close", T.close, "rs2-close"), cCount = el("span", "rs2-count");
  step.append(bPrev, cCount, bNext);
  tools.append(step, bClose);
  const cHead = el("div", "rs2-card-head");
  cHead.append(cNum, cWhere, tools);
  const cText = el("div", "rs2-card-text");
  cText.id = "rs2-card-text";
  const cLab = el("h4", "rs2-lab"), cId = el("span", "rs2-id");
  cLab.append(document.createTextNode(T.lesson + " "), cId, document.createTextNode(" "), el("span", "rs2-src", T.words));
  const cRow = el("div", "rs2-row"), cQuote = el("blockquote", "rs2-quote"), cQuoteP = el("p");
  cQuote.append(cQuoteP);
  const cPic = el("figure", "rs2-pic"), cThumb = el("button", "rs2-thumb"), cLead = el("figcaption");
  cThumb.type = "button";
  cThumb.setAttribute("aria-expanded", "false");
  cThumb.setAttribute("aria-controls", "rs2-zoom");
  cPic.append(cThumb, cLead);
  cRow.append(cQuote, cPic);
  const cChanged = el("p", "rs2-changed"), cChangedText = document.createTextNode("");
  cChanged.append(el("b", "rs2-lab", T.changed), document.createTextNode(" "), cChangedText);
  const cAlso = el("p", "rs2-also2"), cAlsoLab = el("b", "rs2-lab"), cAlsoId = el("span", "rs2-id"), cAlsoQ = el("span");
  cAlso.append(cAlsoLab, document.createTextNode(" "), cAlsoId, document.createTextNode(" "), cAlsoQ);
  cText.append(cLab, cRow, cChanged, cAlso);
  const cZoom = el("figure", "rs2-zoom"), cZoomBtn = el("button", "rs2-zoom-btn"), cZoomCap = el("figcaption"), cZoomLead = el("b"), cZoomText = document.createTextNode("");
  cZoom.id = "rs2-zoom";
  cZoom.hidden = true;
  cZoomBtn.type = "button";
  cZoomBtn.setAttribute("aria-label", T.shrink);
  cZoomCap.append(cZoomLead, document.createTextNode(" "), cZoomText);
  cZoom.append(cZoomBtn, cZoomCap);
  card.append(cHead, cText, cZoom);
  stage1.append(svg1, marksBox, card);
  plot1.append(legend1, stage1);
  const live = el("p", "sr-only");
  live.setAttribute("aria-live", "polite");
  const cap1 = el("figcaption", "rs2-cap rs2-cap--p1"), capMain = el("div", "rs2-cap-main"), capEx = el("p", "rs2-ex");
  P1.caption.forEach((t) => capMain.append(vars(el("p"), nb(t))));
  {
    const x = P1.example, n = el("span", "rs2-num", String(x.n)), capQ = el("q");
    n.setAttribute("aria-hidden", "true");
    setQuote(capQ, quoted(x).slice(1, -1));
    capEx.append(n, document.createTextNode(" " + x.intro + " "), el("span", "rs2-id", x.id), document.createTextNode(" " + x.mid + " "), capQ);
  }
  cap1.append(capMain, capEx);
  fig1.append(head1, plot1, live, cap1);
  const also = el("div", "rs2-also");
  also.id = "rs2-retarget";
  D.also.forEach((parts) => {
    const p = el("p");
    parts.forEach((seg) => {
      if (seg.href) {
        const a = el("a", null, seg.t);
        a.href = seg.href;
        p.append(a);
      } else p.append(document.createTextNode(nb(seg.t)));
    });
    also.append(p);
  });
  main.append(fig1, also);
  const fig2 = el("figure", "rs2-fig rs2-fig--p2"), title2 = el("h3", "rs2-title", P2.title), head2 = el("div", "rs2-fig-head");
  title2.id = "rs2-p2-title";
  fig2.setAttribute("aria-labelledby", title2.id);
  head2.append(title2);
  const plot2 = el("div", "rs2-plot"), stage2 = el("div", "rs2-stage"), svg2 = sv("svg", { class: "rs2-svg", role: "img", "aria-label": P2.aria });
  stage2.append(svg2);
  plot2.append(stage2);
  const cap2 = el("figcaption", "rs2-cap");
  cap2.append(vars(el("p"), nb(P2.caption)));
  fig2.append(head2, plot2, cap2);
  const table = (spec, cls) => {
    const t = el("table", "rs2-table" + (cls ? " " + cls : "")), thead = el("thead"), hr = el("tr");
    spec.head.forEach((h) => {
      const th = el("th", null, h);
      th.scope = "col";
      hr.append(th);
    });
    thead.append(hr);
    t.append(thead);
    return t;
  };
  const tbox = el("div", "rs2-tablebox"), tTitle = el("h3", "rs2-title", D.table.title), t1 = table(D.table);
  t1.prepend(el("caption", "sr-only", D.table.title));
  D.table.groups.forEach((g) => {
    const tb = el("tbody"), gr = el("tr", "rs2-grp"), gh = el("th");
    gh.colSpan = 2;
    gh.scope = "rowgroup";
    gr.append(gh);
    tb.append(gr);
    nb(g.label).split(", ").forEach((part, k, all) => {
      const more2 = k < all.length - 1;
      gh.append(el("span", "rs2-nw", part + (more2 ? "," : "")));
      if (more2) gh.append(document.createTextNode(" "));
    });
    const sd = g.rows.some((r) => r.value.includes("±"));
    g.rows.forEach((r) => {
      const tr = el("tr", r.strong ? "is-strong" : null), th = vars(el("th"), nb(r.name));
      th.scope = "row";
      tr.append(th, el("td", sd && !r.value.includes("±") ? "rs2-nosd" : null, r.value));
      tb.append(tr);
    });
    t1.append(tb);
  });
  tbox.append(tTitle, t1, el("p", "rs2-note", D.table.note));
  side.append(fig2, tbox);
  grid.append(main, side);
  const more = el("details", "rs2-more"), sum = el("summary"), body = el("div", "rs2-more-body");
  const sumTitle = el("span", "rs2-more-title"), plus = el("span", "rs2-plus", "+");
  plus.setAttribute("aria-hidden", "true");
  sumTitle.append(document.createTextNode(D.full.summary + " "), el("small", null, D.full.small));
  sum.append(sumTitle, plus);
  const t2 = table(D.full, "rs2-table--full"), tb2 = el("tbody");
  t2.prepend(el("caption", "sr-only", D.full.caption));
  D.full.rows.forEach((r) => {
    const tr = el("tr");
    if (r.group) {
      tr.className = "rs2-grp";
      const th = el("th");
      th.append(el("span", null, r.group));
      th.colSpan = 5;
      th.scope = "rowgroup";
      tr.append(th);
    } else {
      tr.className = (r.strong ? "is-strong " : "") + (r.sub ? "is-sub" : "");
      const th = el("th"), at = r.name.indexOf("Best-of-N");
      if (at < 0) th.textContent = r.name;
      else th.append(r.name.slice(0, at + 8), el("i", "rs2-var", "N"), r.name.slice(at + 9));
      th.scope = "row";
      tr.append(th);
      r.cells.forEach((c) => tr.append(el("td", null, c)));
    }
    tb2.append(tr);
  });
  for (let k = 1; k <= 4; k++) {
    const tds = [...tb2.querySelectorAll("tr:not(.rs2-grp)")].map((tr) => tr.children[k]), len = (td) => (td.textContent.split("± ")[1] || "").length, max = Math.max(...tds.map(len));
    tds.forEach((td) => {
      if (len(td) < max) td.dataset.pad = "0".repeat(max - len(td));
    });
  }
  t2.append(tb2);
  const scroll = el("div", "rs2-scroll");
  scroll.setAttribute("role", "region");
  scroll.setAttribute("aria-label", D.full.caption);
  scroll.append(t2);
  body.append(el("p", "rs2-cap", D.full.caption), scroll);
  D.full.notes.forEach((n) => body.append(el("p", "rs2-note", n)));
  more.append(sum, body);
  const scrolls = () => {
    if (scroll.scrollWidth > scroll.clientWidth + 1) scroll.tabIndex = 0;
    else scroll.removeAttribute("tabindex");
  };
  more.addEventListener("toggle", scrolls);
  if ("ResizeObserver" in window) new ResizeObserver(scrolls).observe(scroll);
  root.textContent = "";
  root.append(grid, more);
  function lineClass(k) {
    return k === "simon" ? "rs2-ln--simon" : "rs2-ln--ctx" + (k === "aspire" ? " rs2-ln--dash" : k === "nosched" ? " rs2-ln--dot" : "");
  }
  const hair = (v) => Math.round(v) + 0.5;
  let G = null;
  function drawP1() {
    const W = Math.round(stage1.clientWidth);
    if (!W) return;
    const narrow = W < 640;
    const always = root.getAttribute("data-lessons") === "open";
    const H = narrow ? clampInt(W * 0.9, 280, 340) : clampInt(W * 0.5 + 56, 380, always || W >= 1100 ? 448 : 496);
    const L = 34, Tp = 28, B = 44;
    svg1.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg1.setAttribute("width", W);
    svg1.setAttribute("height", H);
    svg1.textContent = "";
    plot1.classList.toggle("is-narrow", narrow);
    const ends = narrow ? [] : P1.series.map((s) => {
      const t = sv("text", { class: "rs2-end" + (s.key === "simon" ? " rs2-end--simon" : ""), "dominant-baseline": "central" });
      t.append(sv("tspan", { class: "rs2-end-v" }, s.value), vars(sv("tspan", { class: "rs2-end-n", dx: 6 }), W < 900 && s.short ? s.short : s.name, true));
      svg1.append(t);
      return { s, t, w: t.getComputedTextLength() + 6 };
    });
    const R = narrow ? 12 : Math.ceil(Math.max(...ends.map((e) => e.w))) + 18;
    const iw = W - L - R, ih = H - Tp - B;
    const X = (h) => L + h / 4 * iw, Y = (v) => Tp + (1 - v / 102) * ih;
    const line = (ys2) => ys2.map((v, i) => (i ? "L" : "M") + X(P1.hours[i]).toFixed(1) + " " + Y(v).toFixed(1)).join("");
    const g = sv("g");
    [25, 50, 75, 100].forEach((v) => g.append(sv("line", { x1: L, x2: L + iw, y1: hair(Y(v)), y2: hair(Y(v)), class: "rs2-grid-l" })));
    g.append(sv("line", { x1: L, x2: L + iw, y1: hair(Y(0)), y2: hair(Y(0)), class: "rs2-base" }));
    [0, 25, 50, 75, 100].forEach((v) => g.append(sv("text", { x: L - 8, y: Y(v), "text-anchor": "end", "dominant-baseline": "central" }, String(v))));
    [0, 1, 2, 3, 4].forEach((h) => {
      g.append(sv("line", { x1: hair(X(h)), x2: hair(X(h)), y1: hair(Y(0)), y2: hair(Y(0)) + 4, class: "rs2-base" }));
      g.append(sv("text", { x: X(h), y: Y(0) + 17, "text-anchor": "middle" }, String(h)));
    });
    g.append(sv("text", { x: 0, y: 11, class: "rs2-axt" }, P1.yTitle), sv("text", { x: L + iw / 2, y: H - 5, "text-anchor": "middle", class: "rs2-axt rs2-axt--x" }, P1.xTitle));
    const up = P1.hi.map((v, i) => (i ? "L" : "M") + X(P1.hours[i]).toFixed(1) + " " + Y(v).toFixed(1)).join("");
    const down = P1.lo.map((v, i) => "L" + X(P1.hours[i]).toFixed(1) + " " + Y(v).toFixed(1)).reverse().join("");
    g.append(sv("path", { d: up + down + "Z", class: "rs2-band" }));
    P1.series.filter((s) => s.key !== "simon").forEach((s) => g.append(sv("path", { d: line(s.y), class: "rs2-ln " + lineClass(s.key) })));
    g.append(sv("path", { d: line(P1.run1), class: "rs2-ln rs2-ln--run" }));
    const simon = P1.series.find((s) => s.key === "simon");
    g.append(sv("path", { d: line(simon.y), class: "rs2-ln rs2-ln--simon" }));
    P1.series.forEach((s) => g.append(sv("circle", { cx: X(4), cy: Y(s.y[s.y.length - 1]), r: 4, class: "rs2-dot " + (s.key === "simon" ? "rs2-dot--simon" : "rs2-dot--ctx") })));
    svg1.prepend(g);
    const ys = ends.map((e) => ({ e, y: Y(e.s.y[e.s.y.length - 1]) })).sort((a, b) => a.y - b.y);
    for (let i = 1; i < ys.length; i++) if (ys[i].y - ys[i - 1].y < 17) {
      const mid = (ys[i].y + ys[i - 1].y) / 2;
      ys[i - 1].y = mid - 8.5;
      ys[i].y = mid + 8.5;
    }
    ys.forEach((o) => {
      o.e.t.setAttribute("x", X(4) + 12);
      o.e.t.setAttribute("y", o.y.toFixed(1));
    });
    M.forEach((m, i) => {
      markBtns[i].style.left = X(m.h).toFixed(1) + "px";
      markBtns[i].style.top = Y(m.y).toFixed(1) + "px";
    });
    const foot = H + 4, right = L + iw - 10, topMin = Y(80), wMax = 480, wMin = 340;
    const leftFor = (top) => Math.round(X(P1.hours[Math.max(0, P1.lo.findIndex((v) => Y(v) <= top - 12))])) + 4;
    const was = G ? G.block : null;
    G = { W, H, foot, right, block: narrow || W < 720 || always };
    if (!G.block) {
      plot1.classList.remove("is-block");
      let top = Math.round(Y(58)), fits = false, tall = 0;
      for (let k = 0; k < 6 && !fits && top >= topMin; k++) {
        G.left = leftFor(top);
        G.width = Math.min(wMax, right - G.left);
        if (G.width < wMin) break;
        tall = tallest();
        if (tall <= foot - top) fits = true;
        else top = foot - tall;
      }
      if (fits) {
        G.top = foot - tall;
        G.left = leftFor(G.top);
        G.width = Math.min(wMax, right - G.left);
        G.height = tall;
      } else G.block = true;
    }
    plot1.classList.toggle("is-block", G.block);
    if (was !== G.block) modeChanged();
    if (shown != null) fill(shown);
    place();
  }
  function drawP2() {
    const W = Math.round(stage2.clientWidth);
    if (!W) return;
    const H = clampInt(W * 0.5, 210, 250), L = 34, Tp = 28, B = 44, R = 12;
    const iw = W - L - R, ih = H - Tp - B, E = P2.edges, n = E.length - 1;
    svg2.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg2.setAttribute("width", W);
    svg2.setAttribute("height", H);
    svg2.textContent = "";
    const X = (s) => L + s / 130 * iw, Y = (v) => Tp + (1 - v / 102) * ih;
    const steps = (ys) => {
      let d = "M" + X(E[0]).toFixed(1) + " " + Y(ys[0]).toFixed(1);
      for (let i = 0; i < n; i++) d += "H" + X(E[i + 1]).toFixed(1) + (i < n - 1 ? "V" + Y(ys[i + 1]).toFixed(1) : "");
      return d;
    };
    const stepsBack = (ys) => {
      let d = "L" + X(E[n]).toFixed(1) + " " + Y(ys[n - 1]).toFixed(1);
      for (let i = n - 1; i >= 0; i--) d += "H" + X(E[i]).toFixed(1) + (i > 0 ? "V" + Y(ys[i - 1]).toFixed(1) : "");
      return d;
    };
    [25, 50, 75, 100].forEach((v) => svg2.append(sv("line", { x1: L, x2: L + iw, y1: hair(Y(v)), y2: hair(Y(v)), class: "rs2-grid-l" })));
    svg2.append(sv("line", { x1: L, x2: L + iw, y1: hair(Y(0)), y2: hair(Y(0)), class: "rs2-base" }));
    [0, 25, 50, 75, 100].forEach((v) => svg2.append(sv("text", { x: L - 8, y: Y(v), "text-anchor": "end", "dominant-baseline": "central" }, String(v))));
    [0, 64, 128].forEach((s) => {
      svg2.append(sv("line", { x1: hair(X(s)), x2: hair(X(s)), y1: hair(Y(0)), y2: hair(Y(0)) + 4, class: "rs2-base" }));
      svg2.append(sv("text", { x: X(s), y: Y(0) + 17, "text-anchor": "middle" }, String(s)));
    });
    svg2.append(sv("text", { x: 0, y: 11, class: "rs2-axt" }, P2.yTitle), sv("text", { x: L + iw / 2, y: H - 5, "text-anchor": "middle", class: "rs2-axt" }, P2.xTitle));
    const a = P2.isolated, b = P2.shared;
    svg2.append(sv("path", { d: steps(a.hi) + stepsBack(a.lo) + "Z", class: "rs2-band rs2-band--ctx" }), sv("path", { d: steps(b.hi) + stepsBack(b.lo) + "Z", class: "rs2-band" }));
    svg2.append(sv("path", { d: steps(a.y), class: "rs2-ln rs2-ln--ctx rs2-ln--dash" }), sv("path", { d: steps(b.y), class: "rs2-ln rs2-ln--simon" }));
    [[b, true], [a, false]].forEach(([s, strong]) => {
      const t = sv("text", { class: "rs2-end" + (strong ? " rs2-end--simon" : ""), x: X(E[n]), y: Y(s.hi[n - 1]) - 8, "text-anchor": "end" });
      t.append(vars(sv("tspan", { class: "rs2-end-n" }), s.name, true), sv("tspan", { class: "rs2-end-v", dx: 6 }, s.value));
      svg2.append(t);
    });
    const t0 = sv("text", { class: "rs2-end", x: X(E[1]) + 6, y: Y(b.y[0]), "dominant-baseline": "central" });
    t0.append(sv("tspan", { class: "rs2-end-v" }, P2.start));
    svg2.append(t0);
  }
  let hover = null, focus = null, pin = null, shown = null;
  let rov = 0, zoom = false, quiet = false, spoken = false;
  const over = () => !!G && !G.block;
  const want = () => over() && hover != null ? hover : focus != null ? focus : pin;
  const setRov = (k) => {
    rov = k;
    markBtns.forEach((b, j) => {
      b.tabIndex = j === k ? 0 : -1;
    });
  };
  function fill(i, dry) {
    const m = M[i];
    cNum.textContent = String(m.n);
    cGroup.textContent = m.group;
    cFamily.textContent = m.family;
    cId.textContent = m.id;
    cCount.textContent = m.n + " / " + N;
    setQuote(cQuoteP, quoted(m));
    cChangedText.nodeValue = nb(m.changed);
    cAlso.hidden = !m.also;
    if (m.also) {
      cAlsoLab.textContent = m.also.label;
      cAlsoId.textContent = m.also.id;
      setQuote(cAlsoQ, quoted(m.also));
    }
    card.classList.toggle("has-pic", !!m.pic);
    cPic.hidden = !m.pic;
    cThumb.textContent = "";
    cZoomBtn.textContent = "";
    if (m.pic) {
      const im = el("img");
      im.width = m.pic.w;
      im.height = m.pic.h;
      im.alt = m.pic.alt;
      im.decoding = "sync";
      if (!dry) im.src = m.pic.src;
      cThumb.append(im);
      cThumb.setAttribute("aria-label", T.enlarge + ": " + m.pic.lead);
      cLead.textContent = m.pic.lead;
    }
    card.setAttribute("aria-label", "Lesson " + m.n + " of " + N);
    bPrev.setAttribute("aria-disabled", String(i === 0));
    bNext.setAttribute("aria-disabled", String(i === N - 1));
    setZoom(false);
  }
  function setZoom(on) {
    const m = shown != null ? M[shown] : null;
    zoom = !!(on && m && m.pic);
    card.classList.toggle("is-zoom", zoom);
    cText.hidden = zoom;
    cZoom.hidden = !zoom;
    cThumb.setAttribute("aria-expanded", String(zoom));
    cZoomBtn.textContent = "";
    if (zoom) {
      const f = m.pic.full, im = el("img");
      im.width = f.w;
      im.height = f.h;
      im.alt = m.pic.alt;
      im.decoding = "sync";
      im.src = f.src;
      cZoomBtn.append(im);
      cZoomLead.textContent = m.pic.lead + ".";
      cZoomText.nodeValue = m.pic.cap;
    }
  }
  function place() {
    if (!G) return;
    if (G.block) {
      card.style.left = card.style.top = card.style.width = card.style.minHeight = "";
      card.style.removeProperty("--rs2-zoom-h");
      return;
    }
    if (shown == null) return;
    card.style.width = G.width + "px";
    card.style.left = G.left + "px";
    card.style.minHeight = "";
    if (zoom) {
      card.style.setProperty("--rs2-zoom-h", "96px");
      const rest = card.offsetHeight - cZoomBtn.offsetHeight;
      card.style.setProperty("--rs2-zoom-h", Math.max(96, Math.floor(G.height - rest)) + "px");
    }
    const h = Math.min(G.height, card.offsetHeight);
    let top = G.foot - h;
    if (hover != null && pin == null && focus == null) {
      const edge = window.innerHeight - 12 - stage1.getBoundingClientRect().top;
      if (edge < top + h) top = Math.max(G.foot - G.height, Math.round(edge - h));
    }
    card.style.top = top + "px";
  }
  function tallest() {
    const was = card.hidden, keep = shown;
    let h = 0;
    card.style.visibility = "hidden";
    card.hidden = false;
    card.style.minHeight = "";
    card.style.top = "0";
    card.style.left = G.left + "px";
    card.style.width = G.width + "px";
    shown = null;
    for (let i = 0; i < N; i++) {
      fill(i, true);
      h = Math.max(h, card.offsetHeight);
    }
    shown = keep;
    card.hidden = was;
    card.style.visibility = "";
    return Math.ceil(h);
  }
  function modeChanged() {
    hover = null;
    if (G.block) {
      if (pin == null) pin = focus != null ? focus : 0;
      setRov(pin);
    } else if (focus == null) pin = null;
    plot1.classList.toggle("has-lesson", G.block);
  }
  function sync() {
    const i = want(), changed = i !== shown;
    if (changed) {
      shown = i;
      markBtns.forEach((b, k) => {
        b.setAttribute("aria-expanded", String(k === i));
        if (k === i) b.setAttribute("aria-describedby", "rs2-card-text");
        else b.removeAttribute("aria-describedby");
      });
      if (i == null) card.hidden = true;
      else {
        fill(i);
        card.hidden = false;
      }
    }
    if (i == null || document.activeElement === markBtns[i]) live.textContent = "";
    else if (changed && spoken) live.textContent = "Lesson " + M[i].n + " of " + N + ": " + M[i].group + ", " + M[i].family;
    stage1.classList.toggle("has-card", i != null && over());
    plot1.classList.toggle("has-card", i != null && over());
    plot1.classList.toggle("has-ex-card", i != null && over() && M[i].n === P1.example.n);
    place();
  }
  const close = () => {
    hover = null;
    pin = null;
    focus = null;
    sync();
  };
  const reveal = () => {
    if (over() && shown != null) card.scrollIntoView({ block: "nearest" });
  };
  const back = (i) => {
    quiet = true;
    markBtns[i].focus({ preventScroll: true });
    quiet = false;
  };
  const nearest = (e) => {
    let k = 0, best = Infinity;
    markBtns.forEach((o, j) => {
      const r = o.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY);
      if (d < best) {
        best = d;
        k = j;
      }
    });
    return k;
  };
  markBtns.forEach((b, i) => {
    b.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse" && over()) {
        spoken = true;
        hover = i;
        warm();
        sync();
      }
    });
    b.addEventListener("click", (e) => {
      spoken = true;
      const k = e.detail > 0 ? nearest(e) : i;
      if (k !== i) {
        quiet = true;
        markBtns[k].focus({ preventScroll: true });
        quiet = false;
      }
      setRov(k);
      warm();
      if (over() && pin === k) {
        close();
        return;
      }
      pin = k;
      if (over() && hover != null) hover = k;
      sync();
      reveal();
    });
    b.addEventListener("focus", () => {
      setRov(i);
      if (!quiet && b.matches(":focus-visible")) {
        spoken = true;
        focus = i;
        if (!over()) pin = i;
        warm();
        sync();
        reveal();
      }
    });
    b.addEventListener("blur", (e) => {
      if (focus !== i) return;
      const to = e.relatedTarget;
      if (to && card.contains(to)) {
        pin = i;
        focus = null;
        sync();
        return;
      }
      focus = null;
      if (!(to && marksBox.contains(to))) sync();
    });
    b.addEventListener("keydown", (e) => {
      const k = e.key;
      const to = k === "ArrowRight" || k === "ArrowDown" ? Math.min(N - 1, i + 1) : k === "ArrowLeft" || k === "ArrowUp" ? Math.max(0, i - 1) : k === "Home" ? 0 : k === "End" ? N - 1 : -1;
      if (to >= 0) {
        e.preventDefault();
        spoken = true;
        if (pin != null) pin = to;
        markBtns[to].focus();
        if (!markBtns[to].matches(":focus-visible")) {
          focus = to;
          sync();
          reveal();
        }
      }
    });
  });
  stage1.addEventListener("pointerleave", (e) => {
    if (e.pointerType === "mouse" && hover != null) {
      hover = null;
      sync();
    }
  });
  card.addEventListener("pointerdown", () => {
    if (over() && shown != null) {
      pin = shown;
      hover = shown;
    }
  });
  bClose.addEventListener("click", () => {
    const i = shown, inside = card.contains(document.activeElement);
    close();
    if (inside && i != null) back(i);
  });
  const stepTo = (d) => {
    if (shown == null) return;
    const k = shown + d;
    if (k < 0 || k >= N) return;
    spoken = true;
    pin = k;
    focus = null;
    setRov(k);
    sync();
  };
  bPrev.addEventListener("click", () => stepTo(-1));
  bNext.addEventListener("click", () => stepTo(1));
  cThumb.addEventListener("click", () => {
    const f = document.activeElement === cThumb;
    setZoom(true);
    place();
    if (f) cZoomBtn.focus({ preventScroll: true });
  });
  cZoomBtn.addEventListener("click", () => {
    const f = document.activeElement === cZoomBtn;
    setZoom(false);
    place();
    if (f) cThumb.focus({ preventScroll: true });
  });
  card.addEventListener("focusout", (e) => {
    const to = e.relatedTarget;
    if (pin == null || !over() || !to || card.contains(to) || marksBox.contains(to)) return;
    pin = null;
    sync();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && zoom && !over()) {
      const a = document.activeElement;
      if (a && a !== document.body && !card.contains(a) && !marksBox.contains(a)) return;
      const f = a === cZoomBtn;
      e.preventDefault();
      setZoom(false);
      place();
      if (f) cThumb.focus({ preventScroll: true });
      return;
    }
    if (e.key !== "Escape" || shown == null || !over()) return;
    const i = shown, inside = card.contains(document.activeElement);
    e.preventDefault();
    close();
    if (inside) back(i);
  });
  document.addEventListener("pointerdown", (e) => {
    if (shown == null || !over() || card.contains(e.target) || marksBox.contains(e.target)) return;
    hover = null;
    pin = null;
    sync();
  });
  let warmed = false;
  const kept = [];
  function warm() {
    if (warmed) return;
    warmed = true;
    M.forEach((m) => {
      if (m.pic) {
        const im = new Image();
        im.src = m.pic.src;
        kept.push(im);
      }
    });
  }
  if (document.readyState === "complete") warm();
  else window.addEventListener("load", warm, { once: true });
  const fulls = /* @__PURE__ */ new Map();
  const askFull = () => {
    const m = shown != null ? M[shown] : null;
    if (m && m.pic && !fulls.has(m.n)) {
      const im = new Image();
      im.src = m.pic.full.src;
      fulls.set(m.n, im);
    }
  };
  ["pointerenter", "pointerdown", "focus"].forEach((t) => cThumb.addEventListener(t, askFull));
  let w1 = 0, w2 = 0;
  const redraw = (force) => {
    const a = Math.round(stage1.clientWidth), b = Math.round(stage2.clientWidth);
    if (force || a !== w1) {
      w1 = a;
      drawP1();
      sync();
    }
    if (force || b !== w2) {
      w2 = b;
      drawP2();
    }
  };
  redraw(true);
  let due = 0;
  const later = () => {
    if (!due && (Math.round(stage1.clientWidth) !== w1 || Math.round(stage2.clientWidth) !== w2)) due = requestAnimationFrame(() => {
      due = 0;
      redraw(false);
    });
  };
  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver(later);
    ro.observe(stage1);
    ro.observe(stage2);
  } else window.addEventListener("resize", later);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => redraw(true));
})();
