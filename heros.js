(function() {
  "use strict";
  var root = document.getElementById("heros");
  if (!root || !root.querySelector(".hs2")) return;
  var M2 = "media/heros/";
  var SIDE = "Left: HERO-S. Right: SONIC with its official interface. The same reference and camera.";
  var FILMS = { far: { title: "FAR, written by walking", lanes: "Top: HERO-S; bottom: SONIC (official interface), same reference and camera. Ink is laid only where a walk stays inside the letters; the outline is the target, the dashed line the planned route.", truth: M2 + "far_letters_true", odom: M2 + "far_letters_odom" }, gen: { title: "Long walking route 1", lanes: SIDE, truth: M2 + "long_gen_true", odom: M2 + "long_gen_odom" }, route: { title: "Long walking route 2", lanes: SIDE, truth: M2 + "long_route_true", odom: M2 + "long_route_odom" }, push: { title: "Pushed while standing", lanes: SIDE, truth: M2 + "push_true", odom: M2 + "push_odom" }, ee: { title: "An end-effector held at a world target", lanes: SIDE, truth: M2 + "ee_true" } };
  var ROOTS = [["truth", "Ground-truth root"], ["odom", "Estimated odometry"]];
  var row = root.querySelector(".hs2-row");
  var prev = root.querySelector('.hs2-navbtn[data-dir="-1"]'), next = root.querySelector('.hs2-navbtn[data-dir="1"]');
  function step() {
    var c = row.querySelector(".hs2-card");
    if (!c) return row.clientWidth;
    var gap = parseFloat(getComputedStyle(row).columnGap) || 0;
    var k = row.closest(".dk-on") && row.clientWidth ? row.getBoundingClientRect().width / row.clientWidth : 1;
    return c.getBoundingClientRect().width / k + gap;
  }
  function sync() {
    var max = row.scrollWidth - row.clientWidth - 2;
    if (prev) prev.disabled = row.scrollLeft <= 2;
    if (next) next.disabled = row.scrollLeft >= max;
  }
  [prev, next].forEach(function(b) {
    if (!b) return;
    b.addEventListener("click", function() {
      row.scrollBy({ left: Number(b.getAttribute("data-dir")) * step(), behavior: "smooth" });
    });
  });
  row.addEventListener("scroll", function() {
    window.requestAnimationFrame(sync);
  }, { passive: true });
  window.addEventListener("resize", sync);
  sync();
  function variantName(f, r) {
    return r === "odom" && f.odom ? f.odom : f.truth;
  }
  function rootSwitch(f, video, onChange) {
    var g = document.createElement("div");
    g.className = "hs2-lbseg";
    g.setAttribute("role", "group");
    g.setAttribute("aria-label", "Root input of HERO-S");
    ROOTS.forEach(function(rr, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = rr[1];
      b.setAttribute("aria-pressed", i === 0 ? "true" : "false");
      b.setAttribute("data-root", rr[0]);
      b.addEventListener("click", function(e) {
        e.stopPropagation();
        if (b.getAttribute("aria-pressed") === "true") return;
        Array.prototype.forEach.call(g.querySelectorAll("button"), function(x) {
          x.setAttribute("aria-pressed", x === b ? "true" : "false");
        });
        var t = video.currentTime || 0, playing = !video.paused, n = variantName(f, rr[0]);
        video.poster = n + ".jpg";
        video.src = n + ".mp4";
        video.load();
        video.addEventListener("loadedmetadata", function once() {
          video.removeEventListener("loadedmetadata", once);
          try {
            video.currentTime = Math.min(t, (video.duration || t) - 0.05);
          } catch (_) {
          }
          if (playing) video.play().catch(function() {
          });
        });
        if (onChange) onChange(rr[0]);
      });
      g.appendChild(b);
    });
    return g;
  }
  var dlg = null, vid = null, capEl = null, segHolder = null, resume = [], opener = null;
  function build() {
    dlg = document.createElement("dialog");
    dlg.className = "hs2-dlg";
    dlg.setAttribute("aria-label", "Film viewer");
    var fig = document.createElement("figure");
    fig.className = "hs2-dlg-box";
    var stage = document.createElement("div");
    stage.className = "hs2-dlg-stage";
    vid = document.createElement("video");
    vid.controls = true;
    vid.playsInline = true;
    vid.muted = true;
    vid.preload = "auto";
    stage.appendChild(vid);
    capEl = document.createElement("figcaption");
    capEl.className = "hs2-dlg-cap";
    segHolder = document.createElement("div");
    segHolder.className = "hs2-dlg-segs";
    fig.appendChild(stage);
    fig.appendChild(capEl);
    fig.appendChild(segHolder);
    var x = document.createElement("button");
    x.type = "button";
    x.className = "hs2-dlg-close";
    x.setAttribute("aria-label", "Close viewer");
    x.innerHTML = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m3.5 3.5 9 9m0-9-9 9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
    dlg.appendChild(fig);
    dlg.appendChild(x);
    document.body.appendChild(dlg);
    x.addEventListener("click", function() {
      dlg.close();
    });
    dlg.addEventListener("click", function(e) {
      if (e.target === dlg) dlg.close();
    });
    dlg.addEventListener("close", function() {
      vid.pause();
      vid.removeAttribute("src");
      vid.load();
      document.documentElement.classList.remove("hs2-lb-open");
      resume.forEach(function(v) {
        v.play().catch(function() {
        });
      });
      resume = [];
      if (opener && opener.focus) {
        try {
          opener.focus({ preventScroll: true });
        } catch (_) {
          opener.focus();
        }
      }
    });
  }
  function openTheater(f, trigger) {
    if (!dlg) build();
    opener = trigger || document.activeElement;
    resume = Array.prototype.filter.call(document.querySelectorAll("main video"), function(v) {
      return !v.paused && !v.ended;
    });
    resume.forEach(function(v) {
      v.pause();
    });
    var n = variantName(f, "truth");
    vid.poster = n + ".jpg";
    vid.src = n + ".mp4";
    vid.load();
    capEl.textContent = f.title + ". " + f.lanes;
    segHolder.innerHTML = "";
    if (f.odom) segHolder.appendChild(rootSwitch(f, vid));
    document.documentElement.classList.add("hs2-lb-open");
    if (!dlg.open) dlg.showModal();
    vid.play().catch(function() {
    });
  }
  Array.prototype.forEach.call(root.querySelectorAll(".hs2-card[data-film]"), function(card) {
    var key = card.getAttribute("data-film"), f = FILMS[key], b = card.querySelector(".hs2-open");
    if (!f || !b) return;
    var t = card.querySelector(".hs2-card-title"), c = card.querySelector(".hs2-card-cap");
    if (t) {
      t.id = "hs2-" + key + "-t";
      b.setAttribute("aria-labelledby", t.id);
    }
    if (c) {
      c.id = "hs2-" + key + "-c";
      b.setAttribute("aria-describedby", c.id);
    }
    b.addEventListener("click", function() {
      openTheater(f, b);
    });
  });
  var plot = root.querySelector(".hs2-dots-plot"), tip = plot && plot.querySelector(".hs2-tip");
  if (plot && tip) {
    var cur = null;
    var show = function(c) {
      if (cur === c) return;
      if (cur) cur.classList.remove("is-on");
      cur = c;
      c.classList.add("is-on");
      if (window.__hs2hl) window.__hs2hl.set(c.getAttribute("data-k"));
      tip.textContent = "";
      var v = document.createElement("b");
      v.textContent = c.getAttribute("data-v") + "%";
      var t = document.createElement("span");
      t.className = "hs2-tip-k hs2-tip-k--" + c.getAttribute("data-k");
      t.textContent = c.getAttribute("data-t");
      var su = document.createElement("small");
      su.textContent = c.getAttribute("data-s").replace("&amp;", "&");
      tip.appendChild(v);
      tip.appendChild(t);
      tip.appendChild(su);
      tip.hidden = false;
      var pb = plot.getBoundingClientRect(), cb = c.getBoundingClientRect();
      var k = plot.closest(".dk-on") && plot.offsetWidth ? pb.width / plot.offsetWidth : 1;
      var x = (cb.left + cb.width / 2 - pb.left) / k, y = (cb.top - pb.top) / k;
      var hw = tip.offsetWidth / 2 + 6, lo = Math.max(70, hw - pb.left / k), hi = Math.min(pb.width / k - 70, (document.documentElement.clientWidth - pb.left) / k - hw);
      tip.style.left = (lo <= hi ? Math.max(lo, Math.min(hi, x)) : (lo + hi) / 2) + "px";
      tip.style.top = y + "px";
    };
    var hide = function() {
      if (cur) cur.classList.remove("is-on");
      cur = null;
      tip.hidden = true;
      if (window.__hs2hl) window.__hs2hl.set(null);
    };
    var nearest = function(e) {
      var svgs = plot.querySelectorAll(".hs2-dots-svg"), s = null;
      for (var i = 0; i < svgs.length; i++) {
        if (svgs[i].getBoundingClientRect().height > 0) {
          s = svgs[i];
          break;
        }
      }
      var m = s && s.getScreenCTM && s.getScreenCTM();
      if (!m) return null;
      var p = s.createSVGPoint();
      p.x = e.clientX;
      p.y = e.clientY;
      p = p.matrixTransform(m.inverse());
      var r = parseFloat(s.getAttribute("data-catch")) || 15, best = null, bd = r * r;
      var cs = s.querySelectorAll(".hs2-dots-hits circle");
      for (var j = 0; j < cs.length; j++) {
        var dx = cs[j].cx.baseVal.value - p.x, dy = cs[j].cy.baseVal.value - p.y, d2 = dx * dx + dy * dy;
        if (d2 <= bd) {
          bd = d2;
          best = cs[j];
        }
      }
      return best;
    };
    var track = function(e) {
      var c = nearest(e);
      if (c) show(c);
      else hide();
    };
    plot.addEventListener("pointermove", track);
    plot.addEventListener("pointerdown", track);
    plot.addEventListener("pointerleave", hide);
  }
  var cdf = root.querySelector(".hs2-cdf");
  if (cdf) {
    var SVGNS = "http://www.w3.org/2000/svg";
    var cbox = cdf.querySelector(".hs2-cdf-plot"), ctip = cdf.querySelector(".hs2-tip");
    var cbtn = [].slice.call(cdf.querySelectorAll(".hs2-seg button"));
    var cdata = null, csuite = null, cpts = [], chot = null, clast = "";
    var mk = function(name, attrs, parent) {
      var e = document.createElementNS(SVGNS, name);
      for (var k in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, k)) e.setAttribute(k, attrs[k]);
      }
      if (parent) parent.appendChild(e);
      return e;
    };
    var cm = function(v) {
      return (v >= 100 ? v.toFixed(0) : v.toFixed(1)) + " cm";
    };
    var tick = function(v) {
      return v < 1 ? String(v) : v.toFixed(0);
    };
    var cdraw = function() {
      if (!cdata || !csuite) return;
      var W = Math.round(cbox.clientWidth), H = Math.round(cbox.clientHeight);
      if (W < 120 || H < 120) return;
      var key = csuite.key + ":" + W + "x" + H;
      if (key === clast) return;
      clast = key;
      var ds = 1, dsvg = cdf.parentNode.querySelector(".hs2-dots-svg--wide");
      if (dsvg && dsvg.getBoundingClientRect().height > 0 && Math.abs(dsvg.getBoundingClientRect().top - cdf.getBoundingClientRect().top) < 2) {
        ds = dsvg.getBoundingClientRect().width / (cbox.closest(".dk-on") ? cbox.getBoundingClientRect().width / W || 1 : 1) / 860;
      }
      var L = 52, R = 14, T = 8, B = 49 * ds, BT = 22 * ds, BA = 5 * ds;
      var x0 = L, x1 = W - R, y0 = H - B, y1 = T + 16;
      var lo = Math.log(csuite.x[0]), hi = Math.log(csuite.x[1]);
      var X = function(v) {
        return x0 + (x1 - x0) * (Math.log(Math.max(v, 1e-4)) - lo) / (hi - lo);
      };
      var Y = function(p) {
        return y0 - (y0 - y1) * p / 100;
      };
      cbox.textContent = "";
      var s = mk("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "img", "aria-label": csuite.name + ": CDF, the share of episodes within each " + csuite.metric + " (cm, log scale), " + cdata.trackers.filter(function(k) {
        return csuite.rows[k.key];
      }).length + " trackers" });
      var cid = "hs2-cdf-clip-" + csuite.key;
      var cp = mk("clipPath", { id: cid }, mk("defs", {}, s));
      mk("rect", { x: x0, y: y1 - 6, width: x1 - x0, height: y0 - y1 + 12 }, cp);
      mk("rect", { "class": "hs2-cdf-band", x: x0 - 8, y: T - 4, width: x1 - x0 + 16, height: y0 - T + 13, rx: 5 }, s);
      var g = mk("g", { "class": "hs2-cdf-grid" }, s), t = mk("g", { "class": "hs2-cdf-ticks" }, s);
      [0, 25, 50, 75, 100].forEach(function(p) {
        mk("line", { "class": p === 0 ? "is-base" : "", x1: x0 - 4, y1: Y(p), x2: x1, y2: Y(p) }, g);
        mk("text", { x: x0 - 9, y: Y(p) + 4, "text-anchor": "end" }, t).textContent = p + (p === 100 ? "%" : "");
      });
      csuite.ticks.forEach(function(v) {
        var x = X(v);
        mk("line", { x1: x, y1, x2: x, y2: y0 }, g);
        mk("text", { x, y: H - BT, "text-anchor": "middle" }, t).textContent = tick(v);
      });
      var ax = mk("text", { "class": "hs2-cdf-axt", x: (x0 + x1) / 2, y: H - BA, "text-anchor": "middle" }, t);
      ax.textContent = csuite.metric.charAt(0).toUpperCase() + csuite.metric.slice(1) + " (cm, log scale)";
      mk("text", { "class": "hs2-cdf-axt", transform: "translate(13 " + (y0 + y1) / 2 + ") rotate(-90)", "text-anchor": "middle" }, t).textContent = "Share of episodes (CDF)";
      if (csuite.thr) {
        var th = mk("g", { "class": "hs2-cdf-thr" }, s), xt = X(csuite.thr);
        mk("line", { x1: xt, y1: y1 - 14, x2: xt, y2: y0 }, th);
        mk("text", { x: xt + 5, y: y1 - 5, "text-anchor": "start" }, th).textContent = "≤ " + csuite.thr + " cm";
      }
      var cg = mk("g", { "class": "hs2-cdf-curves", "clip-path": "url(#" + cid + ")" }, s);
      cpts = [];
      var order = cdata.trackers.filter(function(k) {
        return k.key !== "heros";
      }).concat(cdata.trackers.filter(function(k) {
        return k.key === "heros";
      }));
      order.forEach(function(k) {
        var r = csuite.rows[k.key], d = "";
        if (!r) return;
        for (var p = 0; p <= 100; p++) {
          var x = X(r.q[p]), y = Y(p), xc = Math.min(Math.max(x, x0 - 1), x1 + 1);
          d += (p ? "L" : "M") + xc.toFixed(1) + " " + y.toFixed(1);
          if (x >= x0 - 0.5 && x <= x1 + 0.5) cpts.push({ x, y, p, v: r.q[p], k, r });
        }
        var a = { d, "class": "k-" + k.key, stroke: k.color, "stroke-width": k.width };
        if (k.dash) a["stroke-dasharray"] = k.dash;
        mk("path", a, cg);
      });
      hs2Meds(s, function(kk) {
        return csuite.rows[kk];
      }, X, Y, order.map(function(k) {
        return k.key;
      }));
      chot = mk("g", { "class": "hs2-cdf-hot" }, s);
      cbox.appendChild(s);
      ctip.hidden = true;
      if (window.__hs2hl) window.__hs2hl.raise();
    };
    var chide = function() {
      if (chot) chot.textContent = "";
      ctip.hidden = true;
      if (window.__hs2hl) window.__hs2hl.set(null);
    };
    var ctrack = function(e) {
      if (!cpts.length) return;
      var b = cbox.getBoundingClientRect(), kz = cbox.closest(".dk-on") && cbox.clientWidth ? b.width / cbox.clientWidth : 1;
      var px = (e.clientX - b.left) / kz, py = (e.clientY - b.top) / kz, best = null, bd = 18 * 18;
      for (var i = 0; i < cpts.length; i++) {
        var dx = cpts[i].x - px, dy = cpts[i].y - py, d2 = dx * dx + dy * dy;
        if (d2 < bd) {
          bd = d2;
          best = cpts[i];
        }
      }
      if (!best) {
        chide();
        return;
      }
      if (window.__hs2hl) window.__hs2hl.set(best.k.key);
      chot.textContent = "";
      mk("circle", { cx: best.x, cy: best.y, r: best.k.key === "heros" ? 4.4 : 3.8, fill: best.k.color, "class": "k-" + best.k.key }, chot);
      ctip.textContent = "";
      var v = document.createElement("b");
      v.textContent = cm(best.v);
      var n = document.createElement("span");
      n.textContent = best.k.name + " · " + best.p + "% of episodes";
      var sm = document.createElement("small");
      sm.textContent = "median " + cm(best.r.p50) + " · p75 " + cm(best.r.p75) + " · p95 " + cm(best.r.p95);
      ctip.appendChild(v);
      ctip.appendChild(n);
      ctip.appendChild(sm);
      ctip.hidden = false;
      var cb = cdf.getBoundingClientRect();
      var chw = ctip.offsetWidth / 2 + 6, clo = Math.max(110, chw - cb.left / kz), chi = Math.min(cb.width / kz - 110, (document.documentElement.clientWidth - cb.left) / kz - chw);
      ctip.style.left = (clo <= chi ? Math.max(clo, Math.min(chi, (b.left - cb.left) / kz + best.x)) : (clo + chi) / 2) + "px";
      ctip.style.top = (b.top - cb.top) / kz + best.y + "px";
    };
    cbox.addEventListener("pointermove", ctrack);
    cbox.addEventListener("pointerdown", ctrack);
    cbox.addEventListener("pointerleave", chide);
    var cpick = function(k) {
      cbtn.forEach(function(b) {
        b.setAttribute("aria-pressed", b.getAttribute("data-suite") === k ? "true" : "false");
      });
      if (!cdata) return;
      for (var i = 0; i < cdata.suites.length; i++) {
        if (cdata.suites[i].key === k) csuite = cdata.suites[i];
      }
      clast = "";
      cdraw();
    };
    cbtn.forEach(function(b) {
      b.addEventListener("click", function() {
        cpick(b.getAttribute("data-suite"));
      });
    });
    var cstart = cbtn.filter(function(b) {
      return b.getAttribute("aria-pressed") === "true";
    })[0] || cbtn[0];
    fetch(cdf.getAttribute("data-src")).then(function(r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    }).then(function(d) {
      cdata = d;
      cpick(cstart ? cstart.getAttribute("data-suite") : d.suites[0].key);
    }).catch(function() {
      cbox.textContent = "";
      var m = document.createElement("p");
      m.className = "hs2-cdf-msg";
      m.textContent = "The error distributions could not be loaded.";
      cbox.appendChild(m);
    });
    if (window.ResizeObserver) new ResizeObserver(function() {
      cdraw();
    }).observe(cbox);
    else window.addEventListener("resize", function() {
      cdraw();
    });
  }
  (function() {
    var fig = root.querySelector(".hs2-dots");
    if (!fig) return;
    var KEYS = ["heros", "sonic10", "sonic11", "holog", "holo5", "holol", "scale", "metatron", "hgpt", "scenebot", "anchor1", "hero", "gac"];
    var on = null, pin = null;
    function raise() {
      if (!on) return;
      Array.prototype.forEach.call(fig.querySelectorAll(".hs2-cdf-curves, .hs2-cdf-meds, .hs2-dots-marks"), function(g) {
        Array.prototype.forEach.call(g.querySelectorAll(":scope > .k-" + on), function(e) {
          g.appendChild(e);
        });
      });
    }
    function hl(k) {
      k = KEYS.indexOf(k) >= 0 ? k : null;
      if (k === on) return;
      on = k;
      if (k) fig.setAttribute("data-hl", k);
      else fig.removeAttribute("data-hl");
      raise();
    }
    window.__hs2hl = { set: hl, raise, get: function() {
      return on;
    } };
    Array.prototype.forEach.call(fig.querySelectorAll(".hs2-dots-svg"), function(svg) {
      var hits = Array.prototype.map.call(svg.querySelectorAll(".hs2-dots-hits circle[data-k]"), function(c) {
        return { x: +c.getAttribute("cx"), y: +c.getAttribute("cy"), k: c.getAttribute("data-k") };
      });
      var centre = function(e) {
        if (e.tagName === "circle") return [+e.getAttribute("cx"), +e.getAttribute("cy")];
        var p = (e.getAttribute("points") || "").trim().split(/[\s,]+/).map(Number), sx = 0, sy = 0, n = p.length / 2;
        for (var i = 0; i < p.length; i += 2) {
          sx += p[i];
          sy += p[i + 1];
        }
        return n ? [sx / n, sy / n] : null;
      };
      Array.prototype.forEach.call(svg.querySelectorAll(".hs2-dots-marks > *"), function(e) {
        var c = centre(e);
        if (!c) return;
        var best = null, bd = 9;
        hits.forEach(function(h) {
          var d = (h.x - c[0]) * (h.x - c[0]) + (h.y - c[1]) * (h.y - c[1]);
          if (d < bd) {
            bd = d;
            best = h;
          }
        });
        if (best) e.classList.add("k-" + best.k);
      });
      Array.prototype.forEach.call(svg.querySelectorAll(".hs2-trk-stems line"), function(e) {
        e.classList.add("k-heros");
      });
    });
    Array.prototype.forEach.call(fig.querySelectorAll(".hs2-trk-legend li[data-k], .hs2-cmp-table tr[data-k]"), function(el) {
      var k = el.getAttribute("data-k");
      el.addEventListener("mouseenter", function() {
        hl(k);
      });
      el.addEventListener("mouseleave", function() {
        hl(pin);
      });
      el.addEventListener("focusin", function() {
        pin = k;
        hl(k);
      });
      el.addEventListener("focusout", function() {
        pin = null;
        hl(null);
      });
    });
  })();
  function hs2Meds(svg, rowsOf, X, Y, keys) {
    var leg = root.querySelector(".hs2-trk-legend");
    if (!leg || !svg) return;
    var g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("class", "hs2-cdf-meds");
    g.setAttribute("aria-hidden", "true");
    keys.forEach(function(k) {
      var r = rowsOf(k), li = leg.querySelector('li[data-k="' + k + '"]');
      if (!r || !li) return;
      var x = X(r.p50 != null ? r.p50 : r.q[50]), y = Y(50);
      var m = document.createElementNS("http://www.w3.org/2000/svg", "g");
      m.setAttribute("class", "k-" + k);
      m.setAttribute("transform", "translate(" + (x - 14).toFixed(1) + " " + (y - 9).toFixed(1) + ")");
      Array.prototype.forEach.call(li.querySelectorAll("svg > polygon, svg > circle"), function(e) {
        m.appendChild(e.cloneNode(true));
      });
      g.appendChild(m);
    });
    svg.appendChild(g);
  }
  var real = window.HEROS_REAL_FILMS || [];
  var block = root.querySelector(".hs2-real");
  if (block && !real.some(function(r) {
    return r && r.src;
  })) block.hidden = true;
  Array.prototype.forEach.call(root.querySelectorAll(".hs2-real [data-slot]"), function(fig, i) {
    var r = real[i];
    if (!r || !r.src) {
      fig.hidden = true;
      return;
    }
    var slot = fig.querySelector(".hs2-slot");
    slot.classList.remove("is-empty");
    slot.innerHTML = "";
    var v = document.createElement("video");
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.preload = "none";
    v.controls = true;
    if (r.poster) v.poster = r.poster;
    v.src = r.src;
    slot.appendChild(v);
    var cap = fig.querySelector("figcaption");
    if (cap && r.caption) cap.textContent = r.caption;
  });
})();
