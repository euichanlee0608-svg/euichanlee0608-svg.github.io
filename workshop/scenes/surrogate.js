/* surrogate: two landscapes of one design problem: what a cheap approximate model believes, and what the real solver gives.
   The landscapes and pin positions are an illustration (the surrogate here really is a quadratic least-squares fit to 12 points of the
   drawn "solver" surface). The counts, 32 optima of which 7 met the constraint, are the real result. */
(window.WS_SCENES = window.WS_SCENES || {}).surrogate = {
  name: ["Is the surrogate right?", "대리모델의 답, 믿어도 되는가"], kind: ["Project", "프로젝트"],
  line: ["On public tutorial problems I ran the real solver about 3,600 times to check every optimum reported by surrogates, the cheap models that stand in for an expensive solver, and cut the worst-case bias 11.6 times with staged sampling.",
    "공개 튜토리얼 문제에서 실제 solver를 약 3,600번 돌려, 대리모델(비싼 solver를 대신하는 근사 모델)이 내놓은 최적해를 모두 확인했습니다. 단계적 표본 추출로 최악의 편향을 11.6배 줄였습니다."],
  mount: function (host, ctx) {
    var K = WS_KIT, T = THREE, f = K.frame(host), ui = K.ui(f.ctl, ctx.lang), c = K.colors();
    var W = 4.6, H = 3, M = 97, L = 0.52;

    /* ---- the drawn problem: height is the constrained response, L is the limit ---- */
    function truth(x, y) { var a = (x - 0.50) / 0.17, b = (y - 0.44) / 0.17; return 0.06 + 0.40 * x + 0.38 * y + 0.27 * Math.exp(-(a * a + b * b) / 2) + 0.03 * Math.sin(10 * x + 0.4) * Math.cos(8 * y + 0.6); }
    var doe = [[.04, .1], [.12, .55], [.08, .94], [.3, .2], [.27, .78], [.5, .04], [.52, .96], [.7, .24], [.74, .7], [.95, .06], [.93, .5], [.96, .93]];
    function row(x, y) { return [1, x, y, x * x, x * y, y * y]; }
    var A = [], i, j, k; for (i = 0; i < 6; i++) A.push([0, 0, 0, 0, 0, 0, 0]);
    doe.forEach(function (p) { var r = row(p[0], p[1]), t = truth(p[0], p[1]); for (i = 0; i < 6; i++) { for (j = 0; j < 6; j++) A[i][j] += r[i] * r[j]; A[i][6] += r[i] * t; } });
    for (i = 0; i < 6; i++) { var pv = A[i][i]; for (j = i; j < 7; j++) A[i][j] /= pv; for (k = 0; k < 6; k++) if (k !== i) { var q = A[k][i]; for (j = i; j < 7; j++) A[k][j] -= q * A[i][j]; } }
    function belief(x, y) { return row(x, y).reduce(function (s, v, n) { return s + v * A[n][6]; }, 0); }
    var opt = { v: -1 }, u, w;                     /* the surrogate's optimum: the best design just inside its own limit */
    for (u = 0; u <= 100; u++) for (w = 0; w <= 100; w++) { var px = u / 100, py = w / 100, gain = (px + 0.05) * (py + 0.05); if (belief(px, py) <= L - 0.03 && gain > opt.v) opt = { v: gain, x: px, y: py }; }

    /* 32 positions: all inside the surrogate's limit, 7 of them inside the solver's too (evenly spread, fixed seed) */
    var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var pts = [];
    function scatter(n, ok) {
      for (var a = 0; a < n; a++) {
        var best = null; for (var b = 0; b < 500; b++) {
          var x = 0.05 + rnd() * 0.9, y = 0.05 + rnd() * 0.9; if (!ok(belief(x, y), truth(x, y))) continue;
          var d = 9; pts.forEach(function (p) { d = Math.min(d, Math.hypot(p.x - x, p.y - y)); }); if (!best || d > best.d) best = { d: d, x: x, y: y };
        }
        pts.push(best);
      }
    }
    scatter(25, function (s, t) { return s < L - 0.02 && t > L + 0.03; });
    scatter(7, function (s, t) { return s < L - 0.02 && s > L - 0.1 && t < L - 0.015; });
    pts.forEach(function (p, n) { p.ok = n >= 25; });

    /* ---- stage: seen from the low, allowed side, so the slope rises away from the viewer ---- */
    function col(s) { return new T.Color(s).convertSRGBToLinear(); }
    var dark = col(c.bg).r < 0.2, ink = col(c.ink), acc = col(c.acc), paper = dark ? col("#7d766c") : col("#fffdf8");
    var st = K.stage(f.view, { fov: 28, yaw: 3.62, pitch: 0.58, dist: 12, shadows: true });
    K.lights(st.scene, { shadows: 4.5, ambient: dark ? 0.55 : 0.62, key: dark ? 0.6 : 0.5 }).position.set(-6, 7, 1.5);
    st.onResize(function (a, b) { var wide = a / b > 1.3; st.dist = wide ? 12.4 : 14.6; st.target.y = wide ? 0.72 : 0.6; });
    function V(x, h, y) { return new T.Vector3((x - 0.5) * W, h * H, (y - 0.5) * W); }
    var floor = new T.Mesh(new T.PlaneGeometry(14, 14), new T.ShadowMaterial({ opacity: 0.13 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.01; floor.receiveShadow = true; st.scene.add(floor);

    /* one ink shader for both: limit line, hatching where the design is not allowed, and (surrogate only) the wire mesh */
    function sheet(fn, wire) {
      var g = new T.PlaneGeometry(W, W, M - 1, M - 1); g.rotateX(-Math.PI / 2);
      var p = g.attributes.position; for (var n = 0; n < p.count; n++) p.setY(n, fn(p.getX(n) / W + 0.5, p.getZ(n) / W + 0.5) * H); g.computeVertexNormals();
      var m = new T.MeshStandardMaterial({ color: wire || dark ? paper : col("#f1ece2"), roughness: 0.95, metalness: 0, transparent: true, side: T.DoubleSide }); m.extensions = { derivatives: true };
      var un = { uInk: { value: ink }, uFade: { value: 1 }, uFill: { value: 1 }, uHatch: { value: 0.42 } };
      m.onBeforeCompile = function (s) {
        Object.assign(s.uniforms, un);
        s.vertexShader = "varying vec3 vP;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vP=position;");
        s.fragmentShader = "uniform vec3 uInk; uniform float uFade, uFill, uHatch; varying vec3 vP;\nfloat ln(float v,float w){ return 1.-smoothstep(w-.6,w+.6,abs(fract(v-.5)-.5)/max(fwidth(v),1e-4)); }\n" +
          s.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\n float h=vP.y-" + (L * H).toFixed(4) + "; float over=step(0.,h);\n" +
            " float edge=1.-smoothstep(1.3,2.5,abs(h)/max(fwidth(h),1e-4));\n" +
            (wire ? " edge*=step(.38,fract((vP.x-vP.z)*3.2)); float k=max(ln(vP.x*4.,.45),ln(vP.z*4.,.45))*.62;\n"
                  : " float k=0.;\n") +
            " k=max(k,over*ln((vP.x+vP.z)*5.5,.5)*" + (wire ? "0." : "uHatch") + "); k=max(k,edge);\n" +
            " diffuseColor.rgb=mix(diffuseColor.rgb,uInk,k); diffuseColor.a=max(k,uFill)*uFade; if(diffuseColor.a<.02) discard;");
      };
      m.customProgramCacheKey = function () { return wire ? "sur-wire" : "sur-solid"; };
      var o = new T.Mesh(g, m); o.receiveShadow = !wire; st.scene.add(o); return { mesh: o, u: un };
    }
    var solid = sheet(truth, false), wire = sheet(belief, true); wire.mesh.renderOrder = 2; solid.mesh.castShadow = true;
    /* walls that make the solver's surface a block */
    var wp = [], wi = [], side, n0;
    [[0, 0, 1, 0], [1, 0, 1, 1], [1, 1, 0, 1], [0, 1, 0, 0]].forEach(function (e) {
      for (side = 0; side < M; side++) { var t = side / (M - 1), x = e[0] + (e[2] - e[0]) * t, y = e[1] + (e[3] - e[1]) * t, a = V(x, truth(x, y), y); n0 = wp.length / 3; wp.push(a.x, a.y, a.z, a.x, 0, a.z); if (side) wi.push(n0 - 2, n0 - 1, n0, n0, n0 - 1, n0 + 1); }
    });
    var wg = new T.BufferGeometry(); wg.setAttribute("position", new T.Float32BufferAttribute(wp, 3)); wg.setIndex(wi); wg.computeVertexNormals();
    var wallM = new T.MeshStandardMaterial({ color: paper.clone().multiplyScalar(0.86), roughness: 1, transparent: true, side: T.DoubleSide }), wall = new T.Mesh(wg, wallM); wall.castShadow = true; st.scene.add(wall);

    /* the floating sheet stands on four thin posts over its outline, so its tilt reads */
    var fp = [], cs = [[0, 0], [1, 0], [1, 1], [0, 1]]; cs.forEach(function (e, n) { var a = V(e[0], 0, e[1]), b = V(cs[(n + 1) % 4][0], 0, cs[(n + 1) % 4][1]); fp.push(a.x, 0, a.z, b.x, 0, b.z, a.x, 0, a.z, a.x, belief(e[0], e[1]) * H, a.z); });
    var fg = new T.BufferGeometry(); fg.setAttribute("position", new T.Float32BufferAttribute(fp, 3)); var frameL = new T.LineSegments(fg, new T.LineBasicMaterial({ color: col(c.ink3), transparent: true })); st.scene.add(frameL);

    /* pins */
    var inkM = new T.MeshStandardMaterial({ color: ink, roughness: 0.7 }), accM = new T.MeshStandardMaterial({ color: acc, roughness: 0.6 });
    var stem = new T.CylinderGeometry(0.013, 0.007, 0.34, 8); stem.translate(0, 0.17, 0);
    var ball = new T.SphereGeometry(0.075, 18, 14), hoop = new T.TorusGeometry(0.066, 0.016, 8, 26);
    pts.forEach(function (p) {
      p.g = new T.Group(); p.stem = new T.Mesh(stem, inkM); p.ball = new T.Mesh(ball, inkM); p.ball.position.y = 0.41; p.hoop = new T.Mesh(hoop, inkM); p.hoop.position.y = 0.41;
      p.stem.castShadow = p.ball.castShadow = p.hoop.castShadow = true; p.g.add(p.stem); p.g.add(p.ball); p.g.add(p.hoop); st.scene.add(p.g);
      p.a = belief(p.x, p.y) * H; p.b = truth(p.x, p.y) * H; p.g.position.copy(V(p.x, 0, p.y));
    });
    var oa = belief(opt.x, opt.y) * H, ob = truth(opt.x, opt.y) * H, star = new T.Group();
    var s1 = new T.Mesh(stem, accM), s2 = new T.Mesh(ball, accM); s2.position.y = 0.41; s1.castShadow = s2.castShadow = true; star.add(s1); star.add(s2); star.scale.setScalar(1.7); star.position.copy(V(opt.x, 0, opt.y)); st.scene.add(star);
    /* the gap between the two heights at the same design, drawn through the surface */
    var gapM = new T.MeshBasicMaterial({ color: acc, depthTest: false, transparent: true }), gap = new T.Group();
    var bar = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, ob - oa, 8), gapM), foot = new T.Mesh(new T.SphereGeometry(0.07, 16, 12), gapM); bar.position.y = (ob - oa) / 2; gap.add(bar); gap.add(foot); gap.position.copy(V(opt.x, 0, opt.y)); gap.position.y = oa; gap.traverse(function (m) { m.renderOrder = 5; }); st.scene.add(gap);
    st.beforeRender = function () { pts.forEach(function (p) { p.hoop.quaternion.copy(st.camera.quaternion); }); };

    /* labels sit on each limit line: the surrogate's on the left, the solver's at its nearest bulge */
    function cross(fn, y, from) { for (var x = from; x < 1; x += 0.002) if (fn(x, y) >= L) return x; return 1; }
    var low = { v: 9 }; for (u = 0.25; u < 0.8; u += 0.01) { var xb = cross(truth, u, 0.02); if (xb + u < low.v) low = { v: xb + u, x: xb, y: u }; }
    var by = 0.27, tb = st.pin("", V(cross(belief, by, 0.3), L, by), { dy: 19 }), tt = st.pin("", V(low.x, L, low.y), { dy: 18 }), to = st.pin("", [0, 0, 0], { dy: -17 });
    [tb, tt, to].forEach(function (p) { p.el.style.color = c.ink; p.el.style.textShadow = "0 0 3px S,0 0 3px S,0 0 4px S,0 0 5px S".replace(/S/g, c.surf); });
    var note = document.createElement("p"); note.className = "sc-note"; f.view.appendChild(note);

    /* ---- state ---- */
    var view = "sur", many = false, now = { s: 1, t: 0, fill: 1, k: 0 };
    function P(p) { return K.pick(p, ui.lang); }
    function goal() { return view === "sur" ? { s: 1, t: 0, fill: 1, k: 0 } : view === "sol" ? { s: 0, t: 1, fill: 1, k: 1 } : { s: 1, t: 1, fill: 0, k: 1 }; }
    function paint() {
      wire.u.uFade.value = now.s; wire.u.uFill.value = now.fill * 0.62; wire.mesh.visible = now.s > 0.02;
      solid.u.uFade.value = now.t; solid.u.uHatch.value = 0.42 - 0.2 * now.s; wallM.opacity = now.t; solid.mesh.visible = wall.visible = now.t > 0.02;
      pts.forEach(function (p) { p.g.position.y = p.a + (p.b - p.a) * now.k; });
      star.position.y = oa + (ob - oa) * now.k; to.at.copy(star.position); to.at.y += 0.86; gapM.opacity = now.s * now.t; frameL.material.opacity = 0.8 * (1 - now.t); frameL.visible = now.t < 0.98;
    }
    function dress() {
      var checked = view !== "sur";
      pts.forEach(function (p) { p.g.visible = many; var hollow = checked && !p.ok; p.ball.visible = !hollow; p.hoop.visible = hollow; p.stem.material = p.ball.material = checked && p.ok ? accM : inkM; });
      [s1, s2].concat(pts.reduce(function (a, p) { return a.concat(p.stem, p.ball, p.hoop); }, [])).forEach(function (m) { m.castShadow = checked; });
      star.visible = !many; gap.visible = !many && view === "both";
      to.hidden = many; tb.hidden = many || view !== "sur"; tt.hidden = many || view === "sur";
      to.el.innerHTML = "<b>" + P(view === "sur" ? ["surrogate's optimum", "대리모델의 최적해"] : ["over the limit", "한계를 넘음"]) + "</b>";
      tb.el.textContent = P(["surrogate's limit", "대리모델이 본 한계선"]); tt.el.textContent = P(["real limit", "실제 한계선"]);
      note.textContent = P(many ? ["Drawn landscape and positions; real counts.", "지형과 위치는 그림, 개수는 실제 결과입니다."] : ["A drawing made to explain the idea.", "이해를 돕기 위해 그린 지형입니다."]);
      f.say.textContent = P(many ? {
        sur: ["These are 32 optima found through surrogates. From this view alone they all look alike; switch to the solver to see which ones hold.", "대리모델로 찾은 최적해 32개입니다. 이 화면에서는 모두 똑같아 보입니다. solver로 바꾸면 어느 것이 맞는지 보입니다."],
        sol: ["Checked on the real solver, 7 of the 32 met the constraint (solid pins) and 25 did not (hollow pins). All 8 optima found directly with the solver met it.", "실제 solver로 확인하니 32개 중 7개가 제약을 만족했고(채운 핀) 25개는 벗어났습니다(빈 핀). solver로 직접 찾은 8개는 모두 만족했습니다."],
        both: ["The solid pins, 7 of 32, sit where both models allow the design. The 25 hollow pins are allowed only by the surrogate.", "채운 핀 7개는 둘 다 허용한 자리에 있고, 빈 핀 25개는 대리모델만 허용한 자리에 있습니다."]
      }[view] : {
        sur: ["The surrogate sees a smooth slope and picks the best design just inside its dashed limit.", "대리모델은 매끈한 비탈을 보고, 점선 한계선 바로 안쪽에서 가장 좋은 설계를 고릅니다."],
        sol: ["On the real solver the same design is in the hatched area, which is not allowed. In the study, a design reported at 95.3% reliability measured 1.3% over 300 solver runs.", "실제 solver로 보면 같은 설계가 허용되지 않는 빗금 영역에 있습니다. 연구에서는 신뢰도 95.3%로 보고된 설계가 solver 300회에서 1.3%였습니다."],
        both: ["The mesh and dashed line are the surrogate; the block and solid line are the solver. The vertical bar is how far the surrogate was off at this one design.", "그물과 점선은 대리모델, 덩어리와 실선은 solver입니다. 세로 막대는 이 설계에서 대리모델이 실제와 어긋난 만큼입니다."]
      }[view]);
    }
    function change() { dress(); if (ctx.reduced) { now = goal(); paint(); } st.invalidate(); }
    ui.seg([{ v: "sur", label: ["Surrogate", "대리모델"] }, { v: "sol", label: ["Solver", "solver"] }, { v: "both", label: ["Both", "겹쳐 보기"] }], view, function (v) { view = v; change(); }, ["What to show", "보여 줄 것"]);
    ui.seg([{ v: 0, label: ["One optimum", "최적해 하나"] }, { v: 1, label: ["All 32", "32개 모두"] }], 0, function (v) { many = !!v; change(); }, ["How many optima", "최적해 수"]);
    st.loop(function (dt) {
      var g = goal(), a = 1 - Math.exp(-dt * 7), e = 0;
      for (var n in g) { var d = g[n] - now[n]; e = Math.max(e, Math.abs(d)); now[n] = Math.abs(d) < 0.004 ? g[n] : now[n] + d * a; }
      if (e) paint(); return e > 0;
    });
    st.orbit({ yaw: [3.1, 4.4], pitch: [0.45, 0.95] });
    paint(); dress();
    return { setLang: function (l) { ui.setLang(l); dress(); st.invalidate(); }, dispose: function () { st.dispose(); host.textContent = ""; } };
  }
};
