(function() {
  "use strict";
  var BASE = "https://huggingface.co/datasets/RunpeiDong/SIMON-project-page/resolve/main/";
  var MOVED = new Map(Object.entries({ "al/book/media/book_1920.mp4": [1920, 1080, 29.97, 1389532], "al/book/media/book_4k.mp4": [3840, 2160, 29.97, 3484129], "al/book/media/book_head.mp4": [848, 240, 29.97, 786041], "al/flower/media/flower_1920.mp4": [1920, 1080, 29.97, 700880], "al/flower/media/flower_4k.mp4": [3840, 2160, 29.97, 1607901], "al/flower/media/flower_head.mp4": [848, 240, 29.97, 534414], "al/fridge/media/fridge_1920.mp4": [1920, 1080, 29.97, 2101374], "al/fridge/media/fridge_4k.mp4": [3840, 2160, 29.97, 5125115], "al/fridge/media/fridge_head.mp4": null, "al/snack/media/snack_1920.mp4": null, "al/snack/media/snack_1920_hdr.mp4": null, "al/snack/media/snack_4k.mp4": null, "al/snack/media/snack_4k_hdr.mp4": null, "al/snack/media/snack_head.mp4": null, "al/sweep/media/sweep_1920.mp4": [1920, 1080, 29.97, 735563], "al/sweep/media/sweep_4k.mp4": [3840, 2160, 29.97, 1667e3], "al/sweep/media/sweep_head.mp4": [848, 240, 29.97, 381376], "al/teacan/media/with_prior_1920.mp4": null, "al/teacan/media/with_prior_4k.mp4": [3840, 2160, 29.97, 4473801], "al/teacan/media/with_prior_head.mp4": [1272, 360, 29.97, 1334917], "al/teacan/media/without_prior_1920.mp4": [1920, 1080, 29.97, 2260923], "al/teacan/media/without_prior_4k.mp4": [3840, 2160, 29.97, 4980002], "al/teacan/media/without_prior_head.mp4": [1272, 360, 29.97, 1281597], "media/demos/al_six_tasks_4k.mp4": [3840, 2160, 29.97, 6819575], "media/demos/al_six_tasks_4k_hevc.mp4": null, "media/dit/exec_box.mp4": [1920, 1080, 30, 3097824], "media/dit/exec_crawl.mp4": [1920, 1080, 30, 2678182], "media/dit/exec_sofa.mp4": null, "media/dit/exec_sofa_c960.mp4": null, "media/film/simon_film.mp4": [3840, 2160, 29.97, 6038423], "media/gallery/box_carry/IMG_0756.mp4": [3840, 2160, 29.97, 7720655], "media/gallery/box_carry/IMG_0762.mp4": [3840, 2160, 30, 5273518], "media/gallery/box_carry/IMG_0767.mp4": null, "media/gallery/box_carry/IMG_0772.mp4": [3840, 2160, 30, 5724044], "media/gallery/box_carry/IMG_0779.mp4": [3840, 2160, 30, 6342534], "media/gallery/box_carry/IMG_0783.mp4": [3840, 2160, 30, 5822852], "media/gallery/box_carry/IMG_0790.mp4": [3840, 2160, 30, 5679181], "media/gallery/box_carry/IMG_0798.mp4": [3840, 2160, 30, 6281213], "media/gallery/box_carry/IMG_0801.mp4": [3840, 2160, 30, 6835585], "media/gallery/box_carry/IMG_0836.mp4": [3840, 2160, 30, 6657591], "media/gallery/box_carry/IMG_0850.mp4": [3840, 2160, 59.94, 7913285], "media/gallery/box_carry/IMG_0857.mp4": [3840, 2160, 59.94, 7542715], "media/gallery/box_carry/ball1.mp4": [3840, 2160, 30, 5814043], "media/gallery/box_carry/box1.mp4": [3840, 2160, 30, 6605518], "media/gallery/box_carry/box2.mp4": [3840, 2160, 30, 6402032], "media/gallery/box_carry/box3.mp4": [3840, 2160, 30, 6629954], "media/gallery/box_carry/box4.mp4": [3840, 2160, 30, 6579788], "media/gallery/box_carry/ft_ball_0051_t1.mp4": [3840, 2160, 29.97, 8992997], "media/gallery/box_carry/ft_ball_0051_t1_hdr.mp4": null, "media/gallery/box_carry/ft_bucket_0044_t1.mp4": [3840, 2160, 29.97, 6951279], "media/gallery/box_carry/ft_bucket_0044_t1_hdr.mp4": null, "media/gallery/box_carry/ft_tub_0053_t1.mp4": null, "media/gallery/box_carry/ft_tub_0053_t1_hdr.mp4": null, "media/gallery/box_carry/tf_box_0061_t1.mp4": [3840, 2160, 29.97, 9252859], "media/gallery/box_carry/tf_box_0061_t1_hdr.mp4": null, "media/gallery/box_carry/tub_1.mp4": [3840, 2160, 30, 5596040], "media/gallery/obstacle/1.mp4": [3840, 2160, 29.97, 5817006], "media/gallery/obstacle/4.mp4": [3840, 2160, 29.97, 5447616], "media/gallery/obstacle/5.mp4": [3840, 2160, 29.97, 4889260], "media/gallery/obstacle/6.mp4": [3840, 2160, 29.97, 5255173], "media/gallery/obstacle/7.mp4": [3840, 2160, 29.97, 5676658], "media/gallery/obstacle/8.mp4": [3840, 2160, 29.97, 5426562], "media/gallery/obstacle/9.mp4": [3840, 2160, 29.97, 4273986], "media/gallery/obstacle/IMG_0946.mp4": [3840, 2160, 29.97, 5485119], "media/gallery/obstacle/IMG_0954.mp4": [3840, 2160, 29.97, 5052578], "media/gallery/obstacle/IMG_0957.mp4": [3840, 2160, 29.97, 5937156], "media/gallery/obstacle/IMG_0958.mp4": [3840, 2160, 29.97, 6796861], "media/gallery/stairs_down/1.mp4": [3840, 2160, 29.97, 7023026], "media/gallery/stairs_down/10.mp4": [3840, 2160, 29.97, 7515047], "media/gallery/stairs_down/2.mp4": [3840, 2160, 29.97, 7804185], "media/gallery/stairs_down/8.mp4": [3840, 2160, 29.97, 7037391], "media/gallery/stairs_down/9.mp4": [3840, 2160, 29.97, 7623768], "media/gallery/stairs_up/10_blur.mp4": [3840, 2160, 29.97, 4598421], "media/gallery/stairs_up/11_blur.mp4": [3840, 2160, 29.97, 4433336], "media/gallery/stairs_up/12_blur.mp4": [3840, 2160, 29.97, 4710281], "media/gallery/stairs_up/3.mp4": [3840, 2160, 29.97, 6819592], "media/gallery/stairs_up/4.mp4": [3840, 2160, 29.97, 7536616], "media/gallery/stairs_up/5.mp4": [3840, 2160, 29.97, 7632286], "media/gallery/stairs_up/6.mp4": [3840, 2160, 29.97, 7076604], "media/gallery/stairs_up/7_blur.mp4": [3840, 2160, 29.97, 4795713], "media/gallery/stairs_up/8_blur.mp4": [3840, 2160, 29.97, 5005514], "media/gallery/stairs_up/9_blur.mp4": [3840, 2160, 29.97, 4748134], "media/hero/apartment_4k.mp4": [3840, 2160, 59.94, 13810130], "media/hero/apartment_4k_hevc.mp4": null, "media/hero/apartment_portrait.mp4": [1440, 2160, 59.94, 8407259], "media/hero/apartment_portrait_hevc.mp4": null, "media/hero/ego_rgb.mp4": null, "media/hero/walk_person_1_4k.mp4": [3840, 2160, 59.94, 12876007], "media/heros/ee_true.mp4": [1920, 1080, 30, 2125227], "media/heros/far_letters_odom.mp4": [1920, 1080, 30, 2830857], "media/heros/far_letters_true.mp4": [1920, 1080, 30, 2874072], "media/heros/hdzw_1080.mp4": [1920, 1080, 30, 3709617], "media/heros/long_gen_odom.mp4": null, "media/heros/long_gen_true.mp4": [1920, 1080, 30, 2416099], "media/heros/long_route_odom.mp4": [1920, 1080, 30, 2993704], "media/heros/long_route_true.mp4": [1920, 1080, 30, 2949624], "media/heros/push_odom.mp4": [1920, 1080, 30, 1641494], "media/heros/push_true.mp4": [1920, 1080, 30, 1615504], "media/heros/zqbx_1080.mp4": [1920, 1080, 30, 2135703], "media/highlights/book/trial1_first_shelving.mp4": [3840, 2160, 29.97, 3783965], "media/highlights/book/trial3_rotated_book.mp4": [3840, 2160, 29.97, 3562453], "media/highlights/book/trial5_clean_shelving.mp4": [3840, 2160, 29.97, 3561514], "media/highlights/book/trial6_narrow_gap_80deg.mp4": [3840, 2160, 29.97, 3709309], "media/highlights/flower/trial5_complete.mp4": [3840, 2160, 29.97, 1614325], "media/highlights/flower/trial6_complete.mp4": [3840, 2160, 29.97, 1649330], "media/highlights/flower/trial7_complete.mp4": [3840, 2160, 29.97, 1660243], "media/highlights/flower/trial9_mirrored_left.mp4": [3840, 2160, 29.97, 1703096], "media/highlights/fridge/trial5_complete.mp4": [3840, 2160, 29.97, 4511441], "media/highlights/fridge/trial6_complete.mp4": [3840, 2160, 29.97, 4672888], "media/highlights/fridge/trial9_complete.mp4": [3840, 2160, 29.97, 4461637], "media/highlights/snack_rack/trial10_facedown_seaweed.mp4": null, "media/highlights/snack_rack/trial10_facedown_seaweed_hdr.mp4": null, "media/highlights/snack_rack/trial1_blue_lays.mp4": null, "media/highlights/snack_rack/trial1_blue_lays_hdr.mp4": null, "media/highlights/snack_rack/trial3_green_lays.mp4": null, "media/highlights/snack_rack/trial3_green_lays_c960.mp4": null, "media/highlights/snack_rack/trial3_green_lays_hdr.mp4": null, "media/highlights/snack_rack/trial5_seaweed.mp4": null, "media/highlights/snack_rack/trial5_seaweed_hdr.mp4": null, "media/highlights/snack_rack/trial6_cookies.mp4": null, "media/highlights/snack_rack/trial6_cookies_hdr.mp4": null, "media/highlights/snack_rack/trial9_sideways_ruffles.mp4": null, "media/highlights/snack_rack/trial9_sideways_ruffles_hdr.mp4": null, "media/highlights/sweep/trial7_complete.mp4": [3840, 2160, 29.97, 1881783], "media/highlights/sweep/trial8_complete.mp4": [3840, 2160, 29.97, 1923595], "media/highlights/sweep/trial9_complete.mp4": [3840, 2160, 29.97, 1887312], "media/highlights/teacan/run1_t01.mp4": [3840, 2160, 29.97, 5054967], "media/highlights/teacan/run2_t03.mp4": [3840, 2160, 29.97, 4852415], "media/highlights/teacan/run3_t05.mp4": [3840, 2160, 29.97, 5039794], "media/highlights/teacan/run4_t06.mp4": [3840, 2160, 29.97, 4945349], "media/highlights/teacan/run5_t08.mp4": [3840, 2160, 29.97, 5264630], "media/highlights/teacan/run6_t10.mp4": [3840, 2160, 29.97, 4918593], "media/learning/snack_1_fail.mp4": [1920, 1080, 29.97, 5278989], "media/learning/snack_1_fix.mp4": [1920, 1080, 29.97, 5265762], "media/learning/snack_fd1.mp4": [1920, 1080, 29.97, 4797129], "media/learning/snack_fd2.mp4": [1920, 1080, 29.97, 5140669], "media/learning/snack_sk2.mp4": [1920, 1080, 29.97, 4900904], "media/learning/teacan_sk1.mp4": null, "media/learning/teacan_sk2.mp4": null, "media/program_view/book_program.mp4": [960, 866, 14.985, 528190], "media/program_view/flower_program.mp4": [960, 866, 14.985, 518656], "media/program_view/fridge_program.mp4": [960, 866, 14.985, 621117], "media/program_view/snack_program.mp4": [960, 866, 14.985, 603531], "media/program_view/sweep_program.mp4": [960, 866, 14.985, 494247], "media/program_view/teacan_with_prior_program.mp4": [960, 866, 14.985, 560171], "media/program_view/teacan_without_prior_program.mp4": [960, 866, 14.985, 552796], "media/story/door_t001.mp4": null, "media/story/door_t002.mp4": null }));
  var me = document.currentScript && document.currentScript.src;
  var ROOT = new URL(".", me || location.href).href;
  var ROOT_PATH = new URL(ROOT).pathname;
  var CANON = true;
  var VER = /[_-]v\d+[a-z]*\d*(?=$|[_.\-])/gi, PASS = /_ink\d+(?=$|[_.\-])/gi, BLUR = /_bk\d+(?=$|[_.\-])/gi;
  function canonPart(c, isDir) {
    if (isDir && /^v\d+[a-z]*\d*$/i.test(c)) return "";
    var dot = isDir ? -1 : c.lastIndexOf(".");
    var stem = dot > 0 ? c.slice(0, dot) : c, ext = dot > 0 ? c.slice(dot) : "", prev;
    do {
      prev = stem;
      stem = stem.replace(VER, "").replace(PASS, "").replace(BLUR, "_blur");
    } while (stem !== prev);
    return stem + ext;
  }
  function canon(rel) {
    var p = rel.split("/");
    return p.map(function(c, i) {
      return canonPart(c, i < p.length - 1);
    }).filter(function(c) {
      return c !== "";
    }).join("/");
  }
  function level(h, fps) {
    return h >= 2e3 ? fps > 31 ? "13" : "12" : h >= 1e3 ? "08" : "04";
  }
  var answer = {}, pending = {};
  function key(spec) {
    return spec[0] + "x" + spec[1] + "@" + spec[2];
  }
  function decide(spec) {
    var k = key(spec);
    if (k in answer) return answer[k];
    if (!pending[k]) {
      var mc = navigator.mediaCapabilities;
      if (!mc || typeof mc.decodingInfo !== "function") {
        answer[k] = false;
        return false;
      }
      var cfg = { type: "file", video: { contentType: 'video/mp4; codecs="av01.0.' + level(spec[1], spec[2]) + 'M.08"', width: spec[0], height: spec[1], bitrate: spec[3], framerate: spec[2] } };
      var p;
      try {
        p = mc.decodingInfo(cfg);
      } catch (e) {
        answer[k] = false;
        return false;
      }
      pending[k] = Promise.resolve(p).then(function(r) {
        return !!(r && r.supported && r.smooth && (spec[1] < 2e3 || r.powerEfficient));
      }, function() {
        return false;
      }).then(function(ok) {
        answer[k] = ok;
        return ok;
      });
    }
    return pending[k];
  }
  MOVED.forEach(function(spec) {
    if (spec) decide(spec);
  });
  function sitePath(u) {
    if (u == null) return null;
    var s = String(u);
    if (!s || /^(data:|blob:|mailto:|javascript:|#)/i.test(s)) return null;
    var a;
    try {
      a = new URL(s, document.baseURI);
    } catch (e) {
      return null;
    }
    if (a.origin !== location.origin || a.pathname.indexOf(ROOT_PATH) !== 0) return null;
    try {
      var rel = decodeURIComponent(a.pathname.slice(ROOT_PATH.length));
    } catch (e) {
      return null;
    }
    var renamed = false;
    if (CANON) {
      var c = canon(rel);
      if (c !== rel) {
        (window.__mhCanon || (window.__mhCanon = [])).push(rel);
        rel = c;
        renamed = true;
      }
    }
    if (MOVED.has(rel)) return { rel, hash: a.hash, moved: true };
    return renamed ? { rel, hash: a.hash, search: a.search, moved: false } : null;
  }
  function local(m) {
    return ROOT + m.rel.split("/").map(encodeURIComponent).join("/") + (m.search || "") + (m.hash || "");
  }
  function url(rel, hash) {
    return BASE + rel.split("/").map(encodeURIComponent).join("/") + (hash || "");
  }
  function av1(rel) {
    return rel.replace(/\.mp4$/i, ".av1.mp4");
  }
  function plain(u) {
    var m = sitePath(u);
    return m ? m.moved ? url(m.rel, m.hash) : local(m) : u;
  }
  function media(u) {
    var m = sitePath(u);
    if (!m) return u;
    if (!m.moved) return local(m);
    var spec = MOVED.get(m.rel);
    if (!spec) return url(m.rel, m.hash);
    var d = decide(spec);
    if (d === true) return url(av1(m.rel), m.hash);
    if (d === false) return url(m.rel, m.hash);
    return d.then(function(ok) {
      return url(ok ? av1(m.rel) : m.rel, m.hash);
    });
  }
  function mapSrcset(v) {
    return String(v).split(",").map(function(part) {
      var t = part.trim().split(/\s+/);
      if (t[0]) t[0] = plain(t[0]);
      return t.join(" ");
    }).join(", ");
  }
  window.__simonMediaUrl = function(u, isVideo) {
    return isVideo ? media(u) : plain(u);
  };
  var isMediaEl = function(el) {
    return el instanceof HTMLMediaElement;
  };
  function remember(el, attr, original, loaded) {
    if (String(original) === String(loaded)) {
      if (el.__mh) delete el.__mh[attr];
      return;
    }
    (el.__mh || (el.__mh = {}))[attr] = { o: String(original), m: String(loaded) };
    if (attr === "src") el.__mhUrl = String(loaded);
  }
  function abs(u) {
    try {
      return new URL(u, document.baseURI).href;
    } catch (e) {
      return u;
    }
  }
  function applyMedia(el, value, apply) {
    var r = media(value);
    if (typeof r !== "object" || r === null || typeof r.then !== "function") {
      el.__mhHold = null;
      remember(el, "src", value, r);
      apply(r);
      return;
    }
    var token = {};
    el.__mhHold = token;
    el.__mhWait = r.then(function(u) {
      if (el.__mhHold !== token) return;
      el.__mhHold = null;
      remember(el, "src", value, u);
      apply(u);
      if (el.tagName === "SOURCE" && el.parentNode && isMediaEl(el.parentNode)) el.parentNode.load();
    });
  }
  function wrap(proto, prop, setFn) {
    var d = proto && Object.getOwnPropertyDescriptor(proto, prop);
    if (!d || !d.set) return;
    Object.defineProperty(proto, prop, { configurable: true, enumerable: d.enumerable, get: function() {
      var v = d.get.call(this), memo = this.__mh && this.__mh[prop];
      return memo && v === abs(memo.m) ? abs(memo.o) : v;
    }, set: function(v) {
      setFn(this, v, d.set, prop);
    } });
  }
  function mediaSet(el, v, nativeSet) {
    applyMedia(el, v, function(u) {
      nativeSet.call(el, u);
    });
  }
  function plainSet(el, v, nativeSet, prop) {
    var m = plain(v);
    remember(el, prop, v, m);
    nativeSet.call(el, m);
  }
  function srcsetSet(el, v, nativeSet) {
    nativeSet.call(el, mapSrcset(v));
  }
  wrap(HTMLMediaElement.prototype, "src", mediaSet);
  wrap(HTMLSourceElement.prototype, "src", mediaSet);
  wrap(HTMLImageElement.prototype, "src", plainSet);
  wrap(HTMLVideoElement.prototype, "poster", plainSet);
  wrap(HTMLAnchorElement.prototype, "href", plainSet);
  wrap(HTMLLinkElement.prototype, "href", plainSet);
  wrap(HTMLImageElement.prototype, "srcset", srcsetSet);
  wrap(HTMLSourceElement.prototype, "srcset", srcsetSet);
  var cs = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, "currentSrc");
  if (cs && cs.get) Object.defineProperty(HTMLMediaElement.prototype, "currentSrc", { configurable: true, enumerable: cs.enumerable, get: function() {
    var v = cs.get.call(this), memo = this.__mh && this.__mh.src;
    return memo && v === abs(memo.m) ? abs(memo.o) : v;
  } });
  var getAttr = Element.prototype.getAttribute;
  Element.prototype.getAttribute = function(name) {
    var v = getAttr.call(this, name), memo = this.__mh && this.__mh[String(name).toLowerCase()];
    return memo && v === memo.m ? memo.o : v;
  };
  var setAttr = Element.prototype.setAttribute;
  Element.prototype.setAttribute = function(name, value) {
    var k = String(name).toLowerCase(), el = this;
    if (k === "src" && (isMediaEl(el) || el.tagName === "SOURCE")) {
      applyMedia(el, value, function(u) {
        setAttr.call(el, name, u);
      });
      return;
    }
    if (k === "src" || k === "poster" || k === "href") {
      var mv = plain(value);
      remember(el, k, value, mv);
      value = mv;
    } else if (k === "srcset") value = mapSrcset(value);
    return setAttr.call(el, name, value);
  };
  ["play", "load"].forEach(function(fn) {
    var orig = HTMLMediaElement.prototype[fn];
    HTMLMediaElement.prototype[fn] = function() {
      var el = this, args = arguments;
      var held = el.__mhHold ? el.__mhWait : null;
      if (!held) {
        var s = el.querySelector && el.querySelector("source");
        if (s && s.__mhHold) held = s.__mhWait;
      }
      if (held) {
        var p = held.then(function() {
          return orig.apply(el, args);
        });
        return fn === "play" ? p : void 0;
      }
      return orig.apply(el, args);
    };
  });
  if (window.fetch) {
    var f = window.fetch;
    window.fetch = function(input, init) {
      if (typeof input === "string" || input instanceof URL) input = plain(String(input));
      else if (input && input.url) {
        var m = plain(input.url);
        if (m !== input.url) input = new Request(m, input);
      }
      return f.call(this, input, init);
    };
  }
  var xopen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function(method, u) {
    var args = Array.prototype.slice.call(arguments);
    args[1] = plain(u);
    return xopen.apply(this, args);
  };
  function fix(el) {
    if (!el.getAttribute) return;
    var isM = isMediaEl(el) || el.tagName === "SOURCE";
    var s = getAttr.call(el, "src"), orig = getAttr.call(el, "data-mh-src");
    if (s && orig && !(el.__mh && el.__mh.src)) remember(el, "src", orig, s);
    if (s) {
      if (isM) {
        if (sitePath(s)) applyMedia(el, s, function(u) {
          setAttr.call(el, "src", u);
        });
        else upgrade(el, s);
      } else {
        var m = plain(s);
        if (m !== s) {
          remember(el, "src", s, m);
          setAttr.call(el, "src", m);
        }
      }
    }
    ["poster", "href"].forEach(function(a) {
      var v = getAttr.call(el, a);
      if (v) {
        var m2 = plain(v);
        if (m2 !== v) {
          remember(el, a, v, m2);
          setAttr.call(el, a, m2);
        }
      }
    });
    var ss = getAttr.call(el, "srcset");
    if (ss) {
      var ms = mapSrcset(ss);
      if (ms !== ss) setAttr.call(el, "srcset", ms);
    }
  }
  function upgrade(el, s) {
    if (s.indexOf(BASE) !== 0) return;
    var rel;
    try {
      rel = decodeURIComponent(s.slice(BASE.length).split("#")[0]);
    } catch (e) {
      return;
    }
    var spec = MOVED.get(rel);
    if (!spec) return;
    Promise.resolve(decide(spec)).then(function(ok) {
      if (ok && getAttr.call(el, "src") === s && el.paused && !el.currentTime) {
        var nu = url(av1(rel), s.indexOf("#") >= 0 ? s.slice(s.indexOf("#")) : "");
        var memo = el.__mh && el.__mh.src;
        if (memo) {
          memo.m = nu;
          el.__mhUrl = nu;
        }
        setAttr.call(el, "src", nu);
        if (el.tagName === "SOURCE" && el.parentNode && isMediaEl(el.parentNode)) el.parentNode.load();
      }
    });
  }
  new MutationObserver(function(records) {
    records.forEach(function(r) {
      r.addedNodes.forEach(function(n) {
        if (n.nodeType !== 1) return;
        fix(n);
        if (n.querySelectorAll) n.querySelectorAll("[src],[poster],[href],[srcset]").forEach(fix);
      });
    });
  }).observe(document.documentElement, { childList: true, subtree: true });
})();
