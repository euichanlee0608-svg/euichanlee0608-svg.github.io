/* seq: sequential (Bayesian) optimization against a random order, run live in the browser on a made-up landscape.
   The optimizer is real: a Gaussian process (RBF kernel, length scale by maximum likelihood) and expected improvement over a 33x33 grid.
   SEED rule: of 400 seeds, take those whose sequential run passes 95% at the median run count (20) and whose random run ends no lower than
   the average random run (82%); of these, use the one whose two curves lie closest to the average curves. Not picked by eye. */
(window.WS_SCENES = window.WS_SCENES || {}).seq = {
  name: ["Fewer runs, better order", "측정 순서만 바꿔 실험 줄이기"], kind: ["Research", "연구"],
  line: ["On three public datasets, sequential runs reached in 22, 20 and 34 runs the level that random sampling needed 40 to reach. From that I set four conditions for using the method and built an app that suggests the next experiment.",
    "공개 데이터 3종에서, 무작위로 40번 재야 닿는 수준에 순차 방식은 22번, 20번, 34번 만에 도달했습니다. 이 결과로 도입 요건 4가지를 정하고, 다음 실험을 제안하는 앱을 만들었습니다."],
  mount: function (host, ctx) {
    var K = WS_KIT, T = THREE, f = K.frame(host), ui = K.ui(f.ctl, ctx.lang), c = K.colors();
    var SEED = 181, N = 33, BUDGET = 40, START = 5, M = 65, W = 4.6, H = 1.75;

    /* ---- the example landscape: one main peak, one broader decoy, a slight ripple; heights scaled to 0..1 ---- */
    function bump(x, y, cx, cy, sx, sy) { var a = (x - cx) / sx, b = (y - cy) / sy; return Math.exp(-(a * a + b * b) / 2); }
    function land(x, y) { return bump(x, y, 0.74, 0.30, 0.10, 0.12) + 0.74 * bump(x, y, 0.27, 0.66, 0.2, 0.17) + 0.07 * Math.sin(9 * x + 1) * Math.sin(8 * y); }
    function X(k) { return (k % N) / (N - 1); } function Y(k) { return Math.floor(k / N) / (N - 1); }
    var F = [], k0; for (k0 = 0; k0 < N * N; k0++) F.push(land(X(k0), Y(k0)));
    var lo = Math.min.apply(0, F), hi = Math.max.apply(0, F); F = F.map(function (v) { return (v - lo) / (hi - lo); });
    var TOP = F.indexOf(1);

    /* ---- Gaussian process ---- */
    function rng(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    var ELLS = [0.08, 0.11, 0.15, 0.2, 0.27, 0.36];
    function kern(dx, dy, l) { return Math.exp(-(dx * dx + dy * dy) / (2 * l * l)); }
    function chol(A, n) {
      var L = new Float64Array(n * n), i, j, k, s;
      for (i = 0; i < n; i++) for (j = 0; j <= i; j++) {
        s = A[i * n + j]; for (k = 0; k < j; k++) s -= L[i * n + k] * L[j * n + k];
        if (i === j) { if (s <= 1e-12) return null; L[i * n + i] = Math.sqrt(s); } else L[i * n + j] = s / L[j * n + j];
      }
      return L;
    }
    function fit(ids, ells) {
      var n = ids.length, m = 0, best = null; ids.forEach(function (k) { m += F[k] / n; });
      ells.forEach(function (l) {
        var A = new Float64Array(n * n), i, j, s, z = new Float64Array(n), q = 0, ld = 0;
        for (i = 0; i < n; i++) for (j = 0; j < n; j++) A[i * n + j] = kern(X(ids[i]) - X(ids[j]), Y(ids[i]) - Y(ids[j]), l) + (i === j ? 1e-6 : 0);
        var L = chol(A, n); if (!L) return;
        for (i = 0; i < n; i++) { s = F[ids[i]] - m; for (j = 0; j < i; j++) s -= L[i * n + j] * z[j]; z[i] = s / L[i * n + i]; q += z[i] * z[i]; ld += Math.log(L[i * n + i]); }
        var s2 = Math.max(q / n, 1e-6), ll = -n / 2 * Math.log(s2) - ld;
        if (!best || ll > best.ll) best = { ll: ll, l: l, L: L, z: z, s2: s2, m: m, n: n, ids: ids };
      });
      return best;
    }
    function at(g, x, y, out) {          /* out = [mean, relative sd] */
      var n = g.n, v = at.v, a = 0, b = 0, i, j, s;
      for (i = 0; i < n; i++) { s = kern(x - X(g.ids[i]), y - Y(g.ids[i]), g.l); for (j = 0; j < i; j++) s -= g.L[i * n + j] * v[j]; v[i] = s / g.L[i * n + i]; a += v[i] * g.z[i]; b += v[i] * v[i]; }
      out[0] = g.m + a; out[1] = Math.sqrt(Math.max(0, 1 - b));
    }
    at.v = new Float64Array(BUDGET);
    function cdf(t) { var a = Math.abs(t), k = 1 / (1 + 0.2316419 * a), p = Math.exp(-a * a / 2) / 2.506628 * k * (0.31938153 + k * (-0.356563782 + k * (1.781477937 + k * (-1.821255978 + k * 1.330274429)))); return t > 0 ? 1 - p : p; }
    function nextPoint(ids) {
      var g = fit(ids, ELLS), sd = Math.sqrt(g.s2), top = -1e9, pick = -1, best = -1, o = [0, 0]; ids.forEach(function (k) { top = Math.max(top, F[k]); });
      for (var k = 0; k < N * N; k++) {
        if (ids.indexOf(k) >= 0) continue; at(g, X(k), Y(k), o);
        var s = sd * o[1], d = o[0] - top, ei = s < 1e-9 ? 0 : d * cdf(d / s) + s * Math.exp(-d * d / (2 * s * s)) / 2.506628;
        if (ei > best) { best = ei; pick = k; }
      }
      return pick;
    }
    var R = rng(SEED), order = { rand: [], seq: [] };
    while (order.rand.length < BUDGET) { k0 = Math.floor(R() * N * N); if (order.rand.indexOf(k0) < 0) order.rand.push(k0); }
    order.seq = order.rand.slice(0, START); while (order.seq.length < BUDGET) order.seq.push(nextPoint(order.seq));
    function bestAt(m, n) { var b = -1, w = -1; for (var i = 0; i < n; i++) if (F[order[m][i]] > b) { b = F[order[m][i]]; w = i; } return { v: b, i: w }; }
    function pct(m, n) { return Math.round(bestAt(m, n).v * 100); }
    function firstOver(m, t) { for (var i = 1; i <= BUDGET; i++) if (bestAt(m, i).v >= t) return i; return 0; }

    /* ---- stage ---- */
    function col(s) { return new T.Color(s).convertSRGBToLinear(); }
    var dark = col(c.bg).r < 0.2, ink = col(c.ink), acc = col(c.acc);
    var st = K.stage(f.view, { fov: 28, yaw: 0.5, pitch: 0.62, dist: 12, target: [0, 0.45, 0], shadows: true });
    K.lights(st.scene, { shadows: 4.5, ambient: dark ? 0.55 : 0.62, key: dark ? 0.6 : 0.5 }).position.set(-5, 7, 3);
    st.onResize(function (w, h) { st.dist = w / h > 1.3 ? 11.9 : 14.4; st.target.y = w / h > 1.3 ? 0.2 : 0.2; });
    function V(x, h, y) { return new T.Vector3((x - 0.5) * W, h * H, (y - 0.5) * W); }

    var gp = [], q; for (q = 0; q <= 10; q++) { gp.push(-W / 2, 0, (q / 10 - 0.5) * W, W / 2, 0, (q / 10 - 0.5) * W, (q / 10 - 0.5) * W, 0, -W / 2, (q / 10 - 0.5) * W, 0, W / 2); }
    var gg = new T.BufferGeometry(); gg.setAttribute("position", new T.Float32BufferAttribute(gp, 3));
    var grid = new T.LineSegments(gg, new T.LineBasicMaterial({ color: col(c.ink3), transparent: true, opacity: 0.38 })); grid.position.y = -0.012; grid.renderOrder = -1; st.scene.add(grid);

    var geo = new T.PlaneGeometry(W, W, M - 1, M - 1); geo.rotateX(-Math.PI / 2);
    var cur = new Float32Array(M * M), curC = new Float32Array(M * M), goal = new Float32Array(M * M), goalC = new Float32Array(M * M);
    geo.setAttribute("aC", new T.BufferAttribute(curC, 1));
    var mat = new T.MeshStandardMaterial({ color: dark ? col("#7d766c") : col("#fffdf8"), roughness: 0.95, metalness: 0, transparent: true, side: T.DoubleSide });
    mat.extensions = { derivatives: true };
    mat.onBeforeCompile = function (s) {   /* ink contour lines, and the sheet fades out where nothing nearby was measured */
      s.uniforms.uInk = { value: ink };
      s.vertexShader = "attribute float aC; varying float vC; varying float vH;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vC=aC; vH=position.y;");
      s.fragmentShader = "uniform vec3 uInk; varying float vC; varying float vH;\n" + s.fragmentShader.replace("#include <color_fragment>",
        "#include <color_fragment>\n float a=smoothstep(.04,.42,vC); if(a<.02) discard; diffuseColor.a*=a;\n float q=vH/" + (H / 12).toFixed(4) + "; float d=abs(fract(q-.5)-.5)/max(fwidth(q),1e-4); diffuseColor.rgb=mix(diffuseColor.rgb,uInk,(1.-smoothstep(.4,1.3,d))*.5*a*smoothstep(.3,.7,q));");
    };
    var sheet = new T.Mesh(geo, mat); sheet.receiveShadow = true; sheet.castShadow = true; st.scene.add(sheet);
    function pushSheet() {
      var p = geo.attributes.position; for (var i = 0; i < M * M; i++) p.array[i * 3 + 1] = cur[i] * H;
      p.needsUpdate = true; geo.attributes.aC.needsUpdate = true; geo.computeVertexNormals();
    }
    function learn(m, n) {                 /* what the model believes after n measurements, shown only near measured points */
      if (!n) { goal.fill(0); goalC.fill(0); return; }
      var ids = order[m].slice(0, n), g = fit(ids, ELLS), near = fit(ids, [0.1]), o = [0, 0], i = 0;
      for (var b = 0; b < M; b++) for (var a = 0; a < M; a++, i++) {
        var x = a / (M - 1), y = b / (M - 1); at(near, x, y, o); var t = K.clamp((1 - o[1]) / 0.55, 0, 1); t = t * t * (3 - 2 * t);
        at(g, x, y, o); goalC[i] = t; goal[i] = K.clamp(o[0], 0, 1.05) * t;
      }
    }

    /* pins: a needle standing on the measured value */
    var needle = new T.CylinderGeometry(0.013, 0.006, 0.42, 8); needle.translate(0, 0.21, 0);
    var head = new T.SphereGeometry(0.062, 18, 14); head.translate(0, 0.45, 0);
    var inkM = new T.MeshStandardMaterial({ color: ink, roughness: 0.7 }), accM = new T.MeshStandardMaterial({ color: acc, roughness: 0.6 });
    var pins = [], i0;
    for (i0 = 0; i0 < BUDGET; i0++) { var g0 = new T.Group(), a0 = new T.Mesh(needle, inkM), b0 = new T.Mesh(head, inkM); a0.castShadow = b0.castShadow = true; g0.add(a0); g0.add(b0); g0.visible = false; st.scene.add(g0); pins.push({ g: g0, t: 1, wait: 0, y: 0 }); }
    var axA = st.pin("", V(0.5, 0, 1.12)), axB = st.pin("", V(1.13, 0, 0.5)), tagBest = st.pin("", [0, 0, 0], { dy: -16 });
    [axA, axB, tagBest].forEach(function (p) { p.el.style.textShadow = "0 0 3px S,0 0 3px S,0 0 4px S,0 0 5px S".replace(/S/g, c.surf); });
    var note = document.createElement("p"); note.className = "sc-note"; f.view.appendChild(note);

    /* ---- state ---- */
    var mode = "seq", n = 0, seen = 0, target = 0, clock = 0, learned = -1;
    var talk = null, pace = 0, whole = false, since = 0;      /* set by the tour: its sentence, seconds per pin, the whole landscape on show, seconds since the last redraw */
    var cam = { t: 1, from: null, to: { yaw: 0.5, pitch: 0.62 } };
    function look(yaw, pitch) { cam.from = { yaw: st.yaw, pitch: st.pitch }; cam.to = { yaw: yaw, pitch: pitch }; cam.t = 0; }
    st.onOrbit = function () { cam.t = 1; };
    function P(p) { return K.pick(p, ui.lang); }
    function dress() {
      var b = seen ? bestAt(mode, seen) : null;
      pins.forEach(function (p, i) { var on = b && i === b.i; p.g.children[0].material = p.g.children[1].material = on ? accM : inkM; p.g.scale.setScalar(on ? 1.55 : 1); });
      tagBest.hidden = !b && !whole;
      if (whole) { tagBest.at.copy(V(X(TOP), 1, Y(TOP))); tagBest.at.y += 0.12; tagBest.el.innerHTML = "<b>" + P(["the best settings", "가장 좋은 조건"]) + "</b>"; }
      else if (b) { var k = order[mode][b.i]; tagBest.at.copy(V(X(k), F[k], Y(k))); tagBest.at.y += 0.78; tagBest.el.innerHTML = "<b>" + P(["best so far ", "가장 좋은 값 "]) + Math.round(b.v * 100) + "%</b>"; }
    }
    function say() {
      var other = mode === "seq" ? "rand" : "seq", p = seen ? pct(mode, seen) : 0, o = seen ? pct(other, seen) : 0, t;
      if (talk) t = talk;
      else if (!seen) t = ["Nothing has been measured yet.", "아직 잰 곳이 없습니다."];
      else if (seen <= START) t = [seen + (seen === 1 ? " measurement so far" : " measurements so far") + ", and the best one is at " + p + "% of this example's peak. The first " + START + " points are shared. After that, the sequential order looks at the results so far and picks the next point from them.",
        seen + "번 쟀고, 가장 좋은 값은 이 예시 지형 꼭대기의 " + p + "%\u2060입니다. 처음 " + START + "번은 똑같이 재고, 그 뒤로 순차는 앞서 잰 결과를 보고 다음에 잴 곳을 고릅니다."];
      else if (seen < BUDGET) t = [seen + " measurements so far, and the best one is at " + p + "% of this example's peak. " + (mode === "seq" ? "A random order is at " : "The sequential order is at ") + o + "% after the same number.",
        seen + "번 쟀고, 가장 좋은 값은 이 예시 지형 꼭대기의 " + p + "%\u2060입니다. 같은 횟수에서 " + (mode === "seq" ? "무작위는 " : "순차는 ") + o + "%\u2060입니다."];
      else {
        var s = firstOver("seq", 0.95), r = firstOver("rand", 0.95);
        t = ["All " + BUDGET + " measurements are used. On this example the sequential order passed 95% of the peak at measurement " + s + ", and the random order " + (r ? "did at measurement " + r + "." : "ended at " + pct("rand", BUDGET) + "%."),
          BUDGET + "번을 다 쟀습니다. 이 예시에서 순차는 " + s + "번째에 꼭대기의 95%를 넘었고, 무작위는 " + (r ? r + "번째에 넘었습니다." : BUDGET + "번을 재도 " + pct("rand", BUDGET) + "%\u2060입니다.")];
      }
      f.say.setAttribute("aria-live", target > seen ? "off" : "polite"); if (f.say.textContent !== P(t)) f.say.textContent = P(t);
    }
    function words() {
      axA.el.textContent = P(["setting A", "실험 조건 A"]); axB.el.textContent = P(["setting B", "실험 조건 B"]);
      note.textContent = P(["An example landscape. Higher is better.", "예시로 만든 지형입니다. 높을수록 좋습니다."]);
      dress(); say();
    }
    function buttons() {
      var end = n >= BUDGET && target >= BUDGET, run = target > n;
      one.label(end ? ["Start over", "처음부터"] : ["Measure one", "한 점 재기"]);
      all.label(run && target === BUDGET ? ["Pause", "멈추기"] : ["Run to the end", "끝까지 재기"]); all.el.style.visibility = end ? "hidden" : "visible";
    }
    function drop(i, wait) { var k = order[mode][i], p = pins[i]; p.g.position.copy(V(X(k), F[k], Y(k))); p.y = p.g.position.y; p.t = ctx.reduced ? 1 : 0; p.wait = wait || 0; p.g.visible = ctx.reduced; }
    function snap() { cur.set(goal); curC.set(goalC); pushSheet(); }
    function reveal() {                    /* the whole example landscape at once, which nobody running real experiments gets to see */
      for (var b = 0, i = 0; b < M; b++) for (var a = 0; a < M; a++, i++) { goal[i] = (land(a / (M - 1), b / (M - 1)) - lo) / (hi - lo); goalC[i] = 1; }
      if (ctx.reduced) snap();
    }
    function show(m, count) {              /* jump to a state: another order at the same count, or back to the start */
      mode = m; n = count; target = count; clock = 0; whole = false;
      pins.forEach(function (p, i) { if (i < n) drop(i, i * 0.012); else p.g.visible = false; });
      learn(mode, n); learned = n; seen = n; if (ctx.reduced) snap();
      dress(); say(); buttons(); st.invalidate();
    }
    function go(to) { whole = false; target = Math.min(BUDGET, to); clock = 1; if (ctx.reduced) { show(mode, target); return; } buttons(); st.invalidate(); }

    function mine() { talk = null; pace = 0; if (whole) show(mode, 0); }      /* the visitor took over */
    var seg = ui.seg([{ v: "rand", label: ["Random", "무작위"] }, { v: "seq", label: ["Sequential", "순차"] }], mode, function (v) { mine(); show(v, Math.max(n, START)); }, ["Measurement order", "측정 순서"]);
    var one = ui.button(["Measure one", "한 점 재기"], function () { mine(); if (n >= BUDGET) { show(mode, 0); go(START); } else go(Math.max(n, target === BUDGET ? n : target) + 1); });
    var all = ui.button(["Run to the end", "끝까지 재기"], function () { mine(); if (target === BUDGET && n < BUDGET) { target = n; buttons(); } else go(BUDGET); });

    st.loop(function (dt) {
      var busy = false, i;
      if (cam.t < 1) { cam.t = Math.min(1, cam.t + dt / 0.9); var e0 = K.ease(cam.t); st.yaw = K.tween(cam.from.yaw, cam.to.yaw, e0); st.pitch = K.tween(cam.from.pitch, cam.to.pitch, e0); busy = true; }
      if (n < target) {
        busy = true; clock += dt;
        var gap = pace || (n < START ? 0.42 : 0.3), some = false;
        while (clock > gap && n < target) { clock = pace ? clock - gap : 0; drop(n); n++; some = true; }
        if (some && n === target) buttons();
      }
      var landed = n;
      for (i = 0; i < n; i++) {
        var p = pins[i]; if (p.t >= 1) continue; busy = true;
        if (p.wait > 0) { p.wait -= dt; landed = Math.min(landed, i); continue; }
        p.g.visible = true; p.t = Math.min(1, p.t + dt / 0.36); p.g.position.y = p.y + (1 - K.ease(p.t)) * 1.5; if (p.t < 0.75) landed = Math.min(landed, i);
      }
      since += dt; if (landed > learned && (!pace || landed === target || since > 0.2)) { since = 0; learned = seen = landed; learn(mode, landed); dress(); say(); }
      var e = 0, a = 1 - Math.exp(-dt * 7);
      for (i = 0; i < M * M; i++) { var d = goal[i] - cur[i], dc = goalC[i] - curC[i]; if (d || dc) { cur[i] += d * a; curC[i] += dc * a; e = Math.max(e, Math.abs(d), Math.abs(dc)); } }
      if (e > 0.002) { pushSheet(); busy = true; } else if (e > 0) snap();
      return busy;
    });
    st.orbit({ yaw: [0.36, 1.1], pitch: [0.42, 0.74] });

    /* the story it tells on its own */
    var HIT = firstOver("seq", 0.95), TALK = {
      land: ["A loaf depends on oven heat and baking time, and an experiment on its settings in the same way. The highest point is the best combination.",
        "빵 맛이 굽는 온도와 시간에 달렸듯 실험 결과도 조건에 따라 달라집니다. 가장 높은 곳이 가장 좋은 조건입니다."],
      blind: ["But you cannot see this landscape until you measure it, and every experiment costs time and money.",
        "그런데 이 지형은 재 보기 전에는 보이지 않습니다. 실험은 한 번 할 때마다 시간과 돈이 듭니다."],
      rand: ["First, " + BUDGET + " measurements at random. The best one reaches " + pct("rand", BUDGET) + "% of this example's peak.",
        "먼저 아무 곳이나 무작위로 " + BUDGET + "번 잽니다. 가장 좋은 값이 이 예시 지형 꼭대기의 " + pct("rand", BUDGET) + "%\u2060입니다."],
      seq: ["The sequential way looks at the results so far to choose where to measure next. It reaches " + pct("seq", HIT) + "% here in " + HIT + " measurements.",
        "순차 방식은 앞서 잰 결과를 보고 다음에 잴 곳을 고릅니다. 같은 예시에서 " + HIT + "번 만에 " + pct("seq", HIT) + "%\u2060에 닿습니다."],
      found: ["On three public datasets, the sequential way took 22, 20 and 34 runs to reach the level that random sampling needed 40 runs to reach.",
        "공개 데이터 3종으로 확인했습니다. 무작위로 40번 재야 닿는 수준에 순차 방식은 22번, 20번, 34번 만에 닿았습니다."]
    };
    function roomFor() {                       /* keep the sentence area as tall as the longest tour sentence, so the page below never jumps */
      var p = f.say.cloneNode(false), h = 0; p.removeAttribute("aria-live"); p.style.cssText = "position:absolute;visibility:hidden;min-height:0;width:" + f.say.clientWidth + "px"; host.appendChild(p);
      for (var k in TALK) { p.textContent = P(TALK[k]); h = Math.max(h, p.offsetHeight); } host.removeChild(p); f.say.style.minHeight = h + "px";
    }
    function scene(words, m, count, yaw, pitch) {      /* the whole state for one step, with count pins already standing */
      talk = words; pace = 0; seg.set(m); look(yaw, pitch); roomFor(); show(m, count);
    }
    var tour = K.tour(f, ctx, [
      { hold: 4600, run: function () { scene(TALK.land, "rand", 0, 0.5, 0.62); whole = true; reveal(); dress(); st.invalidate(); } },
      { hold: 3400, run: function () { scene(TALK.blind, "rand", 0, 0.5, 0.62); } },
      { hold: 5000, run: function () { scene(TALK.rand, "rand", 0, 0.62, 0.66); go(BUDGET); pace = 0.075; } },
      { hold: 5000, run: function () { scene(TALK.seq, "seq", 0, 0.42, 0.56); go(HIT); pace = 0.17; } },
      { hold: 4600, run: function () { if (mode === "seq" && n === HIT && target === HIT) { talk = TALK.found; pace = 0; seg.set("seq"); look(0.5, 0.62); roomFor(); say(); st.invalidate(); } else scene(TALK.found, "seq", HIT, 0.5, 0.62); } }
    ]);
    words();
    return {
      setLang: function (l) { ui.setLang(l); tour.setLang(l); roomFor(); words(); st.invalidate(); },
      dispose: function () { tour.stop(); st.dispose(); host.textContent = ""; }
    };
  }
};
