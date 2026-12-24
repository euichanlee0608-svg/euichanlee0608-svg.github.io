/* surrogate.js — can the quick estimate (surrogate model) be trusted? Told with parts on a test wall.
   Drawing: the shelves, how far each one sags, which 7 of the 32 hold, and the 300 blocks are illustrations.
   Real results: 32 optima of which 7 met the constraint on the solver (8 of 8 found directly did), 95.3% reported against 1.3% over
   300 solver runs, worst-case bias cut 11.6 times. The blocks show the two percentages of 300 (286 and 4 standing) and the two
   gaps at the end are drawn 11.6 to 1. */
(window.WS_SCENES = window.WS_SCENES || {}).surrogate = {
  name: ["Trust the quick estimate?", "빠른 추정, 믿어도 될까"], kind: ["Project", "프로젝트"],
  line: ["I re-checked every answer that quick estimates (surrogate models) gave on public tutorial problems, using about 3,600 runs of the real solver, and cut their worst-case bias 11.6 times.",
    "빠른 추정(대리모델)이 고른 답을 실제 계산(solver)으로 모두 다시 확인했습니다. 공개 튜토리얼 문제에서 약 3,600번 계산했고, 최악의 편향을 11.6배 줄였습니다."],
  mount: function (host, ctx) {
    var K = WS_KIT, T = THREE, f = K.frame(host), ui = K.ui(f.ctl, ctx.lang), c = K.colors(), i, n;
    function P(p) { return K.pick(p, ui.lang); }
    function col(s) { return new T.Color(s).convertSRGBToLinear(); }
    function mix(a, b, k) { return "#" + new T.Color(a).lerp(new T.Color(b), k).getHexString(); }
    var dark = new T.Color(c.bg).getHSL({}).l < 0.5;
    var WALL = dark ? mix(c.surf, c.ink, 0.09) : mix(c.surf, "#e2dacb", 0.35), WOOD = dark ? mix(c.surf, c.ink, 0.42) : "#d9c9ad", IRON = dark ? mix(c.surf, c.ink, 0.74) : mix(c.ink, c.surf, 0.16);
    var st = K.stage(f.view, { fov: 24, shadows: true }), key = K.lights(st.scene, { shadows: 7, ambient: dark ? 0.62 : 0.66, key: dark ? 0.62 : 0.5 }); key.position.set(-3, 6.5, 13);
    function mat(hex, o) { var m = K.mat(0xffffff, o); m.color.copy(col(hex)); return m; }
    function mesh(g, m, to, cast) { var o = new T.Mesh(g, m); o.castShadow = cast !== false; o.receiveShadow = true; to.add(o); return o; }
    function tone(o, a, b, k) { o.material.color.copy(a).lerp(b, k); }
    var cWood = col(WOOD), cAcc = col(c.acc), wood = mat(WOOD), iron = mat(IRON), inkL = new T.MeshBasicMaterial({ color: col(c.ink) });

    /* a plank held at both ends with a load in the middle takes this shape; u runs from -1 to 1 */
    function bend(u) { var x = (1 - Math.min(1, Math.abs(u))) / 2; return 3 * x - 4 * x * x * x; }
    function plank(w, t, d, m, to) {
      var o = mesh(new T.BoxGeometry(w, t, d, 20, 1, 1), m, to), a = o.geometry.attributes.position, y0 = a.array.slice(); o.geometry.boundingSphere = new T.Sphere(new T.Vector3(), w);
      o.sag = function (s) { for (var q = 0; q < a.count; q++) a.setY(q, y0[q * 3 + 1] - s * bend(y0[q * 3] / (w / 2))); a.needsUpdate = true; o.geometry.computeVertexNormals(); };
      return o;
    }
    function weight(r, to) {                                  /* the iron weight every shelf carries */
      var g = new T.Group(); mesh(new T.CylinderGeometry(r, r * 1.12, r * 1.5, 24), iron, g).position.y = r * 0.75;
      mesh(new T.CylinderGeometry(r * 0.3, r * 0.3, r * 0.42, 14), iron, g).position.y = r * 1.65; mesh(new T.CylinderGeometry(r * 0.52, r * 0.52, r * 0.28, 18), iron, g).position.y = r * 1.95;
      to.add(g); return g;
    }

    /* ---- 1. the wall of 32 shelves, one limit line under each row ---- */
    var COLS = 8, ROWS = 4, CH = 1.5, LIMIT = 0.3, rack = new T.Group(), HOLD = [2, 7, 12, 17, 21, 24, 30], beams = [];
    var seed = 11; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    mesh(new T.BoxGeometry(COLS + 0.5, ROWS * CH + 0.3, 0.12), mat(WALL), rack, false).position.set(0, 0, -0.4);
    for (i = 0; i < COLS * ROWS; i++) {
      var x = i % COLS - (COLS - 1) / 2, y = ((ROWS - 1) / 2 - Math.floor(i / COLS)) * CH + 0.1, g = new T.Group(), ok = HOLD.indexOf(i) >= 0; g.position.set(x, y, 0); rack.add(g);
      [-0.34, 0.34].forEach(function (s) { mesh(new T.BoxGeometry(0.07, 0.1, 0.56), iron, g).position.set(s, -0.09, -0.08); });
      var b = { ok: ok, est: 0.03 + rnd() * 0.07, real: ok ? 0.08 + rnd() * 0.1 : 0.6 + rnd() * 0.22, bar: plank(0.76, 0.075, 0.44, mat(WOOD), g), w: weight(0.14, g), tick: new T.Group() };
      var tm = new T.MeshBasicMaterial({ color: col(c.ink2), transparent: true }), t1 = new T.Mesh(new T.BoxGeometry(0.035, 0.12, 0.01), tm), t2 = new T.Mesh(new T.BoxGeometry(0.035, 0.24, 0.01), tm);
      t1.position.set(-0.075, 0.045, 0); t1.rotation.z = 0.75; t2.position.set(0.03, 0.09, 0); t2.rotation.z = -0.62; b.tick.add(t1); b.tick.add(t2); b.tick.position.set(0, 0.55, 0.1); b.tm = tm; g.add(b.tick); beams.push(b);
    }
    var rows = [];
    for (n = 0; n < ROWS; n++) for (i = 0; i < 44; i++) { var d = new T.Mesh(new T.BoxGeometry(0.12, 0.032, 0.012), inkL); d.position.set((i - 21.5) * 0.19, ((ROWS - 1) / 2 - n) * CH + 0.1 - LIMIT - 0.04, 0.24); rack.add(d); rows.push(d); }
    function setRack(t) {
      beams.forEach(function (b, j) {
        var k = K.ease((t - j * 0.055) / 0.5), s = b.est + (b.real - b.est) * k; if (b.last === k) return; b.last = k;
        b.bar.sag(s); b.w.position.y = 0.037 - s; tone(b.bar, cWood, cAcc, b.ok ? k : 0);
        b.tm.opacity = b.ok ? 1 : 1 - k; b.tick.visible = b.tm.opacity > 0.02; b.tm.color.copy(col(c.ink2)).lerp(cAcc, b.ok ? k : 0);
      });
    }

    /* ---- 2. one design tested 300 times: a block is one test, a standing block kept to the limit ---- */
    var tests = new T.Group(), B = [0.2, 0.52, 0.09], inst = new T.InstancedMesh(new T.BoxGeometry(B[0], B[1], B[2]), mat("#ffffff"), 300), m4 = new T.Matrix4(), mr = new T.Matrix4(), mp = new T.Matrix4().makeTranslation(0, B[1] / 2, B[2] / 2);
    inst.castShadow = inst.receiveShadow = true; inst.frustumCulled = false; tests.add(inst);
    var tray = mesh(new T.BoxGeometry(1, 0.12, 1), mat(WALL), tests, false); tray.position.y = -0.06;
    var cols = 20, blocks = [], LOW = [9, 31, 58, 74, 96, 117, 139, 152, 171, 198, 214, 236, 263, 288], KEEP = [47, 128, 189, 251], cPale = col(dark ? mix(c.surf, c.ink, 0.3) : "#e6dccb"), tmp = new T.Color();
    for (i = 0; i < 300; i++) blocks.push({ est: LOW.indexOf(i) >= 0, ok: KEEP.indexOf(i) >= 0, r: rnd() });
    function setTests(t) {
      var nr = 300 / cols, px = 0.33, pz = 0.6;
      blocks.forEach(function (b, j) {
        var cx = j % cols, cz = Math.floor(j / cols), k = b.ok ? K.ease((t - 1.3) / 0.4) : K.clamp((t - (cx / cols) * 0.8 - b.r * 0.25) / 0.42, 0, 1), a = b.est ? 1 : b.ok ? 0 : k * k;
        m4.makeTranslation((cx - (cols - 1) / 2) * px, 0, (cz - (nr - 1) / 2) * pz - B[2] / 2 + 0.2 * a); mr.makeRotationX(-a * Math.PI / 2); inst.setMatrixAt(j, m4.multiply(mr).multiply(mp));
        inst.setColorAt(j, b.ok ? tmp.copy(cWood).lerp(cAcc, k) : tmp.copy(cWood).lerp(cPale, a));
      });
      inst.instanceMatrix.needsUpdate = true; inst.instanceColor.needsUpdate = true; tray.scale.set(cols * px + 0.35, 1, nr * pz + 0.35);
    }

    /* ---- 3. one shelf close up: the drawn sheet is the estimate, the wooden plank is the real result ---- */
    var near = new T.Group(), SAG = 1.75, GAP = 1.6, SPAN = 5.4, DEEP = 1.1;
    mesh(new T.BoxGeometry(SPAN + 1.1, 4.2, 0.12), mat(WALL), near, false).position.set(0, -1.05, -0.85);
    [-1, 1].forEach(function (s) { mesh(new T.BoxGeometry(0.22, 0.24, 1.5), iron, near).position.set(s * (SPAN / 2 - 0.12), -0.21, -0.17); });
    var real = plank(SPAN, 0.18, DEEP, wood, near), hang = weight(0.34, near); real.sag(SAG); hang.position.y = -1.1 - SAG; mesh(new T.CylinderGeometry(0.03, 0.03, 0.4, 8), iron, near).position.y = -0.25 - SAG;
    var ghostM = new T.MeshBasicMaterial({ color: col(c.ink), transparent: true, opacity: dark ? 0.16 : 0.1, side: T.DoubleSide, depthWrite: false }), ghost = new T.Mesh(new T.PlaneGeometry(SPAN, DEEP, 40, 1).rotateX(-Math.PI / 2), ghostM); ghost.frustumCulled = false; near.add(ghost);
    /* the first estimate stays as a faint line, and so does its distance from the real plank, next to the gap that is left */
    var firstM = new T.MeshBasicMaterial({ color: col(c.ink3) }), firstBar = new T.Group(), GX = 0.42; near.add(firstBar);
    for (i = 0; i < 30; i++) { var fd = new T.Mesh(new T.BoxGeometry(0.115, 0.03, 0.02), firstM); fd.position.set((i - 14.5) / 15 * SPAN / 2, 0.09 - SAG + GAP, DEEP / 2); near.add(fd); }
    var fb = new T.Mesh(new T.BoxGeometry(0.035, GAP, 0.02), firstM); fb.position.y = 0.09 - SAG + GAP / 2; firstBar.add(fb); [0, GAP].forEach(function (y) { var e = new T.Mesh(new T.BoxGeometry(0.24, 0.03, 0.02), firstM); e.position.y = 0.09 - SAG + y; firstBar.add(e); }); firstBar.position.set(GX, 0, DEEP / 2 + 0.05);
    var dash = new T.Group(); near.add(dash); for (i = 0; i < 60; i++) dash.add(new T.Mesh(new T.BoxGeometry(0.115, 0.035, 0.02), inkL));
    var accM = new T.MeshBasicMaterial({ color: cAcc }), gapG = new T.Group(), rod = new T.Mesh(new T.BoxGeometry(0.06, 1, 0.03), accM), cap1 = new T.Mesh(new T.BoxGeometry(0.36, 0.045, 0.03), accM), cap2 = cap1.clone(); gapG.add(rod); gapG.add(cap1); gapG.add(cap2); gapG.position.z = DEEP / 2 + 0.06; near.add(gapG);
    /* real solver runs added in three rounds; the estimate bends towards them */
    var runs = [[-0.62, 0], [0.62, 0], [-0.36, 1], [0.36, 1], [-0.17, 2], [0.17, 2]].map(function (r) { var o = mesh(new T.SphereGeometry(0.1, 20, 14), iron, near); o.position.set(r[0] * SPAN / 2, 0.14 - SAG * bend(r[0]), DEEP / 2 - 0.1); return { o: o, round: r[1] }; });
    var LEFT = [1, 0.5, 0.22, 1 / 11.6], gapNow = GAP;
    function setNear(t) {
      var left = LEFT[0], q; for (q = 0; q < 3; q++) left += (LEFT[q + 1] - LEFT[q]) * K.ease((t - 0.75 - q * 0.7) / 0.6);
      runs.forEach(function (r) { r.o.scale.setScalar(Math.max(0.001, K.ease((t - 0.5 - r.round * 0.7) / 0.25))); });
      gapNow = GAP * left; var s = SAG - gapNow, a = ghost.geometry.attributes.position, lift = 0.09;
      function h(u) { return lift - s * bend(u); }
      for (q = 0; q < a.count; q++) a.setY(q, h(a.getX(q) / (SPAN / 2))); a.needsUpdate = true;
      dash.children.forEach(function (o, j) { var u = ((j % 30) - 14.5) / 15, e = 0.02; o.position.set(u * SPAN / 2, h(u), (j < 30 ? 1 : -1) * DEEP / 2); o.rotation.z = Math.atan2(h(u + e) - h(u - e), e * SPAN); });
      rod.scale.y = gapNow; rod.position.y = 0.09 - SAG + gapNow / 2; cap1.position.y = 0.09 - SAG + gapNow; cap2.position.y = 0.09 - SAG;
      firstBar.visible = left < 0.97; tFix.hidden = cur !== "near" || left > 0.1;
    }

    /* ---- words over the picture ---- */
    var cap = document.createElement("div"); cap.style.cssText = "position:absolute;left:12px;top:9px;right:48px;pointer-events:none;line-height:1.35"; f.view.appendChild(cap);
    var who = document.createElement("div"), big = document.createElement("div"); who.style.cssText = "font-size:14px;color:" + c.ink2; big.style.cssText = "font-size:20px;font-weight:600;color:" + c.ink; cap.appendChild(who); cap.appendChild(big);
    var note = document.createElement("p"); note.className = "sc-note"; f.view.appendChild(note);
    var tLim = st.pin("", [0, 0, 0]), tEst = st.pin("", [-SPAN * 0.17, 0.09 - SAG + GAP, DEEP / 2], { dy: -17 }), tReal = st.pin("", [-SPAN / 2 * 0.52, -SAG * bend(0.52) - 0.1, DEEP / 2], { dy: 20, dx: -14 }), tFix = st.pin("", [SPAN / 2 * 0.43, -0.42, DEEP / 2]);
    [tLim, tEst, tReal, tFix].forEach(function (p) { p.el.style.color = c.ink; });

    /* ---- state: which picture, and whether it shows the estimate or the real result ---- */
    var CAM = { rack: { g: rack, yaw: 0.17, pitch: 0.12, w: 8.9, h: 7, y: -0.2, T: 2.3 }, tests: { g: tests, yaw: 0.16, pitch: 0.8, w: 7.9, h: 7.0, y: 0, T: 1.75 }, near: { g: near, yaw: 0.2, pitch: 0.12, w: 6.9, h: 4.6, y: -0.95, T: 2.8 } };
    var want = "rack", cur = "rack", checked = false, clock = { rack: 0, tests: 0, near: 0 }, fade = 1, turn = false, lim = { yaw: [-0.35, 0.6], pitch: [0.05, 0.7] };
    var paint = { rack: setRack, tests: setTests, near: setNear }, seg;
    function goal() { return want === "near" || checked ? CAM[want].T : 0; }
    function fit() {
      var o = CAM[cur], top = cap.offsetHeight + 14, low = note.offsetHeight + 16, room = st.h - top - low, s = Math.min((st.w - 20) / o.w, room / o.h), tan = Math.tan(12 * Math.PI / 180);
      st.dist = st.h / (2 * tan * s); st.target.set(0, o.y + (top + room / 2 - st.h / 2) / s, 0);
    }
    function enter(id) {
      cur = id; for (var q in CAM) CAM[q].g.visible = q === id; tLim.hidden = id !== "rack"; tEst.hidden = tReal.hidden = id !== "near"; tFix.hidden = true;
      st.yaw = CAM[id].yaw; st.pitch = CAM[id].pitch; lim.pitch = id === "tests" ? [0.5, 1.2] : [0.03, 0.7]; fit(); paint[id](clock[id]);
    }
    function words(manual) {
      var k = want === "near" ? 4 : (want === "tests" ? 2 : 0) + (checked ? 1 : 0);
      var W = [
        [["The quick estimate says", "빠른 추정"], ["All 32 designs hold", "설계 32개 모두 통과"], ["Shelves are drawn; the counts are real.", "선반은 그림이고, 개수는 실제 결과입니다."],
          ["An exact calculation is slow, so a quick stand-in (a surrogate model) is often used instead. It said all 32 designs stay above the limit line.", "정확한 계산은 오래 걸려서 빠른 추정(대리모델)을 대신 쓰곤 합니다. 추정은 설계 32개가 모두 한계선을 지킨다고 했습니다."]],
        [["The exact calculation says", "실제 계산(solver)"], ["7 of 32 hold", "32개 중 7개만 통과"], ["Shelves are drawn; the counts are real.", "선반은 그림이고, 개수는 실제 결과입니다."],
          manual ? ["Run on the exact calculation (the solver), 25 of the 32 sag past the limit. All 8 designs found directly with the solver held.", "실제 계산(solver)으로 보면 32개 중 25개가 한계선 아래로 처집니다. solver로 직접 찾은 설계 8개는 모두 통과했습니다."]
            : ["I re-ran every one on the exact calculation (the solver). 25 sagged past the limit, and 7 held.", "하나하나 실제 계산(solver)으로 다시 돌려 보니, 25개는 한계선 아래로 처졌고 7개만 버텼습니다."]],
        [["The quick estimate for one design", "한 설계에 대한 빠른 추정"], ["95.3% reliable", "신뢰도 95.3%"], ["One block is one test; standing means held.", "조각 하나가 시험 한 번이고, 서 있으면 통과입니다."],
          ["Now take a single design. The estimate rated it 95.3% reliable: in 300 tests, nearly all should hold.", "이번에는 설계 하나를 봅니다. 추정은 신뢰도가 95.3%라고 했습니다. 300번 시험하면 거의 다 버틴다는 뜻입니다."]],
        [["The same design, run 300 times", "같은 설계를 실제로 300번 계산"], ["1.3% reliable", "신뢰도 1.3%"], ["One block is one test; standing means held.", "조각 하나가 시험 한 번이고, 서 있으면 통과입니다."],
          ["I ran the exact calculation 300 times. Only 1.3% held.", "실제 계산을 300번 돌려 보니, 버틴 비율은 1.3%\u2060였습니다."]],
        [["Gap between estimate and reality", "추정과 실제의 차이"], ["Cut 11.6 times", "11.6배 줄임"], ["A drawing; the gap shrinks by the real ratio.", "그림이며, 차이가 줄어든 비율은 실제 결과입니다."],
          ["So I changed how the estimate is built, sampling in stages (staged sampling). Its worst-case error (bias) shrank 11.6 times.", "그래서 표본을 단계적으로 뽑아 추정을 만드는 방법(단계적 표본 추출)을 썼습니다. 최악의 오차(편향)가 11.6배 줄었습니다."]]
      ][k];
      who.textContent = P(W[0]); big.textContent = P(W[1]); note.textContent = P(W[2]); f.say.textContent = P(W[3]); words.manual = manual;
      tLim.el.innerHTML = P(["limit line", "한계선"]); tEst.el.innerHTML = P(["first estimate", "처음 추정"]); tFix.el.innerHTML = P(["corrected", "고친 추정"]); tReal.el.innerHTML = P(["reality", "실제"]);
    }
    function set(id, chk, manual) {
      if (id !== want || id === "near") clock[id] = id === "near" || !chk ? 0 : clock[id];
      if (id === want && !chk && !manual) clock[id] = Math.min(clock[id], 0.0001);
      want = id; checked = chk; seg.set(id === "near" ? null : chk ? 1 : 0); words(!!manual); turn = !manual;
      if (ctx.reduced) { clock[id] = goal(); enter(id); }
      st.invalidate();
    }
    seg = ui.seg([{ v: 0, label: ["Quick estimate", "빠른 추정"] }, { v: 1, label: ["Exact calculation", "실제 계산"] }], 0, function (v) { set(want === "near" ? "rack" : want, !!v, true); }, ["Which result to show", "보여 줄 결과"]);

    st.onResize(function (w, h) { cols = w / h > 1.3 ? 25 : 20; var o = CAM.tests; o.w = cols === 25 ? 9.4 : 7.8; o.h = cols === 25 ? 7 : 8.6; if (cur === "tests") setTests(clock.tests); fit(); });
    var pr = new T.Vector3();
    st.beforeRender = function () {
      if (cur === "rack") {                                  /* the label sits under the lowest limit line, or beside it when there is room */
        tLim.at.set(COLS / 2 + 0.25, -(ROWS - 1) / 2 * CH + 0.1 - LIMIT - 0.04, 0.24); pr.copy(tLim.at).project(st.camera);
        var x = (pr.x + 1) / 2 * st.w, half = tLim.el.offsetWidth / 2, wide = x + half * 2 + 14 < st.w; tLim.dx = wide ? half + 7 : Math.min(-half - 4, st.w - 10 - half - x); tLim.dy = wide ? 0 : 22;
      }
    };
    st.loop(function (dt) {
      var busy = false, g;
      if (want !== cur) { fade -= dt / 0.18; busy = true; if (fade <= 0) { fade = 0; enter(want); } }
      else {
        if (fade < 1) { fade = Math.min(1, fade + dt / 0.25); busy = true; }
        g = goal(); if (clock[cur] !== g && fade >= 1) { clock[cur] = g > clock[cur] ? Math.min(g, clock[cur] + dt) : Math.max(g, clock[cur] - dt * 5); paint[cur](clock[cur]); busy = true; }
        if (turn) { var ey = CAM[cur].yaw - st.yaw, ep = CAM[cur].pitch - st.pitch; if (Math.abs(ey) + Math.abs(ep) > 0.002) { st.yaw += ey * Math.min(1, dt * 6); st.pitch += ep * Math.min(1, dt * 6); busy = true; } else turn = false; }
      }
      var o = fade.toFixed(3); st.canvas.style.opacity = tLim.el.style.opacity = tEst.el.style.opacity = tReal.el.style.opacity = tFix.el.style.opacity = o;
      return busy;
    });
    [rack, tests, near].forEach(function (o) { st.scene.add(o); });
    st.onOrbit = function () { turn = false; }; st.orbit(lim);
    setTests(0); setNear(0); words(false); enter("rack");
    var tour = K.tour(f, ctx, [
      { run: function () { set("rack", false); }, hold: 4600 }, { run: function () { set("rack", true); }, hold: 5000 },
      { run: function () { set("tests", false); }, hold: 3800 }, { run: function () { set("tests", true); }, hold: 3800 }, { run: function () { set("near", true); }, hold: 5000 }]);
    return { setLang: function (l) { ui.setLang(l); tour.setLang(l); words(words.manual); fit(); st.invalidate(); }, dispose: function () { tour.stop(); st.dispose(); host.textContent = ""; } };
  }
};
