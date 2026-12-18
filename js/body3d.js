/* Dual 360° viewports: full body (left) + regional ZOOM (right). Three.js r128 (global THREE). */
(function () {
  const M = window.MBS;
  const { STRUCT: S, ORGANS: O } = M;
  const $ = (id) => document.getElementById(id);

  /* ---------- geometry builders ---------- */
  function v3(a) { return new THREE.Vector3(a[0], a[1], a[2]); }
  function diaphragmGeo() {
    const R = 16, SEG = 48, pos = [], idx = [];
    for (let i = 0; i <= R; i++) {
      const r = i / R;
      for (let j = 0; j <= SEG; j++) {
        const a = (j / SEG) * Math.PI * 2;
        const x = 1.42 * r * Math.cos(a), z = 0.9 * r * Math.sin(a) - 0.05;
        const fall = Math.sqrt(Math.max(0, 1 - r * r));
        const y = 10.5 + (1 - r * r) * 0.5 + fall * (0.28 * Math.exp(-((x + 0.6) ** 2) / 0.3) + 0.16 * Math.exp(-((x - 0.62) ** 2) / 0.3));
        pos.push(x, y, z);
      }
    }
    for (let i = 0; i < R; i++) for (let j = 0; j < SEG; j++) {
      const a = i * (SEG + 1) + j, b = a + SEG + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  // tissue texture per structure: [kind, repeatU, repeatV, bumpScale, roughness]
  const TEX = {
    heart: ["myo", 3, 2, 0.012, 0.48], coronary: ["vessel", 6, 1, 0.004, 0.4], aorta: ["vessel", 8, 1, 0.004, 0.38], svc: ["vessel", 4, 1, 0.004, 0.4], ivc: ["vessel", 6, 1, 0.004, 0.4], pulmtrunk: ["vessel", 4, 1, 0.004, 0.4], pulmveins: ["vessel", 4, 1, 0.004, 0.4],
    rlung: ["lung", 3, 2, 0.01, 0.62], llung: ["lung", 3, 2, 0.01, 0.62], bronchi: ["cartilage", 2, 1, 0.003, 0.45],
    brain: ["cortex", 4, 3, 0.016, 0.55], cerebellum: ["folia", 2, 1, 0.012, 0.55], brainstem: ["tissue", 2, 1, 0.006, 0.5], spinalcord: ["tissue", 10, 1, 0.004, 0.5],
    pancreas: ["lobule", 6, 1, 0.014, 0.6], liver: ["capsule", 3, 2, 0.004, 0.36], gallbladder: ["capsule", 2, 1, 0.003, 0.3], spleen: ["capsule", 3, 2, 0.005, 0.42],
    stomach: ["rugae", 6, 1, 0.008, 0.48], duodenum: ["rugae", 6, 1, 0.006, 0.48], smallint: ["rugae", 30, 1, 0.006, 0.46], largeint: ["rugae", 20, 1, 0.006, 0.5], esophagus: ["rugae", 10, 1, 0.005, 0.46],
    rkidney: ["kidney", 2, 2, 0.006, 0.42], lkidney: ["kidney", 2, 2, 0.006, 0.42], radrenal: ["lobule", 2, 2, 0.008, 0.55], ladrenal: ["lobule", 2, 2, 0.008, 0.55],
    trachea: ["cartilage", 6, 1, 0.004, 0.42], cauda: ["vessel", 4, 1, 0.002, 0.45], larynx: ["cartilage", 2, 2, 0.004, 0.42], thyroid: ["lobule", 3, 1, 0.008, 0.5]
  };
  function material(def, mode, id) {
    const c = new THREE.Color(def.color);
    if (def.bone) {
      const bm = new THREE.MeshStandardMaterial({ color: def.vc ? new THREE.Color(0xffffff) : c, vertexColors: !!def.vc, roughness: 0.62, transparent: true, opacity: mode === "zoom" ? (def.vc ? 0.54 : 0.32) : (def.vc ? 0.3 : 0.26), depthWrite: false, emissive: new THREE.Color(def.vc ? 0x6b5f4a : 0x000000), emissiveIntensity: def.vc ? 0.35 : 0 });
      if (def.vc && M.Tex) { const T = M.Tex.get("bone", 2, 2); bm.map = T.map; bm.bumpMap = T.bump; bm.bumpScale = 0.006; bm.roughnessMap = T.rough; }
      return bm;
    }
    if (def.ghost) return new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide });
    const op = def.glass ? def.glass : 0.96;
    c.offsetHSL(0, 0.14, -0.02);
    if (def.vcAbs) c.set(0xffffff); // vertex colours carry the full tissue colour (myocardium, fat in the grooves, red arteries / blue veins)
    const tx = TEX[id] || ["tissue", 2, 2, 0.006, 0.5], T = M.Tex ? M.Tex.get(tx[0], tx[1], tx[2]) : null;
    // moist tissue, not plastic: higher roughness, a soft low clearcoat, and a gentle self-glow that keeps the colour coding vivid
    const m = new THREE.MeshPhysicalMaterial({ vertexColors: !!def.vc, color: c, emissive: c, emissiveIntensity: 0.16, roughness: tx[4], metalness: 0.0, clearcoat: 0.22, clearcoatRoughness: 0.42, transparent: true, opacity: op, side: def.parts[0] && def.parts[0].d ? THREE.DoubleSide : THREE.FrontSide, depthWrite: !def.glass });
    if (def.vcAbs) { m.emissive = new THREE.Color(def.color); m.emissiveIntensity = 0.08; }
    if (def.back) { m.side = THREE.BackSide; m.depthWrite = true; m.emissiveIntensity = 0.42; }
    if (def.dbl) m.side = THREE.DoubleSide;
    if (T) { m.map = T.map; m.bumpMap = T.bump; m.bumpScale = tx[3] * (mode === "zoom" ? 1 : 0.6); m.roughnessMap = T.rough; }
    if (m.map) m.emissiveMap = m.map;
    return M.Silhouette ? M.Silhouette.addRim(m, def.glass ? 0.6 : 0.3) : m;
  }
  const numCache = {};
  function numMat(txt) {
    if (numCache[txt]) return numCache[txt];
    const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d");
    x.fillStyle = "rgba(15,23,42,0.82)"; x.beginPath(); x.arc(32, 32, 28, 0, Math.PI * 2); x.fill(); x.strokeStyle = "#cbd5e1"; x.lineWidth = 3; x.stroke();
    x.fillStyle = "#f8fafc"; x.font = "bold 34px Inter, system-ui, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(txt, 32, 34);
    const t = new THREE.CanvasTexture(c); return (numCache[txt] = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
  }
  function buildStruct(id, mode) {
    const def = S[id];
    const g = new THREE.Group();
    g.userData.sid = id;
    const mat = material(def, mode, id);
    g.userData.mat = mat;
    g.userData.baseOpacity = mat.opacity;
    const add = (geo, p, r) => { const m = new THREE.Mesh(geo, mat); if (p) m.position.copy(v3(p)); if (r) m.rotation.set(r[0], r[1], r[2]); m.userData.sid = id; g.add(m); return m; };
    def.parts.forEach((pt) => {
      if (pt.e) { const m = add(new THREE.SphereGeometry(1, 28, 20), pt.e.p, pt.e.r); m.scale.set(...pt.e.s); }
      else if (pt.b) { add(new THREE.BoxGeometry(...pt.b.s), pt.b.p, pt.b.r); }
      else if (pt.c) { add(new THREE.ConeGeometry(pt.c.rad, pt.c.h, 14), pt.c.p, pt.c.r); }
      else if (pt.d) { add(diaphragmGeo()); }
      else if (pt.g && M.OrganGeo && M.OrganGeo[pt.g]) { const L = M.OrganGeo._util.LOD; L.k = mode === "body" ? 0.55 : 1; add(M.OrganGeo[pt.g](pt.side, pt)); L.k = 1; }
      else if (pt.sag) { // a flat face in the midsagittal plane: pts are [z, y]; rotateY(+90°) maps shape x → world −z and faces +x
        const sh = new THREE.Shape(pt.sag.pts.map(([z, y]) => new THREE.Vector2(-z, y))); const geo = new THREE.ShapeGeometry(sh, 24); geo.rotateY(Math.PI / 2); geo.translate(pt.sag.x, 0, 0); add(geo);
      }
      else if (pt.band) { // a translucent ribbon between two curves (e.g. the costodiaphragmatic recess between lung and pleura edges)
        const ca = new THREE.CatmullRomCurve3(pt.band.a.map(v3)).getSpacedPoints(40), cb = new THREE.CatmullRomCurve3(pt.band.b.map(v3)).getSpacedPoints(40), pos = [], idx = [];
        ca.forEach((p, i) => { pos.push(p.x, p.y, p.z, cb[i].x, cb[i].y, cb[i].z); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
        const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); add(geo);
      }
      else if (pt.num) { // small rib-number tags (sprites; not pickable)
        pt.num.items.forEach(([txt, p]) => { const sp = new THREE.Sprite(numMat(txt)); sp.position.copy(v3(p)); const k = mode === "body" ? 0.17 : 0.12; sp.scale.set(k, k, 1); sp.renderOrder = 5; sp.userData.num = true; sp.raycast = () => {}; g.add(sp); });
      }
      else if (pt.sph) { pt.sph.pts.forEach((p) => add(new THREE.SphereGeometry(pt.sph.rad, 12, 10), p)); }
      else if (pt.t) {
        const curve = new THREE.CatmullRomCurve3(pt.t.pts.map(v3));
        const thin = pt.t.rad < 0.06; // ribs and other thin tubes don't need dense rings
        add(new THREE.TubeGeometry(curve, Math.max(20, pt.t.pts.length * (thin ? 4 : mode === "body" ? 6 : 10)), pt.t.rad, thin ? 7 : mode === "body" ? 9 : 12, false));
        if (pt.t.haustra) {
          const tg = new THREE.TorusGeometry(pt.t.rad * 1.02, pt.t.rad * 0.16, 6, 18);
          for (let k = 2; k < 58; k++) {
            const t = k / 60, p = curve.getPointAt(t), tan = curve.getTangentAt(t);
            const m = new THREE.Mesh(tg, mat); m.position.copy(p); m.userData.sid = id;
            m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan); g.add(m);
          }
        }
      }
    });
    return g;
  }
  const rimMat = (hex) => new THREE.ShaderMaterial({
    uniforms: { c: { value: new THREE.Color(hex) }, k: { value: 0.55 } },
    vertexShader: "varying vec3 n; varying vec3 v; void main(){ n=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.0); v=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }",
    fragmentShader: "uniform vec3 c; uniform float k; varying vec3 n; varying vec3 v; void main(){ float f=pow(1.0-abs(dot(n,v)),2.3); gl_FragColor=vec4(c, f*k+0.025); }",
    transparent: true, depthWrite: false, side: THREE.DoubleSide
  });
  function buildSkin(hex) {
    const g = new THREE.Group(); const mat = rimMat(hex); g.userData.mat = mat;
    const prof = M.PROFILE.map(([y, r]) => new THREE.Vector2(r, y));
    const torso = new THREE.Mesh(new THREE.LatheGeometry(prof, 48), mat); torso.scale.set(1, 1, 0.68); g.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), mat); head.position.set(0, 16.2, 0.05); head.scale.set(1.0, 1.25, 1.1); g.add(head);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 1.2, 28, 1, true), mat); neck.position.set(0, 14.6, 0.0); neck.scale.set(1, 1, 0.9); g.add(neck);
    const limb = (pts, r0, r1) => {
      const curve = new THREE.CatmullRomCurve3(pts.map(v3));
      const geo = new THREE.TubeGeometry(curve, 40, 1, 20, false);
      const pos = geo.attributes.position, tmp = new THREE.Vector3();
      // taper the tube radius from r0 to r1
      const segs = 40, radial = 21;
      for (let i = 0; i <= segs; i++) {
        const c = curve.getPointAt(i / segs), rr = r0 + (r1 - r0) * (i / segs);
        for (let j = 0; j < radial; j++) {
          const k = i * radial + j; tmp.fromBufferAttribute(pos, k).sub(c).multiplyScalar(rr).add(c); pos.setXYZ(k, tmp.x, tmp.y, tmp.z);
        }
      }
      geo.computeVertexNormals(); g.add(new THREE.Mesh(geo, mat));
    };
    for (const s of [1, -1]) {
      limb([[s * 1.72, 13.65, 0], [s * 2.05, 12.2, -0.05], [s * 2.25, 10.6, 0.05], [s * 2.4, 9.0, 0.2], [s * 2.5, 7.7, 0.3]], 0.42, 0.24);
      limb([[s * 0.72, 7.2, 0], [s * 0.78, 5.0, 0.05], [s * 0.8, 3.2, -0.05], [s * 0.82, 0.6, 0.0]], 0.62, 0.3);
    }
    g.renderOrder = 10; g.traverse((o) => (o.renderOrder = 10));
    return g;
  }

  /* ---------- generic orbit viewer ---------- */
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  class Viewer {
    constructor(el, opts) {
      this.el = el; this.opts = opts;
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(opts.fov || 35, 1, 0.05, 200);
      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      el.appendChild(this.renderer.domElement);
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.16;
      this.renderer.localClippingEnabled = true;
      // balanced 3-point anatomical lighting: soft warm key, cool fill, gentle rim (+ a weak camera light so the near face never goes black)
      this.scene.add(new THREE.HemisphereLight(0xeef6ff, 0x221c2e, 0.55));
      const key = new THREE.DirectionalLight(0xfff4e8, 0.95); key.position.set(6, 10, 12); this.scene.add(key);
      const fill = new THREE.DirectionalLight(0xa9c8ff, 0.42); fill.position.set(-10, 3, 7); this.scene.add(fill);
      const rim = new THREE.DirectionalLight(0xcfe3ff, 0.6); rim.position.set(-3, 9, -14); this.scene.add(rim);
      const rim2 = new THREE.DirectionalLight(0xffe1d6, 0.28); rim2.position.set(7, -3, -11); this.scene.add(rim2);
      this.camLight = new THREE.PointLight(0xffffff, 0.28, 0); this.camera.add(this.camLight); this.scene.add(this.camera);
      this.target = new THREE.Vector3(...opts.target);
      this.cur = { th: 0, ph: 0.05, r: opts.r }; this.goal = { ...this.cur };
      this.tgtGoal = this.target.clone();
      this.pick = []; this.dirty = true; this.spin = false;
      this.ray = new THREE.Raycaster(); this.ptrs = new Map();
      this.bind();
      new ResizeObserver(() => this.resize()).observe(el);
      this.resize();
    }
    resize() {
      const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return;
      this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.dirty = true;
    }
    snap(th, ph, r) {
      this.intro = null; this.spin = false;
      const to = { th: this.cur.th + (((th - this.cur.th) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI, ph, r: r || this.goal.r };
      if (this.opts.snapDur && !reduce) { this.intro = { t0: performance.now(), dur: this.opts.snapDur, from: { ...this.cur }, to, ease: "io" }; }
      else { this.goal = to; }
      this.dirty = true;
    }
    bind() {
      const c = this.renderer.domElement; c.style.touchAction = "none";
      let down = null, moved = 0, pinch0 = 0;
      const endLong = () => { clearTimeout(this._lt); if (this._long) { this._long = false; this.opts.onLong && this.opts.onLong(false); return true; } return false; };
      c.addEventListener("pointerdown", (e) => { c.setPointerCapture(e.pointerId); this.ptrs.set(e.pointerId, [e.clientX, e.clientY]); down = [e.clientX, e.clientY]; moved = 0; this.spin = false; this.intro = null; if (this.ptrs.size === 2) { const [a, b] = [...this.ptrs.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); }
        clearTimeout(this._lt); if (this.opts.onLong && this.ptrs.size === 1) this._lt = setTimeout(() => { if (moved < 6 && this.ptrs.size === 1) { this._long = true; this.opts.onLong(true); } }, 450); }); // press and hold = peek at every label
      c.addEventListener("contextmenu", (e) => { if (this.opts.onLong) e.preventDefault(); });
      c.addEventListener("pointermove", (e) => {
        if (!this.ptrs.has(e.pointerId)) { this.hover(e); return; }
        const prev = this.ptrs.get(e.pointerId); const dx = e.clientX - prev[0], dy = e.clientY - prev[1];
        this.ptrs.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
        if (this.ptrs.size === 2) { const [a, b] = [...this.ptrs.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch0 && Viewer.wheelOn) this.zoomBy(pinch0 / d); pinch0 = d; return; }
        this.goal.th -= dx * 0.009; this.goal.ph = Math.max(-1.45, Math.min(1.45, this.goal.ph + dy * 0.007));
        if (moved > 4) this.dragging = true;
        if (moved > 6 && !this._long) clearTimeout(this._lt);
        this.cur.th = this.goal.th; this.cur.ph = this.goal.ph; this.dirty = true;
      });
      const up = (e) => { this.ptrs.delete(e.pointerId); const wasLong = endLong(); if (!wasLong && down && moved < 6 && this.ptrs.size === 0) this.click(e); down = null; pinch0 = 0; if (this.dragging && !this.ptrs.size) { this.dragging = false; this.dirty = true; } };
      c.addEventListener("pointerup", up); c.addEventListener("pointercancel", (e) => { this.ptrs.delete(e.pointerId); endLong(); if (!this.ptrs.size && this.dragging) { this.dragging = false; this.dirty = true; } });
      c.addEventListener("pointerleave", () => this.opts.onHover && this.opts.onHover(null));
      c.addEventListener("wheel", (e) => { if (!Viewer.wheelOn) return; e.preventDefault(); this.zoomBy(e.deltaY > 0 ? 1.1 : 0.9); }, { passive: false });
    }
    zoomBy(f) { this.intro = null; this._zb(f); }
    _zb(f) { this.goal.r = Math.max(this.opts.rMin, Math.min(this.opts.rMax, this.goal.r * f)); this.dirty = true; }
    hit(e) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      const p = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      this.ray.setFromCamera(p, this.camera);
      const hits = this.ray.intersectObjects(this.pick, true);
      let first = null; const all = [];
      for (const h of hits) { const cp = h.object.material.clippingPlanes; if (cp && cp.some((pl) => pl.distanceToPoint(h.point) < 0)) continue; if (h.object.visible && h.object.userData.sid && h.object.material.opacity > 0.12) { const sid = h.object.userData.sid; if (!first) first = { sid, e, all }; if (!all.includes(sid)) all.push(sid); if (all.length >= 3) break; } }
      return first; // .all = the first few structures under the pointer (front to back)
    }
    hover(e) { if (!this.opts.onHover) return; const h = this.hit(e); this.opts.onHover(h, e); this.renderer.domElement.style.cursor = h ? "pointer" : "grab"; }
    click(e) { const h = this.hit(e); this.opts.onPick && this.opts.onPick(h); }
    playIntro(to, dur) { // close-up start, a little orbit, then settle on the framed vantage point
      this.intro = { t0: performance.now(), dur: dur || 2400, from: { th: to.th - 2.2, ph: to.ph + 0.25, r: to.r * 0.5 }, to };
      this.cur = { ...this.intro.from }; this.goal = { ...to }; this.dirty = true;
    }
    step(t) {
      const k = 0.14; let moving = false;
      if (this.intro) {
        const I = this.intro, u = Math.min(1, (performance.now() - I.t0) / I.dur), e = I.ease === "io" ? (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2) : 1 - Math.pow(1 - u, 3);
        for (const key of ["th", "ph", "r"]) this.cur[key] = I.from[key] + (I.to[key] - I.from[key]) * e;
        this.goal = { ...this.cur }; if (u >= 1) { this.goal = { ...I.to }; this.intro = null; this.onIntroEnd && this.onIntroEnd(); }
        moving = true;
      }
      for (const key of ["th", "ph", "r"]) { const d = this.goal[key] - this.cur[key]; if (Math.abs(d) > 1e-4) { this.cur[key] += d * k; moving = true; } }
      if (this.target.distanceTo(this.tgtGoal) > 1e-4) { this.target.lerp(this.tgtGoal, k); moving = true; }
      if (this.spin) { this.goal.th += 0.006; this.cur.th += 0.006; moving = true; }
      const { th, ph, r } = this.cur;
      this.camera.position.set(this.target.x + r * Math.sin(th) * Math.cos(ph), this.target.y + r * Math.sin(ph), this.target.z + r * Math.cos(th) * Math.cos(ph));
      this.camera.lookAt(this.target);
      return moving;
    }
    render(t, force) {
      if (!this.el.offsetParent) return;
      const moving = this.step(t);
      if (moving || this.dirty || force) { this.renderer.render(this.scene, this.camera); this.dirty = false; this.afterRender && this.afterRender(); }
    }
  }

  Viewer.wheelOn = (() => { try { return localStorage.getItem("mbs5130.wheelzoom") !== "off"; } catch (e) { return true; } })();
  function setWheel(on) {
    Viewer.wheelOn = on; try { localStorage.setItem("mbs5130.wheelzoom", on ? "on" : "off"); } catch (e) {}
    document.querySelectorAll("#v-body canvas, #v-zoom canvas").forEach((c) => (c.style.touchAction = on ? "none" : "pan-y"));
    const h = document.getElementById("vp-hint"); if (h) h.textContent = on ? "Drag to rotate · scroll/pinch or +/− to zoom · click an organ" : "Drag to rotate · use +/− to zoom · click an organ";
  }
  /* ---------- app state ---------- */
  const st = { sex: "m", blind: false, labMode: (() => { try { const v = JSON.parse(localStorage.getItem("mbs5130.zlab")); const v2 = localStorage.getItem("mbs5130.zlab2"); if (!v2) { localStorage.setItem("mbs5130.zlab2", "1"); return v === "all" || v === "test" ? v : "key"; } return ["key", "tap", "all", "test"].includes(v) ? v : "key"; } catch (e) { return "tap"; } })(), shown: null, peek: false, test: null, sel: null, lens: "All", built: false, quiz: null, score: load() };
  function load() { try { return JSON.parse(localStorage.getItem("mbs5130.body3d")) || { find: 0, findT: 0, rel: 0, relT: 0 }; } catch (e) { return { find: 0, findT: 0, rel: 0, relT: 0 }; } }
  function save() { try { localStorage.setItem("mbs5130.body3d", JSON.stringify(st.score)); } catch (e) {} }
  let body, zoom, bodyGroups = {}, zoomGroups = {}, skin;
  const organKeys = () => Object.keys(O).filter((k) => !(st.sex === "m" && k === "uterus") && !(st.sex === "f" && (k === "prostate" || k === "testes")));

  function themeColors() {
    const light = document.documentElement.classList.contains("light");
    return { skin: light ? "#1d4ed8" : "#60a5fa" };
  }

  function buildBody() {
    body = new Viewer($("v-body"), {
      target: [0, 10.6, 0], r: 27, rMin: 6, rMax: 40, fov: 34,
      onPick: (h) => h && S[h.sid].org && pickOrgan(S[h.sid].org, "body"),
      onHover: (h, e) => {
        const tip = $("v-body-tip");
        if (!h || !S[h.sid].org || st.blind) { tip.hidden = true; return; }
        tip.hidden = false; tip.textContent = O[S[h.sid].org].name;
        const r = $("v-body").getBoundingClientRect(); tip.style.left = e.clientX - r.left + 12 + "px"; tip.style.top = e.clientY - r.top + 12 + "px";
      }
    });
    skin = M.Silhouette ? M.Silhouette.build(themeColors().skin) : buildSkin(themeColors().skin); body.scene.add(skin);
    Object.keys(S).forEach((id) => {
      const d = S[id]; if (d.body === false) return;
      const g = buildStruct(id, "body"); bodyGroups[id] = g; body.scene.add(g);
      if (d.org) body.pick.push(g);
    });
    applySex();
    zoom = new Viewer($("v-zoom"), {
      target: [0, 10, 0], r: 6, rMin: 1.2, rMax: 18, fov: 38, snapDur: 1100,
      onPick: (h) => (h ? zoomPick(h.sid) : clearPick()),
      onLong: (on) => { st.peek = on; $("v-zoom").classList.toggle("peek", on); zoom.dirty = true; },
      onHover: (h) => {}
    });
    zoom.afterRender = placeLabels;
    zoom.onIntroEnd = () => { if (st.pendingLens && O[st.sel] && O[st.sel].rel[st.pendingLens]) { st.lens = st.pendingLens; renderLensBtns(); applyLens(); } st.pendingLens = null;
      if (st.labMode === "test" && !st.test) setTimeout(nextTest, 60);
      try { if (!localStorage.getItem("mbs5130.labtip2") && !st.blind && st.labMode === "tap") { localStorage.setItem("mbs5130.labtip2", "1"); flashToast("Tap a structure to name it · press and hold to peek at all labels", "long"); } } catch (e) {}
    };
    st.built = true;
    requestAnimationFrame(loop);
  }
  // body "Ribs & lines" overlay: numbered ribs, guide lines, 2-rib rule edges, surface landmarks
  function setRibs(on) {
    st.ribs = on; try { localStorage.setItem("mbs5130.ribs", on ? "1" : "0"); } catch (e) {}
    const b = $("ribs-tg"); if (b) { b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); } const k = $("ribs-key"); if (k) k.hidden = !on;
    const rb = bodyGroups.ribs; if (rb) { rb.userData.mat.opacity = on ? 0.6 : rb.userData.baseOpacity; }
    applySex();
  }
  function applySex() {
    Object.entries(bodyGroups).forEach(([id, g]) => { const s = S[id].sex; g.visible = (!s || s === st.sex) && (S[id].body !== "ribs" || !!st.ribs); });
    body && (body.dirty = true);
  }

  let t0 = 0;
  function loop(t) {
    requestAnimationFrame(loop);
    if (!body) return;
    const pulse = 0.45 + 0.3 * Math.sin(t / 260);
    const focus = st.sel ? O[st.sel].focus : [];
    let force = false;
    focus.forEach((id) => { const g = bodyGroups[id]; if (g) { g.userData.mat.emissiveIntensity = pulse; force = true; } });
    body.render(t, force && t - t0 > 30);
    zoom.render(t, false);
    if (t - t0 > 30) t0 = t;
  }

  /* ---------- selection & zoom ---------- */
  function pickOrgan(key, from) {
    if (st.blind && st.quiz && st.quiz.phase === "find") return quizFind(key);
    selectOrgan(key); snapToZoom();
  }
  // phones/narrow screens: after picking an organ, glide down to the ZOOM viewer
  const narrow = () => window.matchMedia("(max-width: 900px)").matches;
  function snapToZoom() {
    if (!narrow() || document.querySelector(".body-grid.fs")) return;
    const card = $("v-zoom").closest(".vp-card"), hdr = document.querySelector("header");
    const y = card.getBoundingClientRect().top + window.scrollY - ((hdr && hdr.offsetHeight) || 60) - 8;
    window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
  }
  function selectOrgan(key) {
    if (st.sel) O[st.sel].focus.forEach((id) => { const g = bodyGroups[id]; g && (g.userData.mat.emissiveIntensity = S[id].vcAbs ? 0.08 : 0.16); });
    st.sel = key; st.lens = "All";
    loadZoom(key); renderCard(); renderChips();
    M.QuickCheck && M.QuickCheck.show(key, st.blind);
    body.dirty = true;
  }
  function loadZoom(key) {
    const org = O[key];
    Object.values(zoomGroups).forEach((g) => zoom.scene.remove(g)); zoomGroups = {}; zoom.pick = [];
    $("v-zoom-labels").innerHTML = ""; st.shown = null; st.test = null;
    const box = new THREE.Box3(), fbox = new THREE.Box3();
    org.zoom.forEach((id) => {
      const d = S[id]; if (d.sex && d.sex !== st.sex) return;
      const g = buildStruct(id, "zoom"); zoomGroups[id] = g; zoom.scene.add(g); zoom.pick.push(g);
      const b = new THREE.Box3().setFromObject(g); g.userData.center = b.getCenter(new THREE.Vector3());
      if (org.focus.includes(id)) fbox.union(b);
      if (!["vertebrae", "ribs", "skull", "ribs1112", "brain"].includes(id) || org.focus.includes(id)) box.union(b);
      const lab = document.createElement("div"); lab.className = "lab" + (org.focus.includes(id) ? " focus" : ""); lab.dataset.sid = id;
      lab.textContent = d.short || d.name; lab.title = d.name; $("v-zoom-labels").appendChild(lab); g.userData.label = lab;
    });
    org.focus.forEach((id) => { const g = zoomGroups[id]; if (g) { g.userData.mat.emissiveIntensity = S[id].vcAbs ? 0.14 : S[id].glass ? 0.07 : 0.55; if (S[id].glass) { g.userData.mat.opacity = g.userData.baseOpacity = Math.max(g.userData.baseOpacity, 0.82); } } }); // a focused glass organ (lung) firms up so its fissures read
    Object.entries(zoomGroups).forEach(([id, g]) => { if (isCutPart(id)) { setGroupVisible(g, false); const pl = planeFor(cutOrg(id)); g.userData.mat.clippingPlanes = pl && !S[id].noclip ? [pl] : null; } });
    st.cut = false; $("cut-btn").hidden = !CUTS[key]; $("cut-btn").classList.remove("on"); $("cut-btn").setAttribute("aria-pressed", "false");
    const c = fbox.getCenter(new THREE.Vector3()); const fs = fbox.getSize(new THREE.Vector3());
    // surface samples (point + outward normal) per structure; label dots are re-anchored on these for each view
    const nm = new THREE.Matrix3();
    Object.entries(zoomGroups).forEach(([id, g]) => {
      g.updateMatrixWorld(true); const smp = [];
      g.traverse((m) => { if (!m.isMesh) return; const pos = m.geometry.attributes.position, nor = m.geometry.attributes.normal; nm.getNormalMatrix(m.matrixWorld);
        const stepN = Math.max(1, Math.floor(pos.count / 160));
        for (let i = 0; i < pos.count; i += stepN) smp.push({ p: new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld), n: nor ? new THREE.Vector3().fromBufferAttribute(nor, i).applyMatrix3(nm).normalize() : null }); });
      g.userData.samples = smp; g.userData.focus = org.focus.includes(id); g.userData.anchor = null;
    });
    st.zFocusC = c.clone(); st.zScale = Math.max(1, box.isEmpty() ? fs.length() : box.getBoundingSphere(new THREE.Sphere()).radius); st.anchorKey = null;
    // frame the focus organ plus its neighbours: bounding sphere of the neighbourhood, centred between it and the focus
    const nb = box.isEmpty() ? fbox : box, ns = nb.getBoundingSphere(new THREE.Sphere());
    const ctr = c.clone().lerp(ns.center, 0.15); zoom.target.copy(ctr); zoom.tgtGoal.copy(ctr);
    const half = (zoom.camera.fov * Math.PI) / 360, asp = Math.max(0.6, Math.min(1.8, zoom.camera.aspect || 1.4));
    const fitR = (ns.radius * 0.78) / Math.sin(Math.min(half, Math.atan(Math.tan(half) * asp)));
    const fm = Math.max(fs.x, fs.y, fs.z);
    const r = 1.1 * Math.max(2.4, fm * 1.9 + 0.9, Math.min(12, fitR * 0.62, fm * 3 + 1.3)); // +10% breathing room around the neighbourhood
    zoom.spin = false; st.viewSid = null;
    zoom.scene.updateMatrixWorld(true); const dd = defaultDir(org.focus, c, r);
    st.zHome = { ctr: ctr.clone(), r, th: dd.th, ph: dd.ph };
    zoom.playIntro({ th: dd.th, ph: dd.ph, r }, reduce ? 1 : 2600);
    $("zoom-title").textContent = st.blind ? "ZOOM — ? + neighbors" : "ZOOM — " + org.name;
    renderLensBtns(); applyLens(); renderPick(); zoom.dirty = true;
  }
  const tmpV = new THREE.Vector3(), aRay = new THREE.Raycaster(), aV = new THREE.Vector3(), aC = new THREE.Vector3();
  // pick, for each structure, a point on its surface that the camera can actually see: the ray from the camera must hit that structure first
  function firstHit(to, want) {
    const cam = zoom.camera.position, d = aV.copy(to).sub(cam), len = d.length(); aRay.set(cam, d.divideScalar(len)); aRay.far = len + 0.02;
    for (const h of aRay.intersectObjects(zoom.pick, true)) { const o = h.object, sid = o.userData.sid; if (!o.visible || !sid || clippedAway(h)) continue; if (sid === want ? o.material.opacity > 0.12 : o.material.opacity > 0.55) return h; } // translucent bone/glass never hides what's behind it
    return null;
  }
  function computeAnchors() {
    const cam = zoom.camera.position;
    Object.entries(zoomGroups).forEach(([id, g]) => {
      const smp = g.userData.samples; if (!smp || !smp.length || !g.visible) return;
      let ctrN = null; if (g.userData.focus) { ctrN = aC.copy(g.userData.center).project(zoom.camera).clone(); }
      const cands = [];
      for (const s of smp) {
        const cpl = g.userData.mat.clippingPlanes; if (cpl && cpl.some((pl) => pl.distanceToPoint(s.p) < 0)) continue;
        const toCam = aV.copy(cam).sub(s.p).normalize(); let face = s.n ? s.n.dot(toCam) : 0.5; if (g.userData.mat.side === THREE.BackSide) face = -face; if (face < 0.2) continue;
        let pref; if (ctrN) { const q = aC.copy(s.p).project(zoom.camera); pref = Math.hypot(q.x - ctrN.x, q.y - ctrN.y) * 2.2; } else pref = s.p.distanceTo(st.zFocusC) / st.zScale;
        cands.push({ s, score: pref - 0.45 * face });
      }
      cands.sort((a, b) => a.score - b.score);
      let pick = null;
      const ok = (h) => { if (!h || h.object.userData.sid !== id) return null; // confirm the exact screen pixel also shows this structure (no grazing edges)
        const v = aC.copy(h.point).project(zoom.camera); aRay.setFromCamera({ x: v.x, y: v.y }, zoom.camera); aRay.far = Infinity;
        const h2 = aRay.intersectObjects(zoom.pick, true).find((x) => x.object.visible && x.object.userData.sid && !clippedAway(x) && (x.object.userData.sid === id ? x.object.material.opacity > 0.12 : x.object.material.opacity > 0.55));
        return h2 && h2.object.userData.sid === id ? h.point.clone() : null; };
      for (let i = 0; i < Math.min(14, cands.length) && !pick; i++) pick = ok(firstHit(cands[i].s.p, id));
      for (let i = 14; i < cands.length && !pick; i += 6) pick = ok(firstHit(cands[i].s.p, id)); // fall back to any visible sample
      g.userData.anchor = pick || (cands[0] ? cands[0].s.p.clone() : g.userData.center.clone());
      g.userData.hidden = !pick; // fully behind something else from this angle: drawn as a dashed "behind" leader
    });
  }
  let anchorT = 0;
  function camKey() { const p = zoom.camera.position, t = zoom.target; return [p.x, p.y, p.z, t.x, t.y, t.z].map((v) => v.toFixed(3)).join(","); }
  // Key mode: the exam-relevant labels for this view (cutaway has its own list); falls back to focus + relation neighbours
  function keySet() {
    const K = M.KEYLAB || {}, o = O[st.sel]; if (!o) return new Set();
    const list = (st.cut && K[st.sel + "_cut"]) || K[st.sel];
    if (list) return new Set(list);
    const ids = new Set(o.focus); Object.values(o.rel).forEach((l) => l.forEach(([, a]) => a.forEach((i) => ids.add(i)))); return ids;
  }
  function placeLabels() {
    const el = $("v-zoom"), host = $("v-zoom-labels"); const w = el.clientWidth, h = el.clientHeight;
    let svg = $("v-zoom-leaders");
    if (!svg) { svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.id = "v-zoom-leaders"; host.prepend(svg); }
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`); svg.setAttribute("width", w); svg.setAttribute("height", h);
    if (zoom.dragging) { host.classList.add("dragging"); return; }
    host.classList.remove("dragging");
    const show = !zoom.intro, lens = lensIds(st.lens), items = [], mode = st.peek ? "all" : st.labMode, T = st.test;
    const focusIds = O[st.sel] ? O[st.sel].focus : [];
    if (show) {
      const key = camKey();
      if (key !== st.anchorKey) {
        if (!st.anchorKey || st.anchorWasHidden) { computeAnchors(); st.anchorKey = key; }
        else { clearTimeout(anchorT); anchorT = setTimeout(() => { computeAnchors(); st.anchorKey = camKey(); zoom.dirty = true; }, 140); }
      }
    }
    st.anchorWasHidden = !show;
    host.classList.toggle("intro", !!zoom.intro);
    Object.entries(zoomGroups).forEach(([id, g]) => {
      const lab = g.userData.label; if (!lab) return;
      const hiddenByBlind = (st.blind && !lab.classList.contains("rev")) || !g.visible || (st.cut && !CUTKEEP.has(id) && !isCutPart(id));
      tmpV.copy(g.userData.anchor || g.userData.center).project(zoom.camera);
      const off = tmpV.z > 1 || Math.abs(tmpV.x) > 1.02 || Math.abs(tmpV.y) > 1.02;
      // which names are on screen: Tap = only the tapped one (+ the lens direction's neighbours); All = everything (lens hides the rest); Test = none until revealed
      const inLens = !!lens && lens.has(id) && !focusIds.includes(id);
      const want = mode === "key" ? id === st.shown || (lens ? inLens || (focusIds.includes(id) && keySet().has(id)) : keySet().has(id)) : mode === "all" ? (st.peek || !lens || lens.has(id)) : mode === "test" ? (T && T.revealed && T.sid === id) || st.shown === id : id === st.shown || inLens || (st.blind && lab.classList.contains("rev") && st.quiz && st.quiz.phase === "done");
      const vis = show && !off && !hiddenByBlind && want;
      lab.style.display = vis ? "block" : "none";
      const dim = false;
      lab.classList.toggle("dim", dim);
      if (vis) items.push({ id, lab, behind: !!g.userData.hidden, ax: ((tmpV.x + 1) / 2) * w, ay: ((1 - tmpV.y) / 2) * h, focus: lab.classList.contains("focus"), dim });
    });
    // gutter columns: left/right by anchor side, balanced, then de-overlapped top→bottom
    const PAD = 10, TOP = { L: 10, R: 112 }, BOT = 30, GAP = 5;
    items.forEach((it) => { it.lw = it.lab.offsetWidth || 90; it.lh = it.lab.offsetHeight || 20; it.side = it.ax < w / 2 ? "L" : "R"; });
    const cap = (side) => Math.floor((h - TOP[side] - BOT) / 26);
    for (const [from, to] of [["L", "R"], ["R", "L"]]) {
      let col = items.filter((i) => i.side === from);
      while (col.length > cap(from) && items.filter((i) => i.side === to).length < cap(to)) {
        col.sort((a, b) => (from === "L" ? b.ax - a.ax : a.ax - b.ax)); const mv = col.find((i) => !i.focus) || col[0]; mv.side = to; col = items.filter((i) => i.side === from);
      }
    }
    let lines = "";
    ["L", "R"].forEach((side) => {
      const col = items.filter((i) => i.side === side).sort((a, b) => a.ay - b.ay);
      let y = TOP[side];
      col.forEach((it) => { it.y = Math.max(y, it.ay - it.lh / 2); y = it.y + it.lh + GAP; });
      let lim = h - BOT; for (let i = col.length - 1; i >= 0; i--) { const it = col[i]; if (it.y + it.lh > lim) it.y = lim - it.lh; lim = it.y - GAP; }
      col.forEach((it) => {
        const lx = side === "L" ? PAD : w - PAD - it.lw;
        it.lab.style.transform = `translate(${lx}px, ${it.y}px)`;
        const ex = side === "L" ? lx + it.lw : lx, ey = it.y + it.lh / 2, kx = ex + (side === "L" ? 14 : -14);
        const cls = (it.focus ? "ld f" : it.dim ? "ld d" : "ld") + (it.id === st.viewSid ? " s" : "") + (it.behind ? " bh" : "");
        const pts = `${ex.toFixed(1)},${ey.toFixed(1)} ${kx.toFixed(1)},${ey.toFixed(1)} ${it.ax.toFixed(1)},${it.ay.toFixed(1)}`;
        lines += `<polyline class="halo${it.dim ? " d" : ""}" points="${pts}"/><polyline class="${cls}" points="${ex.toFixed(1)},${ey.toFixed(1)} ${kx.toFixed(1)},${ey.toFixed(1)} ${it.ax.toFixed(1)},${it.ay.toFixed(1)}"/><circle class="${cls} dot" cx="${it.ax.toFixed(1)}" cy="${it.ay.toFixed(1)}" r="${it.focus ? 4.5 : 3.6}"/>`;
      });
    });
    if (show && T && zoomGroups[T.sid] && zoomGroups[T.sid].visible && !(T.revealed)) {
      const g = zoomGroups[T.sid]; tmpV.copy(g.userData.anchor || g.userData.center).project(zoom.camera);
      if (tmpV.z <= 1) { const x = ((tmpV.x + 1) / 2) * w, y = ((1 - tmpV.y) / 2) * h;
        lines += `<g class="zpin${g.userData.hidden ? " bh" : ""}"><circle class="zp-ring" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="13"/><circle class="zp-dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="9"/><text x="${x.toFixed(1)}" y="${(y + 4.5).toFixed(1)}" text-anchor="middle">?</text></g>`; }
    }
    svg.innerHTML = lines;
  }
  const DIRS = ["All", "Anterior", "Posterior", "Superior", "Inferior", "Lateral", "Medial"];
  function renderLensBtns() {
    const org = O[st.sel]; const box = $("lens-btns");
    box.innerHTML = DIRS.filter((d) => d === "All" || org.rel[d]).map((d) => `<button class="chip${st.lens === d ? " on" : ""}" data-lens="${d}">${d}</button>`).join("");
  }
  function lensIds(dir) {
    const org = O[st.sel]; if (dir === "All") return null;
    const ids = new Set(org.focus); (org.rel[dir] || []).forEach(([, a]) => a.forEach((i) => ids.add(i))); return ids;
  }
  function applyLens() {
    if (st.viewSid) homeView(false);
    const ids = st.cut ? new Set([...CUTKEEP.list(), ...Object.keys(zoomGroups).filter(isCutPart)]) : lensIds(st.lens);
    Object.entries(zoomGroups).forEach(([id, g]) => {
      const m = g.userData.mat; const on = !ids || ids.has(id);
      m.opacity = on ? g.userData.baseOpacity : 0.1;
      if (!O[st.sel].focus.includes(id)) m.emissiveIntensity = S[id].vcAbs ? 0.08 : S[id].back ? 0.42 : ids && on ? (st.cut ? 0.12 : 0.6) : 0.16;
    });
    const snap = st.cut ? null : { Anterior: [0, 0.1], Posterior: [Math.PI, 0.1], Superior: [0.2, 1.3], Inferior: [0.2, -1.2], Lateral: [Math.PI / 2, 0.1], Medial: [Math.PI / 2, 0.1] }[st.lens];
    if (snap) zoom.snap(snap[0], snap[1]);
    if (st.labMode === "test" && st.sel) { st.test = null; if (!snap) setTimeout(nextTest, 30); renderPick(); } // new pin from the lens's direction once the view settles
    zoom.dirty = true; placeLabels();
  }

  /* ---------- Heart cutaway (anterior wall removed → 4 chambers, valves, chordae, papillary muscles) ---------- */
  // per-organ cutaways: heart (anterior wall removed) and brain (midsagittal: left half removed)
  const CUTS = {
    heart: { keep: ["heart", "coronary"], clip: ["heart", "coronary"], dbl: ["heart"] },
    brain: { keep: ["hypothal", "pituitary", "chiasm", "spinalcord"], clip: ["brain", "cerebellum", "brainstem", "skull", "spinalcord"], dbl: ["brain", "cerebellum", "brainstem", "spinalcord"] }
  };
  const CUTKEEP = { has: (id) => !!(CUTS[st.sel] && CUTS[st.sel].keep.includes(id)), list: () => (CUTS[st.sel] ? CUTS[st.sel].keep : []) };
  const cutOrg = (id) => (S[id] && S[id].cut ? (S[id].cut === true ? "heart" : S[id].cut) : null);
  const isCutPart = (id) => !!cutOrg(id);
  let cutPlane = null, brainPlane = null;
  function planeFor(org) {
    if (org === "brain") return brainPlane || (brainPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0)); // keeps x ≤ 0 (patient's right half)
    if (!cutPlane && M.OrganGeo) { const F = M.OrganGeo._util.heartFrame; cutPlane = new THREE.Plane(F.HF.clone().negate(), F.HF.dot(F.HC) + 0.004); }
    return cutPlane;
  }
  function setGroupVisible(g, on) { g.visible = on; g.traverse((o) => (o.visible = on)); }
  function setCut(on) {
    const C = CUTS[st.sel]; st.cut = !!on && !!C; const b = $("cut-btn"); b.classList.toggle("on", st.cut); b.setAttribute("aria-pressed", st.cut);
    if (!C) return; const pl = planeFor(st.sel);
    Object.entries(zoomGroups).forEach(([id, g]) => {
      const m = g.userData.mat;
      if (isCutPart(id)) { setGroupVisible(g, st.cut); m.clippingPlanes = S[id].noclip ? null : [pl]; m.needsUpdate = true; }
      else if (C.clip.includes(id)) { if (g.userData.side0 == null) g.userData.side0 = m.side; m.clippingPlanes = st.cut ? [pl] : null; m.side = st.cut && C.dbl.includes(id) ? THREE.DoubleSide : g.userData.side0; m.needsUpdate = true; }
    });
    if (st.viewSid) markView(null);
    applyLens();
    if (st.cut && st.sel === "brain") { zoom.tgtGoal.set(0, 16.12, -0.15); zoom.snap(Math.PI / 2, 0.05, Math.min(zoom.goal.r, 4.4)); flashToast("Cutaway · midsagittal section, left half removed (like the sagittal MRI). Tap a structure to name it", "long"); }
    else if (st.cut) { const F = M.OrganGeo._util.heartFrame; zoom.tgtGoal.copy(F.HC); zoom.snap(Math.atan2(F.HF.x, F.HF.z), Math.asin(F.HF.y), Math.min(zoom.goal.r, 3.4)); flashToast("Cutaway · anterior wall removed — tap a label for its best view", "long"); }
    else if (st.zHome) { zoom.tgtGoal.copy(st.zHome.ctr); }
    st.anchorKey = null; zoom.dirty = true;
  }

  /* ---------- tap a ZOOM label: least-blocked vantage point for that structure ---------- */
  const vRay = new THREE.Raycaster();
  const clippedAway = (h) => { const cp = h.object.material && h.object.material.clippingPlanes; return !!(cp && cp.some((pl) => pl.distanceToPoint(h.point) < 0)); };
  function occluderHit(origin, pt) {
    const d = pt.clone().sub(origin), len = d.length(); vRay.set(origin, d.divideScalar(len)); vRay.far = len + 0.05;
    for (const h of vRay.intersectObjects(zoom.pick, true)) { const m = h.object.material; if (h.object.visible && h.object.userData.sid && m.opacity > 0.55 && !clippedAway(h)) return h.object.userData.sid; }
    return null;
  }
  function viewWords(d) {
    const p = [];
    if (d.z > 0.38) p.push("anterior"); else if (d.z < -0.38) p.push("posterior");
    if (d.x > 0.38) p.push("left"); else if (d.x < -0.38) p.push("right");
    let w = p.join("-") || (d.y > 0 ? "superior" : "inferior");
    if (p.length && Math.abs(d.y) > 0.45) w += d.y > 0 ? ", from above" : ", from below";
    return w;
  }
  // default ZOOM vantage: a pleasant 3/4 angle, front-first, but turned to the back or side when the focus organ is hidden from the front
  function defaultDir(ids, ctr, r) {
    const pts = []; ids.forEach((id) => { const g = zoomGroups[id]; if (!g || !g.userData.samples) return; const smp = g.userData.samples; for (let i = 0; i < 12; i++) pts.push(smp[Math.floor((i * smp.length) / 12)].p); });
    if (!pts.length) return { th: 0.55, ph: 0.22 };
    const set = new Set(ids), far = Math.max(r, 6) * 1.6; let best = null;
    for (const ph of [0.22, -0.12]) for (const th of [0.55, -0.55, Math.PI - 0.55, Math.PI + 0.55, Math.PI / 2, -Math.PI / 2]) {
      const d = new THREE.Vector3(Math.sin(th) * Math.cos(ph), Math.sin(ph), Math.cos(th) * Math.cos(ph)), o = ctr.clone().addScaledVector(d, far);
      let seen = 0; pts.forEach((pt) => { if (set.has(occluderHit(o, pt))) seen++; });
      const score = seen / pts.length + 0.14 * d.z + (ph > 0 ? 0.04 : 0);
      if (!best || score > best.score) best = { score, th, ph };
    }
    return best;
  }
  function bestView(sid) {
    const g = zoomGroups[sid]; if (!g || !st.zHome) return;
    if (st.viewSid === sid) return homeView(true);
    const box = new THREE.Box3().setFromObject(g), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
    // sample ~16 surface points of the structure
    const pts = []; g.updateMatrixWorld(true);
    g.traverse((m) => { if (m.isMesh) { const pos = m.geometry.attributes.position; for (let i = 0; i < pos.count; i += Math.max(1, Math.floor(pos.count / 40))) pts.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld)); } });
    const sample = []; for (let i = 0; i < 16 && pts.length; i++) sample.push(pts[Math.floor((i * pts.length) / 16)]);
    sample.push(c);
    const out = c.clone().sub(st.zHome.ctr); if (out.length() < 0.2) out.set(0, 0, 1); out.normalize();
    const far = Math.max(st.zHome.r, 6) * 1.6; let best = null;
    const cp = zoom.camera.position.clone().sub(zoom.target).normalize(); // current direction: prefer a genuinely different angle
    for (const ph of [-0.75, -0.35, 0.05, 0.4, 0.8, 1.25]) for (let i = 0; i < 8; i++) {
      const th = (i * Math.PI) / 4 + (ph > 1 ? 0 : 0), d = new THREE.Vector3(Math.sin(th) * Math.cos(ph), Math.sin(ph), Math.cos(th) * Math.cos(ph));
      const o = c.clone().addScaledVector(d, far); let seen = 0;
      sample.forEach((pt) => { if (occluderHit(o, pt) === sid) seen++; });
      const score = seen / sample.length + 0.22 * d.dot(out) + 0.06 * d.z - 0.05 * Math.abs(ph) - 0.14 * Math.max(0, d.dot(cp));
      if (!best || score > best.score) best = { score, th, ph, d };
      if (ph > 1) break; // top view: one sample is enough
    }
    const half = (zoom.camera.fov * Math.PI) / 360, fh = Math.min(half, Math.atan(Math.tan(half) * Math.max(0.6, zoom.camera.aspect || 1.4)));
    const rad = box.getBoundingSphere(new THREE.Sphere()).radius;
    const r = Math.min(st.zHome.r * 0.75, Math.max(1.6, (rad * 1.45) / Math.sin(fh)));
    zoom.tgtGoal.copy(c.clone().lerp(st.zHome.ctr, 0.06));
    zoom.snap(best.th, best.ph, r);
    markView(sid);
    flashToast(`${st.blind && !g.userData.label.classList.contains("rev") ? "Best view" : S[sid].name} · ${viewWords(best.d)} · tap again to reset`, "long");
  }
  function markView(sid) {
    if (st.viewSid && zoomGroups[st.viewSid]) { const pg = zoomGroups[st.viewSid]; pg.userData.label && pg.userData.label.classList.remove("sel"); if (pg.userData.prevEm != null) pg.userData.mat.emissiveIntensity = pg.userData.prevEm; }
    st.viewSid = sid || null;
    if (sid) { const g = zoomGroups[sid]; g.userData.label && g.userData.label.classList.add("sel"); g.userData.prevEm = g.userData.mat.emissiveIntensity; g.userData.mat.emissiveIntensity = Math.max(0.6, g.userData.prevEm); }
    zoom.dirty = true;
  }
  function homeView(animate) {
    if (!st.zHome) return; const had = st.viewSid;
    markView(null); zoom.tgtGoal.copy(st.zHome.ctr);
    if (animate) { zoom.snap(st.zHome.th, st.zHome.ph, st.zHome.r); if (had) flashToast("Overview"); }
  }

  function zoomPick(sid) {
    const g = zoomGroups[sid]; if (!g) return;
    const lab = g.userData.label;
    if (st.blind && st.quiz && st.quiz.phase === "rel") return quizRel(sid);
    if (st.labMode === "test" && st.test && !st.test.revealed) { flashToast(sid === st.test.sid ? "That's the pinned one: name it, then Reveal" : "Recall the pinned structure first"); return; }
    lab && lab.classList.add("rev");
    st.shown = st.shown === sid ? null : sid; renderPick();
    if (st.blind) flashToast(S[sid].name);
    if (S[sid].org && S[sid].org !== st.sel && !st.blind) {
      $("zoom-jump").hidden = false; $("zoom-jump").dataset.key = S[sid].org; $("zoom-jump").textContent = "Open " + O[S[sid].org].name + " →";
    }
    zoom.dirty = true;
  }
  function clearPick() { if (st.shown) { st.shown = null; renderPick(); zoom.dirty = true; } }
  // where this structure sits relative to the selected organ (from the relations table)
  function relOf(sid) {
    const org = O[st.sel]; if (!org) return [];
    if (org.focus.includes(sid)) return [["", "The organ in focus"]];
    return Object.entries(org.rel).flatMap(([dir, items]) => items.filter(([, ids]) => ids.includes(sid)).map(([t]) => [dir, t]));
  }
  // the card strip under the ZOOM view: the tapped structure's full name + relation, or the Test me controls
  function renderPick() {
    const el = $("zoom-pick"); if (!el) return;
    const T = st.test;
    if (st.labMode === "test" && T) {
      const sc = st.tstat || { ok: 0, n: 0 };
      el.hidden = false; el.className = "zpick test";
      el.innerHTML = !T.revealed
        ? `<div class="zp-q"><b>Test me:</b> name the structure at the <span class="zp-mark">?</span> pin, then reveal.</div><div class="row gap"><span class="muted sm">${sc.ok}/${sc.n} this session</span><button class="btn sm primary" data-zt="reveal">Reveal</button><button class="btn sm ghost" data-zt="skip">Skip</button></div>`
        : `<div class="zp-q"><b>${esc(S[T.sid].short || S[T.sid].name)}</b> <span class="muted">${esc(S[T.sid].name)}</span>${relOf(T.sid).map(([d, t]) => `<div class="zp-rel">${d ? `<b>${d}:</b> ` : ""}${esc(t)}</div>`).join("")}</div><div class="row gap"><span class="muted sm">Did you know it?</span><button class="btn sm good-b" data-zt="ok">✓ Knew it</button><button class="btn sm bad-b" data-zt="miss">✗ Missed</button></div>`;
      return;
    }
    const sid = st.shown;
    if (!sid || !S[sid] || st.blind) { el.hidden = false; el.className = "zpick empty"; el.innerHTML = st.blind ? "" : `<span class="muted sm">${st.labMode === "all" ? "All labels on · tap a label for its best view" : st.labMode === "key" ? "Key labels only (the must-knows) · All shows every structure · tap any structure to name it" : "Tap a structure to name it · press and hold to peek at all labels"}</span>`; if (st.blind) el.hidden = true; return; }
    el.hidden = false; el.className = "zpick";
    el.innerHTML = `<div class="zp-q"><b>${esc(S[sid].short || S[sid].name)}</b> <span class="muted">${esc(S[sid].name)}</span>${relOf(sid).map(([d, t]) => `<div class="zp-rel">${d ? `<b>${d}:</b> ` : ""}${esc(t)}</div>`).join("")}</div><div class="row gap"><button class="btn sm ghost" data-zbest="${sid}">Best view</button><button class="btn sm ghost" data-zclear="1" aria-label="Clear">✕</button></div>`;
  }
  /* ---------- Test me: a pin lights up, recall the name, reveal, self-grade; misses come back more often ---------- */
  const tload = () => { try { return JSON.parse(localStorage.getItem("mbs5130.ztest")) || {}; } catch (e) { return {}; } };
  function nextTest() {
    if (st.labMode !== "test" || !st.sel || zoom.intro) return;
    computeAnchors(); st.anchorKey = camKey();
    const lens = lensIds(st.lens), box = tload(), last = st.test && st.test.sid;
    const cands = Object.entries(zoomGroups).filter(([id, g]) => {
      if (!g.visible || !g.userData.anchor || g.userData.hidden || (st.cut && !CUTKEEP.has(id) && !isCutPart(id)) || (lens && !lens.has(id))) return false;
      tmpV.copy(g.userData.anchor).project(zoom.camera); return tmpV.z < 1 && Math.abs(tmpV.x) < 0.92 && Math.abs(tmpV.y) < 0.92;
    }).map(([id]) => id);
    if (!cands.length) { st.test = null; renderPick(); return; }
    const key = (id) => st.sel + ":" + id, wt = (id) => [8, 4, 2, 1, 0.5][Math.min(4, box[key(id)] || 0)] * (id === last && cands.length > 1 ? 0 : 1);
    let tot = cands.reduce((a, id) => a + wt(id), 0), r = Math.random() * tot, pick = cands[0];
    for (const id of cands) { r -= wt(id); if (r <= 0) { pick = id; break; } }
    st.test = { sid: pick, revealed: false }; st.shown = null; renderPick(); zoom.dirty = true;
  }
  function gradeTest(ok) {
    const T = st.test; if (!T) return; const box = tload(), k = st.sel + ":" + T.sid;
    box[k] = ok ? Math.min(4, (box[k] || 0) + 1) : 0; try { localStorage.setItem("mbs5130.ztest", JSON.stringify(box)); } catch (e) {}
    M.Review && M.Review.mark("zt:" + k, ok);
    st.tstat = st.tstat || { ok: 0, n: 0 }; st.tstat.n++; if (ok) st.tstat.ok++;
    nextTest();
  }
  function setLabMode(m) {
    st.labMode = m; try { localStorage.setItem("mbs5130.zlab", JSON.stringify(m)); } catch (e) {}
    document.querySelectorAll("#lab-mode button").forEach((b) => { b.classList.toggle("on", b.dataset.lm === m); b.setAttribute("aria-pressed", b.dataset.lm === m); });
    st.test = null; st.shown = null; if (m === "test") nextTest(); renderPick(); zoom.dirty = true;
  }
  function flashToast(text, cls) {
    const t = $("v-zoom-toast"); t.textContent = text; t.className = "toast show " + (cls || ""); clearTimeout(t._h); t._h = setTimeout(() => (t.className = "toast"), cls === "long" ? 2800 : 1600);
  }

  /* ---------- relations card ---------- */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function renderCard() {
    const card = $("rel-card"); const org = O[st.sel];
    if (!org) { card.innerHTML = `<p class="muted">Click any glowing organ on the body to load its ZOOM view and relations.</p>`; return; }
    const sys = M.SYS[org.sys];
    const blind = st.blind;
    const rows = Object.entries(org.rel).map(([dir, items]) => `
      <div class="rel-row"><div class="rel-dir">${dir}</div><div class="rel-items">${items.map(([t]) => `<button class="rel-item${blind ? " hid" : ""}" data-dir="${dir}">${blind ? "Tap to reveal" : ""}<span>${esc(t)}</span></button>`).join("")}</div></div>`).join("");
    card.innerHTML = `
      <div class="rel-head"><span class="pill" style="--c:${sys.color}">${sys.lec} · ${sys.name}</span><h3>${blind ? "Mystery organ — recall first" : esc(org.name)}</h3></div>
      ${M.TOP5 && M.TOP5[st.sel] ? `<div class="top5"><div class="t5-h">★ Top 5 for the exam${blind ? ` <span class="muted sm">· tap each to reveal</span>` : ""}</div><ol>${M.TOP5[st.sel].map((t) => `<li><button class="rel-item t5${blind ? " hid" : ""}">${blind ? "Tap to reveal" : ""}<span>${esc(t)}</span></button></li>`).join("")}</ol></div>` : ""}
      <details class="allrel" open><summary>All relations</summary><div class="rel-grid">${rows}</div></details>
      <details ${blind ? "" : "open"}><summary>Key features</summary><ul>${org.feat.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></details>
      <details ${blind ? "" : "open"} class="clues"><summary>Exam clues</summary><ul>${org.clues.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></details>`;
    if (blind) card.querySelector("h3").insertAdjacentHTML("afterend", `<button class="btn sm" id="rel-reveal-all">Reveal all</button>`);
    else { // cross-links: the same organ elsewhere in the app
      const film = M.Links.filmFor && M.Links.filmFor(st.sel);
      card.insertAdjacentHTML("beforeend", `<div class="xlinks"><button class="linkish" data-x-sum="${org.sys}" data-x-text="${esc(org.name.split(" (")[0] + " " + (M.TOP5[st.sel] || []).slice(0, 2).join(" "))}">📄 Summary sheet</button>${film ? `<button class="linkish" data-x-film="${film.join(":")}">🩻 On film</button>` : ""}<button class="linkish" data-x-mix="${st.sel}">🧩 Mix &amp; Match</button><button class="linkish" data-x-q="${org.sys}">❓ ${esc(sys.lec)} questions</button></div>`);
    }
  }
  function renderChips() {
    $("organ-chips").innerHTML = st.blind ? `<span class="muted">Organ names hidden in Blind Quiz Mode.</span>` :
      organKeys().map((k) => `<button class="chip${st.sel === k ? " on" : ""}" data-org="${k}" style="--c:${M.SYS[O[k].sys].color}">${esc(O[k].name.split(" (")[0])}</button>`).join("");
  }

  /* ---------- blind quiz ---------- */
  function newQuiz() {
    const keys = organKeys(); const key = keys[Math.floor(Math.random() * keys.length)];
    st.quiz = { key, phase: "find" };
    $("bq-prompt").innerHTML = `Find the <b>${esc(O[key].name.split(" (")[0])}</b> on the body.`;
    $("bq-next").hidden = true; renderScore();
  }
  function quizFind(key) {
    const q = st.quiz; st.score.findT++;
    const ok = key === q.key || O[key].focus.some((f) => O[q.key].focus.includes(f));
    if (ok) st.score.find++;
    M.Review && M.Review.mark("org:" + q.key, ok);
    save(); selectOrgan(q.key);
    if (!ok) { $("bq-prompt").innerHTML = `<span class="bad">✗ That was the ${esc(O[key].name.split(" (")[0])}.</span> The target is now glowing.`; }
    // relation phase
    const org = O[q.key];
    const opts = Object.entries(org.rel).flatMap(([dir, items]) => items.filter(([, ids]) => ids.some((i) => zoomGroups[i] && !org.focus.includes(i))).map((it) => [dir, it]));
    if (!opts.length) { q.phase = "done"; $("bq-next").hidden = false; renderScore(); return; }
    const [dir, item] = opts[Math.floor(Math.random() * opts.length)];
    q.phase = "rel"; q.dir = dir; q.ids = item[1].filter((i) => !org.focus.includes(i)); q.item = item[0];
    const head = ok ? `<span class="good">✓ Found it.</span> ` : "";
    setTimeout(() => {
      $("bq-prompt").innerHTML = `${ok ? head : ""}Now, in the ZOOM view, click a structure that lies <b>${dir.toUpperCase()}</b> (${dir === "Lateral" || dir === "Medial" ? "beside" : "relative"} to it).`;
    }, ok ? 0 : 1400);
    renderScore();
  }
  function quizRel(sid) {
    const q = st.quiz; st.score.relT++;
    const ok = q.ids.includes(sid); if (ok) st.score.rel++;
    save();
    Object.values(zoomGroups).forEach((g) => g.userData.label && g.userData.label.classList.add("rev"));
    q.ids.forEach((i) => { const g = zoomGroups[i]; if (g) g.userData.mat.emissiveIntensity = 0.9; });
    $("bq-prompt").innerHTML = ok ? `<span class="good">✓ Correct:</span> ${esc(q.item)}` : `<span class="bad">✗ That's the ${esc(S[sid].name)}.</span> ${q.dir}: ${esc(q.item)}`;
    q.phase = "done"; $("bq-next").hidden = false;
    document.querySelectorAll(`#rel-card .rel-item[data-dir="${q.dir}"]`).forEach((b) => b.classList.remove("hid"));
    zoom.dirty = true; renderScore();
  }
  function renderScore() {
    const s = st.score;
    $("bq-score").textContent = `Locate ${s.find}/${s.findT} · Relations ${s.rel}/${s.relT}`;
  }
  function setBlind(on) {
    st.blind = on; $("bq-bar").hidden = !on; M.QuickCheck && M.QuickCheck.show(st.sel, on);
    document.querySelectorAll("#v-zoom-labels .lab").forEach((l) => l.classList.remove("rev"));
    if (on) newQuiz(); else st.quiz = null;
    if (st.sel) { $("zoom-title").textContent = on ? "ZOOM — ? + neighbors" : "ZOOM — " + O[st.sel].name; }
    renderCard(); renderChips(); zoom.dirty = true;
  }

  /* ---------- wiring ---------- */
  function init() {
    if (st.built) { body.resize(); zoom.resize(); return; }
    if (!window.THREE) { $("v-body").innerHTML = `<p class="muted pad">3D engine (Three.js) could not load. Check your connection and reload.</p>`; return; }
    buildBody(); renderChips(); renderCard(); renderScore();
    let rOn = false; try { rOn = localStorage.getItem("mbs5130.ribs") === "1"; } catch (e) {} setRibs(rOn);
    const tab = $("tab-body");
    tab.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.id === "ribs-tg") { setRibs(!st.ribs); return; }
      if (b.dataset.org) { selectOrgan(b.dataset.org); snapToZoom(); }
      else if (b.dataset.snap) { const v = { ant: [0, 0.05], post: [Math.PI, 0.05], ll: [Math.PI / 2, 0.05], rl: [-Math.PI / 2, 0.05], sup: [0, 1.35], reset: [0, 0.05] }[b.dataset.snap]; body.snap(v[0], v[1], b.dataset.snap === "reset" ? 27 : null); }
      else if (b.dataset.zsnap) { if (st.viewSid) homeView(false); const v = { ant: [0, 0.1], post: [Math.PI, 0.1], ll: [Math.PI / 2, 0.1], rl: [-Math.PI / 2, 0.1], sup: [0.01, 1.35] }[b.dataset.zsnap]; zoom.snap(v[0], v[1]); }
      else if (b.id === "cut-btn") setCut(!st.cut);
      else if (b.dataset.zoom) { (b.dataset.vp === "zoom" ? zoom : body).zoomBy(b.dataset.zoom === "in" ? 0.8 : 1.25); }
      else if (b.dataset.lens) { st.lens = b.dataset.lens; renderLensBtns(); applyLens(); }
      else if (b.id === "bq-next" || b.id === "bq-skip") newQuiz();
      else if (b.id === "zoom-jump") { selectOrgan(b.dataset.key); b.hidden = true; }
      else if (b.id === "to-body") { const c = $("v-body").closest(".vp-card"), hdr = document.querySelector("header"); window.scrollTo({ top: c.getBoundingClientRect().top + window.scrollY - ((hdr && hdr.offsetHeight) || 60) - 8, behavior: reduce ? "auto" : "smooth" }); }
      else if (b.id === "rel-reveal-all") document.querySelectorAll("#rel-card .rel-item.hid").forEach((x) => x.classList.remove("hid"));
      else if (b.classList.contains("rel-item")) b.classList.remove("hid");
    });
    $("v-zoom-labels").addEventListener("click", (e) => { const l = e.target.closest(".lab"); if (l && !zoom.intro) bestView(l.dataset.sid); });
    $("bq-toggle").addEventListener("change", (e) => setBlind(e.target.checked));
    $("lab-mode").addEventListener("click", (e) => { const b = e.target.closest("[data-lm]"); if (b) setLabMode(b.dataset.lm); });
    setLabMode(st.labMode);
    $("zoom-pick").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.zt === "reveal") { st.test.revealed = true; renderPick(); zoom.dirty = true; }
      else if (b.dataset.zt === "skip") nextTest();
      else if (b.dataset.zt === "ok" || b.dataset.zt === "miss") gradeTest(b.dataset.zt === "ok");
      else if (b.dataset.zbest) bestView(b.dataset.zbest);
      else if (b.dataset.zclear) clearPick();
    });
    $("spin-toggle").addEventListener("change", (e) => { body.spin = e.target.checked; });
    document.addEventListener("keydown", (e) => {
      if ($("tab-body").hidden || e.metaKey || e.ctrlKey || e.altKey || (e.target.matches && e.target.matches("input,select,textarea,[contenteditable]"))) return;
      const v = e.shiftKey || !st.sel ? body : zoom, k = e.key; let hit = true;
      if (k === "ArrowLeft" || k === "ArrowRight") { v.intro = null; v.spin = false; const d = (k === "ArrowLeft" ? 1 : -1) * 0.35; v.goal.th += d; v.dirty = true; }
      else if (k === "ArrowUp" || k === "ArrowDown") { v.intro = null; v.goal.ph = Math.max(-1.45, Math.min(1.45, v.goal.ph + (k === "ArrowUp" ? 0.25 : -0.25))); v.dirty = true; }
      else if ("12345".includes(k) && k.length === 1 && st.sel) { document.querySelector(`[data-zsnap="${["ant", "post", "ll", "rl", "sup"][+k - 1]}"]`).click(); }
      else if (k === "+" || k === "=") v.zoomBy(0.8);
      else if (k === "-" || k === "_") v.zoomBy(1.25);
      else if (k === "l" || k === "L") setLabMode({ key: "all", all: "tap", tap: "test", test: "key" }[st.labMode]);
      else if (k === "f" || k === "F") $("fs-btn").click();
      else if (k === "s" || k === "S") { const t = $("spin-toggle"); t.checked = !t.checked; t.dispatchEvent(new Event("change")); }
      else if (k === "Escape" && st.viewSid) homeView(true);
      else if (k === "r" || k === "R") document.querySelector('[data-snap="reset"]').click();
      else hit = false;
      if (hit) e.preventDefault();
    });
    const tb = $("to-body");
    if (tb && "IntersectionObserver" in window) { new IntersectionObserver(([en]) => { tb.hidden = !narrow() || en.isIntersecting || !st.sel; }, { threshold: 0.05 }).observe($("v-body")); }
    const grid = document.querySelector(".body-grid"), fsb = $("fs-btn");
    const setFS = (on) => {
      grid.classList.toggle("fs", on); document.body.classList.toggle("fs-lock", on);
      fsb.textContent = on ? "✕ Exit full screen" : "⛶ Full screen"; fsb.setAttribute("aria-pressed", on);
      if (on && grid.requestFullscreen && !document.fullscreenElement) grid.requestFullscreen().catch(() => {});
      if (!on && document.fullscreenElement) document.exitFullscreen().catch(() => {});
      setTimeout(() => { body.resize(); zoom.resize(); }, 60);
    };
    fsb.addEventListener("click", () => setFS(!grid.classList.contains("fs")));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && grid.classList.contains("fs")) setFS(false); });
    document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && grid.classList.contains("fs")) setFS(false); });
    $("wheel-toggle").checked = Viewer.wheelOn; setWheel(Viewer.wheelOn);
    $("wheel-toggle").addEventListener("change", (e) => setWheel(e.target.checked));
    $("sex-sel").addEventListener("change", (e) => { st.sex = e.target.value; applySex(); renderChips(); if (st.sel && !organKeys().includes(st.sel)) selectOrgan("bladder"); else if (st.sel) loadZoom(st.sel); if (st.blind) newQuiz(); });
    $("bq-reset").addEventListener("click", () => { st.score = { find: 0, findT: 0, rel: 0, relT: 0 }; save(); renderScore(); });
    selectOrgan("thyroid");
  }
  function retheme() { if (skin) { skin.userData.mat.uniforms.c.value.set(themeColors().skin); body.dirty = true; } }
  /* mini viewer used as a "3D hint" in the question bank */
  let mini = null, miniKey = null, miniRaf = 0;
  /* opt (all optional):
       focus: [ids] glow these (default: the organ's own focus)   frame: [ids] framing (default: focus)
       plain: true → no glow, no fading (Film → 3D: find it yourself)   pin: id → a "?" pin rides on that structure
       sex: "f"/"m" (default: the organ's own, else the body's)     zoom: framing multiplier
       onPick: (sid|null) => … makes structures tappable                 */
  function showMini(el, key, opt) {
    if (!el || !O[key]) return;
    opt = opt || {}; const sex = opt.sex || O[key].focus.map((id) => S[id] && S[id].sex).find(Boolean) || st.sex;
    const mk = key + "|" + JSON.stringify([opt.focus || null, opt.frame || null, !!opt.plain, opt.pin || null, opt.zoom || 1]) + "|" + sex;
    if (!mini) { mini = new Viewer(el, { target: [0, 10, 0], r: 6, rMin: 1.2, rMax: 18, fov: 38, snapDur: 900 }); mini.renderer.domElement.addEventListener("pointerdown", () => { mini.held = true; }); } // once dragged, the model stays where it was left
    else if (mini.el !== el) { mini.el = el; el.appendChild(mini.renderer.domElement); new ResizeObserver(() => mini.resize()).observe(el); mini.resize(); }
    mini.opts.onPick = opt.onPick ? (h) => opt.onPick(h ? h.sid : null, h ? h.all : []) : null;
    mini.renderer.domElement.style.cursor = opt.onPick ? "pointer" : "grab";
    let pinEl = el.querySelector(".mini-pin"); if (opt.pin && !pinEl) { pinEl = document.createElement("div"); pinEl.className = "mini-pin"; pinEl.textContent = "?"; el.appendChild(pinEl); }
    if (!opt.pin && pinEl) pinEl.remove();
    if (miniKey !== mk) {
      miniKey = mk; mini.held = false; mini.scene.children.filter((c) => c.userData.sid || c.userData.mini).forEach((c) => mini.scene.remove(c)); mini.pick = []; mini.groups = {};
      const org = O[key], fb = new THREE.Box3(), focus = opt.focus && opt.focus.length ? opt.focus : opt.plain ? [] : org.focus, frame = opt.frame && opt.frame.length ? opt.frame : focus.length ? focus : org.focus;
      const ids = org.zoom.slice(); [...focus, ...(opt.frame || [])].forEach((id) => { if (S[id] && !ids.includes(id)) ids.push(id); });
      ids.forEach((id) => { const d = S[id]; if (!d || (d.sex && d.sex !== sex) || d.cut) return; const g = buildStruct(id, "zoom"); g.userData.mini = true; mini.scene.add(g); mini.pick.push(g); mini.groups[id] = g;
        if (frame.includes(id)) fb.union(new THREE.Box3().setFromObject(g));
        if (opt.plain) return;
        if (focus.includes(id)) { if (g.userData.mat.opacity < 0.85) g.userData.mat.opacity = 0.85; g.userData.mat.emissiveIntensity = 0.55; } else { g.userData.mat.opacity *= 0.55; } });
      if (fb.isEmpty()) mini.scene.children.forEach((g) => { if (g.userData.mini) fb.union(new THREE.Box3().setFromObject(g)); }); // never frame an empty box (blank view)
      const c = fb.getCenter(new THREE.Vector3()), fs = fb.getSize(new THREE.Vector3()), r = Math.max(2.2, (Math.max(fs.x, fs.y, fs.z) * 3.4 + 1.6) * (opt.zoom || 1));
      mini.target.copy(c); mini.tgtGoal.copy(c); mini.playIntro({ th: 0.55, ph: 0.22, r }, reduce ? 1 : 1800);
      // pin: surface samples (point + normal) of the pinned structure; each frame the pin sits on the sample that faces the camera most
      mini.pinS = null;
      if (opt.pin && mini.groups[opt.pin]) { const g = mini.groups[opt.pin], smp = [], nm = new THREE.Matrix3(); g.updateMatrixWorld(true);
        g.traverse((m) => { if (!m.isMesh) return; const pos = m.geometry.attributes.position, nor = m.geometry.attributes.normal; nm.getNormalMatrix(m.matrixWorld); const k = Math.max(1, Math.floor(pos.count / 200));
          for (let i = 0; i < pos.count; i += k) smp.push([new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld), nor ? new THREE.Vector3().fromBufferAttribute(nor, i).applyMatrix3(nm).normalize() : null]); });
        const ctr = new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3()); mini.pinS = { smp, ctr }; }
    } else mini.playIntro({ ...mini.goal }, reduce ? 1 : 1200);
    mini.spin = false; mini.resize();
    const placePin = () => {
      const pe = mini.el.querySelector(".mini-pin"); if (!pe || !mini.pinS) return;
      const cam = mini.camera.position, tc = new THREE.Vector3(); let best = null, bs = -9;
      for (const [p, n] of mini.pinS.smp) { tc.copy(cam).sub(p).normalize(); const sc = (n ? n.dot(tc) : 0) - 0.35 * p.distanceTo(mini.pinS.ctr); if (sc > bs) { bs = sc; best = p; } }
      if (!best) return; const v = best.clone().project(mini.camera), w = mini.el.clientWidth, h = mini.el.clientHeight;
      pe.style.transform = `translate(${(((v.x + 1) / 2) * w - 12).toFixed(1)}px, ${(((1 - v.y) / 2) * h - 12).toFixed(1)}px)`;
    };
    if (!miniRaf) { const f = (t) => { if (!mini.el.isConnected) { miniRaf = 0; return; } if (!mini.intro && !mini.ptrs.size && !mini.held) { mini.goal.th += 0.004; mini.cur.th += 0.004; mini.dirty = true; } mini.render(t, false); placePin(); miniRaf = requestAnimationFrame(f); }; miniRaf = requestAnimationFrame(f); }
  }
  // reveal on the mini model: light up one structure (after an answer)
  function miniShow(sid) { if (!mini || !mini.groups || !mini.groups[sid]) return; Object.entries(mini.groups).forEach(([id, g]) => { g.userData.mat.emissiveIntensity = id === sid ? 0.75 : 0.12; if (id !== sid && g.userData.mat.opacity > 0.4) g.userData.mat.opacity = 0.4; if (id === sid) g.userData.mat.opacity = Math.max(0.85, g.userData.mat.opacity); }); mini.dirty = true; }
  function open3D(key, lens) {
    if (!O[key]) return;
    if (location.hash !== "#body") location.hash = "#body";
    const go = () => {
      if (!st.built) return setTimeout(go, 60);
      if (st.blind) { $("bq-toggle").checked = false; setBlind(false); }
      st.pendingLens = lens && lens !== "All" ? lens : null; selectOrgan(key); snapToZoom();
    };
    setTimeout(go, 40);
  }
  M.Body3D = { ribs: (on) => st.built && setRibs(on), open: open3D, mini: showMini, miniShow, init, retheme, select: (k) => st.built && selectOrgan(k), dbg: () => ({ body, zoom }), dbgAnchors: () => { const rc = new THREE.Raycaster(); return Object.entries(zoomGroups).map(([id, g]) => { if (!g.userData.anchor) return [id, "none"]; const v = g.userData.anchor.clone().project(zoom.camera); rc.setFromCamera(new THREE.Vector2(v.x, v.y), zoom.camera); const h = rc.intersectObjects(zoom.pick, true).find((x) => x.object.visible && !clippedAway(x) && (x.object.userData.sid === id ? x.object.material.opacity > 0.12 : x.object.material.opacity > 0.55)); return [id, h ? h.object.userData.sid : "nothing", g.userData.hidden ? "behind" : ""]; }); } };
})();
