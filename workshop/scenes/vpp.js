/* vpp.js: money left per day against output, once the cost of a breakdown is counted. 2D, inline SVG.
   Computed, not drawn. Formula and constants copied from compute() in the case study page, vpp_trade_guard/index.html
   (kept at vpp_trade_guard/archive/2026-12/index.html):
     net = RATED_KW * r * DAILY_HOURS * price - min(1, p0 * failMult(r) * heatFactor(t)) * (REPAIR_COST + PENALTY_COST)
   r = output ratio, p0 = failure probability at full output. The outside temperature and the power price stay at that page's defaults,
   31.4 C and 142 won per kWh. */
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

    var K = WS_KIT, f = K.frame(host), ui = K.ui(f.ctl, ctx.lang), c = K.colors(), mode = "curve", p = 0.01, shown = 0.01, at = 1;
    /* one inline SVG, redrawn at the view's real pixel size, so text keeps its size at every width */
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"), w = 1, h = 1, raf = 0; svg.setAttribute("aria-hidden", "true"); svg.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block"; f.view.appendChild(svg);
    var note = document.createElement("p"); note.className = "sc-note"; f.view.appendChild(note);
    function P(p) { return K.pick(p, ui.lang); }
    function n1(v) { return v.toFixed(1); }
    function txt(s, x, y, size, col, anchor, bold) { return '<text x="' + n1(x) + '" y="' + n1(y) + '" font-size="' + size + '" fill="' + col + '" text-anchor="' + (anchor || "start") + '"' + (bold ? ' font-weight="600"' : "") + ">" + s + "</text>"; }
    function seg(x1, y1, x2, y2, col, dash) { return '<path d="M' + n1(x1) + " " + n1(y1) + "L" + n1(x2) + " " + n1(y2) + '" fill="none" stroke="' + col + '"' + (dash ? ' stroke-dasharray="3 4"' : "") + "/>"; }
    function dot(x, y, r, col) { return '<circle cx="' + n1(x) + '" cy="' + n1(y) + '" r="' + r + '" fill="' + col + '"/>'; }
    function curve(pts, col, wd) { return '<path d="M' + pts.map(function (p) { return n1(p[0]) + " " + n1(p[1]); }).join("L") + '" fill="none" stroke="' + col + '" stroke-width="' + wd + '" stroke-linejoin="round" stroke-linecap="round"/>'; }
    /* words joined by arrows: nodes = [[big word, small line under it], ...]; the size shrinks until the row fits; t = 0..1 brings them in one after another */
    var pen = document.createElement("canvas").getContext("2d");
    function wide(s, size) { pen.font = "600 " + size + "px " + getComputedStyle(f.view).fontFamily; return pen.measureText(s).width; }
    function flow(nodes, cy, t, accAt) {
      var n = nodes.length, big = Math.round(K.clamp(w * 0.085, 24, 44)) + 1, sm = w > 480 ? 16 : 14, ws, sum, gap, s = "", x;
      do { big--; ws = nodes.map(function (nd) { return Math.max(wide(nd[0], big), wide(nd[1], sm)); }); sum = ws.reduce(function (p, q) { return p + q; }, 0); gap = Math.min(w * 0.14, (w - 24 - sum) / (n - 1)); } while (gap < 34 && big > 16);
      x = (w - sum - gap * (n - 1)) / 2; flow.ends = [x + ws[0] / 2, w - x - ws[n - 1] / 2];
      nodes.forEach(function (nd, i) {
        var on = K.clamp(t * n - i, 0, 1), a = Math.min(15, gap / 2 - 7), ax = x - gap / 2, ay = cy - big * 0.35;
        s += '<g opacity="' + (0.15 + 0.85 * on).toFixed(2) + '">' + txt(nd[0], x + ws[i] / 2, cy, big, i === accAt ? c.acc : c.ink, "middle", true) + txt(nd[1], x + ws[i] / 2, cy + sm * 1.7, sm, c.ink2, "middle");
        if (i) s += seg(ax - a, ay, ax + a, ay, c.ink3) + '<path d="M' + n1(ax + a - 5) + " " + n1(ay - 4) + 'l5 4l-5 4" fill="none" stroke="' + c.ink3 + '"/>';
        s += "</g>"; x += ws[i] + gap;
      });
      return s;
    }
    function won(n) { var a = Math.abs(n); return ui.lang === "ko" ? (a / 1e4).toFixed(1) + "만\u00a0원" : "₩" + (Math.round(a / 1e3) * 1e3).toLocaleString("en-US"); }
    function chart(p0) {
      var L = 14, R = w - 18, top = 112, base = h - note.offsetHeight - 38, hi = net(1, 0.01), lo = Math.min(-240000, net(1, p0) - 60000), s = "", i, pts = [], b = best(p0), full = net(1, p0);
      function X(r) { return L + (R - L) * r; } function Y(v) { return base - (base - top) * (v - lo) / (hi - lo); }
      for (i = 0; i <= 100; i++) pts.push([X(i / 100), Y(net(i / 100, p0))]);
      s += '<rect x="' + L + '" y="' + n1(Y(0)) + '" width="' + n1(R - L) + '" height="' + n1(base - Y(0)) + '" fill="' + c.ink + '" opacity="0.07"/>' + seg(L, Y(0), R, Y(0), c.ink3);
      s += txt(P(["Money left per day", "하루에 남는 돈"]), L, 26, 14, c.ink2) + txt(P(["loss", "손해"]), L + 8, Y(0) + 20, 14, c.ink2);
      s += txt("0%", L, base + 20, 14, c.ink3) + txt(P(["output", "출력"]), X(0.5), base + 20, 14, c.ink3, "middle") + txt("100%", R, base + 20, 14, c.ink3, "end");
      s += curve(pts, c.ink, 2.5);
      if (b < 0.97) s += dot(X(1), Y(full), 5, c.ink) + txt(P(["at 100%: ", "100%면 "]) + (full < 0 ? "−" : "") + won(full), X(1) - 12, full < 0 ? K.clamp(Y(full) + 5, Y(0) + 20, base - 7) : Y(0) - 9, 15, c.ink, "end", true);
      var bx = X(b), by = Y(net(b, p0)), half = w > 480 ? 105 : 88, tx = K.clamp(bx, L + half, R - half);
      s += dot(bx, by, 6.5, c.acc);
      s += txt(P(["best output ", "가장 많이 남는 출력 "]) + Math.round(b * 100) + "%", tx, by - 46, 15, c.acc, "middle", true) + txt(P(["", "하루 "]) + won(net(b, p0)), tx, by - 16, w > 480 ? 30 : 27, c.acc, "middle", true);
      return s;
    }
    function draw() {
      note.textContent = mode === "curve" ? P(["Repair and penalty costs are assumed values from the hackathon model.", "수리비와 위약금은 해커톤 모델의 가정값입니다."]) : "";
      svg.innerHTML = mode === "curve" ? chart(shown) : flow([["AI", P(["proposes", "제안"])], [P(["Code", "코드"]), P(["calculates", "계산"])], [P(["Person", "사람"]), P(["approves", "승인"])]], h * 0.53, at, 2);
    }
    function words() {
      var ko = ui.lang === "ko", b = best(p), full = net(1, p), out = Math.round(b * 100) + "%", pc = Math.round(p * 100) + "%";
      if (mode === "rule") f.say.textContent = P(["So the bid holds back when equipment is worn. The AI only proposes, code does the math, and a person approves. The system won gold, 1st of 23 teams.", "그래서 낡은 설비는 덜 돌리도록 입찰합니다. AI는 제안만 하고, 계산은 코드가, 승인은 사람이 합니다. 23팀 중 1위로 금상을 받았습니다."]);
      else if (b >= 0.97) f.say.textContent = ko ? "상태가 좋은 설비(100%로 돌릴 때 고장 확률 " + pc + ")는 많이 돌릴수록 더 남습니다. " + out + "로 돌리면 하루 " + won(net(b, p)) + "입니다."
        : "Healthy equipment (" + pc + " chance of failing at full output) earns more the harder it runs: " + won(net(b, p)) + " a day at " + out + ".";
      else f.say.textContent = ko ? "낡아서 100%로 돌리면 고장 확률이 " + pc + "인 설비입니다. " + out + "만 돌리면 하루 " + won(net(b, p)) + "이 남고, 100%로 돌리면 " + (full < 0 ? won(full) + " 손해입니다." : won(full) + "으로 줄어듭니다.")
        : "Worn equipment, with a " + pc + " chance of failing at full output. Run it at " + out + " and " + won(net(b, p)) + " a day is left; at 100% " + (full < 0 ? "you lose " + won(full) + "." : "that drops to " + won(full) + ".");
    }
    /* run draw(t) from 0 to 1 once; instant with reduced motion */
    function play(ms, step) {
      cancelAnimationFrame(raf); if (ctx.reduced) { step(1); return; }
      var t0 = 0; step(0); raf = requestAnimationFrame(function go(t) { t0 = t0 || t; var k = (t - t0) / ms; step(K.ease(k)); if (k < 1) raf = requestAnimationFrame(go); });
    }
    function show(m, v) { var from = shown; mode = m; p = v; wear.set(Math.round(v * 100)); words(); play(m === "rule" ? 900 : 700, function (t) { at = t; shown = K.tween(from, v, t); draw(); }); }
    var wear = ui.range({ label: ["Failure risk", "고장 확률"], min: 1, max: 30, step: 1, value: 1, fmt: function (v) { return v + "%"; } }, function (v) { cancelAnimationFrame(raf); mode = "curve"; p = shown = v / 100; words(); draw(); });
    var ro = new ResizeObserver(size); function size() { w = f.view.clientWidth || 1; h = f.view.clientHeight || 1; svg.setAttribute("viewBox", "0 0 " + w + " " + h); draw(); } ro.observe(f.view); size();
    function step(m, v, hold) { return { run: function () { show(m, v); }, hold: hold }; }
    var tour = K.tour(f, ctx, ctx.reduced ? [step("curve", 0.2)] : [step("curve", 0.01, 4000), step("curve", 0.2, 4500), step("rule", 0.2, 4500)]);
    return { setLang: function (l) { ui.setLang(l); tour.setLang(l); words(); draw(); }, dispose: function () { tour.stop(); cancelAnimationFrame(raf); ro.disconnect(); host.textContent = ""; } };
  }
};
