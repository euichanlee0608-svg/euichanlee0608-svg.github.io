# Workshop scenes

One file per scene, loaded only when the Workshop's Research tab opens. No build step.

- `kit.js` — renderer, orbit camera, on-demand loop, HTML labels pinned to 3D points, controls that relabel on a language switch.
- `scene.css` — the one look every scene shares (paper and ink variables from the page).
- `_dev.html?id=<scene>&lang=ko|en[&theme=dark][&reduced]` — the stage exactly as the Workshop shows it. `window.SC` is the mounted scene.
- `_sample.js` — the smallest working scene. Copy its shape.

## Contract
```js
(window.WS_SCENES = window.WS_SCENES || {}).<id> = {
  name: ["English title", "한국어 제목"],     // short: one line at 320px
  kind: ["Research", "연구"],                 // or ["Project", "프로젝트"]
  line: ["…", "…"],                           // one or two sentences: what I did and what came out
  mount: function (host, ctx) {               // ctx = { lang, reduced }
    var f = WS_KIT.frame(host);               // f.view (3D), f.ctl (controls), f.say (one live sentence)
    ...
    return { setLang: function (lang) {}, dispose: function () {} };
  }
};
```
Rules a scene must keep
- Everything it creates lives inside `host`; `dispose()` leaves nothing behind (no listeners on window, no timers, no canvas).
- It reads colours from `WS_KIT.colors()` at mount so light and dark pages both work. Transparent canvas, no background of its own.
- At most two rows of controls. Labels are short enough to stay on one line at 320px.
- `f.say` always holds one sentence saying what the viewer is looking at right now; it changes with the controls.
- Works from 288px to 700px wide (square on phones, 16:10 on desktop). Labels never overlap each other or leave the view.
- With `ctx.reduced`, nothing moves on its own; controls still change the state instantly.
- A drawing that is not measured or computed data says so in one short line inside the view (`.sc-note`).
- It plays itself: `WS_KIT.tour(f, ctx, steps)` walks through the story (3 to 6 steps, 2.5 to 5 s each), each step setting the whole state and the sentence. The controls stay usable; touching anything pauses the tour. Call `tour.stop()` in `dispose()` and `tour.setLang()` in `setLang()`.
- Form follows the subject (2026-12-29): 3D only when the thing itself is three-dimensional (`dft`). Numbers, comparisons, counts and trends are plain 2D SVG: a big number, two bars, N dots, one line. No invented metaphors. One picture, one sentence, at most one control.

