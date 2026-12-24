/* smallest working scene: copy this shape */
(window.WS_SCENES = window.WS_SCENES || {})._sample = {
  name: ["A turning block", "도는 블록"], kind: ["Sample", "견본"],
  line: ["Shows the scene contract and nothing else.", "장면 규약만 보여 주는 견본입니다."],
  mount: function (host, ctx) {
    var K = WS_KIT, f = K.frame(host), ui = K.ui(f.ctl, ctx.lang), c = K.colors();
    var st = K.stage(f.view, { yaw: 0.6, pitch: 0.45, dist: 9, shadows: true }); K.lights(st.scene, { shadows: 5 });
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: 0.18 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; st.scene.add(floor);
    var box = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), K.mat(c.acc)); box.position.y = 0.8; box.castShadow = true; st.scene.add(box);
    var tag = st.pin("", new THREE.Vector3(0, 2.1, 0)), spin = !ctx.reduced, size = 1;
    function say() { tag.el.innerHTML = "<b>" + K.pick(["block", "블록"], ui.lang) + "</b>"; f.say.textContent = K.pick(["Size ", "크기 "], ui.lang) + size.toFixed(1) + (spin ? K.pick([", turning.", ", 도는 중."], ui.lang) : "."); }
    var segSpin = ui.seg([{ v: 1, label: ["Turn", "돌리기"] }, { v: 0, label: ["Stop", "멈춤"] }], spin ? 1 : 0, function (v) { spin = !!v; say(); st.invalidate(); });
    var rngSize = ui.range({ label: ["Size", "크기"], min: 0.5, max: 1.5, step: 0.1, value: 1, fmt: function (v) { return v.toFixed(1); } }, function (v) { size = v; box.scale.setScalar(v); box.position.y = 0.8 * v; tag.at.y = 1.6 * v + 0.5; say(); st.invalidate(); });
    st.orbit({ pitch: [0.2, 1.2] }); st.loop(function (dt) { if (spin) box.rotation.y += dt * 0.8; return spin; });
    function set(sp, sz) { spin = sp; size = sz; segSpin.set(sp ? 1 : 0); rngSize.set(sz); box.scale.setScalar(sz); box.position.y = 0.8 * sz; tag.at.y = 1.6 * sz + 0.5; say(); st.invalidate(); }
    var tour = K.tour(f, ctx, [{ run: function () { set(true, 1); }, hold: 2500 }, { run: function () { set(true, 1.4); }, hold: 2500 }, { run: function () { set(false, 0.7); }, hold: 2500 }]);
    return { setLang: function (l) { ui.setLang(l); tour.setLang(l); say(); st.invalidate(); }, dispose: function () { tour.stop(); st.dispose(); } };
  }
};
