/* range.js — how far a delivery drone can safely fly: average-based vs probability-based range limits.
   Real: 197 public flights, 2.1% prediction error, 28 to 51% vs 0.1% or less at the range limit (first results from simulation).
   Drawn: the city, both ring sizes and how much wind shrinks them, the batch of 20 drones. 8 of 20 (40%) sits inside 28 to 51%. */
(window.WS_SCENES = window.WS_SCENES || {}).range = {
  name: ["How far can a drone fly?", "드론의 안전한 비행 거리"], kind: ["Project", "프로젝트"],
  line: ["I fitted a battery model to 197 public flights and found, for each kind of weather, the range where the chance of running out stays at 0.1% or less. Our team of four was named an Excellent Research Team in December 2026.",
    "공개 비행 197회로 배터리 소모 모형을 맞추고, 배터리가 떨어질 확률이 0.1% 이하인 비행 거리를 날씨별로 구했습니다. 4인 팀 과제이며 2026년 12월 우수연구팀에 선정됐습니다."],
  mount: function (host, ctx) {
    var K = WS_KIT, T = THREE, f = K.frame(host), ui = K.ui(f.ctl, ctx.lang), c = K.colors(), PI = Math.PI;
    var N = 20, LOST = 8, CRUISE = 1.5, FLIGHT = 5, FALL = 0.55, HOVER = 0.25;      /* seconds */
    var R = { calm: { avg: 5.5, prob: 4.0 }, wind: { avg: 4.4, prob: 3.1 } };   /* schematic radii, no unit */
    var plan = "avg", weather = "calm", phase = "idle", clock = 0, home = N;
    var cur = { avg: R.calm.avg, prob: R.calm.prob }, from = null, ringT = 1;
    var talk = null, speed = 1, lead = 0, bare = false;              /* set by the tour: its sentence, flight pace, seconds already hovered, rings not drawn yet */
    var base = { dist: 27, y: 0 }, cam = { t: 1, from: null, to: { z: 1, yaw: 0.5, pitch: 0.86 } }, zoom = 1;

    function col(hex) { return new T.Color(hex).convertSRGBToLinear(); }
    function mix(a, b, k) { return "#" + new T.Color(a).lerp(new T.Color(b), k).getHexString(); }
    var dark = new T.Color(c.bg).getHSL({}).l < 0.5;
    var paper = dark ? mix(c.surf, c.ink, 0.3) : "#FFFFFF", ground = dark ? mix(c.surf, c.ink, 0.1) : mix(c.surf, c.line, 0.75);
    function mat(hex, o) { var m = K.mat(0xffffff, o); m.color.copy(col(hex)); return m; }
    function flat(hex, op, o) { return new T.MeshBasicMaterial(Object.assign({ color: col(hex), transparent: op < 1, opacity: op, side: T.DoubleSide }, o || {})); }
    var seed = 11; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

    var st = K.stage(f.view, { fov: 26, yaw: 0.5, pitch: 0.86, dist: 27, target: [0, 0, 0], shadows: true });
    var key = K.lights(st.scene, { shadows: 8, ambient: dark ? 0.6 : 0.72, key: dark ? 0.6 : 0.5 }); key.position.set(-6, 10, 5);
    st.renderer.shadowMap.autoUpdate = true;
    var root = st.scene;

    /* one geometry out of many, so the city and each drone are single meshes */
    function merge(list) {
      var p = [], n = [];
      list.forEach(function (g) { var q = g.index ? g.toNonIndexed() : g; p.push.apply(p, q.attributes.position.array); n.push.apply(n, q.attributes.normal.array); if (q !== g) q.dispose(); g.dispose(); });
      var o = new T.BufferGeometry(); o.setAttribute("position", new T.Float32BufferAttribute(p, 3)); o.setAttribute("normal", new T.Float32BufferAttribute(n, 3)); return o;
    }
    function box(w, h, d, x, y, z) { return new T.BoxGeometry(w, h, d).translate(x, y, z); }
    function add(geo, m, cast, recv) { var o = new T.Mesh(geo, m); o.castShadow = !!cast; o.receiveShadow = !!recv; root.add(o); return o; }

    /* the paper city: a round board, blocks between roads, a few trees */
    add(new T.CylinderGeometry(6.2, 6.2, 0.16, 72).translate(0, -0.08, 0), mat(ground), false, true);
    var blocks = [], boxes = [], trees = [], ink = [];
    function edges(g) { var e = new T.EdgesGeometry(g); ink.push.apply(ink, e.attributes.position.array); e.dispose(); }
    for (var ix = -5; ix <= 5; ix++) for (var iz = -5; iz <= 5; iz++) {
      var gx = ix * 1.24, gz = iz * 1.24, d = Math.hypot(gx, gz); if (d < 2.4 || d > 5.75) continue;
      if (rnd() < 0.18) { for (var k = 0; k < 3; k++) trees.push(new T.ConeGeometry(0.1, 0.32, 7).translate(gx + (rnd() - 0.5) * 0.5, 0.16, gz + (rnd() - 0.5) * 0.5)); continue; }
      var two = rnd() < 0.5, along = rnd() < 0.5;
      for (var b = 0; b < (two ? 2 : 1); b++) {
        var w = two && along ? 0.3 : 0.66, dp = two && !along ? 0.3 : 0.66, h = 0.12 + rnd() * rnd() * 0.42;
        var x = gx + (two && along ? (b ? 0.18 : -0.18) : 0), z = gz + (two && !along ? (b ? 0.18 : -0.18) : 0), g = box(w, h, dp, x, h / 2, z);
        edges(g); boxes.push(g); blocks.push([x, z, w / 2, dp / 2]);
      }
    }
    add(merge(boxes), mat(paper), true, true); add(merge(trees), mat(mix(ground, c.ink3, 0.55)), true, true);

    /* the hub: a subway entrance (canopy, stairwell) in the middle of a landing apron with one mark per drone */
    add(new T.CircleGeometry(1.95, 56).rotateX(-PI / 2).translate(0, 0.006, 0), mat(paper), false, true);
    root.add(new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0, 0.45, 0), new T.Vector3(0, 2.1, 0)]), new T.LineBasicMaterial({ color: col(c.ink2) })));
    var hub = [box(0.62, 0.05, 0.42, 0, 0.42, 0), box(0.05, 0.4, 0.42, -0.285, 0.2, 0), box(0.05, 0.4, 0.42, 0.285, 0.2, 0)]; hub.forEach(edges);
    add(merge(hub), mat(c.ink2), true, false);
    add(new T.PlaneGeometry(0.52, 0.42).rotateX(-PI / 2).translate(0, 0.012, 0), flat(dark ? "#000000" : c.ink, 1));
    var lineGeo = new T.BufferGeometry(); lineGeo.setAttribute("position", new T.Float32BufferAttribute(ink, 3));
    root.add(new T.LineSegments(lineGeo, new T.LineBasicMaterial({ color: col(c.ink), transparent: true, opacity: dark ? 0.35 : 0.3 })));

    /* range limits: a flat band on the ground, plus a faint copy that shows through the houses */
    function ring() {
      var geo = new T.RingGeometry(1, 1.0001, 128, 1), g = {};
      g.solid = new T.Mesh(geo, flat(c.ink3, 1)); g.ghost = new T.Mesh(geo, flat(c.ink3, 0.3, { depthTest: false, depthWrite: false }));
      g.disc = new T.Mesh(new T.CircleGeometry(1, 96), flat(c.acc, dark ? 0.16 : 0.1, { depthWrite: false }));
      [g.solid, g.ghost, g.disc].forEach(function (m, i) { m.rotation.x = -PI / 2; m.position.y = i === 2 ? 0.004 : 0.02; root.add(m); }); g.ghost.renderOrder = 3;
      g.set = function (r, on) {
        var a = geo.attributes.position, w = on ? 0.05 : 0.02;
        for (var i = 0; i <= 128; i++) { var t = i / 128 * PI * 2, cs = Math.cos(t), sn = Math.sin(t); a.setXY(i, cs * (r - w), sn * (r - w)); a.setXY(i + 129, cs * (r + w), sn * (r + w)); }
        a.needsUpdate = true; geo.computeBoundingSphere(); g.disc.scale.setScalar(r); g.disc.visible = on;
        g.solid.material.color.copy(col(on ? c.acc : c.ink3)); g.ghost.material.color.copy(col(on ? c.acc : c.ink3)); g.ghost.material.opacity = on ? 0.4 : 0.2;
      };
      return g;
    }
    var rings = { avg: ring(), prob: ring() };

    /* drones and their parcels */
    var parts = [box(0.15, 0.07, 0.15, 0, 0, 0), box(0.42, 0.022, 0.03, 0, 0.02, 0).rotateY(PI / 4), box(0.42, 0.022, 0.03, 0, 0.02, 0).rotateY(-PI / 4)];
    for (var q = 0; q < 4; q++) parts.push(new T.CylinderGeometry(0.095, 0.095, 0.014, 14).translate(Math.cos(q * PI / 2 + PI / 4) * 0.2, 0.045, Math.sin(q * PI / 2 + PI / 4) * 0.2));
    var droneGeo = merge(parts).scale(1.3, 1.3, 1.3); droneGeo.addGroup(0, 108, 0); droneGeo.addGroup(108, Infinity, 1);      /* 3 boxes of 36 vertices, then the rotors */
    var parcelGeo = box(0.17, 0.14, 0.17, 0, 0, 0), okMat = [mat(c.ink), mat(mix(c.ink, c.surf, 0.38))], lostMat = [mat(c.acc), mat(mix(c.acc, c.surf, 0.35))], parcelMat = mat(dark ? c.ink2 : "#D9C9AE");
    var markMat = flat(c.acc, 1), markGeo = new T.RingGeometry(0.42, 0.47, 40).rotateX(-PI / 2), slotGeo = new T.RingGeometry(0.17, 0.195, 24).rotateX(-PI / 2), slotMat = flat(c.ink3, 0.8);
    var drones = [], inner = 0, outer = 0;
    for (var i = 0; i < N; i++) {
      var near = i % 3 === 0, sa = near ? inner++ / 7 * PI * 2 : (outer++ + 0.7) / 13 * PI * 2, sr = near ? 0.86 : 1.56;
      var dr = { a: i / N * PI * 2 + 0.05, sx: Math.cos(sa) * sr, sz: Math.sin(sa) * sr, body: add(droneGeo, okMat, true, false), parcel: add(parcelGeo, parcelMat, true, false),
        mark: add(markGeo, markMat), delay: (i * 7 % N) / N * 0.8, fall: 0, lean: 0 };
      var sl = add(slotGeo, slotMat); sl.position.set(dr.sx, 0.012, dr.sz); drones.push(dr);
    }
    function clear(x, z) { return blocks.every(function (b) { return Math.abs(x - b[0]) > b[2] + 0.2 || Math.abs(z - b[1]) > b[3] + 0.2; }); }
    function smooth(t) { t = K.clamp(t, 0, 1); return t * t * (3 - 2 * t); }
    function reach(u) { return smooth(u < 0.5 ? (u - 0.05) / 0.43 : (0.95 - u) / 0.43); }        /* 0 at the hub, 1 at the limit */
    function lift(u) { var e = Math.min(u, 1 - u); return CRUISE * smooth(e / 0.12) * (1 - 0.45 * smooth(1 - Math.abs(u - 0.5) / 0.08)); }

    /* who runs out this time, and where on the way home (always over a street, never on a roof) */
    function draw() {
      var order = drones.slice().sort(function () { return Math.random() - 0.5; }), left = plan === "avg" ? LOST : 0, r = R[weather][plan];
      drones.forEach(function (d) { d.fall = 0; });
      order.forEach(function (d) {
        if (!left) return;
        for (var n = 0; n < 60; n++) {
          var k = 0.25 + Math.random() * 0.6, x = d.sx + (Math.cos(d.a) * r - d.sx) * k, z = d.sz + (Math.sin(d.a) * r - d.sz) * k;
          if (Math.hypot(x, z) < 2.4 || !clear(x, z)) continue;
          if (drones.some(function (o) { return o.fall && Math.hypot(o.fx - x, o.fz - z) < 0.95; })) continue;
          var lo = 0.52, hi = 0.95; for (var m = 0; m < 24; m++) { var mid = (lo + hi) / 2; if (reach(mid) > k) lo = mid; else hi = mid; }
          d.fall = lo; d.fx = x; d.fz = z; d.lean = Math.random() < 0.5 ? 0.42 : -0.42; left--; return;
        }
      });
    }
    function pose() {
      var r = cur[plan]; home = 0;
      drones.forEach(function (d) {
        var t = phase === "idle" ? 0 : phase === "hover" ? HOVER * K.ease(clock / 0.8) : Math.max(0, clock - d.delay) + lead, u = K.clamp(t / FLIGHT, 0, 1), down = d.fall ? K.clamp((t - d.fall * FLIGHT) / FALL, 0, 1) : 0;
        if (down) u = d.fall;
        var ex = Math.cos(d.a) * r, ez = Math.sin(d.a) * r, k = reach(u), y = 0.06 + lift(u), out = u < 0.5;
        d.body.position.set(d.sx + (ex - d.sx) * k, down ? y + (0.13 - y) * down * down : y, d.sz + (ez - d.sz) * k);
        d.body.rotation.set(down * d.lean, 0, down * d.lean * 0.7); d.body.material = down ? lostMat : okMat;
        d.parcel.position.set(out ? d.body.position.x : ex, out ? y - 0.12 : 0.07 + Math.max(0, lift(0.5) - 0.12) * (1 - smooth((u - 0.5) / 0.05)), out ? d.body.position.z : ez);
        d.parcel.visible = phase !== "idle" && u > 0.02;
        d.mark.visible = down === 1; if (down === 1) d.mark.position.set(d.fx, 0.014, d.fz);
        if (u >= 1) home++;
      });
    }

    /* labels */
    var tHub = st.pin("", new T.Vector3(0, 2.1, 0), { dy: -11 }), tAvg = st.pin("", new T.Vector3()), tProb = st.pin("", new T.Vector3());
    [tHub, tAvg, tProb].forEach(function (p) { p.el.style.textShadow = "0 0 3px S,0 0 3px S,0 0 5px S,0 0 7px S".replace(/S/g, c.surf); });
    var note = document.createElement("p"); note.className = "sc-note"; note.style.textShadow = tHub.el.style.textShadow; f.view.appendChild(note);
    st.beforeRender = function () {
      function at(p, r, a, dy) { a += st.yaw; p.at.set(Math.sin(a) * r, 0, Math.cos(a) * r); p.dy = dy; }
      at(tAvg, cur.avg, 0, 14); at(tProb, cur.prob, 0, 13);
    };
    function tags() {
      var ko = ui.lang === "ko", n = phase === "idle" || phase === "hover" ? (ko ? "지하철역" : "Subway station") : (ko ? home + "대 돌아옴" : home + " back");
      tHub.el.innerHTML = "<b>" + n + "</b>";
      var a = ko ? "평균으로 정한 거리" : "Limit by average", p = ko ? "확률로 정한 거리" : "Limit by probability"; tAvg.hidden = tProb.hidden = bare;
      tAvg.el.innerHTML = plan === "avg" ? "<b>" + a + "</b>" : a; tProb.el.innerHTML = plan === "prob" ? "<b>" + p + "</b>" : p;
    }
    function say() {
      var ko = ui.lang === "ko", s;
      note.textContent = bare ? (ko ? "도시는 개략도입니다." : "The city is schematic.") : ko ? "도시와 거리는 개략도이고, 비율은 시뮬레이션 1차 결과입니다(진행 중)." : "City and ring sizes are schematic. Rates are first simulation results (in progress).";
      if (talk) s = K.pick(talk, ui.lang);
      else if (phase === "fly") s = ko ? "드론 " + N + "대가 정해진 거리까지 갔다가 돌아오는 중입니다." : N + " drones are flying to the limit and back.";
      else if (phase === "done") s = plan === "avg"
        ? (ko ? N + "대 가운데 " + LOST + "대가 배터리가 떨어져 돌아오지 못했습니다. 시뮬레이션에서는 날씨에 따라 28~51%가 그랬습니다."
              : LOST + " of " + N + " ran out of battery before getting home. In the simulations it was 28 to 51%, depending on the weather.")
        : (ko ? N + "대가 모두 돌아왔습니다. 배터리가 떨어질 확률이 0.1% 이하라서 " + N + "대 정도로는 한 대도 잃지 않는 것이 보통입니다."
              : "All " + N + " came home. The chance of running out is 0.1% or less, so a batch of " + N + " would normally lose none.");
      else s = (weather === "wind" ? (ko ? "바람이 불면 두 거리가 모두 줄어듭니다. " : "Wind shrinks both limits. ") : "") + (plan === "avg"
        ? (ko ? "평균적인 배터리 소모만 보고 정한 거리입니다. 이 선까지 드론을 보내 보십시오." : "This limit assumes every flight uses an average amount of battery. Send the drones out to it.")
        : (ko ? "배터리가 떨어질 확률이 0.1% 이하가 되도록 더 가깝게 정한 거리입니다." : "This limit is set closer in, so the chance of running out of battery stays at 0.1% or less."));
      if (f.say.textContent !== s) f.say.textContent = s; tags();
    }
    function drawRings() { rings.avg.set(cur.avg, plan === "avg"); rings.prob.set(cur.prob, plan === "prob");
      ["avg", "prob"].forEach(function (k) { var g = rings[k]; g.solid.visible = g.ghost.visible = !bare; g.disc.visible = !bare && plan === k; }); }
    function aim() { zoom = cam.to.z; if (cam.t < 1) { var k = K.ease(cam.t), a = cam.from, b = cam.to; zoom = K.tween(a.z, b.z, k); st.yaw = K.tween(a.yaw, b.yaw, k); st.pitch = K.tween(a.pitch, b.pitch, k); } st.dist = base.dist * zoom; st.target.y = base.y * zoom * zoom * zoom; }
    function look(z, yaw, pitch) { cam.from = { z: zoom, yaw: st.yaw, pitch: st.pitch }; cam.to = { z: z, yaw: yaw, pitch: pitch }; cam.t = ctx.reduced ? 1 : 0; if (ctx.reduced) { st.yaw = yaw; st.pitch = pitch; } aim(); }
    function busy(on) { go.el.disabled = on; go.el.style.opacity = on ? 0.55 : 1; go.label(on ? ["In flight", "비행 중"] : ["Send flights", "비행 보내기"]); }

    function change() {                        /* a new plan or weather: drones back on the apron, rings slide to size */
      phase = "idle"; clock = 0; busy(false); from = { avg: cur.avg, prob: cur.prob }; ringT = 0;
      if (ctx.reduced) { cur.avg = R[weather].avg; cur.prob = R[weather].prob; ringT = 1; }
      drawRings(); pose(); say(); st.invalidate();
    }
    function launch(grow) {                   /* grow: the rings open out first (the tour), then the flights leave */
      ringT = grow ? 0 : 1; if (grow) { from = { avg: 2, prob: 2 }; cur.avg = cur.prob = 2; } else { cur.avg = R[weather].avg; cur.prob = R[weather].prob; }
      drawRings(); draw();
      if (ctx.reduced) { phase = "done"; clock = 99; } else { phase = "fly"; clock = 0; busy(true); }
      pose(); say(); st.invalidate();
    }
    function mine() { talk = null; speed = 1; lead = 0; look(1, st.yaw, bare ? 0.86 : st.pitch); bare = false; }      /* the visitor took over */
    var seg = ui.seg([{ v: "avg", label: ["By average", "평균으로 계획"] }, { v: "prob", label: ["By probability", "확률로 계획"] }], plan, function (v) { mine(); plan = v; change(); }, ["Plan", "계획"]);
    var wx = ui.seg([{ v: "calm", label: ["Calm", "잔잔함"] }, { v: "wind", label: ["Windy", "바람"] }], weather, function (v) { mine(); weather = v; change(); }, ["Weather", "날씨"]);
    var go = ui.button(["Send flights", "비행 보내기"], function () { if (phase !== "fly") { mine(); launch(); } });
    wx.el.style.width = "auto"; wx.el.style.flex = go.el.style.flex = "0 1 auto"; go.el.style.minWidth = "7.6em";       /* weather and the button share one row on a phone */
    st.onResize(function (w, h) { var narrow = w / h < 1.3; base.dist = narrow ? 30.5 : 26.5; base.y = narrow ? -2 : -1.4; aim(); wx.el.style.flex = go.el.style.flex = w < 560 ? "1 1 0" : "0 1 auto"; });
    st.orbit({ pitch: [0.4, 1.3] });
    st.onOrbit = function () { if (cam.t < 1) { cam.from.yaw = cam.to.yaw = st.yaw; cam.from.pitch = cam.to.pitch = st.pitch; } };
    st.loop(function (dt) {
      var moving = false;
      if (cam.t < 1) { cam.t = Math.min(1, cam.t + dt / 0.9); aim(); if (cam.t === 1) { st.yaw = cam.to.yaw; st.pitch = cam.to.pitch; } moving = true; }
      if (ringT < 1) {
        ringT = Math.min(1, ringT + dt / 0.6); var k = K.ease(ringT);
        cur.avg = K.tween(from.avg, R[weather].avg, k); cur.prob = K.tween(from.prob, R[weather].prob, k); drawRings(); return true;
      }
      if (phase === "hover" && clock < 0.8) { clock += dt; pose(); return true; }
      if (phase !== "fly") return moving;
      clock += dt * speed; pose(); tags();
      if (clock > FLIGHT + 0.85) { phase = "done"; busy(false); if (talk === TALK.out) talk = TALK.lost; pose(); say(); }
      return true;
    });

    /* the story it tells on its own */
    var TALK = {
      ask: ["Parcels arrive by subway, and drones carry them the last stretch. How far can a drone go and still get home?",
        "지하철로 온 택배를 드론이 마지막 구간만 배달합니다. 얼마나 멀리 보내도 무사히 돌아오는지 알아야 합니다."],
      out: ["This limit assumes every flight uses an average amount of battery. " + N + " drones fly out to it and turn back.",
        "평균적인 배터리 소모만 보고 정한 거리입니다. 이 선까지 드론 " + N + "대를 보냅니다."],
      lost: [LOST + " of the " + N + " ran out of battery before getting home. In the simulations it was 28 to 51%, depending on the weather.",
        N + "대 가운데 " + LOST + "대가 배터리가 떨어져 돌아오지 못했습니다. 시뮬레이션에서는 날씨에 따라 28~51%가 그랬습니다."],
      safe: ["This limit is where the chance of running out is 0.1% or less. It is closer in, and all " + N + " come home.",
        "이번에는 배터리가 떨어질 확률이 0.1% 이하인 거리까지만 보냅니다. 더 가깝지만 " + N + "대가 모두 돌아옵니다."],
      wind: ["Wind pulls both limits inward, so the safe distance has to be worked out for each kind of weather.",
        "바람이 불면 두 거리가 모두 줄어듭니다. 그래서 안전한 거리를 날씨마다 따로 구했습니다."],
      did: ["I fitted a battery model to 197 public flights (2.1% prediction error) and found, for each kind of weather, how far a drone can fly with a 0.1% or lower chance of running out.",
        "공개 비행 197회로 배터리 소모 모형을 맞추고(예측 오차 2.1%), 배터리가 떨어질 확률이 0.1% 이하인 거리를 날씨별로 구했습니다."]
    };
    function roomFor() {                       /* keep the sentence area as tall as the longest tour sentence, so the page below never jumps */
      var p = f.say.cloneNode(false), h = 0; p.removeAttribute("aria-live"); p.style.cssText = "position:absolute;visibility:hidden;min-height:0;width:" + f.say.clientWidth + "px"; host.appendChild(p);
      for (var k in TALK) { p.textContent = K.pick(TALK[k], ui.lang); h = Math.max(h, p.offsetHeight); } host.removeChild(p); f.say.style.minHeight = h + "px";
    }
    function scene(words, p, w, z, pitch) {     /* the whole state for one step, drones on the apron */
      talk = words; plan = p; weather = w; seg.set(p); wx.set(w); speed = 1.4; lead = 0; bare = false; look(z, 0.5, pitch); roomFor(); change();
    }
    var tour = K.tour(f, ctx, [
      { hold: 4000, run: function () { scene(TALK.ask, "avg", "calm", ctx.reduced ? 1 : 0.5, ctx.reduced ? 0.86 : 0.56); bare = !ctx.reduced; ringT = 1; cur.avg = R.calm.avg; cur.prob = R.calm.prob; phase = "hover"; clock = ctx.reduced ? 99 : 0; drawRings(); pose(); say(); } },
      { hold: 5000, run: function () { var up = phase === "hover"; scene(TALK.out, "avg", "calm", 1, 0.86); lead = up ? HOVER : 0; launch(true); } },
      { hold: 4000, run: function () {
        if (!(plan === "avg" && weather === "calm" && (phase === "fly" || phase === "done"))) { scene(TALK.lost, "avg", "calm", 1, 0.86); draw(); }
        talk = TALK.lost; look(1, 0.5, 0.86); cur.avg = R.calm.avg; cur.prob = R.calm.prob; ringT = 1; phase = "done"; clock = 99; busy(false); drawRings(); pose(); say(); st.invalidate();
      } },
      { hold: 4800, run: function () { scene(TALK.safe, "prob", "calm", 1, 0.86); launch(); } },
      { hold: 3400, run: function () { scene(TALK.wind, "prob", "wind", 1, 0.86); } },
      { hold: 4000, run: function () { scene(TALK.did, "prob", "calm", 1, 0.86); } }
    ]);
    return {
      setLang: function (l) { ui.setLang(l); tour.setLang(l); roomFor(); say(); st.invalidate(); },
      dispose: function () { tour.stop(); st.dispose(); okMat.concat(lostMat).forEach(function (m) { m.dispose(); }); host.textContent = ""; }
    };
  }
};
