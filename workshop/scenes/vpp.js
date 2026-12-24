/* vpp.js — running a power unit flat out, and what a breakdown would cost, as a machine and two stacks of coins.
   Computed, not drawn. Formula and constants copied from compute() in the case study page, vpp_trade_guard/index.html
   (kept at vpp_trade_guard/archive/2026-12/index.html):
     net = RATED_KW * r * DAILY_HOURS * price - min(1, p0 * failMult(r) * heatFactor(t)) * (REPAIR_COST + PENALTY_COST)
   r = output ratio, p0 = failure probability at full output. The outside temperature and the power price stay at that page's defaults,
   31.4 C and 142 won per kWh. The machine and the desk are drawings; one coin is 10,000 won. */
(window.WS_SCENES = window.WS_SCENES || {}).vpp = {
  name: ["Bids that price in failure", "고장까지 따지는 전력 입찰"], kind: ["Project", "프로젝트"],
  line: ["I led a team of three that built a bidding system for selling power, one that counts what a breakdown would cost. It won gold, 1st of 23 teams, at an energy AI hackathon.",
    "설비가 고장 날 때의 손실까지 계산에 넣는 전력 입찰 시스템을 만들었습니다. 3인 팀의 팀장으로 에너지 AI 해커톤에서 금상(23팀 중 1위)을 받았습니다."],
  mount: function (host, ctx) {
    var K_FAILURE = 7.34, REPAIR_COST = 2500000, PENALTY_COST = 1000000, RATED_KW = 1000, DAILY_HOURS = 4, TEMP = 31.4, PRICE = 142;
    function heatFactor(t) { return 1 + Math.max(0, t - 25) * 0.01; }
    function failMult(r) { return r <= 0 ? 0 : Math.exp(K_FAILURE * (r - 1)); }
    function gross(r) { return RATED_KW * r * DAILY_HOURS * PRICE; }
    function risk(r, p0) { return Math.min(1, p0 * failMult(r) * heatFactor(TEMP)) * (REPAIR_COST + PENALTY_COST); }
    function net(r, p0) { return gross(r) - risk(r, p0); }
    function best(p0) { var b = 0, v = 0; for (var i = 1; i <= 100; i++) { var n = net(i / 100, p0); if (n > v) { v = n; b = i / 100; } } return b; }

    var K = WS_KIT, T = THREE, f = K.frame(host), ui = K.ui(f.ctl, ctx.lang), c = K.colors(), i;
    function P(p) { return K.pick(p, ui.lang); }
    function col(s) { return new T.Color(s).convertSRGBToLinear(); }
    function mix(a, b, k) { return "#" + new T.Color(a).lerp(new T.Color(b), k).getHexString(); }
    var dark = new T.Color(c.bg).getHSL({}).l < 0.5;
    var PAPER = dark ? mix(c.surf, c.ink, 0.12) : mix(c.surf, "#e2dacb", 0.45), CASE = dark ? mix(c.surf, c.ink, 0.46) : "#d8d6cf", WORN = dark ? "#6f5a48" : "#b39a80", RUST = dark ? "#4a3425" : "#8a5b3a",
      COIN = dark ? "#a89468" : "#dcc48c", IRON = dark ? mix(c.surf, c.ink, 0.74) : mix(c.ink, c.surf, 0.16), FACE = dark ? mix(c.surf, c.ink, 0.06) : "#fffdf8";
    var st = K.stage(f.view, { fov: 24, shadows: true }), key = K.lights(st.scene, { shadows: 6, ambient: dark ? 0.62 : 0.66, key: dark ? 0.62 : 0.5 }); key.position.set(-4, 8, 9);
    function mat(hex, o) { var m = K.mat(0xffffff, o); m.color.copy(col(hex)); return m; }
    function mesh(g, m, to, x, y, z, cast) { var o = new T.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = cast !== false; o.receiveShadow = true; to.add(o); return o; }
    function box(w, h, d, m, to, x, y, z, cast) { return mesh(new T.BoxGeometry(w, h, d), m, to, x, y, z, cast); }
    var iron = mat(IRON), paper = mat(PAPER), face = mat(FACE), inkM = new T.MeshBasicMaterial({ color: col(c.ink) }), accM = new T.MeshBasicMaterial({ color: col(c.acc) }), dimM = new T.MeshBasicMaterial({ color: col(c.ink3) });

    /* ---- the power unit: casing, a big output dial, a fan that turns with the output, and wear that shows ---- */
    var yard = new T.Group(), unit = new T.Group(), MX = -1.95; yard.add(unit); unit.position.x = MX;
    box(7.1, 0.12, 2.5, paper, yard, 0, -0.06, 0.1, false);
    var caseM = mat(CASE), cCase = col(CASE), cWorn = col(WORN), body = new T.Group(); unit.add(body);
    [-0.95, 0.95].forEach(function (x) { box(0.3, 0.14, 1.2, iron, unit, x, 0.07, 0); });
    box(2.5, 1.95, 1.3, caseM, body, 0, 1.115, 0); var roof = box(2.66, 0.1, 1.46, iron, body, 0, 2.14, 0);
    for (i = 0; i < 6; i++) box(0.03, 1.3, 0.09, iron, body, 1.27, 1.1, -0.45 + i * 0.18);
    var dial = new T.Group(); dial.position.set(-0.42, 1.2, 0.66); body.add(dial);
    var R = 0.68, A0 = Math.PI * 1.25, SW = Math.PI * 1.5; function ang(r) { return A0 - SW * r; }
    mesh(new T.CylinderGeometry(R + 0.07, R + 0.07, 0.08, 48).rotateX(Math.PI / 2), iron, dial, 0, 0, 0.02); mesh(new T.CylinderGeometry(R, R, 0.02, 48).rotateX(Math.PI / 2), face, dial, 0, 0, 0.065, false);
    for (i = 0; i <= 10; i++) { var a = ang(i / 10), len = i % 5 ? 0.09 : 0.16, tk = new T.Mesh(new T.BoxGeometry(len, i % 5 ? 0.02 : 0.034, 0.01), inkM); tk.position.set(Math.cos(a) * (R - 0.075 - len / 2), Math.sin(a) * (R - 0.075 - len / 2), 0.085); tk.rotation.z = a; dial.add(tk); }
    /* the band around the face fills up to the current output (mirrored so it runs clockwise from 0) */
    var band = new T.Mesh(new T.RingGeometry(R - 0.045, R - 0.002, 60, 1, -Math.PI / 4, SW), new T.MeshBasicMaterial({ color: col(c.ink2), side: T.DoubleSide })); band.scale.x = -1; band.position.z = 0.082; dial.add(band);
    var needle = new T.Group(), nb = new T.Shape(); nb.moveTo(-0.12, -0.035); nb.lineTo(0.5, -0.008); nb.lineTo(0.5, 0.008); nb.lineTo(-0.12, 0.035); needle.add(new T.Mesh(new T.ShapeGeometry(nb), inkM)); needle.position.z = 0.11; dial.add(needle);
    mesh(new T.CylinderGeometry(0.07, 0.07, 0.06, 20).rotateX(Math.PI / 2), iron, dial, 0, 0, 0.11);
    var fan = new T.Group(); fan.position.set(0.82, 1.5, 0.66); body.add(fan); mesh(new T.CylinderGeometry(0.33, 0.33, 0.04, 32).rotateX(Math.PI / 2), iron, body, 0.82, 1.5, 0.66, false);
    for (i = 0; i < 4; i++) { var bl = new T.Mesh(new T.CircleGeometry(0.29, 10, i * Math.PI / 2, 0.85), caseM); bl.position.z = 0.03; fan.add(bl); }
    for (i = 0; i < 4; i++) box(0.56, 0.035, 0.02, iron, body, 0.82, 0.95 - i * 0.12, 0.66, false);
    /* wear: rust and cracks that spread with the failure probability */
    var rust = new T.MeshStandardMaterial({ color: col(RUST), roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 }), spots = [], cracks = [], seed = 5; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    [[-1.02, 0.42, 0.26], [1.0, 0.36, 0.22], [0.42, 1.92, 0.2], [-1.08, 1.86, 0.17], [0.3, 0.3, 0.16]].forEach(function (s) {
      var sh = new T.Shape(); for (var q = 0; q <= 14; q++) { var a = q / 14 * Math.PI * 2, r = s[2] * (q % 14 ? 0.72 + rnd() * 0.4 : 1); sh[q ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r * 0.8); }
      var o = new T.Mesh(new T.ShapeGeometry(sh), rust); o.position.set(s[0], s[1], 0.653); o.receiveShadow = true; body.add(o); spots.push(o);
    });
    [[[0.36, 2.08], [0.46, 1.8], [0.38, 1.62], [0.5, 1.36], [0.42, 1.12]], [[1.22, 1.08], [1.02, 1.0], [0.96, 0.8], [0.74, 0.68], [0.66, 0.46]], [[-1.22, 0.78], [-1.06, 0.62], [-0.86, 0.56], [-0.78, 0.36], [-0.6, 0.26]]].forEach(function (l) {
      for (var q = 0; q < 4; q++) { var p = l[q], n = l[q + 1], dx = n[0] - p[0], dy = n[1] - p[1], o = new T.Mesh(new T.BoxGeometry(Math.hypot(dx, dy) + 0.02, 0.04 - q * 0.006, 0.01), inkM); o.position.set((p[0] + n[0]) / 2, (p[1] + n[1]) / 2, 0.662); o.rotation.z = Math.atan2(dy, dx); body.add(o); cracks.push(o); }
    });

    /* ---- two stacks: what the day earns, and what a breakdown is expected to cost. One coin is 10,000 won ---- */
    var X1 = 0.75, X2 = 2.5, TH = 0.047, RC = 0.52, cCoin = col(COIN), cAcc = col(c.acc), cLoss = col(dark ? "#8f6243" : "#80543a"), tmp = new T.Color(), m4 = new T.Matrix4(), MAX = 90, jit = [];
    for (i = 0; i < MAX; i++) jit.push([(rnd() - 0.5) * 0.05, (rnd() - 0.5) * 0.05, 0.9 + rnd() * 0.16]);
    function stack(x) { var s = new T.InstancedMesh(new T.CylinderGeometry(RC, RC, TH, 36), mat("#ffffff", { roughness: 0.7 }), MAX); s.castShadow = s.receiveShadow = true; s.frustumCulled = false; s.position.set(x, 0, 0.15); yard.add(s); return s; }
    var sEarn = stack(X1), sLoss = stack(X2);
    function pile(s, man, shade) {
      for (var q = 0; q < MAX; q++) { var h = K.clamp(man - q, 0, 1); m4.makeScale(h ? 1 : 0.0001, h ? h * 0.93 : 0.0001, h ? 1 : 0.0001); m4.setPosition(jit[q][0], (q + h / 2) * TH, jit[q][1]); s.setMatrixAt(q, m4); s.setColorAt(q, tmp.copy(shade(q)).multiplyScalar(jit[q][2])); }
      s.instanceMatrix.needsUpdate = true; s.instanceColor.needsUpdate = true;
    }
    var level = new T.Group(); yard.add(level); for (i = 0; i < 16; i++) box(0.11, 0.025, 0.02, dimM, level, X1 - RC + (i + 0.5) * (X2 - X1 + 2 * RC) / 16, 0, 0.15 + RC + 0.06, false).receiveShadow = false;

    /* ---- the desk: the AI's slip goes through the calculator and under a person's stamp ---- */
    var desk = new T.Group(), DX = 2.3; box(7.2, 0.12, 3.9, paper, desk, 0, -0.06, 0.1, false);
    box(1.5, 0.85, 1.0, caseM.clone(), desk, -DX, 0.425, -0.75).material.color.copy(cCase); box(1.15, 0.09, 0.03, inkM, desk, -DX, 0.2, -0.24, false); [-0.24, 0.24].forEach(function (x) { mesh(new T.CylinderGeometry(0.09, 0.09, 0.03, 20).rotateX(Math.PI / 2), iron, desk, -DX + x, 0.58, -0.24, false); });
    var calc = new T.Group(), keys = []; calc.position.set(0, 0.2, -0.75); calc.rotation.x = 0.28; desk.add(calc); box(1.35, 0.2, 1.5, iron, calc, 0, 0, 0); box(1.08, 0.03, 0.34, face, calc, 0, 0.11, -0.48, false);
    for (i = 0; i < 12; i++) keys.push(box(0.2, 0.08, 0.18, i === 11 ? mat(c.acc) : face, calc, -0.41 + (i % 4) * 0.273, 0.13, -0.1 + Math.floor(i / 4) * 0.28));
    var stamp = new T.Group(), woodM = mat(dark ? "#8d7355" : "#b58c5c"); stamp.position.set(DX, 0, -0.75); desk.add(stamp); mesh(new T.CylinderGeometry(0.4, 0.4, 0.2, 32), iron, stamp, 0, 0.1, 0); mesh(new T.CylinderGeometry(0.13, 0.22, 0.6, 24), woodM, stamp, 0, 0.5, 0); mesh(new T.SphereGeometry(0.24, 24, 18), woodM, stamp, 0, 0.92, 0);
    var cv = document.createElement("canvas"); cv.width = 256; cv.height = 300; var g2 = cv.getContext("2d"), tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding;
    g2.fillStyle = dark ? "#e9e4da" : "#ffffff"; g2.fillRect(0, 0, 256, 300); g2.fillStyle = "#1c1a18"; g2.font = "600 92px 'IBM Plex Sans',system-ui,sans-serif"; g2.textAlign = "center"; g2.fillText(Math.round(best(0.2) * 100) + "%", 128, 112); g2.fillStyle = "#8d857b"; g2.fillRect(34, 158, 188, 7); g2.fillRect(34, 192, 130, 7);
    var slip = new T.Group(); desk.add(slip); box(1.05, 0.03, 1.23, mat(dark ? "#e9e4da" : "#ffffff"), slip, 0, 0.03, 0); var top = new T.Mesh(new T.PlaneGeometry(1.05, 1.23).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map: tex, roughness: 1 })); top.position.y = 0.048; top.receiveShadow = true; slip.add(top);
    var mark = new T.Group(), markM = new T.MeshBasicMaterial({ color: col(dark ? "#1f3a5f" : c.acc) }); mark.position.set(0.2, 0.054, 0.32); mark.add(new T.Mesh(new T.RingGeometry(0.2, 0.25, 32).rotateX(-Math.PI / 2), markM)); [[-0.05, 0.03, 0.13, 0.8], [0.05, 0, 0.24, -0.9]].forEach(function (s) { var o = new T.Mesh(new T.PlaneGeometry(0.045, s[2]).rotateX(-Math.PI / 2), markM); o.position.set(s[0], 0.001, s[1]); o.rotation.y = s[3]; mark.add(o); }); slip.add(mark);
    var DT = 4.6;
    function setDesk(t) {
      function e(a, d) { return K.ease((t - a) / d); }
      slip.position.set(-DX + DX * e(1.2, 0.6) + DX * e(2.5, 0.6), 0, -0.55 + 1.5 * e(0.2, 0.8));
      keys.forEach(function (k, j) { var u = (t - 1.75 - (j * 5 % 12) * 0.055) / 0.16; k.position.y = 0.13 - (u > 0 && u < 1 ? 0.05 * Math.sin(u * Math.PI) : 0); });
      var go = e(3.1, 0.35), dn = e(3.45, 0.2), up = e(3.75, 0.3), back = e(4.05, 0.5), lift = go * (1 - dn) + up * (1 - back);
      stamp.position.set(DX + 0.2 * go * (1 - back), 0.05 * go * (1 - back) + 0.55 * lift, -0.75 + 2.02 * go * (1 - back)); mark.visible = t >= 3.65;
    }

    /* ---- words over the picture ---- */
    var cap = document.createElement("div"); cap.style.cssText = "position:absolute;left:12px;top:9px;right:48px;pointer-events:none;line-height:1.35"; f.view.appendChild(cap);
    var who = document.createElement("div"), big = document.createElement("div"); who.style.cssText = "font-size:14px;color:" + c.ink2; big.style.cssText = "font-size:22px;font-weight:600;font-variant-numeric:tabular-nums"; cap.appendChild(who); cap.appendChild(big);
    var note = document.createElement("p"); note.className = "sc-note"; f.view.appendChild(note);
    var under = [[MX, 0, 1.45], [X1, 0, 1.45], [X2, 0, 1.45]].map(function (p) { return st.pin("", p); }), steps = [[-DX, 0, 2.05], [0, 0, 2.05], [DX, 0, 2.05]].map(function (p) { return st.pin("", p); });
    under.concat(steps).forEach(function (p) { p.el.style.textAlign = "center"; p.el.style.fontVariantNumeric = "tabular-nums"; });

    /* ---- state ---- */
    var r = 1, p = 0.01, rNow = 0.35, pNow = 0.01, want = "yard", cur = "yard", fade = 1, clock = 0, turn = false, spin = 0, told = null, pace = 0.3;
    var CAM = { yard: { g: yard, yaw: 0.22, pitch: 0.14, w: 7.2, h: 4.4, y: 1.5 }, desk: { g: desk, yaw: 0.12, pitch: 0.72, w: 7.2, h: 4.2, y: 0.15 } }, lim = { yaw: [-0.3, 0.5], pitch: [0.05, 0.7] };
    function won(n) { return ui.lang === "ko" ? (Math.abs(n) / 1e4).toFixed(1) + "만\u00a0원" : "₩" + (Math.round(Math.abs(n) / 1e3) * 1e3).toLocaleString("en-US"); }
    function sign(n) { return Math.round(n / 1e3) < 0 ? "−" : ""; }
    function draw() {                                        /* everything here follows the output and wear on screen right now */
      var G = gross(rNow), L = risk(rNow, pNow), N = G - L, lo = Math.min(G, L) / 1e4, w = (pNow - 0.01) / 0.19;
      pile(sEarn, G / 1e4, function (q) { return N > 0 && q + 0.5 >= lo ? cAcc : cCoin; }); pile(sLoss, L / 1e4, function () { return cLoss; }); level.position.y = L / 1e4 * TH;
      needle.rotation.z = ang(rNow); band.geometry.setDrawRange(0, 6 * Math.round(rNow * 60)); caseM.color.copy(cCase).lerp(cWorn, w); roof.rotation.z = -0.035 * w;
      spots.forEach(function (s, j) { var k = K.clamp(w * 1.6 - j * 0.12, 0, 1); s.visible = k > 0.02; s.scale.setScalar(k || 0.001); }); cracks.forEach(function (s, j) { s.visible = w * 4.4 > j % 4 + 0.4; });
      if (cur !== "yard") return;
      who.textContent = P(["Left over in a day", "하루에 남는 돈"]); big.textContent = sign(N) + won(N); big.style.color = sign(N) ? c.ink : c.acc;
      under[0].el.innerHTML = P(["Output", "출력"]) + "<br><b>" + Math.round(rNow * 100) + "%</b>"; under[1].el.innerHTML = P(["Earned", "번 돈"]) + "<br><b>" + won(G) + "</b>"; under[2].el.innerHTML = P(["Breakdown cost", "고장 손실(예상)"]) + "<br><b>" + won(L) + "</b>";
    }
    function words() {
      var ko = ui.lang === "ko", N = net(r, p), b = best(p), rc = Math.round(r * 100) + "%", pc = Math.round(p * 100) + "%";
      note.textContent = want === "desk" ? P(["A drawing of how one bid is decided.", "입찰 한 건이 정해지는 순서를 그린 그림입니다."]) : P(["One coin is ₩10,000. ₩142/kWh, 31.4℃; repair and penalty costs assumed (hackathon model).", "동전 하나가 1만 원입니다. 142원/kWh, 31.4℃ 기준이며, 수리비와 위약금은 해커톤 모델의 가정값입니다."]);
      if (want === "desk") { who.textContent = P(["Who decides a bid", "입찰을 정하는 순서"]); big.textContent = P(["A person signs off", "마지막 결정은 사람"]); big.style.color = c.ink; }
      ["AI", ko ? "코드" : "Code", ko ? "사람" : "A person"].forEach(function (n, j) { steps[j].el.innerHTML = "<b>" + n + "</b><br>" + P([["proposes", "제안"], ["computes", "계산"], ["approves", "승인"]][j]); });
      f.say.textContent = told === 0 ? (ko ? "상태가 좋은 설비는 최대로 돌릴 때 가장 많이 남습니다. 고장으로 잃을 돈을 빼도 하루 " + won(N) + "입니다." : "A unit in good shape earns the most flat out: " + won(N) + " a day, even after the expected cost of a breakdown.")
        : told === 1 ? (ko ? "낡은 설비(최대 출력에서 고장 확률 " + pc + ")를 똑같이 돌리면, 고장으로 잃을 돈이 번 돈보다 커서 하루 " + won(N) + " 손해입니다." : "Run a worn unit just as hard (a " + pc + " chance of failing at full output) and the expected breakdown costs more than it earns: " + won(N) + " lost a day.")
        : told === 2 ? (ko ? "출력을 " + rc + "로 낮추면 고장 위험이 크게 줄어, 하루 " + won(N) + "이 남습니다. 이 설비로 가장 많이 남기는 출력입니다." : "Hold back to " + rc + " and the risk drops sharply, leaving " + won(N) + " a day. That is the best this unit can do.")
        : told === 3 ? (ko ? "그래서 고장 손실까지 넣어 입찰하는 시스템을 만들었습니다. AI는 제안만 하고, 계산은 코드가, 승인은 사람이 합니다." : "So the system we built counts breakdowns in every bid. The AI only proposes, code does the math, and a person approves.")
        : ko ? "최대 출력에서 고장 확률이 " + pc + "인 설비를 출력 " + rc + "로 돌리면 하루 " + won(N) + (sign(N) ? " 손해입니다. " : "이 남습니다. ") + "가장 많이 남는 출력은 약 " + Math.round(b * 100) + "%입니다."
        : "A unit with a " + pc + " chance of failing at full output, run at " + rc + ", " + (sign(N) ? "loses " : "leaves ") + won(N) + " a day. The best output is about " + Math.round(b * 100) + "%.";
    }
    function fit() {
      var o = CAM[cur], top = cur === "yard" ? 50 : cap.offsetHeight + 12, low = note.offsetHeight + 16 + 40, room = st.h - top - low, s = Math.min((st.w - 16) / o.w, room / o.h);
      st.dist = st.h / (2 * Math.tan(12 * Math.PI / 180) * s); st.target.set(0, o.y + (top + room / 2 - st.h / 2) / s, 0);
    }
    function enter(id) {
      cur = id; for (var q in CAM) CAM[q].g.visible = q === id; under.forEach(function (t) { t.hidden = id !== "yard"; }); steps.forEach(function (t) { t.hidden = id !== "desk"; });
      st.yaw = CAM[id].yaw; st.pitch = CAM[id].pitch; lim.pitch = id === "desk" ? [0.45, 1.2] : [0.05, 0.7]; draw(); setDesk(clock); fit();
    }
    var rOut = ui.range({ label: ["Output", "출력"], min: 10, max: 100, step: 1, value: 100, fmt: function (x) { return x + "%"; } }, function (x) { hand(x / 100, p); }),
      rP = ui.range({ label: ["Failure risk", "고장 확률"], min: 1, max: 20, step: 1, value: 1, fmt: function (x) { return x + "%"; } }, function (x) { hand(r, x / 100); });
    function go(id, step, r2, p2) {                           /* the whole state in one place; step = null when the visitor is driving */
      told = step; turn = step !== null; r = r2; p = p2; rOut.set(Math.round(r * 100)); rP.set(Math.round(p * 100)); if (id === "desk" && want !== "desk") clock = 0; want = id; words();
      if (ctx.reduced) { rNow = r; pNow = p; clock = id === "desk" ? DT : 0; enter(id); }
      st.invalidate();
    }
    function hand(r2, p2) { go("yard", null, r2, p2); if (cur === "yard") { rNow = r; pNow = p; draw(); } }

    st.onResize(fit);
    var pr = new T.Vector3();
    st.beforeRender = function () {                          /* readings share one line under the picture and stay inside the view */
      var line = st.h - note.offsetHeight - 16 - 20, edge = st.w - 8, q, half;
      var row = (cur === "yard" ? under : steps).map(function (t) { pr.copy(t.at).project(st.camera); return { t: t, x: (pr.x + 1) / 2 * st.w, y: (1 - pr.y) / 2 * st.h, half: t.el.offsetWidth / 2 }; }), to = row.map(function (m) { return m.x; });
      for (q = 2; q >= 0; q--) { half = row[q].half; to[q] = Math.min(to[q], edge - half); edge = to[q] - half - 9; }
      for (q = 0, edge = 8; q < 3; q++) { half = row[q].half; to[q] = Math.max(to[q], edge + half); edge = to[q] + half + 9; }
      row.forEach(function (m, k) { m.t.dx = to[k] - m.x; m.t.dy = line - m.y; });
    };
    st.loop(function (dt) {
      var busy = false, d;
      if (want !== cur) { fade -= dt / 0.18; busy = true; if (fade <= 0) { fade = 0; if (want === "yard") { if (told === 0) rNow = 0.35; else rNow = r; pNow = p; } enter(want); } }
      else {
        if (fade < 1) { fade = Math.min(1, fade + dt / 0.25); busy = true; }
        if (cur === "yard" && (rNow !== r || pNow !== p)) {
          if (pNow !== p) { d = p - pNow; pNow = Math.abs(d) < dt * 0.13 ? p : pNow + (d > 0 ? 1 : -1) * dt * 0.13; }
          else { d = r - rNow; pace = Math.max(0.09, Math.min(0.4, Math.abs(d) * 3)); rNow = Math.abs(d) < dt * pace ? r : rNow + (d > 0 ? 1 : -1) * dt * pace; }
          draw(); busy = true;
        }
        if (cur === "desk" && clock < DT && fade >= 1) { clock = Math.min(DT, clock + dt * 1.3); setDesk(clock); busy = true; }
        if (turn) { var ey = CAM[cur].yaw - st.yaw, ep = CAM[cur].pitch - st.pitch; if (Math.abs(ey) + Math.abs(ep) > 0.002) { st.yaw += ey * Math.min(1, dt * 6); st.pitch += ep * Math.min(1, dt * 6); busy = true; } else turn = false; }
      }
      if (cur === "yard" && !ctx.reduced) {                   /* the fan turns with the output; a unit likely to fail also shakes */
        spin += dt; fan.rotation.z -= dt * (1 + 9 * rNow); var sh = Math.min(1, pNow * failMult(rNow) * heatFactor(TEMP)) * 0.075; body.position.x = Math.sin(spin * 47) * sh; body.rotation.z = Math.sin(spin * 39) * sh * 0.3; busy = true;
      }
      var o = fade.toFixed(3); st.canvas.style.opacity = o; under.concat(steps).forEach(function (t) { t.el.style.opacity = o; });
      return busy;
    });
    st.scene.add(yard); st.scene.add(desk); st.onOrbit = function () { turn = false; }; st.orbit(lim);
    if (ctx.reduced) rNow = 1;
    words(); enter("yard");
    var worn = 0.2, hold = best(worn);
    var tour = K.tour(f, ctx, [
      { run: function () { if (cur === "yard") rNow = Math.min(rNow, 0.35), pNow = 0.01; go("yard", 0, 1, 0.01); }, hold: 4800 },
      { run: function () { go("yard", 1, 1, worn); }, hold: 5000 },
      { run: function () { go("yard", 2, hold, worn); }, hold: 5000 },
      { run: function () { go("desk", 3, hold, worn); }, hold: 5000 }]);
    return { setLang: function (l) { ui.setLang(l); tour.setLang(l); words(); draw(); fit(); st.invalidate(); }, dispose: function () { tour.stop(); tex.dispose(); st.dispose(); host.textContent = ""; } };
  }
};
