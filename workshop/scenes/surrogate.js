/* surrogate.js — can the quick estimate (surrogate model) be trusted? Plain 2D: two bars, a count of dots, two bars.
   Every length and count is a real result: 95.3% estimated against 1.3% over 300 solver runs, 7 of 32 surrogate-based optima
   and 8 of 8 solver-based ones met the constraint, worst-case bias cut 11.6 times. The record does not say the 95.3% design
   is one of the 32, so no sentence links them. */
(window.WS_SCENES = window.WS_SCENES || {}).surrogate = {
  name: ["Trust the quick estimate?", "빠른 추정, 믿어도 될까"], kind: ["Project", "프로젝트"],
  line: ["I re-checked every answer that quick estimates (surrogate models) gave on public tutorial problems, using about 3,600 runs of the real solver, and cut their worst-case bias 11.6 times.",
    "빠른 추정(대리모델)이 고른 답을 실제 계산(solver)으로 모두 다시 확인했습니다. 공개 튜토리얼 문제에서 약 3,600번 계산했고, 최악의 편향을 11.6배 줄였습니다."],
  mount: function (host, ctx) {
    var K = WS_KIT, f = K.frame(host), ui = K.ui(f.ctl, ctx.lang), c = K.colors(), NS = "http://www.w3.org/2000/svg";
    var EST = 95.3, REAL = 1.3, CUT = 11.6, ALL = 32, PASS = 7, OWN = 8;
    var W = 0, H = 0, raf = 0, dead = false, words = null;
    function P(p) { return K.pick(p, ui.lang); }
    function el(tag, to, a) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); to.appendChild(e); return e; }
    function set(e, a) { for (var k in a) e.setAttribute(k, a[k]); }
    function text(to, fill, weight) { return el("text", to, { fill: fill, "font-weight": weight || 400 }); }
    /* write a text at x, y no wider than max: it shrinks rather than runs out of the view */
    function put(t, s, x, y, size, max) {
      t.textContent = s; set(t, { x: x, y: y, "font-size": size });
      var w = t.getComputedTextLength(); if (w > max) t.setAttribute("font-size", (size * max / w).toFixed(2));
    }
    var svg = el("svg", f.view, { width: "100%", height: "100%", "aria-hidden": "true", style: "display:block" });

    /* one group per picture; only one shows at a time */
    function pair() {
      var g = el("g", svg), rows = [0, 1].map(function (i) {
        return { lab: text(g, c.ink2), ask: text(g, c.ink3, 600), num: text(g, i ? c.acc : c.ink, 600), track: el("rect", g, { fill: "none", stroke: c.ink3, "stroke-width": 1 }), bar: el("rect", g, { fill: i ? c.acc : c.ink2 }) };
      });
      return { g: g, rows: rows };
    }
    var gap = pair(), bias = pair(), dots = { g: el("g", svg), all: [], own: [] }, i;
    dots.lab = text(dots.g, c.ink2); dots.num = text(dots.g, c.acc, 600); dots.sub = text(dots.g, c.ink2);
    for (i = 0; i < ALL; i++) dots.all.push(el("circle", dots.g, { stroke: c.ink3, "stroke-width": 1.2 }));
    for (i = 0; i < OWN; i++) dots.own.push(el("circle", dots.g, { stroke: c.acc, "stroke-width": 1.2 }));
    bias.head = text(bias.g, c.acc, 600); bias.what = text(bias.g, c.ink2);
    bias.rows.forEach(function (r) { r.track.remove(); r.num.remove(); r.ask.remove(); });

    /* what is on screen: which picture, bar lengths (percent), how many dots are filled */
    var cur = { pic: "gap", est: 0, real: 0, ask: 1, pass: 0, own: 0, fade: 1, old: 0, now: 0 };
    function layout() {
      if (dead || !W) return;
      var pad = W < 480 ? 18 : 40, wide = W - pad * 2, small = W < 480 ? 14.5 : 17, top = W < 480 ? 26 : 38;
      svg.setAttribute("viewBox", "0 0 " + W + " " + H);
      /* two percentages */
      var rh = (H - top - 8) / 2, fs = Math.min(rh * 0.42, W * 0.17), bh = Math.max(16, rh * 0.15);
      gap.x = pad; gap.w = wide;
      [["Reliability, quick estimate", "빠른 추정이 말한 신뢰도"], ["Reliability, 300 solver runs", "실제로 300번 계산한 신뢰도"]].forEach(function (s, k) {
        var r = gap.rows[k], y = top + rh * k; put(r.lab, P(s), pad, y, small, wide - 40);
        put(r.num, (k ? REAL : EST) + "%", pad - fs * 0.04, y + fs * 0.98, fs, wide);
        if (k) put(r.ask, "?", pad, y + fs * 0.98, fs, wide);
        set(r.track, { x: pad, y: y + fs * 1.18, width: wide, height: bh }); set(r.bar, { x: pad, y: y + fs * 1.18, height: bh });
      });
      /* 32 picks, then the 8 found directly */
      var cols = W < 480 ? 8 : 16, lines = ALL / cols, head = Math.min(H * 0.13, W * 0.12);
      put(dots.lab, P(["Picked by the quick estimate", "빠른 추정이 고른 답"]), pad, top, small, wide - 40);
      put(dots.num, P([PASS + " of " + ALL + " passed", ALL + "개 중 " + PASS + "개 통과"]), pad, top + head * 1.05, head, wide);
      var y0 = top + head * 1.05 + 14, step = Math.min(wide / cols, (H - y0 - small - 34) / (lines + 1)), rad = step * 0.34, slack = Math.max(0, H - 30 - (y0 + step * (lines + 1) + small + 22)), y1;
      y0 += slack * 0.3; y1 = y0 + step * lines + small + 14 + slack * 0.35;
      dots.all.forEach(function (d, k) { set(d, { cx: pad + rad + 1 + step * (k % cols), cy: y0 + step * (Math.floor(k / cols) + 0.5), r: rad }); });
      put(dots.sub, P(["Found with the real solver: all " + OWN + " passed", "직접 계산해 찾은 답은 " + OWN + "개 모두 통과"]), pad, y1, small, wide);
      dots.own.forEach(function (d, k) { set(d, { cx: pad + rad + 1 + step * k, cy: y1 + 8 + step / 2, r: rad }); });
      /* worst-case bias, before and after */
      var hs = Math.min(H * 0.17, W * 0.15), by = top + hs * 1.05, room = (H - by - 24) / 2, bb = Math.min(38, room * 0.36);
      bias.w = wide;
      put(bias.what, P(["Largest error (worst-case bias)", "가장 크게 빗나간 정도(최악의 편향)"]), pad, top, small, wide - 40);
      put(bias.head, P([CUT + " times smaller", CUT + "배 감소"]), pad, by, hs, wide);
      [["Before staged sampling", "단계적 표본 추출 전"], ["After staged sampling", "단계적 표본 추출 후"]].forEach(function (s, k) {
        var r = bias.rows[k], y = by + room * k + room * 0.42; put(r.lab, P(s), pad, y, small, wide); set(r.bar, { x: pad, y: y + 10, height: bb });
      });
      paint();
    }
    function paint() {
      if (!W) return;
      [["gap", gap], ["dots", dots], ["bias", bias]].forEach(function (p) { p[1].g.style.visibility = cur.pic === p[0] ? "visible" : "hidden"; p[1].g.style.opacity = cur.fade; });
      gap.rows[0].bar.setAttribute("width", (gap.w * cur.est / 100).toFixed(2)); gap.rows[1].bar.setAttribute("width", (gap.w * cur.real / 100).toFixed(2));
      gap.rows[1].num.style.opacity = 1 - cur.ask; gap.rows[1].ask.style.opacity = cur.ask;
      dots.all.forEach(function (d, k) { d.setAttribute("fill", k < Math.round(cur.pass) ? c.acc : "none"); d.setAttribute("stroke", k < Math.round(cur.pass) ? c.acc : c.ink3); });
      dots.own.forEach(function (d) { d.setAttribute("fill", c.acc); d.style.opacity = cur.own; }); dots.sub.style.opacity = cur.own;
      bias.rows[0].bar.setAttribute("width", (bias.w * cur.old).toFixed(2)); bias.rows[1].bar.setAttribute("width", (bias.w * cur.now / CUT).toFixed(2));
    }
    /* move to a state: moves = [[key, value, delay ms, length ms], ...]; everything not named is set at once */
    function go(start, moves) {
      cancelAnimationFrame(raf); var k; for (k in start) cur[k] = start[k];
      if (ctx.reduced) { moves.forEach(function (m) { cur[m[0]] = m[1]; }); paint(); return; }
      var from = moves.map(function (m) { return cur[m[0]]; }), t0 = performance.now(); paint();
      (function tick() {
        var t = performance.now() - t0, busy = false;
        moves.forEach(function (m, n) { var u = (t - m[2]) / m[3]; cur[m[0]] = K.tween(from[n], m[1], K.ease(u)); if (u < 1) busy = true; });
        paint(); if (busy) raf = requestAnimationFrame(tick);
      })();
    }
    var SAY = {
      est: ["The quick estimate (surrogate model) said this design had a 95.3% chance of meeting its limit (reliability).",
        "빠른 추정(대리모델)은 이 설계가 조건을 지킬 확률(신뢰도)이 95.3%라고 답했습니다."],
      real: ["I ran the same design through the real solver 300 times. The measured figure was 1.3%.",
        "같은 설계를 실제 계산(solver)으로 300번 확인했더니 1.3%였습니다."],
      both: ["The quick estimate (surrogate model) said this design was 95.3% reliable. Over 300 runs of the real solver, it was 1.3%.",
        "빠른 추정(대리모델)은 이 설계의 신뢰도가 95.3%라고 답했지만, 실제 계산(solver)으로 300번 확인했더니 1.3%였습니다."],
      dots: ["Of the 32 best designs picked by quick estimates, 7 met the limit on the real solver. All 8 found directly with the solver did.",
        "추정이 고른 답 32개 중 실제로 통과한 것은 7개입니다. 추정 없이 실제 계산으로 찾은 8개는 모두 통과했습니다."],
      bias: ["Choosing the points to calculate in several stages (staged sampling) cut the largest error 11.6 times.",
        "계산할 지점을 여러 단계로 나눠 골랐더니(단계적 표본 추출) 가장 크게 빗나간 정도가 11.6배 줄었습니다."]
    };
    function say(w) { words = w; f.say.textContent = P(w); }
    function roomFor() {                       /* as tall as the longest sentence, so the page below never jumps */
      var p = f.say.cloneNode(false), h = 0, k; p.removeAttribute("aria-live"); p.style.cssText = "position:absolute;visibility:hidden;min-height:0;width:" + f.say.clientWidth + "px"; host.appendChild(p);
      for (k in SAY) { p.textContent = P(SAY[k]); h = Math.max(h, p.offsetHeight); } p.remove(); f.say.style.minHeight = h + "px";
    }
    var steps = [
      { hold: 3600, run: function () { say(SAY.est); go({ pic: "gap", fade: 1, est: 0, real: 0, ask: 1 }, [["est", EST, 150, 700]]); } },
      { hold: 4000, run: function () { say(SAY.real); go({ pic: "gap", fade: 1, est: EST, real: 0, ask: 1 }, [["ask", 0, 0, 300], ["real", REAL, 100, 400]]); } },
      { hold: 4500, run: function () { say(SAY.dots); go({ pic: "dots", fade: 0, pass: 0, own: 0 }, [["fade", 1, 0, 300], ["pass", PASS, 400, 700], ["own", 1, 1500, 400]]); } },
      { hold: 4500, run: function () { say(SAY.bias); go({ pic: "bias", fade: 0, old: 1, now: CUT }, [["fade", 1, 0, 300], ["now", 1, 600, 700]]); } }
    ];
    function size() { W = f.view.clientWidth; H = f.view.clientHeight; layout(); roomFor(); }
    var ro = new ResizeObserver(size); ro.observe(f.view); size();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!dead) size(); });
    var tour;
    if (ctx.reduced) {                         /* no autoplay: one finished picture at a time, turned by a button */
      var stills = [function () { steps[1].run(); say(SAY.both); }, steps[2].run, steps[3].run], at = 0;
      tour = K.tour(f, ctx, [{ run: stills[0] }]);
      ui.button(["Next picture", "다음 그림"], function () { at = (at + 1) % stills.length; stills[at](); });
    } else tour = K.tour(f, ctx, steps);
    return {
      setLang: function (l) { ui.setLang(l); tour.setLang(l); say(words); layout(); roomFor(); },
      dispose: function () { dead = true; tour.stop(); cancelAnimationFrame(raf); ro.disconnect(); host.textContent = ""; }
    };
  }
};
