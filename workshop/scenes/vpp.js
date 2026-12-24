/* vpp.js — daily net profit of a power plant's bid once equipment failure has a price.
   Computed, not drawn. Formula and constants copied from compute() in the case study page, vpp_trade_guard/index.html:
     net = RATED_KW * r * DAILY_HOURS * price - min(1, p0 * failMult(r) * heatFactor(t)) * (REPAIR_COST + PENALTY_COST)
   r = output ratio, p0 = failure probability at full output. The outside temperature stays at that page's default, 31.4 C. */
(window.WS_SCENES = window.WS_SCENES || {}).vpp = {
  name: ["Bids that price in failure", "설비 고장까지 따지는 전력 입찰"], kind: ["Project", "프로젝트"],
  line: ["As lead of a team of three, I built a bidding system that prices in equipment failure and won gold, 1st of 23 teams, at an energy AI hackathon. The AI only proposes, code does the math, and a person approves.",
    "설비가 고장 날 때의 손실까지 따지는 전력 입찰 시스템을 3인 팀 팀장으로 만들어, 에너지 AI 해커톤에서 금상(23팀 중 1위)을 받았습니다. AI는 제안만 하고, 계산은 코드가, 승인은 사람이 합니다."],
  mount: function (host, ctx) {
    var K_FAILURE = 7.34, REPAIR_COST = 2500000, PENALTY_COST = 1000000, RATED_KW = 1000, DAILY_HOURS = 4, TEMP = 31.4;
    function heatFactor(t) { return 1 + Math.max(0, t - 25) * 0.01; }
    function failMult(r) { return r <= 0 ? 0 : Math.exp(K_FAILURE * (r - 1)); }
    function net(r, p0, price) { return RATED_KW * r * DAILY_HOURS * price - Math.min(1, p0 * failMult(r) * heatFactor(TEMP)) * (REPAIR_COST + PENALTY_COST); }
    function best(p0, price) { var b = 0, v = 0; for (var i = 1; i <= 1000; i++) { var n = net(i / 1000, p0, price); if (n > v) { v = n; b = i / 1000; } } return b; }

    var K = WS_KIT, T = THREE, f = K.frame(host), ui = K.ui(f.ctl, ctx.lang), c = K.colors();
    var P0 = 0.01, P1 = 0.30, NR = 60, NP = 58, W = 6, D = 5, Y = 2.1e-6;      /* Y: scene height per won */
    var p = 0.20, price = 142;
    function X(r) { return (r - 0.5) * W; } function Z(q) { return ((q - P0) / (P1 - P0) - 0.5) * D; }
    function P(r, q, up) { return new T.Vector3(X(r), net(r, q, price) * Y + (up || 0), Z(q)); }
    function col(hex) { return new T.Color(hex).convertSRGBToLinear(); }
    function mix(a, b, k) { return "#" + new T.Color(a).lerp(new T.Color(b), k).getHexString(); }
    var dark = new T.Color(c.bg).getHSL({}).l < 0.5;

    var st = K.stage(f.view, { fov: 24, yaw: 0.62, pitch: 0.5, dist: 20, target: [0, 0, 0] }), root = st.scene;
    K.lights(root, { ambient: dark ? 0.55 : 0.62, key: dark ? 0.7 : 0.55 }).position.set(-7, 8, 3); st.renderer.localClippingEnabled = true;

    /* the profit surface: one geometry, drawn light above zero and dark below it */
    var geo = new T.PlaneGeometry(1, 1, NR, NP), pos = geo.attributes.position;
    function skin(hex, sign) { var m = K.mat(0xffffff, { side: T.DoubleSide, clippingPlanes: [new T.Plane(new T.Vector3(0, sign, 0), 0)], polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); m.color.copy(col(hex)); root.add(new T.Mesh(geo, m)); }
    skin(dark ? mix(c.surf, c.ink, 0.36) : "#FFFFFF", 1); skin(dark ? mix(c.surf, c.ink, 0.17) : mix(c.surf, c.ink3, 0.75), -1);
    var RS = [], PS = [0.01, 0.05, 0.10, 0.15, 0.20, 0.25, 0.30], i, j; for (i = 0; i <= 10; i++) RS.push(i / 10);
    var grid = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: col(c.ink), transparent: true, opacity: dark ? 0.32 : 0.28 })); root.add(grid);
    grid.geometry.setAttribute("position", new T.BufferAttribute(new Float32Array((RS.length * NP + PS.length * NR) * 6), 3)); grid.frustumCulled = false;

    /* the sheet of paper at zero: above it the day earns money, below it the day loses money */
    var sheet = new T.Mesh(new T.PlaneGeometry(W, D).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: col(dark ? c.surf : c.bg), transparent: true, opacity: dark ? 0.35 : 0.5, side: T.DoubleSide, depthWrite: false })); root.add(sheet);
    function line(pts, hex, op) { var l = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: col(hex), transparent: op < 1, opacity: op })); root.add(l); return l; }
    var v = function (x, y, z) { return new T.Vector3(x, y, z); }, a = W / 2, b = D / 2, M = 1e6 * Y;
    line([v(-a, 0, -b), v(a, 0, -b), v(a, 0, b), v(-a, 0, b), v(-a, 0, -b)], c.ink2, 1);
    line([v(-a, 0, -b), v(-a, M, -b)], c.ink3, 1); line([v(-a, M, -b), v(-a + 0.18, M, -b)], c.ink3, 1); line([v(-a, M / 2, -b), v(-a + 0.18, M / 2, -b)], c.ink3, 1);

    /* ridge (best output for each failure probability), the cut at the chosen probability, and its two points */
    function tube(rad, hex) { var m = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: col(hex) })); root.add(m);
      return function (pts) { m.geometry.dispose(); m.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(pts), pts.length * 2, rad, 7); }; }
    var ridge = tube(0.045, c.acc), cut = tube(0.022, c.ink), zero = tube(0.014, c.ink2);
    function ball(r, hex) { var m = new T.Mesh(new T.SphereGeometry(r, 24, 16), new T.MeshBasicMaterial({ color: col(hex) })); root.add(m); return m; }
    var bBest = ball(0.15, c.acc), bFull = ball(0.1, c.ink), stem = line([v(0, 0, 0), v(0, 0.75, 0)], c.acc, 1);
    var halo = "0 0 3px S,0 0 3px S,0 0 5px S,0 0 7px S".replace(/S/g, c.surf);
    function pin(at, o) { var t = st.pin("", at, o); t.el.style.textShadow = halo; return t; }
    var tBest = pin(v(0, 0, 0), { dy: -11 }), tFull = pin(v(0, 0, 0), { dy: 20 });
    var ax = { r0: pin(v(X(0), 0, b), { dx: 8, dy: 17 }), r5: pin(v(X(0.5), 0, b), { dx: -12, dy: 15 }), r10: pin(v(X(1), 0, b), { dx: -28, dy: 12 }), rT: pin(v(X(0.25), 0, b), { dx: -24, dy: 28 }),
      p0: pin(v(-a, 0, Z(0.01)), { dx: -16, dy: -7 }), p5: pin(v(-a, 0, Z(0.15)), { dx: -18, dy: -8 }), p10: pin(v(-a, 0, Z(0.30)), { dx: -18, dy: -6 }), pT: pin(v(-a, 0, Z(0.15)), { dx: -40, dy: -28 }),
      y0: pin(v(a, 0, -b), { dx: 14, dy: 9 }), y1: pin(v(-a, M, -b), { dy: -11 }), y5: pin(v(-a, M / 2, -b), { dx: 34 }) };
    var note = document.createElement("p"); note.className = "sc-note"; f.view.appendChild(note);

    function surface() {                                     /* price changed */
      var q, r, n = 0, arr = grid.geometry.attributes.position.array;
      for (j = 0; j <= NP; j++) for (i = 0; i <= NR; i++) { r = i / NR; q = P0 + (P1 - P0) * j / NP; pos.setXYZ(j * (NR + 1) + i, X(r), net(r, q, price) * Y, Z(q)); }
      pos.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
      function seg(A, B) { arr[n++] = A.x; arr[n++] = A.y; arr[n++] = A.z; arr[n++] = B.x; arr[n++] = B.y; arr[n++] = B.z; }
      RS.forEach(function (r) { for (j = 0; j < NP; j++) seg(P(r, P0 + (P1 - P0) * j / NP, 0.006), P(r, P0 + (P1 - P0) * (j + 1) / NP, 0.006)); });
      PS.forEach(function (q) { for (i = 0; i < NR; i++) seg(P(i / NR, q, 0.006), P((i + 1) / NR, q, 0.006)); });
      grid.geometry.attributes.position.needsUpdate = true;
      var top = [], edge = [];
      for (j = 0; j <= NP; j++) {
        q = P0 + (P1 - P0) * j / NP; var bq = best(q, price); top.push(P(bq, q, 0.03));
        if (net(1, q, price) < 0) { var lo = bq, hi = 1; for (var k = 0; k < 30; k++) { var m = (lo + hi) / 2; if (net(m, q, price) > 0) lo = m; else hi = m; } edge.push(v(X(lo), 0.012, Z(q))); }
      }
      ridge(top); if (edge.length > 1) zero(edge); else zero([v(a, 0, b), v(a, 0, b - 0.01)]);
    }
    function mark() {                                        /* price or failure probability changed */
      var pts = [], bp = best(p, price), B = P(bp, p, 0.03), F = P(1, p, 0.02);
      for (i = 0; i <= NR; i++) pts.push(P(i / NR, p, 0.02)); cut(pts);
      bBest.position.copy(B); stem.position.copy(B); bFull.position.copy(F); bFull.visible = bp < 1;
      tBest.at.copy(B); tBest.at.y += 0.75; tFull.at.copy(F); tFull.hidden = bp >= 0.995;
    }
    function man(n) { return Math.round(Math.abs(n) / 1e4); }                         /* rounded to 10,000 won */
    function won(n) { var m = man(n); return ui.lang === "ko" ? m + "만\u00a0원" : "₩" + (m * 1e4).toLocaleString("en-US"); }
    function say() {
      var ko = ui.lang === "ko", bp = best(p, price), nb = net(bp, p, price), nf = net(1, p, price), pc = Math.round(p * 100) + "%", bc = Math.round(bp * 100) + "%";
      ax.r0.el.textContent = "0%"; ax.r5.el.textContent = "50%"; ax.r10.el.textContent = "100%"; ax.p0.el.textContent = "1%"; ax.p5.el.textContent = "15%"; ax.p10.el.textContent = "30%";
      ax.rT.el.textContent = ko ? "출력 비율" : "Output"; ax.pT.el.textContent = ko ? "고장 확률" : "Failure"; ax.y0.el.textContent = ko ? "0원" : "0"; ax.y1.el.textContent = ko ? "하루 100만 원" : "₩1M a day"; ax.y5.el.textContent = ko ? "50만\u00a0원" : "₩0.5M";
      tBest.el.innerHTML = "<b>" + (ko ? "출력 " + bc + ", " + won(nb) : bc + " output, " + won(nb)) + "</b>";
      tFull.el.textContent = (ko ? "최대 출력, " : "Full, ") + (man(nf) && nf < 0 ? "−" : "") + won(nf);
      note.textContent = ko ? "외기온 31.4℃ 기준이고, 수리비와 위약금은 해커톤 모델의 가정값입니다." : "At 31.4℃, with repair and penalty costs assumed in the hackathon model.";
      var s = ko ? "최대 출력에서 고장 날 확률이 " + pc + "인 설비라면, " : "With a " + pc + " chance of failing at full output, ";
      if (bc === "100%") s += ko ? "최대 출력으로 돌릴 때 가장 많이 남습니다. 하루 " + won(nb) + "입니다." : "running flat out still earns the most: " + won(nb) + " a day.";
      else {
        s += ko ? "출력을 약 " + bc + "로 낮출 때 가장 많이 남습니다. 하루 " + won(nb) + "입니다. " : "running at about " + bc + " earns the most: " + won(nb) + " a day. ";
        if (!man(nf)) s += ko ? "최대 출력으로 돌리면 남는 돈이 거의 없습니다." : "Running flat out would earn almost nothing.";
        else if (nf < 0) s += ko ? "최대 출력으로 돌리면 하루 " + won(nf) + "을 잃습니다." : "Running flat out would lose " + won(nf) + " a day.";
        else if (man(nb) === man(nf)) s += ko ? "최대 출력과 차이는 거의 없습니다." : "Flat out is almost the same.";
        else s += ko ? "최대 출력으로 돌리면 " + won(nf) + "으로 줄어듭니다." : "Running flat out would bring that down to " + won(nf) + ".";
      }
      f.say.textContent = s;
    }
    ui.range({ label: ["Failure risk", "고장 확률"], min: 1, max: 30, step: 1, value: p * 100, fmt: function (x) { return x + "%"; } }, function (x) { p = x / 100; mark(); say(); st.invalidate(); });
    ui.range({ label: ["Power price", "전력 가격"], min: 50, max: 250, step: 2, value: price, fmt: function (x, l) { return l === "ko" ? x + "원/kWh" : "₩" + x + "/kWh"; } }, function (x) { price = x; surface(); mark(); say(); st.invalidate(); });
    st.onResize(function (w, h) { var narrow = w / h < 1.3; st.dist = narrow ? 24.5 : 21.5; st.target.y = narrow ? -0.75 : -0.35; });
    var pr = new T.Vector3(), ORDER = ["rT", "pT", "y1", "r10", "p10", "r0", "p0", "y0", "r5", "p5", "y5"];
    st.beforeRender = function () {                          /* reading labels stay inside the view and off the note */
      function at(t) { pr.copy(t.at).project(st.camera); return { x: (pr.x + 1) / 2 * st.w, y: (1 - pr.y) / 2 * st.h, half: t.el.offsetWidth / 2 }; }
      var B = at(tBest), F = at(tFull), low = st.h - note.offsetHeight - 24;
      tBest.dx = K.clamp(B.x, B.half + 8, st.w - B.half - 8) - B.x; tBest.dy = Math.min(B.y - 11, low) - B.y;
      tFull.dx = Math.min(F.half + 10, st.w - F.half - 8 - F.x); tFull.dy = Math.min(F.y + 18, low) - F.y;
      var kept = [[tBest, B]].concat(tFull.hidden ? [] : [[tFull, F]]);
      ORDER.forEach(function (k) {                           /* an axis label steps aside for a reading or a more important axis label */
        var t = ax[k], m = at(t);
        t.hidden = kept.some(function (o) { return Math.abs(o[1].x + o[0].dx - m.x - (t.dx || 0)) < o[1].half + m.half + 3 && Math.abs(o[1].y + o[0].dy - m.y - (t.dy || 0)) < 17; });
        if (!t.hidden) kept.push([t, m]);
      });
    };
    st.orbit({ yaw: [-0.2, 1.35], pitch: [0.12, 1.2] });
    surface(); mark(); say();
    return { setLang: function (l) { ui.setLang(l); say(); st.invalidate(); }, dispose: function () { st.dispose(); host.textContent = ""; } };
  }
};
