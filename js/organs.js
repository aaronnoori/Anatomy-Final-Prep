/* Sculpted organ geometries (procedural). Each builder returns a THREE.BufferGeometry in world coordinates.
   Used by body3d.js for parts written as { g: "name", ...opts } in anatomy.js. */
(function () {
  const M = window.MBS;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const g2 = (d, s) => Math.exp(-(d * d) / (s * s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // deterministic pseudo-random
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // level of detail: the full-body viewport builds lighter meshes; ZOOM gets the full sculpt
  const LOD = { k: 1 }; const lod = (n, min = 6) => Math.max(min, Math.round(n * LOD.k));
  function deformSphere(wseg, hseg, fn, colorFn) {
    const geo = new THREE.SphereGeometry(1, lod(wseg, 12), lod(hseg, 8));
    const p = geo.attributes.position, d = V(0, 0, 0), out = V(0, 0, 0);
    const cols = colorFn ? new Float32Array(p.count * 3) : null;
    for (let i = 0; i < p.count; i++) {
      d.fromBufferAttribute(p, i).normalize();
      fn(d, out);
      p.setXYZ(i, out.x, out.y, out.z);
      if (cols) { const c = colorFn(d); cols[i * 3] = c[0]; cols[i * 3 + 1] = c[1]; cols[i * 3 + 2] = c[2]; }
    }
    if (cols) geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    return geo;
  }
  function tube(pts, r0, r1, segs = 24, radial = 10) {
    const curve = new THREE.CatmullRomCurve3(pts.map((a) => (a.isVector3 ? a : V(...a))));
    segs = lod(segs, 6); radial = lod(radial, 5);
    const geo = new THREE.TubeGeometry(curve, segs, 1, radial, false);
    const pos = geo.attributes.position, tmp = V(0, 0, 0);
    for (let i = 0; i <= segs; i++) {
      const c = curve.getPointAt(i / segs), rr = r0 + (r1 - r0) * (i / segs);
      for (let j = 0; j <= radial; j++) { const k = i * (radial + 1) + j; tmp.fromBufferAttribute(pos, k).sub(c).multiplyScalar(rr).add(c); pos.setXYZ(k, tmp.x, tmp.y, tmp.z); }
    }
    geo.computeVertexNormals();
    return geo;
  }
  function merge(geos) {
    // minimal merge (positions + normals + optional colors), non-indexed
    let n = 0; const parts = geos.map((g) => { const ng = g.index ? g.toNonIndexed() : g; n += ng.attributes.position.count; return ng; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); const hasC = parts.some((g) => g.attributes.color); const col = hasC ? new Float32Array(n * 3).fill(1) : null;
    let o = 0;
    parts.forEach((g) => { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); if (col && g.attributes.color) col.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; });
    const out = new THREE.BufferGeometry();
    out.setAttribute("position", new THREE.BufferAttribute(pos, 3)); out.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); out.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    if (col) out.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return out;
  }

  /* ================= HEART ================= */
  // Heart frame: HA = base → apex (apex points inferior, anterior, to the LEFT), HF = anterior, HS = toward the right/inferior (acute) margin
  const HC = V(0.16, 11.86, 0.34), HR = 0.5;
  const HA = V(0.62, -0.62, 0.45).normalize();
  const HF = V(0, 0, 1).sub(HA.clone().multiplyScalar(HA.z)).normalize();
  const HS = V().crossVectors(HA, HF).normalize();
  const sAIV = (a) => -0.2 + 0.12 * (a + 0.35);   // anterior interventricular groove (s position along the long axis; RV forms most of the front)
  const sPIV = (a) => -0.02 + 0.06 * (a + 0.35);  // posterior interventricular groove
  const A_CS = -0.36;                              // coronary (atrioventricular) sulcus
  function heartShape(a, f, s) {
    // returns [ra, rf, rs, grooveDepth, fat] for a unit direction (a, f, s) in the heart frame
    let ra = a > 0 ? a * 1.36 : a * 0.84;                                  // long apex, flatter base
    const taper = a > 0 ? 1 - 0.6 * Math.pow(a, 1.45) : 1 - 0.1 * a * a;
    let rf = f * taper * (f > 0 ? 0.8 : 1.0);                                // flat sternocostal surface, full diaphragmatic surface
    let rs = s * taper * (s < 0 ? 1.06 : 0.96);                              // rounder LV (left), slimmer RV
    rs -= 0.16 * Math.max(0, a) * Math.max(0, a);                            // apex leans to the LV side
    // right atrium bulges to form the right border; left atrium fills the posterior base
    const raB = 0.1 * g2(a + 0.62, 0.3) * g2(s - 0.78, 0.35) * (f > -0.3 ? 1 : 0.5);
    const laB = 0.06 * g2(a + 0.75, 0.3) * g2(f + 0.6, 0.4);
    // grooves (sulci) carry the coronary vessels and epicardial fat
    const cs = g2(a - A_CS, 0.065);
    const aiv = f > 0.05 && a > A_CS ? g2(s - sAIV(a), 0.07) * sstep(A_CS, A_CS + 0.1, a) * (1 - 0.6 * sstep(0.85, 1, a)) : 0;
    const piv = f < -0.05 && a > A_CS ? g2(s - sPIV(a), 0.07) * sstep(A_CS, A_CS + 0.1, a) * (1 - 0.6 * sstep(0.85, 1, a)) : 0;
    const depth = 0.065 * cs + 0.06 * aiv + 0.05 * piv;
    return [ra, rf, rs, depth, Math.min(1, cs * 1.2 + aiv + piv), 1 + raB + laB];
  }
  function heartLocal(d, out) {
    const a = d.dot(HA), f = d.dot(HF), s = d.dot(HS);
    const [ra, rf, rs, dep, , bulge] = heartShape(a, f, s), k = (1 - dep) * bulge;
    return out.copy(HA).multiplyScalar(ra * k).addScaledVector(HF, rf * k).addScaledVector(HS, rs * k).multiplyScalar(HR).add(HC);
  }
  const hdir = (a, f, s) => HA.clone().multiplyScalar(a).addScaledVector(HF, f).addScaledVector(HS, s).normalize();
  function heartPoint(a, f, s, lift = 1.0) { const p = heartLocal(hdir(a, f, s), V()); return p.sub(HC).multiplyScalar(lift).add(HC); }
  const heartIn = (a, f, s, k = 0.62) => heartPoint(a, f, s, k); // point inside the myocardium (vessel roots start here: no visible seam)
  // a groove path on the surface: s(a) along the front (f>0) or back (f<0)
  function groovePath(a0, a1, sFn, front, n = 16, lift = 1.0) {
    const pts = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n), s = sFn(a), f = (front ? 1 : -1) * Math.sqrt(Math.max(0.02, 1 - a * a - s * s)); pts.push(heartPoint(a, f, s, lift)); }
    return pts;
  }
  // coronary sulcus ring: theta 0 = anterior, +π/2 = right margin, ±π = posterior (crux), −π/2 = left
  function ringPath(t0, t1, aOff = 0, n = 18, lift = 1.0) {
    const pts = []; const ca = Math.sqrt(1 - A_CS * A_CS);
    for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * (i / n); pts.push(heartPoint(A_CS + aOff, ca * Math.cos(t), ca * Math.sin(t), lift)); }
    return pts;
  }
  const paint = (g, c) => { const n = g.attributes.position.count, arr = new Float32Array(n * 3); for (let i = 0; i < n; i++) arr.set(c, i * 3); g.setAttribute("color", new THREE.BufferAttribute(arr, 3)); return g; };
  const lin = (c) => c.map((v) => Math.pow(v, 2.2)); // vertex colours are linear: author them in sRGB
  const MYO = lin([0.74, 0.17, 0.2]), ATR = lin([0.6, 0.14, 0.22]), FAT = lin([0.93, 0.78, 0.4]);
  function auricle(a, f, s, size, rot) { // scalloped ear-like flap lying on the surface
    const base = heartPoint(a, f, s, 0.98), nrm = base.clone().sub(HC).normalize();
    const geo = deformSphere(28, 16, (d, o) => {
      const ang = Math.atan2(d.z, d.x), cren = 1 + 0.16 * Math.sin(ang * 7) * (1 - Math.abs(d.y));
      o.set(d.x * size * 1.25 * cren, d.y * size * 0.42, d.z * size * 0.85 * cren);
    }, (d) => ATR);
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), nrm); const m = new THREE.Matrix4().makeRotationFromQuaternion(q).multiply(new THREE.Matrix4().makeRotationY(rot));
    geo.applyMatrix4(m); geo.translate(base.x, base.y, base.z); return geo;
  }
  function heart() {
    const body = deformSphere(80, 60, heartLocal, (d) => {
      const a = d.dot(HA), f = d.dot(HF), s = d.dot(HS), [, , , , fat] = heartShape(a, f, s);
      const base = a < A_CS ? ATR : MYO, k = Math.min(1, Math.pow(fat, 2) * 0.4);
      return [base[0] + (FAT[0] - base[0]) * k, base[1] + (FAT[1] - base[1]) * k, base[2] + (FAT[2] - base[2]) * k];
    });
    return merge([body, auricle(-0.55, 0.72, 0.42, 0.15, 0.6), auricle(-0.42, 0.62, -0.62, 0.13, -0.5)]); // right auricle hugs the aortic root; left auricle beside the pulmonary trunk
  }
  function coronary() {
    const RED = lin([0.92, 0.12, 0.12]), BLUE = lin([0.22, 0.4, 0.92]), out = [];
    const T = (pts, r0, r1, c) => out.push(paint(tube(pts, r0 * 1.35, r1 * 1.35, Math.max(12, pts.length * 3), 8), c));
    // RIGHT coronary artery: aortic root → right AV groove → crux → posterior interventricular (descending) branch
    T([heartIn(-0.5, 0.35, 0.12, 0.92), ...ringPath(0.35, Math.PI, 0, 18, 1.005)], 0.026, 0.02, RED);
    T(groovePath(A_CS + 0.02, 0.8, sPIV, false, 14, 1.005), 0.019, 0.011, RED);
    T([heartPoint(A_CS + 0.03, 0.55, 0.82, 1.005), heartPoint(-0.05, 0.45, 0.88, 1.005), heartPoint(0.3, 0.3, 0.9, 1.005)], 0.014, 0.009, RED); // marginal branch
    // LEFT coronary artery: short trunk → anterior interventricular (LAD) to the apex + circumflex in the left AV groove
    T([heartIn(-0.48, 0.3, -0.2, 0.92), heartPoint(A_CS - 0.02, 0.8, -0.32, 1.0)], 0.028, 0.025, RED);
    T(groovePath(A_CS + 0.01, 0.97, sAIV, true, 18, 1.005), 0.022, 0.01, RED);
    T(ringPath(-0.45, -2.5, 0, 14, 1.005), 0.021, 0.013, RED);
    T([heartPoint(-0.05, 0.62, -0.62, 1.005), heartPoint(0.25, 0.55, -0.7, 1.005), heartPoint(0.5, 0.45, -0.6, 1.005)], 0.013, 0.008, RED); // diagonal branch
    // CARDIAC VEINS (blue) run with the arteries: great (with LAD → AV groove), middle (with PDA), small (with RCA) → coronary sinus → RA
    T(groovePath(0.9, A_CS + 0.04, (a) => sAIV(a) + 0.07, true, 16, 1.008), 0.011, 0.018, BLUE);
    T(ringPath(-0.55, -2.75, 0.05, 14, 1.008), 0.018, 0.026, BLUE);
    T(ringPath(-2.75, -3.6, 0.05, 6, 1.01), 0.034, 0.036, BLUE); // coronary sinus in the posterior AV groove
    T(groovePath(0.75, A_CS + 0.05, (a) => sPIV(a) - 0.07, false, 12, 1.008), 0.01, 0.016, BLUE);
    T(ringPath(1.0, 2.5, 0.06, 10, 1.008), 0.009, 0.012, BLUE);
    return merge(out);
  }
  // surface highlight patch (exam-clue regions): RA = right border, LV = left border & apex
  function heartPatch(which) {
    const [a0, a1, t0, t1] = which === "ra" ? [-0.88, -0.3, 0.55, 2.55] : [-0.2, 0.99, -2.7, -0.35];
    const NA = 24, NT = 32, pos = [], idx = [];
    for (let i = 0; i <= NA; i++) for (let j = 0; j <= NT; j++) {
      const a = a0 + (a1 - a0) * (i / NA), t = t0 + (t1 - t0) * (j / NT), r = Math.sqrt(Math.max(0, 1 - a * a));
      const p = heartPoint(a, r * Math.cos(t), r * Math.sin(t), 1.018); pos.push(p.x, p.y, p.z);
    }
    for (let i = 0; i < NA; i++) for (let j = 0; j < NT; j++) { const k = i * (NT + 1) + j; idx.push(k, k + NT + 1, k + 1, k + 1, k + NT + 1, k + NT + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    // make sure normals point outward
    const n0 = V().fromBufferAttribute(g.attributes.normal, 0), p0 = V().fromBufferAttribute(g.attributes.position, 0);
    if (n0.dot(p0.clone().sub(HC)) < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } g.computeVertexNormals(); }
    return g;
  }

  // ---- great vessels: smooth centripetal Catmull–Rom tubes that start INSIDE the heart wall (no clipping or V-bends) ----
  function ctube(pts, rf, segs = 64, radial = 14) {
    const curve = new THREE.CatmullRomCurve3(pts.map((a) => (a.isVector3 ? a : V(...a))), false, "centripetal");
    segs = lod(segs, 8); radial = lod(radial, 6);
    const geo = new THREE.TubeGeometry(curve, segs, 1, radial, false), pos = geo.attributes.position, tmp = V();
    for (let i = 0; i <= segs; i++) { const c = curve.getPointAt(i / segs), rr = rf(i / segs); for (let j = 0; j <= radial; j++) { const k = i * (radial + 1) + j; tmp.fromBufferAttribute(pos, k).sub(c).multiplyScalar(rr).add(c); pos.setXYZ(k, tmp.x, tmp.y, tmp.z); } }
    geo.computeVertexNormals(); geo.userData.curve = curve; return geo;
  }
  const AO_PTS = () => [heartIn(-0.55, 0.15, 0.08, 0.45), heartIn(-0.7, 0.3, 0.1, 0.95), V(0.0, 12.55, 0.32), V(0.06, 12.86, 0.22), V(0.2, 12.99, 0.02), V(0.26, 12.84, -0.24), V(0.22, 12.4, -0.4), V(0.16, 11.7, -0.4), V(0.12, 11.0, -0.32), V(0.1, 10.2, -0.15), V(0.1, 9.35, -0.12)];
  function aorta() {
    const pts = AO_PTS();
    const main = ctube(pts, (t) => (t < 0.06 ? 0.122 : 0.112 - 0.035 * sstep(0.06, 1, t)) * (1 + 0.1 * g2(t - 0.08, 0.03)), 140, 16); // aortic bulb at the root
    const c = main.userData.curve, br = [];
    // three arch branches leave the convexity of the arch (drawn, labelled together; not tested by name)
    [[0.27, [-0.22, 13.55, 0.22], 0.05], [0.31, [0.12, 13.62, 0.14], 0.04], [0.35, [0.45, 13.5, -0.05], 0.04]].forEach(([t, end, r]) => {
      const o = c.getPointAt(t), up = V(0, 1, 0), start = o.clone().addScaledVector(up, -0.04);
      const mid = o.clone().addScaledVector(up, 0.22).lerp(V(...end), 0.25);
      br.push(ctube([start, o.clone().addScaledVector(up, 0.08), mid, V(...end)], (u) => r * (1 + 0.35 * (1 - sstep(0, 0.3, u))), 24, 10));
    });
    return merge([main, ...br]);
  }
  function pulmtrunk() {
    const root = heartIn(-0.3, 0.75, -0.22, 0.7), B = V(0.13, 12.6, 0.18);
    const trunk = ctube([root, heartPoint(-0.42, 0.82, -0.3, 1.05), V(0.14, 12.42, 0.42), B, V(0.38, 12.66, 0.08), V(0.62, 12.62, -0.02)], (t) => (t < 0.55 ? 0.094 : 0.07) - 0.005 * t, 80, 14); // trunk continues as the LEFT pulmonary artery
    const rpa = ctube([B.clone().add(V(0.03, 0, 0.02)), V(-0.04, 12.6, 0.08), V(-0.25, 12.56, 0.02), V(-0.46, 12.5, 0.0)], (t) => 0.07 - 0.008 * t, 40, 12); // RPA passes behind the ascending aorta and SVC
    return merge([trunk, rpa]);
  }
  function svc() { return ctube([V(-0.3, 13.1, 0.18), V(-0.29, 12.7, 0.23), V(-0.27, 12.35, 0.28), heartIn(-0.78, 0.2, 0.55, 0.75)], () => 0.09, 40, 14); }
  function ivc() { return ctube([V(-0.2, 9.35, -0.15), V(-0.2, 10.5, -0.15), V(-0.18, 11.15, 0.02), heartPoint(-0.45, -0.25, 0.86, 0.98), heartIn(-0.55, -0.1, 0.7, 0.7)], (t) => 0.1 + 0.008 * sstep(0.7, 1, t), 70, 14); }
  function pulmveins() { // 4 pulmonary veins into the LEFT atrium (posterior base)
    const out = [];
    [[-1, 0.1], [-1, -0.18], [1, 0.12], [1, -0.16]].forEach(([side, dy]) => {
      const hil = V(side < 0 ? -0.5 : 0.62, 12.12 + dy, -0.04), la = heartIn(-0.82, -0.5, side < 0 ? 0.15 : -0.35, 0.72);
      out.push(ctube([hil, hil.clone().lerp(la, 0.5).add(V(0, 0, -0.05)), la], (t) => 0.045 + 0.008 * t, 20, 10));
    });
    return merge(out);
  }

  /* ---- Heart cutaway: 4-chamber section in the plane through HC with normal HF (anterior wall removed) ---- */
  const sec = (u, v) => HC.clone().addScaledVector(HA, u * HR).addScaledVector(HS, v * HR); // u along base→apex, v toward the right margin
  function sectionOutline(n = 96) {
    const pts = []; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, d = HA.clone().multiplyScalar(Math.cos(t)).addScaledVector(HS, Math.sin(t)).normalize(); pts.push(heartLocal(d, V())); }
    return pts;
  }
  const toUV = (p) => { const q = p.clone().sub(HC); return [q.dot(HA) / HR, q.dot(HS) / HR]; };
  // chamber cavities (u, v, ru, rv): LV long & narrow with a thick wall, RV a thinner crescent to the right, atria at the base
  const CH = { lv: [0.38, -0.42, 0.62, 0.29], rv: [0.25, 0.45, 0.5, 0.35], la: [-0.56, -0.4, 0.25, 0.29], ra: [-0.55, 0.42, 0.24, 0.32] };
  const ell = (c, n = 40) => { const out = []; for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; out.push([c[0] + c[2] * Math.cos(t), c[1] + c[3] * Math.sin(t)]); } return out; };
  function placeFlat(geo, depthOff = 0) { // geometry built in (x = u, y = v, z = toward anterior) → world
    const m = new THREE.Matrix4().makeBasis(HA.clone().multiplyScalar(HR), HS.clone().multiplyScalar(HR), HF.clone().multiplyScalar(HR));
    geo.applyMatrix4(m); const o = HC.clone().addScaledVector(HF, depthOff); geo.translate(o.x, o.y, o.z);
    // the (HA, HS, HF) basis is left-handed (a mirror), so restore triangle winding or front/back faces swap
    if (geo.index) { const ix = geo.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } geo.index.needsUpdate = true; }
    else { Object.values(geo.attributes).forEach((at) => { const a = at.array, n = at.itemSize; for (let i = 0; i < at.count; i += 3) for (let k = 0; k < n; k++) { const t = a[(i + 1) * n + k]; a[(i + 1) * n + k] = a[(i + 2) * n + k]; a[(i + 2) * n + k] = t; } at.needsUpdate = true; }); }
    return geo;
  }
  function hiWall() { // cut surface of the myocardium with the 4 chamber holes
    const sh = new THREE.Shape(sectionOutline().map((p) => { const [u, v] = toUV(p); return new THREE.Vector2(u * 0.985, v * 0.985); }));
    Object.values(CH).forEach((c) => sh.holes.push(new THREE.Path(ell(c).map(([u, v]) => new THREE.Vector2(u, v)))));
    // AV openings: gaps between atria and ventricles are bridged by the valves, so cut channels through the septal tissue there
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false, curveSegments: 24 });
    geo.translate(0, 0, -0.12); geo.computeVertexNormals();
    return placeFlat(geo, 0.0);
  }
  function hiChamber(which) { // concave blood-red back of each chamber (rendered from inside)
    const c = CH[which], g = new THREE.SphereGeometry(1, 28, 18);
    g.scale(c[2], c[3], Math.max(c[2], c[3]) * 0.9); g.translate(c[0], c[1], -0.02); return placeFlat(g, 0);
  }
  function leaflet(u, v, dirU, w, len, curl) { // thin curved valve leaflet hanging into the ventricle
    const g = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI, 0, Math.PI / 2);
    g.scale(w, len, curl); g.rotateZ(-Math.PI / 2 + dirU); g.translate(u, v, -0.05); return g;
  }
  function chord(p0, p1) { return tube([V(p0[0], p0[1], -0.05), V((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, -0.04), V(p1[0], p1[1], -0.05)], 0.008, 0.008, 6, 4); }
  function hiValve(which) {
    const out = [];
    if (which === "tri") { // tricuspid: RA → RV (3 cusps), chordae to the RV papillary muscles
      const u0 = -0.28, vs = [0.27, 0.45, 0.63];
      vs.forEach((v, i) => out.push(leaflet(u0, v, 0.12 * (i - 1), 0.085, 0.2, 0.035)));
      PAP.slice(2).forEach(([pu, pv]) => vs.forEach((v) => out.push(chord([u0 + 0.19, v], [pu - 0.08, pv]))));
    } else { // mitral: LA → LV (2 cusps), chordae to the LV papillary muscles
      const u0 = -0.27, vs = [-0.52, -0.3];
      vs.forEach((v, i) => out.push(leaflet(u0, v, 0.15 * (i ? 1 : -1), 0.11, 0.22, 0.04)));
      PAP.slice(0, 2).forEach(([pu, pv]) => vs.forEach((v) => out.push(chord([u0 + 0.21, v], [pu - 0.08, pv]))));
    }
    return placeFlat(merge(out), 0);
  }
  const PAP = [[0.62, -0.6], [0.66, -0.24], [0.5, 0.68], [0.42, 0.24]]; // LV ×2 (thick, near the walls), RV ×2
  function hiPap() { // papillary muscles: cones rising from the ventricular walls toward the valves
    const out = [];
    PAP.forEach(([u, v]) => { const g = new THREE.ConeGeometry(0.055, 0.2, 12); g.rotateZ(Math.PI / 2); g.translate(u + 0.02, v, -0.06); out.push(g); });
    return placeFlat(merge(out), 0);
  }
  function hiSemi() { // semilunar valves seen as 3-cusp rings at the roots of the aorta and the pulmonary trunk
    const out = [];
    const ring = (p, dir, r) => {
      const parts = [new THREE.TorusGeometry(r, r * 0.12, 6, 24)];
      for (let k = 0; k < 3; k++) { const c = new THREE.SphereGeometry(r * 0.55, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2); c.scale(1, 0.5, 1); c.rotateX(Math.PI / 2); const a = (k / 3) * Math.PI * 2; c.translate(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, 0); parts.push(c); }
      const g = merge(parts); g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), dir.clone().normalize()))); g.translate(p.x, p.y, p.z); out.push(g);
    };
    const ao = AO_PTS(), ac = new THREE.CatmullRomCurve3(ao, false, "centripetal");
    ring(ac.getPointAt(0.035), ac.getTangentAt(0.035), 0.105);
    const pr = heartIn(-0.3, 0.75, -0.22, 0.7), pt2 = heartPoint(-0.42, 0.82, -0.3, 1.05); ring(pr.clone().lerp(pt2, 0.75), pt2.clone().sub(pr), 0.085);
    return merge(out);
  }

  /* ================= LUNGS (lobes, fissures, cardiac notch) ================= */
  function lung(side) {
    const right = side === "r";
    const C = right ? V(-0.82, 12.45, -0.05) : V(0.88, 12.42, -0.08);
    const S = right ? V(0.72, 1.2, 0.78) : V(0.64, 1.18, 0.76);
    const med = right ? 1 : -1; // +x is medial for the right lung
    const oblique = (y, z) => y + 0.05 + 0.62 * z;        // >0 above/anterior to the oblique fissure
    const lobeOf = (x, y, z) => {
      const ob = oblique(y, z);
      if (ob < 0) return "inf";
      if (right) return y < 0.12 ? "mid" : "sup";
      return y < -0.12 && z > 0.05 ? "ling" : "sup";
    };
    const shade = { sup: [1, 1, 1], mid: [0.78, 0.86, 1], inf: [0.66, 0.74, 0.92], ling: [0.88, 0.95, 1] };
    const fn = (d, out) => {
      let { x, y, z } = d; const xm = x * med;
      // apex taper
      if (y > 0) { const k = 1 - 0.38 * y * y; x *= k; z *= k; }
      // concave diaphragmatic base
      if (y < 0) y += 0.32 * (1 - Math.min(1, x * x + z * z)) * Math.min(1, -y * 1.6);
      // flattened mediastinal surface
      if (xm > 0.45) x = med * (0.45 + (xm - 0.45) * 0.3);
      // cardiac impression / notch (left lung, antero-inferior medial)
      if (!right && xm > 0.1 && z > 0.05 && y < 0.15) { const c = g2(y + 0.25, 0.35) * g2(z - 0.6, 0.45); x -= med * 0.42 * c; }
      if (right && xm > 0.2 && z > 0.1 && y < 0.1) x -= med * 0.1 * g2(y + 0.3, 0.4);
      // fissure grooves
      let r = 1 - 0.2 * g2(oblique(d.y, d.z), 0.05);
      if (right && oblique(d.y, d.z) > 0) r -= 0.18 * g2(d.y - 0.12, 0.045) * (d.z > -0.3 ? 1 : 0);
      out.set(x * r * S.x, y * r * S.y, z * r * S.z).add(C);
    };
    // fissure lines traced on the costal surface so the lobes read clearly (oblique on both; horizontal on the right)
    const line = (dirs) => { const pts = []; dirs.forEach((d) => { if (!d) return; const o = V(); fn(d, o); pts.push(o.sub(C).multiplyScalar(1.004).add(C)); }); return pts; };
    const lat = (y, z) => { const r2 = 1 - y * y - z * z; return r2 > 0.02 ? V(-med * Math.sqrt(r2), y, z).normalize() : null; };
    const FIS = [0.1, 0.16, 0.3].map((v) => Math.pow(v, 2.2)), fl = [];
    const obl = []; for (let i = 0; i <= 40; i++) { const z = -0.95 + 1.9 * (i / 40); obl.push(lat(-0.05 - 0.62 * z, z)); }
    fl.push(line(obl.filter(Boolean)));
    if (right) { const hz = []; for (let i = 0; i <= 24; i++) { const z = -0.26 + 1.2 * (i / 24); hz.push(lat(0.12, z)); } fl.push(line(hz.filter(Boolean))); }
    const lines = fl.filter((p) => p.length > 3).map((p) => { const g = tube(p, 0.016, 0.016, p.length * 2, 6); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(FIS, i * 3); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g; });
    const surf = deformSphere(84, 64, fn, (d) => {
      const c = shade[lobeOf(d.x, d.y, d.z)], ob = oblique(d.y, d.z);
      let crease = g2(ob, 0.05); if (right && ob > 0 && d.z > -0.3) crease = Math.max(crease, g2(d.y - 0.12, 0.045));
      const k = 1 - 0.55 * crease; return [c[0] * k, c[1] * k, c[2] * k]; // darkened crease lines along the fissures
    });
    return merge([surf, ...lines]);
  }

  /* ================= BRONCHIAL TREE ================= */
  function bronchi() {
    seed = 11; const geos = [];
    const grow = (p, dir, len, r, depth, box) => {
      const q = p.clone().addScaledVector(dir, len);
      // keep inside the lung box
      q.x = clamp(q.x, box[0], box[1]); q.y = clamp(q.y, box[2], box[3]); q.z = clamp(q.z, box[4], box[5]);
      geos.push(tube([p, p.clone().lerp(q, 0.5), q], r, r * 0.8, 6, 6));
      if (depth <= 0) return;
      const n = depth > 1 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const nd = dir.clone().add(V(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(1.1)).normalize();
        grow(q, nd, len * 0.62, r * 0.68, depth - 1, box);
      }
    };
    const RB = [-1.45, -0.2, 11.4, 13.5, -0.7, 0.6], LB = [0.35, 1.45, 11.4, 13.45, -0.7, 0.55];
    const rm = V(-0.36, 12.5, 0.0), lm = V(0.56, 12.7, 0.0);
    [[V(-0.3, 0.6, -0.05), 0.42], [V(-0.4, -0.25, 0.75), 0.38], [V(-0.35, -0.85, -0.3), 0.5]].forEach(([d, L]) => grow(rm, d.normalize(), L, 0.05, 2, RB));
    [[V(0.35, 0.55, 0.05), 0.42], [V(0.25, -0.35, 0.7), 0.34], [V(0.3, -0.85, -0.3), 0.5]].forEach(([d, L]) => grow(lm, d.normalize(), L, 0.048, 2, LB));
    return merge(geos);
  }


  /* ================= PHASE 3b: ABDOMEN & PELVIS ================= */
  // tube with a radius function r(t, angle) -> sculpted hollow organs
  function vtube(pts, rf, segs = 60, radial = 18, colorFn) {
    const curve = new THREE.CatmullRomCurve3(pts.map((a) => (a.isVector3 ? a : V(...a))));
    segs = lod(segs, 8); radial = lod(radial, 6);
    const geo = new THREE.TubeGeometry(curve, segs, 1, radial, false);
    const pos = geo.attributes.position, tmp = V(0, 0, 0), cols = colorFn ? new Float32Array(pos.count * 3) : null;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, c = curve.getPointAt(t);
      for (let j = 0; j <= radial; j++) {
        const k = i * (radial + 1) + j, a = (j / radial) * Math.PI * 2;
        tmp.fromBufferAttribute(pos, k).sub(c).multiplyScalar(rf(t, a)).add(c); pos.setXYZ(k, tmp.x, tmp.y, tmp.z);
        if (cols) cols.set(colorFn(t, a), k * 3);
      }
    }
    if (cols) geo.setAttribute("color", new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();
    return geo;
  }
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const sph = (p, r, sx = 1, sy = 1, sz = 1) => { const g = new THREE.SphereGeometry(r, 16, 12); g.scale(sx, sy, sz); g.translate(p[0], p[1], p[2]); return g; };

  // J-shaped stomach: fundus dome -> body (greater curvature to the left) -> antrum -> pylorus
  function stomach() {
    const pts = [[0.7, 11.06, -0.06], [0.82, 10.8, 0.04], [0.9, 10.45, 0.18], [0.8, 10.1, 0.34], [0.5, 9.95, 0.45], [0.2, 9.98, 0.46], [-0.04, 10.1, 0.4]];
    const r = (t) => t < 0.12 ? 0.285 * Math.sqrt(Math.max(0, 1 - Math.pow(1 - t / 0.12, 2))) // dome-shaped fundus (rises above the cardia)
      : t < 0.55 ? 0.285 - 0.035 * (t - 0.12) / 0.43 : t < 0.88 ? 0.25 - 0.12 * sstep(0.55, 0.88, t) : 0.13 - 0.05 * sstep(0.88, 1, t); // body → antrum → pyloric canal
    // rugae-like subtle longitudinal ripples
    const body = vtube(pts, (t, a) => r(t) * (1 + 0.025 * Math.sin(a * 7)), 64, 22);
    const cardia = tube([[0.42, 10.9, -0.02], [0.52, 10.82, 0.0], [0.64, 10.74, 0.05]], 0.08, 0.1, 8, 10);
    const pylorus = new THREE.TorusGeometry(0.075, 0.03, 8, 16); pylorus.rotateY(Math.PI / 2 - 0.35); pylorus.translate(-0.03, 10.1, 0.4);
    return merge([body, cardia, pylorus]);
  }

  // Liver: large right lobe, thin left lobe across the midline, domed diaphragmatic surface, falciform groove
  function liver() {
    const C = [-0.3, 10.6, 0.22];
    return deformSphere(48, 32, (d, o) => {
      const u = (d.x + 1) / 2; // 0 = right edge, 1 = left tip
      const thick = 1 - 0.66 * Math.pow(u, 1.4);                       // massive right lobe → thin wedge of left lobe
      let y = d.y * 0.72 * thick; if (d.y < 0) y *= 0.5 + 0.25 * Math.max(0, -d.z); // flat visceral surface sloping up to a sharp anterior border
      if (d.y < 0 && d.z > 0) y += 0.12 * d.z * thick;                // thin, sharp inferior (anterior) border
      y += 0.12 * u;                                                   // left lobe sits higher
      let x = d.x * 1.04;
      let z = d.z * 0.6 * (1 - 0.42 * u) * (d.z < 0 ? 1.05 : 1);
      const fal = g2(d.x - 0.22, 0.05) * Math.max(0, d.y + 0.3) * 0.08; // falciform groove separates the anatomical lobes
      y -= fal; z -= fal * 0.6;
      o.set(C[0] + x, C[1] + y, C[2] + z);
    }, (d) => (d.x > 0.22 ? [1.12, 1.05, 1.0] : [0.92, 0.9, 0.9]));
  }

  function liverWithFalciform() {
    const C = [-0.3, 10.6, 0.22], body = liver(), pts = [];
    for (let i = 0; i <= 14; i++) { const t = i / 14, d = V(0.22, Math.cos(t * 1.9) * 0.95, Math.sin(t * 1.9) * 0.95).normalize(); // over the dome to the anterior inferior border
      const u = (d.x + 1) / 2, thick = 1 - 0.62 * Math.pow(u, 1.6); let y = d.y * 0.7 * thick; if (d.y < 0) y *= 0.62; y += 0.13 * u - 0.05 * Math.max(0, d.z) * (1 - u);
      pts.push(V(C[0] + d.x * 1.02, C[1] + y + 0.012, C[2] + d.z * 0.52 * (1 - 0.38 * u) + 0.012)); }
    const lig = tube(pts, 0.012, 0.008, 30, 6), n = lig.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([1.6, 1.5, 1.4], i * 3); lig.setAttribute("color", new THREE.BufferAttribute(a, 3));
    return merge([body, lig]);
  }
  // Gallbladder: pear-shaped, fundus peeking below the inferior liver border (9th costal cartilage)
  function gallbladder() {
    const pts = [[-0.44, 10.04, 0.68], [-0.42, 10.16, 0.6], [-0.38, 10.3, 0.5], [-0.33, 10.4, 0.4], [-0.26, 10.42, 0.32]];
    return vtube(pts, (t) => (t < 0.08 ? 0.03 + 0.07 * Math.sin((t / 0.08) * Math.PI / 2) : 0.1 - 0.07 * sstep(0.2, 1, t)), 30, 12);
  }

  // Bean-shaped kidney with a medial hilum. side "r" | "l"
  function kidney(side) {
    const sg = side === "l" ? 1 : -1, C = side === "l" ? [0.62, 10.3, -0.5] : [-0.62, 10.05, -0.5];
    const tilt = sg * 0.2;
    return deformSphere(36, 28, (d, o) => {
      const med = Math.max(0, -sg * d.x); // medial = toward midline
      const hil = g2(d.y, 0.42) * g2(d.z - 0.25, 0.75) * med;
      let x = d.x * 0.2 * (1 - 0.7 * hil), y = d.y * 0.46, z = d.z * 0.15;
      x -= sg * 0.09 * (1 - d.y * d.y); // bend: convex lateral border, concave medial border
      z *= 1 - 0.25 * Math.abs(d.y); // poles thinner than the middle
      // rotate in coronal plane (upper poles closer to midline)
      const cx = x * Math.cos(tilt) - y * Math.sin(tilt), cy = x * Math.sin(tilt) + y * Math.cos(tilt);
      o.set(C[0] + cx, C[1] + cy, C[2] + z);
    });
  }
  // Hilum contents: renal vein (anterior, blue), artery (red), pelvis funnelling into the ureter (yellow)
  function renalhilum(side) {
    const sg = side === "l" ? 1 : -1, hy = side === "l" ? 10.28 : 10.03, hx = sg * 0.44;
    const col = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g; };
    const vein = side === "l"
      ? tube([[hx, hy + 0.04, -0.4], [0.3, hy + 0.02, -0.2], [0.1, hy, -0.02], [-0.12, hy - 0.02, -0.08], [-0.2, hy - 0.03, -0.14]], 0.04, 0.045, 18, 8) // crosses anterior to aorta
      : tube([[hx, hy + 0.04, -0.4], [-0.3, hy + 0.02, -0.25], [-0.2, hy, -0.17]], 0.04, 0.045, 10, 8);
    const art = tube([[hx, hy + 0.08, -0.46], [sg * 0.28, hy + 0.12, -0.36], [0.1, hy + 0.16, -0.2]], 0.03, 0.032, 12, 8);
    const pelv = vtube([[hx - sg * 0.12, hy - 0.02, -0.5], [hx, hy - 0.07, -0.46], [sg * 0.45, hy - 0.1, -0.42]], (t) => 0.1 - 0.065 * t, 10, 10);
    return merge([col(vein, [0.25, 0.45, 1.0]), col(art, [1.0, 0.25, 0.25]), col(pelv, [1.0, 0.85, 0.3])]);
  }

  // Colon with haustral sacculations and three teniae coli grooves; pts passed from anatomy.js
  function colon(_s, pt) {
    const pts = pt.pts, N = 34, R = pt.rad || 0.15;
    const band = (a) => g2(Math.sin((a - 0.3) * 1.5), 0.16); // 3 teniae coli (one every 120°)
    const tubeG = vtube(pts, (t, a) => {
      const sac = 0.84 + 0.22 * Math.pow(Math.abs(Math.sin(t * N * Math.PI)), 0.6);
      const taper = t > 0.82 ? 1 - 0.25 * sstep(0.82, 1, t) : 1; // sigmoid/rectum narrower, fewer haustra
      if (t > 0.86) return R * taper;
      const b = band(a); return R * taper * (sac * (1 - b) + 0.98 * b); // haustra bulge between flat longitudinal bands
    }, 300, 24, (t, a) => { const b = t > 0.86 ? 0 : band(a); return [1 + 0.5 * b, 1 + 0.45 * b, 1 + 0.4 * b]; });
    // Epiploic (omental) appendages: small fat-filled peritoneal pouches hanging off the colon along a tenia
    const curve = tubeG.parameters.path, segs = tubeG.parameters.tubularSegments, FATC = [1.18, 2.5, 0.42];
    const apps = [], K = 26;
    for (let k = 0; k <= K; k++) {
      const t = 0.05 + 0.78 * (k / K), i = Math.round(t * segs), P = curve.getPointAt(t);
      const a = 0.3 + (2 * Math.PI) / 3 + (k % 2 ? 0.42 : -0.42); // two rows either side of the free tenia
      const dir = tubeG.normals[i].clone().multiplyScalar(-Math.cos(a)).add(tubeG.binormals[i].clone().multiplyScalar(Math.sin(a))).normalize();
      const e1 = tubeG.tangents[i].clone().normalize(), e2 = V().crossVectors(dir, e1).normalize();
      const len = 0.075 + 0.03 * Math.abs(Math.sin(k * 2.3)), base = P.clone().addScaledVector(dir, R * 0.9);
      const g = deformSphere(10, 8, (d, o) => {
        const u = (d.y + 1) / 2, w = 0.034 * (0.45 + 0.75 * u); // teardrop: narrow stalk, plump free end
        o.copy(base).addScaledVector(dir, u * len * 1.6).addScaledVector(e1, d.x * w).addScaledVector(e2, d.z * w).addScaledVector(V(0, -1, 0), u * u * 0.025);
      });
      const n = g.attributes.position.count, cc = new Float32Array(n * 3); for (let j = 0; j < n; j++) cc.set(FATC, j * 3);
      g.setAttribute("color", new THREE.BufferAttribute(cc, 3)); apps.push(g);
    }
    return merge([tubeG, ...apps]);
  }

  // Urinary bladder: rounded pyramid, flat-ish superior surface
  function bladder() {
    const C = [0, 8.0, 0.45];
    return deformSphere(32, 24, (d, o) => {
      const sq = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e); // superellipsoid → flatter faces, rounded edges
      let x = sq(d.x, 0.7) * 0.34, y = sq(d.y, 0.7) * 0.26, z = sq(d.z, 0.7) * 0.28;
      if (d.y > 0) y *= 0.7; // flat superior surface
      const w = 1 - 0.45 * Math.max(0, -d.y) * Math.max(0, -d.y); // funnels to the neck
      x *= w; z *= w;
      const apex = Math.max(0, d.z) * Math.max(0, d.y) * g2(d.x, 0.4); z += 0.08 * apex; y += 0.04 * apex; // apex toward the pubis
      o.set(C[0] + x, C[1] + y - 0.02, C[2] + z);
    });
  }
  // Uterus: pear-shaped, anteverted-anteflexed: fundus, body, cervix
  function uterus() {
    const pts = [[0, 8.62, 0.22], [0, 8.48, 0.12], [0, 8.3, 0.0], [0, 8.12, -0.08], [0, 7.98, -0.1]];
    return vtube(pts, (t, a) => {
      const r = t < 0.12 ? 0.06 + 0.16 * Math.sin((t / 0.12) * Math.PI / 2) : 0.22 - 0.13 * sstep(0.15, 0.75, t);
      return r * (1 + 0.28 * Math.cos(a) * Math.cos(a)) ; // wider side-to-side, flattened AP
    }, 30, 18);
  }


  /* ================= ROUND-ORGAN SCULPTS (brain, glands, pelvic organs) ================= */
  // smooth pseudo-noise for gyri / folia (sum of sines in 3D, deterministic)
  const wav = (x, y, z, f) => Math.sin(x * f + Math.sin(y * f * 0.7) * 1.7) * Math.sin(y * f * 1.1 + Math.sin(z * f * 0.9) * 1.6) * Math.sin(z * f * 0.95 + Math.sin(x * f * 1.2) * 1.5);
  // Cerebrum: two hemispheres (longitudinal fissure), frontal & occipital poles, temporal lobes, lateral sulcus, gyri
  function brain() {
    const C = [0, 16.45, 0];
    const sulc = (d) => wav(d.x, d.y, d.z, 9);
    return deformSphere(96, 72, (d, o) => {
      let x = d.x * 0.85, y = d.y * 0.68, z = d.z * 1.0;
      if (d.y < 0) y *= 0.62; // flatter base
      y -= 0.1 * g2(d.z - 0.15, 0.35) * Math.max(0, -d.y); // middle cranial fossa
      const tl = g2(d.y + 0.45, 0.3) * g2(d.z - 0.1, 0.45) * Math.abs(d.x); x += Math.sign(d.x) * 0.06 * tl; y -= 0.1 * tl; // temporal lobes
      const fis = g2(d.x, 0.07) * Math.max(0, d.y + 0.2); // longitudinal fissure
      const lat = g2(d.y + 0.08 - d.z * 0.35, 0.06) * g2(d.z + 0.05, 0.5) * Math.abs(d.x); // lateral sulcus
      const gy = 1 + 0.045 * sulc(d) - 0.14 * fis - 0.06 * lat;
      o.set(C[0] + x * gy, C[1] + y * gy, C[2] + z * gy);
    }, (d) => { const w = wav(d.x, d.y, d.z, 9), k = 0.8 + 0.2 * (w + 1) / 2 - 0.25 * g2(d.x, 0.07) * Math.max(0, d.y); return [k, k, k]; });
  }
  // Cerebellum: two hemispheres + vermis, tightly packed transverse folia
  function cerebellum() {
    const C = [0, 15.72, -0.6];
    return deformSphere(72, 48, (d, o) => {
      const verm = g2(d.x, 0.12) * Math.max(0, -d.z), fol = Math.sin(d.y * 26 + d.z * 6);
      const k = 1 + 0.025 * fol - 0.1 * verm;
      let x = d.x * 0.52, y = d.y * 0.27, z = d.z * 0.33; if (d.z > 0) z *= 0.75; // flattened anteriorly against the brainstem
      o.set(C[0] + x * k, C[1] + y * k, C[2] + z * k);
    }, (d) => { const k = 0.85 + 0.15 * (Math.sin(d.y * 26 + d.z * 6) + 1) / 2; return [k, k, k]; });
  }
  // Spleen: "orange segment" — convex diaphragmatic surface, concave visceral surface, notched superior border
  function spleen() {
    const C = [1.2, 10.38, -0.26], rot = -0.4; // left upper quadrant, along ribs 9–11 at the mid-axillary line; its edge shows beside the stomach
    return deformSphere(48, 32, (d, o) => {
      let x = d.x * 0.19, y = d.y * 0.45, z = d.z * 0.33;
      if (d.x < 0) x *= 0.35; // concave/flat visceral (medial) side
      x -= 0.06 * (1 - d.y * d.y) * (1 - Math.abs(d.z)); // hollow hilum
      z -= 0.025 * Math.sin(d.y * 14) * Math.max(0, d.z) * Math.max(0, d.x); // notches
      const cx = x * Math.cos(rot) - y * Math.sin(rot), cy = x * Math.sin(rot) + y * Math.cos(rot);
      o.set(C[0] + cx, C[1] + cy, C[2] + z);
    });
  }
  // Pancreas: head (in the duodenal C) → neck → body → tail toward the splenic hilum; lobulated surface
  function pancreas() {
    const pts = [[-0.3, 9.6, 0.06], [-0.2, 9.74, 0.08], [-0.02, 9.84, 0.08], [0.25, 9.92, 0.02], [0.55, 10.03, -0.08], [0.88, 10.18, -0.22]];
    const head = vtube(pts, (t, a) => { const r = t < 0.25 ? 0.17 - 0.2 * t : 0.12 - 0.06 * sstep(0.3, 1, t); return r * (1 + 0.06 * Math.sin(a * 5 + t * 40)) * (0.8 + 0.2 * Math.abs(Math.cos(a))); }, 48, 16);
    const unc = sph([-0.24, 9.52, 0.0], 0.1, 1.0, 0.7, 0.8); // uncinate process
    return merge([head, unc]);
  }
  // Thyroid: butterfly — two pear-shaped lobes joined by an isthmus over tracheal rings 2–4
  function thyroid() {
    const lobe = (sg) => vtube([[sg * 0.2, 13.92, 0.34], [sg * 0.21, 14.05, 0.38], [sg * 0.2, 14.22, 0.36], [sg * 0.16, 14.38, 0.32]], (t) => 0.035 + 0.075 * Math.sin(Math.min(1, t * 1.25) * Math.PI) * (1 - 0.35 * t), 24, 14);
    const isth = vtube([[-0.15, 14.04, 0.42], [0, 14.05, 0.47], [0.15, 14.04, 0.42]], () => 0.045, 12, 10);
    return merge([lobe(-1), lobe(1), isth]);
  }
  // Suprarenals: right = pyramid capping the pole; left = crescent along the medial upper border
  function adrenal(side) {
    if (side === "r") return deformSphere(28, 20, (d, o) => { // rounded triangular pyramid capping the superomedial pole
      const ang = Math.atan2(d.z, d.x), tri = 1 + 0.22 * Math.cos(3 * (ang - 0.4)), up = (d.y + 1) / 2;
      const w = (1 - 0.75 * up) * tri; o.set(-0.52 + d.x * 0.15 * w, 10.6 + d.y * 0.13, -0.48 + d.z * 0.09 * w);
    });
    return vtube([[0.62, 10.84, -0.5], [0.5, 10.78, -0.46], [0.42, 10.6, -0.44], [0.42, 10.42, -0.44]], (t, a) => (0.02 + 0.07 * Math.sin(t * Math.PI)) * (0.6 + 0.4 * Math.abs(Math.cos(a))), 20, 12);
  }
  // Prostate: chestnut — broad base under the bladder, apex pointing down
  function prostate() {
    const C = [0, 7.6, 0.42];
    return deformSphere(32, 24, (d, o) => { const w = 1 - 0.38 * Math.max(0, -d.y); o.set(C[0] + d.x * 0.17 * w, C[1] + d.y * 0.13, C[2] + d.z * 0.13 * w - 0.03 * Math.max(0, d.y)); });
  }
  // Testis + epididymis (comma on the posterior border)
  function testes() {
    const out = [];
    [-1, 1].forEach((sg) => {
      out.push(sph([sg * 0.13, 6.72, 0.62], 1, 0.075, 0.115, 0.08));
      out.push(vtube([[sg * 0.15, 6.84, 0.57], [sg * 0.16, 6.74, 0.53], [sg * 0.15, 6.62, 0.55]], (t) => 0.035 - 0.018 * t, 12, 8));
    });
    return merge(out);
  }
  // Ovaries: almond-shaped, plus the uterine tubes with fimbriated ends
  function ovaries() {
    const out = [];
    [-1, 1].forEach((sg) => {
      const g = sph([0, 0, 0], 1, 0.06, 0.11, 0.045); g.rotateZ(sg * 0.5); g.translate(sg * 0.5, 8.35, -0.05); out.push(g);
      out.push(vtube([[sg * 0.15, 8.58, 0.05], [sg * 0.32, 8.64, 0.03], [sg * 0.5, 8.56, 0.0], [sg * 0.58, 8.44, -0.04]], (t) => 0.02 + 0.03 * sstep(0.6, 1, t), 20, 8));
    });
    return merge(out);
  }
  /* ================= VERTEBRAL COLUMN, SPINAL CORD & CAUDA EQUINA ================= */
  // Levels match anatomy.js (1 unit ≈ 8 cm): C1 y=15.0 … T1 13.9 … T12 10.82, L1 10.45 … L5 8.97
  const VLV = {}; for (let i = 1; i <= 7; i++) VLV["C" + i] = 15.0 - (i - 1) * 0.15; for (let i = 1; i <= 12; i++) VLV["T" + i] = 13.9 - (i - 1) * 0.28; for (let i = 1; i <= 5; i++) VLV["L" + i] = 10.45 - (i - 1) * 0.37;
  const CANAL = [[0, 15.2, -0.3], [0, 14.5, -0.38], [0, 13.6, -0.62], [0, 12.2, -0.9], [0, 11.0, -0.9], [0, 10.27, -0.72], [0, 9.3, -0.72], [0, 8.3, -0.7], [0, 7.6, -0.6]];
  let canalCurve = null;
  function canalAt(y) { // point on the vertebral canal (= spinal cord / cauda path) at height y
    if (!canalCurve) { const c = new THREE.CatmullRomCurve3(CANAL.map((a) => V(...a)), false, "centripetal"); canalCurve = c.getSpacedPoints(400); }
    let best = canalCurve[0], bd = 9; for (const p of canalCurve) { const d = Math.abs(p.y - y); if (d < bd) { bd = d; best = p; } } return best.clone();
  }
  const BONE = lin([0.93, 0.89, 0.8]), DISC = lin([0.7, 0.8, 0.94]), BONE2 = lin([0.86, 0.81, 0.7]);
  function vbody(r, h, c, colr) { // vertebral body: slightly waisted cylinder, wider than deep, flattened posteriorly (canal side)
    const prof = [], n = 8; for (let i = 0; i <= n; i++) { const t = i / n, y = -h / 2 + h * t; prof.push(new THREE.Vector2(r * (1 - 0.08 * Math.sin(t * Math.PI)), y)); }
    prof.unshift(new THREE.Vector2(0.001, -h / 2)); prof.push(new THREE.Vector2(0.001, h / 2));
    const g = new THREE.LatheGeometry(prof, lod(22, 10)), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), z = p.getZ(i); x *= 1.22; if (z < 0) z *= 0.7; p.setXYZ(i, x, p.getY(i), z); }
    g.computeVertexNormals(); g.translate(c.x, c.y, c.z);
    // compact-bone rims (ring apophyses) brighter than the spongy waist
    const n2 = p.count, ca = new Float32Array(n2 * 3);
    for (let i = 0; i < n2; i++) { const t = Math.abs(p.getY(i) - c.y) / (h / 2), k = 0.82 + 0.22 * Math.pow(t, 4); ca.set(colr.map((v) => Math.min(1, v * k)), i * 3); }
    g.setAttribute("color", new THREE.BufferAttribute(ca, 3)); return g;
  }
  function vertebrae() {
    const out = [], keys = Object.keys(VLV);
    keys.forEach((k, i) => {
      const reg = k[0], y = VLV[k], n = +k.slice(1);
      const cn = canalAt(y), off = reg === "C" ? 0.2 : 0.3;
      const r = reg === "C" ? 0.1 : reg === "T" ? 0.12 + 0.03 * (n / 12) : 0.17 + 0.02 * (n / 5); // bodies enlarge downward (weight bearing)
      const step = reg === "C" ? 0.15 : reg === "T" ? 0.28 : 0.37, h = step * (reg === "L" ? 0.68 : 0.64);
      const bc = V(0, y, cn.z + off);
      out.push(vbody(r, h, bc, BONE));
      // intervertebral disc below this body (not below L5: sacrum handled separately)
      if (i < keys.length - 1) { // intervertebral disc fills the gap down to the next body
        const kn = keys[i + 1], rn = kn[0], stn = rn === "C" ? 0.15 : rn === "T" ? 0.28 : 0.37, hn = stn * (rn === "L" ? 0.68 : 0.64);
        const top = y - h / 2, bot = VLV[kn] + hn / 2, dy = (top + bot) / 2, dh = Math.max(0.015, top - bot - 0.008);
        out.push(vbody(r * 0.97, dh, V(0, dy, canalAt(dy).z + off), DISC));
      }
      // vertebral arch (pedicles + laminae) around the canal, open toward the body
      const Rc = reg === "C" ? 0.085 : reg === "T" ? 0.09 : 0.1, th = reg === "L" ? 0.038 : 0.032;
      const arch = new THREE.TorusGeometry(Rc, th, lod(6, 4), lod(22, 10), Math.PI * 2 * 0.8); arch.rotateZ(Math.PI / 2 + Math.PI * 0.2); arch.rotateX(Math.PI / 2); arch.scale(1.15, 1, 1); arch.translate(cn.x, y, cn.z); out.push(col3(arch, BONE2));
      const backZ = bc.z - r * 0.7;
      [-1, 1].forEach((sg) => out.push(col3(tube([V(sg * Rc * 0.85, y, cn.z + Rc * 0.55), V(sg * Rc * 0.95, y, (cn.z + backZ) / 2 + 0.02), V(sg * Rc * 0.8, y, backZ + 0.01)], th, th, 4, 6), BONE2))); // pedicles
      // spinous process: long & sloping (thoracic), short & horizontal (lumbar), small (cervical) — C7 = vertebra prominens
      const sp0 = V(0, y, cn.z - Rc * 0.95);
      const spv = reg === "T" ? V(0, -0.2, -0.2) : reg === "L" ? V(0, -0.03, -0.22) : k === "C7" ? V(0, -0.06, -0.22) : V(0, -0.03, -0.11);
      out.push(col3(tube([sp0, sp0.clone().addScaledVector(spv, 0.55), sp0.clone().add(spv)], reg === "L" ? 0.04 : 0.026, reg === "L" ? 0.034 : 0.016, 6, 6), BONE2));
      // transverse processes
      const tpv = reg === "T" ? V(0.22, 0.02, -0.06) : reg === "L" ? V(0.26, 0, 0.03) : V(0.14, 0, 0.04);
      [-1, 1].forEach((sg) => { const t0 = V(sg * Rc, y, cn.z - Rc * 0.2); out.push(col3(tube([t0, t0.clone().add(V(sg * tpv.x * 0.5, tpv.y * 0.5, tpv.z * 0.5)), t0.clone().add(V(sg * tpv.x, tpv.y, tpv.z))], 0.022, 0.016, 5, 6), BONE2)); });
    });
    // sacrum: curved triangular wedge (concave anteriorly) with transverse ridges; coccyx tip
    const ys = 8.74, ye = 7.74;
    out.push(deformSphere(30, 26, (d, o) => {
      const t = (1 - d.y) / 2, y = ys - (ys - ye) * t, cz = canalAt(Math.max(7.62, y)).z + 0.14 - 0.06 * Math.sin(t * Math.PI);
      const w = 0.36 * (1 - t) + 0.07; o.set(d.x * w, y + d.y * 0.02, cz + d.z * 0.1 * (1 - 0.4 * t));
    }, (d) => { const t = (1 - d.y) / 2, ridge = Math.pow(Math.abs(Math.sin(t * Math.PI * 4.5)), 12); return BONE.map((v) => v * (1 - 0.25 * ridge)); }));
    const cx = canalAt(7.62); out.push(col3(tube([V(0, 7.74, cx.z + 0.1), V(0, 7.62, cx.z + 0.12), V(0, 7.52, cx.z + 0.2)], 0.05, 0.02, 8, 8), BONE2));
    return merge(out);
  }
  function spinalcord() { // cervical & lumbar enlargements, conus medullaris at L1–L2, paired spinal nerve roots through the intervertebral foramina
    const pts = CANAL.slice(0, 6).map((a) => V(...a)), cv = new THREE.CatmullRomCurve3(pts, false, "centripetal");
    const cord = ctube(pts, (t) => { const y = cv.getPointAt(t).y; return 0.058 + 0.018 * g2(y - 14.35, 0.35) + 0.015 * g2(y - 10.75, 0.22) - 0.045 * sstep(10.55, 10.27, y) * 0 - 0.04 * sstep(0.9, 1, t); }, 90, 14);
    const out = [cord], keys = Object.keys(VLV).filter((k) => VLV[k] > 10.4);
    keys.forEach((k) => {
      const reg = k[0], step = reg === "C" ? 0.15 : 0.28, y = VLV[k] - step / 2, c = canalAt(y);
      [-1, 1].forEach((sg) => out.push(tube([V(sg * 0.05, y + 0.02, c.z), V(sg * 0.13, y - 0.01, c.z + 0.02), V(sg * 0.24, y - 0.05, c.z + 0.06)], 0.014, 0.011, 6, 5)));
    });
    return merge(out);
  }
  function cauda() { // nerve roots descending in the lumbar cistern, leaving at L1–S4; filum terminale in the midline
    const out = [], top = canalAt(10.27), exits = [];
    for (let i = 1; i <= 5; i++) exits.push(VLV["L" + i] - 0.18);
    [8.6, 8.35, 8.1, 7.88].forEach((y) => exits.push(y));
    exits.forEach((ye, i) => [-1, 1].forEach((sg) => {
      const c = canalAt(ye), lane = 0.012 + 0.006 * i;
      out.push(tube([top.clone().add(V(sg * 0.01, 0, 0)), V(sg * lane, (top.y + ye) / 2, canalAt((top.y + ye) / 2).z), V(sg * (lane + 0.02), ye + 0.05, c.z), V(sg * 0.22, ye - 0.04, c.z + 0.05)], 0.009, 0.008, 18, 5));
    }));
    out.push(tube(CANAL.slice(5).map((a) => V(...a)), 0.008, 0.006, 24, 5)); // filum terminale → coccyx
    return merge(out);
  }

  /* ================= AIRWAY: trachea with C-shaped cartilage rings, carina, main bronchi ================= */
  const CART = [0.9, 0.95, 0.97].map((v) => Math.pow(v, 2.2)), AIRW = [0.42, 0.78, 0.84].map((v) => Math.pow(v, 2.2)), TRL = [0.55, 0.62, 0.7].map((v) => Math.pow(v, 2.2));
  const col3 = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g; };
  function cRings(curve, r, n, t0, t1, tubeR) { // C-shaped hyaline rings, open posteriorly (trachealis muscle fills the gap)
    const out = [], P = V(0, 0, -1), arc = Math.PI * 2 * 0.76, phi0 = (arc + Math.PI * 2) / 2;
    for (let i = 0; i < n; i++) {
      const t = t0 + (t1 - t0) * (i / Math.max(1, n - 1)), c = curve.getPointAt(t), T = curve.getTangentAt(t).normalize();
      const Pp = P.clone().addScaledVector(T, -P.dot(T)).normalize(), TxP = V().crossVectors(T, Pp);
      const e1 = Pp.clone().multiplyScalar(Math.cos(phi0)).addScaledVector(TxP, -Math.sin(phi0)).normalize(), e2 = V().crossVectors(T, e1);
      const g = new THREE.TorusGeometry(r, tubeR, lod(6, 4), lod(28, 12), arc); g.scale(1, 1, 1.6); // flattened band
      g.applyMatrix4(new THREE.Matrix4().makeBasis(e1, e2, T)); g.translate(c.x, c.y, c.z); out.push(col3(g, CART));
    }
    return out;
  }
  function trachea() {
    const C = V(0, 12.92, 0.05); // carina at ~T4/T5 (sternal angle)
    const trC = new THREE.CatmullRomCurve3([V(0, 14.42, 0.3), V(0, 13.6, 0.2), C], false, "centripetal");
    const rbC = new THREE.CatmullRomCurve3([C.clone().add(V(-0.02, 0.02, 0)), V(-0.18, 12.74, 0.03), V(-0.36, 12.5, 0.0)], false, "centripetal"); // RIGHT main bronchus: shorter, wider, more vertical
    const lbC = new THREE.CatmullRomCurve3([C.clone().add(V(0.02, 0.02, 0)), V(0.26, 12.86, 0.03), V(0.56, 12.7, 0.0)], false, "centripetal"); // LEFT: longer, narrower, more horizontal
    const T = (cv, r0, r1, segs) => { const pts = []; for (let i = 0; i <= 8; i++) pts.push(cv.getPointAt(i / 8)); return col3(ctube(pts, (t) => r0 + (r1 - r0) * t, segs, 18), AIRW); };
    const parts = [T(trC, 0.12, 0.118, 60), T(rbC, 0.1, 0.088, 24), T(lbC, 0.085, 0.074, 30)];
    // trachealis (posterior membranous wall) slightly darker strip
    parts.push(col3(ctube([0, 0.25, 0.5, 0.75, 1].map((t) => trC.getPointAt(t).clone().add(V(0, 0, -0.105))), () => 0.03, 40, 8), TRL));
    // carina ridge
    const ridge = new THREE.SphereGeometry(1, 14, 10); ridge.scale(0.035, 0.05, 0.1); ridge.translate(C.x, C.y - 0.04, C.z); parts.push(col3(ridge, CART));
    parts.push(...cRings(trC, 0.124, 16, 0.04, 0.95, 0.018), ...cRings(rbC, 0.103, 4, 0.25, 0.9, 0.015), ...cRings(lbC, 0.088, 6, 0.2, 0.92, 0.014));
    return merge(parts);
  }
  // Larynx: thyroid cartilage (two laminae meeting in the laryngeal prominence, superior notch) above the signet-ring cricoid
  function larynx() {
    const TH = [0.55, 0.86, 0.8].map((v) => Math.pow(v, 2.2)), CR = [0.72, 0.92, 0.88].map((v) => Math.pow(v, 2.2));
    // thyroid cartilage: V-shaped shield open posteriorly, extruded vertically
    const half = 1.0, R = 0.2, pts = [];
    for (let i = 0; i <= 24; i++) { const a = -half + (2 * half) * (i / 24); pts.push([Math.sin(a) * R, Math.cos(a) * R * 0.8 + 0.07 * Math.pow(1 - Math.abs(a) / half, 3)]); } // prow at the midline
    const outer = pts, inner = pts.map(([x, z]) => [x * 0.86, z * 0.86 - 0.012]).reverse();
    const sh = new THREE.Shape([...outer, ...inner].map(([x, z]) => new THREE.Vector2(x, z)));
    const th = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false, curveSegments: 4, steps: 8 });
    th.rotateX(-Math.PI / 2); // shape XY → XZ, extrude along +y
    const pos = th.attributes.position;
    for (let i = 0; i < pos.count; i++) { let x = pos.getX(i), y = pos.getY(i), z = -pos.getZ(i); // flip so the prow points anterior
      if (y > 0.22) y -= 0.07 * g2(x, 0.05); // superior thyroid notch
      if (y < 0.06) y += 0.03 * (1 - g2(x, 0.12)) * 0; // keep inferior border straight
      pos.setXYZ(i, x, y, z); }
    th.computeVertexNormals(); th.translate(0, 14.5, 0.26); col3(th, TH);
    // cricoid: complete ring, tall lamina posteriorly, narrow arch anteriorly (signet ring) at C6
    const cr = new THREE.CylinderGeometry(0.13, 0.13, 1, 36, 4, true), cp = cr.attributes.position;
    for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), post = Math.max(0, -z / 0.13); const h = 0.045 + 0.11 * Math.pow(post, 1.5); cp.setY(i, (y + 0.5) * h); }
    cr.computeVertexNormals(); cr.translate(0, 14.4, 0.27); col3(cr, CR);
    const crIn = cr.clone(); crIn.scale(0.88, 1, 0.88); crIn.translate(0, 14.4 * 0.0, 0.27 * 0.12); col3(crIn, CR);
    return merge([th, cr]);
  }

  M.OrganGeo = { vertebrae, spinalcord, cauda, liverWithFalciform, trachea, heartPatch, aorta, pulmtrunk, svc, ivc, pulmveins, hiWall, hiChamber, hiValve, hiPap, hiSemi, brain, cerebellum, spleen, pancreas, thyroid, adrenal, prostate, testes, ovaries, larynx, heart, coronary, lung, bronchi, stomach, liver, gallbladder, kidney, renalhilum, colon, bladder, uterus, _util: { LOD, deformSphere, tube, merge, g2, heartFrame: { HC, HA, HF, HS, HR } } };
})();
