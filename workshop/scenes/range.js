/* range.js — how far a delivery drone can safely fly, as a flat map seen from above.
   Real: 197 public flights, 2.1% prediction error, 28 to 51% against 0.1% or less at the limit (first simulation results, in progress).
   Drawn: the map, both ring sizes, how much wind shrinks them, the batch of 20 drones. 8 of 20 (40%) sits inside 28 to 51%. */
(window.WS_SCENES = window.WS_SCENES || {}).range = {
  name: ["How far can a drone fly?", "드론의 안전한 비행 거리"], kind: ["Project", "프로젝트"],
  line: ["I fitted a battery model to 197 public flights and found, for each kind of weather, the range where the chance of running out stays at 0.1% or less. Our team of four was named an Excellent Research Team in December 2026.",
    "공개 비행 197회로 배터리 소모 모형을 맞추고, 배터리가 떨어질 확률이 0.1% 이하인 비행 거리를 날씨별로 구했습니다. 4인 팀 과제이며 2026년 12월 우수연구팀에 선정됐습니다."],
  mount: function (host, ctx) {
    var K = WS_KIT, f = K.frame(host), ui = K.ui(f.ctl, ctx.lang), c = K.colors(), NS = "http://www.w3.org/2000/svg";
    var N = 20, STOP = { 1: 0.3, 3: 0.55, 6: 0.18, 8: 0.42, 11: 0.6, 13: 0.25, 16: 0.48, 18: 0.2 }, LOST = 8;   /* which drones stop, and how far into the way back */
    var PROB = 0.7, WIND = 0.78, WAIT = 500, FLIGHT = 2600;                                                     /* schematic ring sizes; milliseconds */
    var W = 0, H = 0, cx = 0, cy = 0, R = 0, raf = 0, dead = false, view = null;
    function P(p) { return K.pick(p, ui.lang); }
    function el(tag, to, a) { var e = document.createElementNS(NS, tag); set(e, a || {}); to.appendChild(e); return e; }
    function set(e, a) { for (var k in a) e.setAttribute(k, a[k]); }
    function put(t, s, x, y, size, max) {      /* text no wider than max */
      t.textContent = s; set(t, { x: x, y: y, "font-size": size });
      var w = t.getComputedTextLength(); if (w > max) t.setAttribute("font-size", (size * max / w).toFixed(2));
    }
    var svg = el("svg", f.view, { width: "100%", height: "100%", "aria-hidden": "true", style: "display:block" });
    var halo = { stroke: c.surf, "stroke-width": 6, "stroke-linejoin": "round", "paint-order": "stroke" };
    var streets = el("path", svg, { fill: "none", stroke: c.line, "stroke-width": 1.5 }), rail = el("path", svg, { fill: "none", stroke: c.ink3, "stroke-width": 3 });
    var avg = { g: el("g", svg) }, prob = { g: el("g", svg) };
    avg.ring = el("path", avg.g, { fill: "none", stroke: c.ink, "stroke-width": 1.5, "stroke-dasharray": "5 5" });
    prob.area = el("circle", prob.g, { fill: c.acc, "fill-opacity": 0.08 });
    prob.ring = el("path", prob.g, { fill: "none", stroke: c.acc, "stroke-width": 2.5 });
    var wind = el("path", svg, { fill: "none", stroke: c.ink2, "stroke-width": 1.5, "stroke-linecap": "round" });
    var hub = el("text", svg, Object.assign({ fill: c.ink, "text-anchor": "middle", "font-weight": 500 }, halo));
    var fleet = el("g", svg), drones = [], i;
    for (i = 0; i < N; i++) {                  /* angles leave the bottom free for the ring names; a stopped drone turns into a cross */
      var g = el("g", fleet), a = (118 + (i + 0.5) * 304 / N) * Math.PI / 180;
      drones.push({ g: g, x: Math.cos(a), y: Math.sin(a), stop: STOP[i], ok: el("path", g, { d: "M-4-4L4 4M4-4L-4 4M-4-4h.01M4-4h.01M4 4h.01M-4 4h.01", stroke: c.ink2, "stroke-width": 1.4, fill: "none" }),
        tips: el("path", g, { d: "M-4-4h.01M4-4h.01M4 4h.01M-4 4h.01", stroke: c.ink2, "stroke-width": 4, "stroke-linecap": "round" }),
        dot: el("circle", g, { r: 2.2, fill: c.ink2 }),
        x2: el("path", g, { d: "M-6-6L6 6M6-6L-6 6", stroke: c.ink, "stroke-width": 3, "stroke-linecap": "round" }) });
    }
    var station = el("circle", svg, { fill: c.surf, stroke: c.ink, "stroke-width": 3 });
    avg.lab = el("text", avg.g, Object.assign({ fill: c.ink, "text-anchor": "middle" }, halo));
    prob.lab = el("text", prob.g, Object.assign({ fill: c.acc, "text-anchor": "middle", "font-weight": 600 }, halo));
    svg.appendChild(avg.g); svg.appendChild(prob.g); svg.appendChild(fleet);          /* names over the map, drones over the names */
    var big = el("text", svg, Object.assign({ fill: c.ink, "font-weight": 600 }, halo)), sub = el("text", svg, Object.assign({ fill: c.ink2 }, halo));
    var note = document.createElement("p"); note.className = "sc-note"; note.style.right = "auto"; note.style.background = c.surf; f.view.appendChild(note);

    /* the state: ring opacities, ring scale (wind), flight progress 0..1 (null: everybody parked) */
    var cur = { hub: 0, avg: 0, prob: 0, size: 1, wind: 0, fly: null };
    function layout() {
      if (dead || !W) return;
      var phone = W < 480, x = phone ? 16 : 36, small = phone ? 13.5 : 16;
      note.textContent = P(["Schematic. Early simulation, in progress.", "개략도, 시뮬레이션 1차 결과(진행 중)"]);
      var low = note.offsetHeight + 24;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      if (phone) { R = Math.min((H - 62 - low) / 2, W / 2 - 14); cx = W / 2; cy = 62 + R; } else { R = Math.min((H - 28 - low) / 2, W * 0.28); cx = W * 0.655; cy = 28 + R; }
      set(rail, { d: "M0 " + (cy + H * 0.1) + "L" + (cx - R * 0.5) + " " + cy + "H" + (cx + R * 0.6) + "L" + W + " " + (cy - H * 0.12) });
      set(streets, { d: [-1.05, -0.45, 0.5, 1.1].map(function (k) { return "M" + (cx + R * k) + " 0L" + (cx + R * (k - 0.12)) + " " + H; }).join("") + [-0.62, 0.62].map(function (k) { return "M0 " + (cy + R * (k + 0.08)) + "L" + W + " " + (cy + R * (k - 0.1)); }).join("") });
      set(station, { cx: cx, cy: cy, r: 7 });
      put(hub, P(["Subway station", "지하철역"]), cx, cy + 46, small, 200);
      avg.lab.textContent = P(["By average", "평균으로 계획"]); prob.lab.textContent = P(["By probability", "확률로 계획"]);
      set(avg.lab, { x: cx, "font-size": small }); set(prob.lab, { x: cx, "font-size": small });
      avg.w = avg.lab.getComputedTextLength(); prob.w = prob.lab.getComputedTextLength();
      layout.x = x; layout.phone = phone; paint();
    }
    function ring(o, r) {                      /* a circle left open at the bottom, where its name sits */
      var x = Math.min(o.w / 2 + 5, r * 0.95), y = Math.sqrt(r * r - x * x);
      o.ring.setAttribute("d", "M" + (cx - x) + " " + (cy + y) + "A" + r + " " + r + " 0 1 1 " + (cx + x) + " " + (cy + y));
    }
    var seen = "";
    function headline(home, lost) {
      var h = view.head(home, lost), key = h.join("|") + W + H; if (key === seen) return; seen = key;
      var ph = layout.phone, max = ph ? W - 76 : cx - R - layout.x - 14;
      put(big, h[0], layout.x, ph ? 33 : 78, ph ? 25 : 44, max); put(sub, h[1], layout.x, ph ? 53 : 106, ph ? 13.5 : 16, ph ? W * 0.46 : max);
    }
    function paint() {
      if (!W || !view) return;
      var ra = R * cur.size, rp = R * PROB * cur.size, out = view.plan === "avg" ? ra : rp, home = 0, lost = 0, park = 24;
      hub.style.opacity = cur.hub; avg.g.style.opacity = cur.avg; prob.g.style.opacity = cur.prob;
      ring(avg, ra); ring(prob, rp); set(prob.area, { cx: cx, cy: cy, r: rp });
      avg.lab.setAttribute("y", cy + ra + 5); prob.lab.setAttribute("y", cy + rp + 5);
      drones.forEach(function (d, k) {
        var r = park, dead1 = false, u = cur.fly === null ? null : K.clamp(cur.fly * 1.15 - 0.15 * ((k * 7) % N) / N, 0, 1);
        if (u !== null) {
          var back = (u - 0.5) * 2;
          if (u <= 0.5) r = K.tween(park, out, u * 2);
          else { if (d.stop && view.plan === "avg" && back >= d.stop) { back = d.stop; dead1 = true; lost++; } r = K.tween(out, park, back); }
          if (u === 1 && !dead1) home++;
        }
                d.g.setAttribute("transform", "translate(" + (cx + d.x * r).toFixed(1) + " " + (cy + d.y * r).toFixed(1) + ")");
        var home1 = r - park < 6; d.dot.style.display = home1 ? "" : "none";
        d.ok.style.display = d.tips.style.display = dead1 || home1 ? "none" : ""; d.x2.style.display = dead1 ? "" : "none";
      });
      wind.style.opacity = cur.wind;
      var L = R * 0.34, sh = (cur.wind - 1) * 24;
      set(wind, { d: [[-1.25, -0.42], [0.5, -0.92], [0.72, -0.72], [0.62, 0.78], [-1.05, 0.7]].map(function (p) { var x = cx + R * p[0] + sh, y = cy + R * p[1]; return "M" + x + " " + y + "q" + L / 4 + " -7 " + L / 2 + " 0t" + L / 2 + " 0"; }).join("") });
      headline(home, lost);
    }
    /* change to a view: rings ease over 600 ms, then the drones fly if the view has a flight */
    function show(v, fresh) {
      cancelAnimationFrame(raf); view = v; seg.set(v.plan); f.say.textContent = P(v.say); seen = "";
      if (fresh) { cur.avg = cur.prob = cur.wind = 0; cur.size = 1; }
      v.hub = v === V.ask ? 1 : 0;                                                          /* the station is named once, then its label makes room */
      var keys = ["hub", "avg", "prob", "size", "wind"], from = keys.map(function (k) { return cur[k]; });
      if (ctx.reduced) { keys.forEach(function (k) { cur[k] = v[k]; }); cur.fly = v.fly ? 1 : null; paint(); return; }
      cur.fly = v.fly ? 0 : null; var t0 = performance.now();
      (function tick() {
        var t = performance.now() - t0, k = K.ease(t / 600);
        keys.forEach(function (n, j) { cur[n] = K.tween(from[j], v[n], k); });
        if (v.fly) cur.fly = K.clamp((t - WAIT) / FLIGHT, 0, 1);
        paint(); if (t < (v.fly ? WAIT + FLIGHT : 600)) raf = requestAnimationFrame(tick);
      })();
    }
    var V = {
      ask: { plan: "avg", avg: 0, prob: 0, size: 1, wind: 0, head: function () { return P([["How far is safe?", "there and back"], ["어디까지 안전할까", "갔다가 돌아오려면"]]); },
        say: ["Parcels arrive by subway, and drones carry them the last stretch. How far can a drone go and still get home?",
          "지하철로 온 택배를 드론이 마지막 구간만 배달합니다. 얼마나 멀리 보내도 무사히 돌아올까요?"] },
      avg: { plan: "avg", avg: 1, prob: 0, size: 1, wind: 0, fly: true, head: function (home, lost) { return P([[lost + " of " + N, "ran out on the way back"], [N + "대 중 " + lost + "대", "돌아오다 배터리 소진"]]); },
        say: ["With a limit set by average battery use, 28 to 51% of simulated flights to that limit ran out. Here, that is " + LOST + " of " + N + " drones.",
          "평균 소모량으로 한계를 정하면, 그 거리까지 간 비행의 28~51%에서 배터리가 떨어졌습니다. 그림에서는 " + N + "대 중 " + LOST + "대입니다."] },
      prob: { plan: "prob", avg: 0.7, prob: 1, size: 1, wind: 0, fly: true, head: function (home) { return P([[home + " of " + N, "came home"], [N + "대 중 " + home + "대", "무사히 돌아옴"]]); },
        say: ["With a limit set by probability, the range is shorter, but the chance of running out stayed at 0.1% or less in every weather condition.",
          "확률로 한계를 정하면 거리는 짧아지지만, 배터리가 떨어질 확률은 모든 날씨 조건에서 0.1% 이하였습니다."] },
      wind: { plan: "prob", avg: 0.7, prob: 1, size: WIND, wind: 1, head: function () { return P([["In wind, shorter", "both limits move in"], ["바람 불면 더 짧게", "두 한계 모두 줄어듦"]]); },
        say: ["Wind shortens both limits, so I worked out the safe range for each kind of weather.",
          "바람이 불면 두 한계가 모두 줄어듭니다. 그래서 안전한 거리를 날씨별로 따로 구했습니다."] },
      did: { plan: "prob", avg: 0, prob: 1, size: 1, wind: 0, head: function () { return P([["0.1% or less", "chance of running out"], ["0.1% 이하", "배터리가 떨어질 확률"]]); },
        say: ["I fitted the battery model to 197 public flights (2.1% prediction error) and used it to set these limits.",
          "공개 비행 197회로 배터리 소모 모형을 맞추고(예측 오차 2.1%), 이 모형으로 안전한 거리를 구했습니다."] }
    };
    function roomFor() {                       /* as tall as the longest sentence, so the page below never jumps */
      var p = f.say.cloneNode(false), h = 0, k; p.removeAttribute("aria-live"); p.style.cssText = "position:absolute;visibility:hidden;min-height:0;width:" + f.say.clientWidth + "px"; host.appendChild(p);
      for (k in V) { p.textContent = P(V[k].say); h = Math.max(h, p.offsetHeight); } p.remove(); f.say.style.minHeight = h + "px";
    }
    var seg = ui.seg([{ v: "avg", label: ["By average", "평균으로 계획"] }, { v: "prob", label: ["By probability", "확률로 계획"] }], "avg", function (v) { show(V[v]); }, ["Plan", "계획"]);
    function size() { W = f.view.clientWidth; H = f.view.clientHeight; seen = ""; layout(); roomFor(); }
    var ro = new ResizeObserver(size); ro.observe(f.view); size();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!dead) size(); });
    var tour = K.tour(f, ctx, ctx.reduced ? [{ run: function () { show(V.avg); } }] : [
      { hold: 3000, run: function () { show(V.ask, true); } },
      { hold: 5000, run: function () { show(V.avg, true); } },
      { hold: 4500, run: function () { show(V.prob); } },
      { hold: 3500, run: function () { show(V.wind); } },
      { hold: 3500, run: function () { show(V.did); } }
    ]);
    return {
      setLang: function (l) { ui.setLang(l); tour.setLang(l); f.say.textContent = P(view.say); seen = ""; layout(); roomFor(); },
      dispose: function () { dead = true; tour.stop(); cancelAnimationFrame(raf); ro.disconnect(); host.textContent = ""; }
    };
  }
};
