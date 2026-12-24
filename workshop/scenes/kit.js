/* kit.js — shared plumbing for the Workshop 3D scenes (needs global THREE r128).
   A scene file registers itself:
     (window.WS_SCENES = window.WS_SCENES || {}).myid = {
       name: ["English title", "한국어 제목"], kind: ["Research", "연구"],
       line: ["What I did and what came out.", "한 일과 결과."],
       mount: function (host, ctx) { ... return { setLang: fn, dispose: fn }; } };
   ctx = { lang: "en" | "ko", reduced: boolean }.  See README.md in this folder. */
(function () {
  var K = window.WS_KIT = {};
  K.pick = function (pair, lang) { return pair[lang === "ko" ? 1 : 0]; };
  K.colors = function () {
    var s = getComputedStyle(document.documentElement), g = function (n) { return s.getPropertyValue(n).trim(); };
    return { bg: g("--bg"), surf: g("--surf"), ink: g("--ink"), ink2: g("--ink2"), ink3: g("--ink3"), line: g("--line"), acc: g("--acc") };
  };
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  K.clamp = clamp;

  /* host → three parts: the 3D view, one live sentence, a row of controls */
  K.frame = function (host) {
    host.textContent = "";
    function mk(tag, cls) { var d = document.createElement(tag); d.className = cls; host.appendChild(d); return d; }
    /* the sentence sits right under the picture (it narrates the tour); the controls come after it */
    var f = { view: mk("div", "sc-view"), say: mk("p", "sc-say"), ctl: mk("div", "sc-ctl") };
    f.say.setAttribute("aria-live", "polite");
    return f;
  };

  /* controls that relabel themselves on a language switch */
  K.ui = function (ctl, lang) {
    var relabel = [], ui = { lang: lang };
    ui.setLang = function (l) { ui.lang = l; relabel.forEach(function (f) { f(l); }); };
    /* segmented choice: items = [{ v: "a", label: ["A", "가"] }, ...] (2 to 4, short labels) */
    ui.seg = function (items, value, onChange, aria) {
      var box = document.createElement("div"); box.className = "sc-seg"; box.setAttribute("role", "group");
      if (aria) relabel.push(function (l) { box.setAttribute("aria-label", K.pick(aria, l)); });
      var btns = items.map(function (it) {
        var b = document.createElement("button"); b.type = "button"; box.appendChild(b);
        relabel.push(function (l) { b.textContent = K.pick(it.label, l); });
        b.addEventListener("click", function () { api.set(it.v); onChange(it.v); });
        return b;
      });
      var api = { el: box, value: value, set: function (v) { api.value = v; btns.forEach(function (b, i) { b.setAttribute("aria-pressed", items[i].v === v); }); } };
      ctl.appendChild(box); api.set(value); ui.setLang(ui.lang); return api;
    };
    /* slider: o = { label: [en, ko], min, max, step, value, fmt: function (v, lang) → text } */
    ui.range = function (o, onInput) {
      var lab = document.createElement("label"); lab.className = "sc-range";
      var name = document.createElement("span"), inp = document.createElement("input"), out = document.createElement("output");
      inp.type = "range"; inp.min = o.min; inp.max = o.max; inp.step = o.step || 1; inp.value = o.value;
      lab.appendChild(name); lab.appendChild(inp); lab.appendChild(out); ctl.appendChild(lab);
      function show() { out.textContent = o.fmt ? o.fmt(+inp.value, ui.lang) : inp.value; }
      relabel.push(function (l) { name.textContent = K.pick(o.label, l); show(); });
      inp.addEventListener("input", function () { show(); onInput(+inp.value); });
      ui.setLang(ui.lang);
      return { el: lab, input: inp, get value() { return +inp.value; }, set: function (v) { inp.value = v; show(); } };
    };
    ui.button = function (label, onClick) {
      var b = document.createElement("button"); b.type = "button"; b.className = "sc-btn"; ctl.appendChild(b);
      var cur = label; relabel.push(function (l) { b.textContent = K.pick(cur, l); });
      b.addEventListener("click", onClick); ui.setLang(ui.lang);
      return { el: b, label: function (p) { cur = p; b.textContent = K.pick(p, ui.lang); } };
    };
    return ui;
  };

  /* renderer + camera on an orbit + a loop that only runs while something moves and the view is on screen.
     o = { fov, yaw, pitch, dist, target: [x, y, z], shadows } */
  K.stage = function (view, o) {
    o = o || {}; var T = THREE;
    var r = new T.WebGLRenderer({ antialias: true, alpha: true });
    r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.outputEncoding = T.sRGBEncoding;
    if (o.shadows) { r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; }
    var cv = r.domElement; cv.className = "sc-canvas"; view.appendChild(cv);
    var st = { renderer: r, scene: new T.Scene(), camera: new T.PerspectiveCamera(o.fov || 30, 1, 0.1, 300), canvas: cv, view: view,
      w: 1, h: 1, yaw: o.yaw || 0, pitch: o.pitch == null ? 0.5 : o.pitch, dist: o.dist || 10,
      target: new T.Vector3().fromArray(o.target || [0, 0, 0]), onTap: null, beforeRender: null };
    var need = true, alive = true, shown = true, raf = 0, tick = null, last = 0, sizers = [], pins = [], v3 = new T.Vector3();
    function place() {
      var cp = Math.cos(st.pitch);
      st.camera.position.set(st.target.x + Math.sin(st.yaw) * cp * st.dist, st.target.y + Math.sin(st.pitch) * st.dist, st.target.z + Math.cos(st.yaw) * cp * st.dist);
      st.camera.lookAt(st.target); st.camera.updateMatrixWorld();
    }
    function frame(t) {
      raf = 0; if (!alive) return;
      var dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
      var busy = tick ? tick(dt, t / 1000) === true : false;
      if (need || busy) {
        need = false; place(); if (st.beforeRender) st.beforeRender();
        for (var i = 0; i < pins.length; i++) {
          var p = pins[i]; v3.copy(p.at).project(st.camera);
          var off = v3.z > 1 || Math.abs(v3.x) > 1.05 || Math.abs(v3.y) > 1.05;
          p.el.style.visibility = off || p.hidden ? "hidden" : "visible";
          p.el.style.transform = "translate(" + ((v3.x + 1) / 2 * st.w + (p.dx || 0)).toFixed(1) + "px," + ((1 - v3.y) / 2 * st.h + (p.dy || 0)).toFixed(1) + "px) translate(-50%,-50%)";
        }
        r.render(st.scene, st.camera);
      }
      if (busy) kick();
    }
    function kick() { if (!raf && alive && shown && !document.hidden) raf = requestAnimationFrame(frame); }
    st.invalidate = function () { need = true; kick(); };   /* redraw once (and run the loop again if it reports movement) */
    st.loop = function (f) { tick = f; st.invalidate(); };  /* f(dt, tSeconds) → true while still animating */
    st.onResize = function (f) { sizers.push(f); f(st.w, st.h); };
    function size() {
      var w = view.clientWidth || 1, h = view.clientHeight || 1; st.w = w; st.h = h;
      r.setSize(w, h, false); st.camera.aspect = w / h; st.camera.updateProjectionMatrix();
      sizers.forEach(function (f) { f(w, h); }); st.invalidate();
    }
    /* an HTML label that follows a 3D point: st.pin("text or html", vec3, { dx, dy }) → { el, at, hidden } */
    st.pin = function (html, at, opt) {
      var el = document.createElement("span"); el.className = "sc-tag"; el.innerHTML = html; view.appendChild(el);
      var p = { el: el, at: at.clone ? at.clone() : new T.Vector3().fromArray(at), dx: opt && opt.dx, dy: opt && opt.dy, hidden: false };
      pins.push(p); st.invalidate(); return p;
    };
    st.unpin = function (p) { var i = pins.indexOf(p); if (i >= 0) pins.splice(i, 1); if (p.el.parentNode) p.el.parentNode.removeChild(p.el); };
    /* drag to turn. On touch only left-right turns the scene, so the page still scrolls up and down. lim = { yaw: [a, b], pitch: [a, b] } */
    var ray = new T.Raycaster(), ndc = new T.Vector2();
    st.hit = function (e, objects) {
      var b = cv.getBoundingClientRect(); ndc.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1);
      place(); ray.setFromCamera(ndc, st.camera); return ray.intersectObjects(objects, true)[0] || null;
    };
    st.orbit = function (lim) {
      lim = lim || {}; var d = null; cv.style.touchAction = "pan-y"; cv.style.cursor = "grab";
      cv.addEventListener("pointerdown", function (e) { d = { x: e.clientX, y: e.clientY, yaw: st.yaw, pitch: st.pitch, moved: false }; try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
      cv.addEventListener("pointermove", function (e) {
        if (!d) return; var dx = e.clientX - d.x, dy = e.clientY - d.y;
        if (Math.abs(dx) + Math.abs(dy) > 6) d.moved = true; if (!d.moved) return;
        st.yaw = d.yaw - dx * 0.007; if (lim.yaw) st.yaw = clamp(st.yaw, lim.yaw[0], lim.yaw[1]);
        if (e.pointerType === "mouse") { st.pitch = clamp(d.pitch + dy * 0.005, lim.pitch ? lim.pitch[0] : 0.15, lim.pitch ? lim.pitch[1] : 1.35); }
        if (st.onOrbit) st.onOrbit(); st.invalidate();
      });
      function up(e) { if (d && !d.moved && st.onTap && e.type === "pointerup") st.onTap(e); d = null; }
      cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
    };
    var ro = new ResizeObserver(size); ro.observe(view);
    var io = new IntersectionObserver(function (es) { shown = es[0].isIntersecting; if (shown) kick(); }); io.observe(view);
    function vis() { if (!document.hidden) kick(); } document.addEventListener("visibilitychange", vis);
    st.dispose = function () {
      alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", vis);
      st.scene.traverse(function (m) {
        if (m.geometry) m.geometry.dispose();
        var mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
        mats.forEach(function (x) { for (var k in x) { if (x[k] && x[k].isTexture) x[k].dispose(); } x.dispose(); });
      });
      pins.forEach(function (p) { if (p.el.parentNode) p.el.parentNode.removeChild(p.el); }); pins.length = 0;
      r.dispose(); try { r.forceContextLoss(); } catch (_) {} if (cv.parentNode) cv.parentNode.removeChild(cv);
    };
    size(); return st;
  };

  /* a scene that explains itself. K.tour(f, ctx, steps) plays the steps in a loop:
       steps = [{ run: function () { set the whole state and the sentence }, hold: 3200 }, ...]
     Every step must set every control it depends on, because the visitor may have changed things in between.
     It pauses the moment the visitor touches the view or a control and picks up again after 12 s of quiet;
     the corner button pauses for good (and starts it again). With ctx.reduced only the first step runs and nothing plays.
     After a full pass nobody interrupted, ctx.onLoop() is called (the Workshop moves on to the next scene).
     Returns { stop(), setLang(lang) }; call stop() from dispose(). */
  K.tour = function (f, ctx, steps, o) {
    o = o || {}; var host = f.view.parentNode, i = -1, timer = 0, quiet = 0, off = false, held = false, shown = true, dead = false, clean = true, IDLE = o.idle || 12000;
    function step(k) { i = (k + steps.length) % steps.length; steps[i].run(); }
    if (ctx.reduced) { step(0); return { stop: function () {}, setLang: function () {} }; }
    var bar = document.createElement("i"); bar.className = "sc-prog"; f.view.appendChild(bar);
    var btn = document.createElement("button"); btn.type = "button"; btn.className = "sc-play"; f.view.appendChild(btn);
    function label(l) { btn.setAttribute("aria-label", off ? K.pick(["Play", "자동 재생"], l) : K.pick(["Pause", "일시정지"], l)); btn.setAttribute("aria-pressed", String(!off)); }
    function progress(ms) { bar.style.transition = "none"; bar.style.width = "0"; if (ms) { void bar.offsetWidth; bar.style.transition = "width " + ms + "ms linear"; bar.style.width = "100%"; } }
    function running() { return !off && !held && shown && !document.hidden && !dead; }
    function next() {
      clearTimeout(timer); if (!running()) { progress(0); return; }
      if (i === steps.length - 1 && i >= 0) { var wasClean = clean; clean = true; if (wasClean && ctx.onLoop) { ctx.onLoop(); if (dead) return; } }
      step(i + 1); var ms = steps[i].hold || 3200; progress(ms); timer = setTimeout(next, ms);
    }
    function touch(e) { if (e.target === btn || dead) return; held = true; clean = false; clearTimeout(timer); progress(0); clearTimeout(quiet); quiet = setTimeout(function () { held = false; next(); }, IDLE); }
    ["pointerdown", "keydown", "input"].forEach(function (t) { host.addEventListener(t, touch, true); });
    btn.addEventListener("click", function () { off = !off; clean = false; label(ctx.lang); clearTimeout(quiet); held = false; if (off) { clearTimeout(timer); progress(0); } else next(); });
    var io = new IntersectionObserver(function (es) { var was = shown; shown = es[0].isIntersecting; if (shown && !was) next(); else if (!shown) { clearTimeout(timer); progress(0); } }); io.observe(f.view);
    function vis() { if (document.hidden) { clearTimeout(timer); progress(0); } else next(); } document.addEventListener("visibilitychange", vis);
    label(ctx.lang); next();
    return {
      stop: function () { dead = true; clearTimeout(timer); clearTimeout(quiet); io.disconnect(); document.removeEventListener("visibilitychange", vis);
        ["pointerdown", "keydown", "input"].forEach(function (t) { host.removeEventListener(t, touch, true); }); },
      setLang: function (l) { ctx.lang = l; label(l); }
    };
  };

  /* small helpers scenes keep rewriting */
  K.tween = function (from, to, k) { return from + (to - from) * k; };
  K.ease = function (t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); };
  K.mat = function (color, o) { return new THREE.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.85, metalness: 0 }, o || {})); };
  K.lights = function (scene, o) {            /* soft daylight that suits the paper page; returns the key light */
    o = o || {}; scene.add(new THREE.HemisphereLight(0xffffff, 0xd9d2c5, o.ambient == null ? 0.85 : o.ambient));
    var key = new THREE.DirectionalLight(0xffffff, o.key == null ? 0.65 : o.key); key.position.set(4, 9, 6); scene.add(key);
    if (o.shadows) { key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 4; key.shadow.bias = -0.0004;
      var c = key.shadow.camera, s = o.shadows === true ? 8 : o.shadows; c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.far = 40; }
    return key;
  };
})();
