/* seq.js: sequential (Bayesian) optimization against a random order, on three public datasets. 2D, inline SVG.
   DATA is measured output, not a drawing: the mean over 120 repeats, for runs 1 to 40, of the true value of the setting he would hold
   if he stopped there (the one that measured best so far), oriented so that higher is better. CNT and Perovskite are log10, AgNP is linear.
   Exported from _seq_curves.npy, written by verify_seq.py (the replay behind the report); k is M2_saving.k_seq in verify_seq.json:
   the run at which the sequential mean reaches the random mean at run 40. The view starts at the level both orders have at run 5. */
(window.WS_SCENES = window.WS_SCENES || {}).seq = {
  name: ["Fewer runs, better order", "측정 순서만 바꿔 실험 줄이기"], kind: ["Research", "연구"],
  line: ["On three public datasets, sequential runs reached in 22, 20 and 34 runs the level that random sampling needed 40 to reach. From that I set four conditions for using the method and built an app that suggests the next experiment.",
    "공개 데이터 3종에서, 무작위로 40번 재야 닿는 수준에 순차 방식은 22번, 20번, 34번 만에 도달했습니다. 이 결과로 도입 요건 4가지를 정하고, 다음 실험을 제안하는 앱을 만들었습니다."],
  mount: function (host, ctx) {
    /* s = sequential, r = random; ls / lr = where each line's own label sits: [run, px above (-) or below (+) the line, anchor] */
    var DATA = {
      cnt: { k: 22, ls: [15, -16, "middle"], lr: [23, 28, "start"],
        s: [1.9655,2.3047,2.4805,2.5624,2.6475,2.702,2.7796,2.7986,2.8183,2.8246,2.8324,2.8366,2.8414,2.8464,2.8477,2.8482,2.8526,2.8531,2.8543,2.8556,2.8556,2.8576,2.858,2.8598,2.8602,2.8612,2.8609,2.8621,2.864,2.8648,2.8651,2.8651,2.8659,2.8658,2.8658,2.8665,2.8665,2.8664,2.8665,2.8667],
        r: [1.9844,2.3603,2.4863,2.5932,2.6605,2.6972,2.7316,2.7401,2.7558,2.7691,2.7878,2.8006,2.8079,2.8167,2.819,2.8225,2.8222,2.8263,2.8326,2.837,2.8412,2.841,2.8426,2.846,2.8476,2.8493,2.8497,2.8512,2.8511,2.8547,2.8561,2.8555,2.8572,2.8575,2.8579,2.8573,2.8575,2.8568,2.8567,2.8566],
        say: ["On carbon nanotube (CNT) film data, a chosen order needed 22 runs to get where random picking needed 40.", "탄소나노튜브(CNT) 박막 데이터에서, 무작위로 40번 재야 닿는 수준에 22번 만에 도달했습니다."] },
      agnp: { k: 20, ls: [28, -12, "middle"], lr: [23, 26, "start"],
        s: [-0.5185,-0.4741,-0.464,-0.4509,-0.4313,-0.381,-0.3492,-0.3322,-0.3101,-0.2791,-0.2617,-0.2472,-0.2378,-0.2266,-0.2161,-0.2093,-0.2038,-0.1988,-0.191,-0.1863,-0.1836,-0.1825,-0.1806,-0.1771,-0.1765,-0.1748,-0.172,-0.1687,-0.167,-0.1656,-0.1629,-0.1626,-0.1624,-0.1618,-0.1614,-0.1605,-0.1603,-0.1599,-0.1594,-0.1586],
        r: [-0.5024,-0.3925,-0.3402,-0.3142,-0.3015,-0.2803,-0.2718,-0.2602,-0.2541,-0.2456,-0.2412,-0.2401,-0.2381,-0.2303,-0.2271,-0.224,-0.2208,-0.2175,-0.2129,-0.2098,-0.2083,-0.2069,-0.2048,-0.2043,-0.2029,-0.2009,-0.2005,-0.1982,-0.195,-0.1937,-0.1929,-0.1918,-0.1899,-0.1895,-0.188,-0.1878,-0.1878,-0.1878,-0.1872,-0.1865],
        say: ["On silver nanoparticle (AgNP) data, 20 runs were enough to reach the same level.", "은 나노입자(AgNP) 데이터에서는 20번 만에 같은 수준에 도달했습니다."] },
      pero: { k: 34, ls: [18, 26, "start"], lr: [14, -14, "end"],
        s: [-5.4232,-5.3535,-5.3285,-5.3259,-5.3109,-5.2807,-5.265,-5.2432,-5.2299,-5.2082,-5.1798,-5.1471,-5.1105,-5.0886,-5.066,-5.0575,-5.041,-5.0278,-5.015,-4.9844,-4.9391,-4.9019,-4.8602,-4.8127,-4.7841,-4.7557,-4.738,-4.6933,-4.6803,-4.6509,-4.6278,-4.6267,-4.6245,-4.6162,-4.6095,-4.6007,-4.5913,-4.5841,-4.5793,-4.5717],
        r: [-5.4318,-5.2427,-5.1513,-5.078,-5.054,-5.0134,-4.9982,-4.9576,-4.9342,-4.9245,-4.9216,-4.8928,-4.867,-4.8624,-4.8043,-4.7919,-4.7687,-4.7507,-4.7322,-4.7357,-4.7304,-4.7257,-4.72,-4.6982,-4.6982,-4.6904,-4.6739,-4.6721,-4.6512,-4.6361,-4.6285,-4.626,-4.6253,-4.6236,-4.6236,-4.6207,-4.6265,-4.6222,-4.6212,-4.6166],
        say: ["On perovskite, a solar cell material, it got there in 34 runs.", "태양전지 재료인 페로브스카이트(Perovskite)에서는 34번 만에 도달했습니다."] }
    };
    var K = WS_KIT, f = K.frame(host), ui = K.ui(f.ctl, ctx.lang), c = K.colors(), mode = "cnt", at = 1;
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
    function chart(d, t) {
      var L = 14, R = w - 16, top = 104, base = h - note.offsetHeight - 40, lo = Math.min(d.s[4], d.r[4]), hi = Math.max(d.s[39], d.r[39]), goal = d.r[39], s = "";
      function X(n) { return L + (R - L) * n / 40; } function Y(v) { return base - (base - top) * (v - lo) / (hi - lo); }
      function pts(a) { return a.map(function (v, i) { return [X(i + 1), Y(v)]; }); }
      s += txt(P(["Runs to reach the same level", "같은 수준에 닿기까지"]), L, 26, 14, c.ink2);
      s += '<text x="' + L + '" y="62" font-size="' + (w > 480 ? 34 : 30) + '" font-weight="600" fill="' + c.ink3 + '">' + P(["40", "40번"]) + ' → <tspan fill="' + c.acc + '">' + d.k + P([" runs", "번"]) + "</tspan></text>";
      s += seg(L, base, R, base, c.ink3);
      s += '<clipPath id="seq-clip"><rect x="0" y="0" width="' + n1(X(40 * t) + (t === 1 ? 20 : 0)) + '" height="' + n1(base) + '"/></clipPath><g clip-path="url(#seq-clip)">' + curve(pts(d.r), c.ink3, 2) + curve(pts(d.s), c.acc, 3) + "</g>";
      /* the comparison itself: one level, reached at k by one order and at 40 by the other */
      if (t >= d.k / 40) s += seg(X(d.k), Y(goal), X(d.k), base, c.acc, true) + dot(X(d.k), Y(goal), 5.5, c.acc) + txt(d.k, X(d.k), base + 20, 16, c.acc, "middle", true);
      if (t === 1) s += seg(X(d.k), Y(goal), R, Y(goal), c.ink3, true) + seg(R, Y(goal), R, base, c.ink3, true) + dot(R, Y(goal), 4.5, c.ink2);
      s += txt("0", L, base + 20, 14, c.ink3) + txt("40", R, base + 20, 16, c.ink2, "end", true) + txt(P(["runs", "측정 횟수"]), X(10), base + 20, 14, c.ink3, "middle");
      function lab(o, a, word, col) { return txt(P(word), X(o[0]), Y(a[o[0] - 1]) + o[1], 14, col, o[2], true); }
      s += lab(d.ls, d.s, ["chosen order", "골라서 재기"], c.acc) + lab(d.lr, d.r, ["random order", "무작위로 재기"], c.ink2);
      return s;
    }
    function draw(t) {
      at = t; var s, y = h * 0.5;
      note.textContent = DATA[mode] ? P(["Replayed on public data, average of 120 repeats. Higher is better.", "공개 데이터 모의실험, 120회 평균입니다. 위로 갈수록 좋습니다."]) : "";
      if (DATA[mode]) s = chart(DATA[mode], t);
      else if (mode === "idea") {
        
        s = flow([[P(["Measure", "측정"]), P(["just a few", "몇 번만"])], [P(["Learn", "학습"]), P(["from results", "결과로"])], [P(["Choose", "선택"]), P(["the next one", "다음 조건"])]], y, t, 2); var y2 = y + 40, a = flow.ends[0], b = flow.ends[1];
        if (t === 1) s += '<path d="M' + n1(b) + " " + n1(y2) + "v22a8 8 0 0 1 -8 8H" + n1(a + 8) + "a8 8 0 0 1 -8 -8v-20m-4 5l4 -5l4 5" + '" fill="none" stroke="' + c.ink3 + '"/>';
      } else s = txt("seqopt", w / 2, y - Math.max(70, h * 0.22), 20, c.ink2, "middle", true) + flow([[P(["Check", "점검"]), P(["your data", "내 데이터"])], [P(["Suggest", "제안"]), P(["next experiment", "다음 실험"])]], y + 16, t, 1);
      svg.innerHTML = s;
    }
    var SAY = { idea: ["You cannot test every setting, so measure a few, learn, and choose the next one (sequential optimization).", "조건이 많으면 다 재 볼 수 없습니다. 몇 번만 재고, 그 결과로 배워서, 다음에 잴 조건을 고릅니다(순차 최적화)."],
      app: ["From this I set four conditions for using the method and built seqopt, an app that checks the data, then suggests the next experiment.", "이 결과로 도입 요건 4가지를 정하고, 데이터를 먼저 점검한 뒤 다음 실험을 제안하는 데스크톱 앱 seqopt를 만들었습니다."] };
    function words() { f.say.textContent = P(DATA[mode] ? DATA[mode].say : SAY[mode]); }
    function show(m) { mode = m; pick.set(m); words(); play(DATA[m] ? 700 : 900, draw); }
    /* run draw(t) from 0 to 1 once; instant with reduced motion */
    function play(ms, step) {
      cancelAnimationFrame(raf); if (ctx.reduced) { step(1); return; }
      var t0 = 0; step(0); raf = requestAnimationFrame(function go(t) { t0 = t0 || t; var k = (t - t0) / ms; step(K.ease(k)); if (k < 1) raf = requestAnimationFrame(go); });
    }
    var pick = ui.seg([{ v: "cnt", label: ["CNT film", "CNT 박막"] }, { v: "agnp", label: ["AgNP", "AgNP"] }, { v: "pero", label: ["Perovskite", "Perovskite"] }], mode, show, ["Dataset", "데이터"]);
    var ro = new ResizeObserver(size); function size() { w = f.view.clientWidth || 1; h = f.view.clientHeight || 1; svg.setAttribute("viewBox", "0 0 " + w + " " + h); draw(at); } ro.observe(f.view); size();
    function step(m, hold) { return { run: function () { show(m); }, hold: hold }; }
    var tour = K.tour(f, ctx, ctx.reduced ? [step("cnt")] : [step("idea", 4200), step("cnt", 4000), step("agnp", 3200), step("pero", 3800), step("app", 4200)]);
    return { setLang: function (l) { ui.setLang(l); tour.setLang(l); words(); draw(at); }, dispose: function () { tour.stop(); cancelAnimationFrame(raf); ro.disconnect(); host.textContent = ""; } };
  }
};
