/* Sculpted organ geometries (procedural). Each builder returns a THREE.BufferGeometry in world coordinates.
   Used by body3d.js for parts written as { g: "name", ...opts } in anatomy.js. */
(function () {
  const M = window.MBS;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const g2 = (d, s) => Math.exp(-(d * d) / (s * s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // deterministic pseudo-random
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  function deformSphere(wseg, hseg, fn, colorFn) {
    const geo = new THREE.SphereGeometry(1, wseg, hseg);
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
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); const hasC = parts.some((g) => g.attributes.color); const col = hasC ? new Float32Array(n * 3).fill(1) : null;
    let o = 0;
    parts.forEach((g) => { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (col && g.attributes.color) col.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; });
    const out = new THREE.BufferGeometry();
    out.setAttribute("position", new THREE.BufferAttribute(pos, 3)); out.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    if (col) out.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return out;
  }

  /* ================= HEART ================= */
  const HC = V(0.16, 11.86, 0.34), HR = 0.5;
  const HA = V(0.62, -0.62, 0.45).normalize();            // base → apex
  const HF = V(0, 0, 1).sub(HA.clone().multiplyScalar(HA.z)).normalize(); // anterior, ⟂ axis
  const HS = V().crossVectors(HA, HF).normalize();         // side axis
  function heartLocal(d, out) {
    // d = unit dir in the heart frame (a along axis, f front, s side)
    const a = d.dot(HA), f = d.dot(HF), s = d.dot(HS);
    let ra = a > 0 ? a * 1.42 : a * 0.92;                   // elongate toward apex
    const taper = a > 0 ? 1 - 0.55 * Math.pow(a, 1.6) : 1 + 0.06 * a;
    let rf = f * taper * (f > 0 ? 0.88 : 1.0), rs = s * taper * 1.08;
    // anterior interventricular sulcus: groove in the front running base → apex, left of centre
    const gl = s - 0.12 + 0.25 * a;
    const groove = f > 0.1 && a > -0.5 ? 0.075 * g2(gl, 0.09) : 0;
    // coronary (AV) groove around the base
    const cg = 0.05 * g2(a + 0.32, 0.07);
    const k = 1 - groove - cg;
    out.copy(HA).multiplyScalar(ra * k).addScaledVector(HF, rf * k).addScaledVector(HS, rs * k).multiplyScalar(HR).add(HC);
    return out;
  }
  function heartPoint(a, f, s, lift = 1.02) {
    const d = HA.clone().multiplyScalar(a).addScaledVector(HF, f).addScaledVector(HS, s).normalize();
    const p = heartLocal(d, V()); return p.sub(HC).multiplyScalar(lift).add(HC);
  }
  function heart() {
    const body = deformSphere(64, 48, heartLocal);
    // auricles: right (anterior-superior on RA) and left (left upper border beside pulmonary trunk)
    const aur = (c, sx, sy, sz, rz) => { const g = new THREE.SphereGeometry(1, 20, 14); g.scale(sx, sy, sz); g.rotateZ(rz); g.translate(...c); return g; };
    return merge([body, aur([-0.3, 12.22, 0.5], 0.17, 0.1, 0.11, 0.5), aur([0.45, 12.2, 0.47], 0.15, 0.085, 0.1, -0.5)]);
  }
  function coronary() {
    const geos = [];
    const lad = []; for (let i = 0; i <= 12; i++) { const a = -0.45 + i * 0.12; lad.push(heartPoint(a, 0.98, 0.12 - 0.25 * a, 1.035)); }
    geos.push(tube(lad, 0.028, 0.014, 40, 8));
    const rca = []; for (let i = 0; i <= 12; i++) { const t = -0.2 + i * 0.12; rca.push(heartPoint(-0.32, Math.cos(t * 2.2), -Math.sin(t * 2.2), 1.04)); }
    geos.push(tube(rca, 0.026, 0.016, 40, 8));
    const lcx = []; for (let i = 0; i <= 10; i++) { const t = i * 0.12; lcx.push(heartPoint(-0.32, Math.cos(t * 2.0), Math.sin(t * 2.0), 1.04)); }
    geos.push(tube(lcx, 0.024, 0.014, 32, 8));
    return merge(geos);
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
      let r = 1 - 0.13 * g2(oblique(d.y, d.z), 0.045);
      if (right && oblique(d.y, d.z) > 0) r -= 0.13 * g2(d.y - 0.12, 0.04) * (d.z > -0.3 ? 1 : 0);
      out.set(x * r * S.x, y * r * S.y, z * r * S.z).add(C);
    };
    return deformSphere(72, 56, fn, (d) => shade[lobeOf(d.x, d.y, d.z)]);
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
    const rm = V(-0.48, 12.55, 0.0), lm = V(0.55, 12.72, 0.0);
    [[V(-0.3, 0.6, -0.05), 0.42], [V(-0.4, -0.25, 0.75), 0.38], [V(-0.35, -0.85, -0.3), 0.5]].forEach(([d, L]) => grow(rm, d.normalize(), L, 0.05, 2, RB));
    [[V(0.35, 0.55, 0.05), 0.42], [V(0.25, -0.35, 0.7), 0.34], [V(0.3, -0.85, -0.3), 0.5]].forEach(([d, L]) => grow(lm, d.normalize(), L, 0.048, 2, LB));
    return merge(geos);
  }


  /* ================= PHASE 3b: ABDOMEN & PELVIS ================= */
  // tube with a radius function r(t, angle) -> sculpted hollow organs
  function vtube(pts, rf, segs = 60, radial = 18) {
    const curve = new THREE.CatmullRomCurve3(pts.map((a) => (a.isVector3 ? a : V(...a))));
    const geo = new THREE.TubeGeometry(curve, segs, 1, radial, false);
    const pos = geo.attributes.position, tmp = V(0, 0, 0);
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, c = curve.getPointAt(t);
      for (let j = 0; j <= radial; j++) {
        const k = i * (radial + 1) + j, a = (j / radial) * Math.PI * 2;
        tmp.fromBufferAttribute(pos, k).sub(c).multiplyScalar(rf(t, a)).add(c); pos.setXYZ(k, tmp.x, tmp.y, tmp.z);
      }
    }
    geo.computeVertexNormals();
    return geo;
  }
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const sph = (p, r, sx = 1, sy = 1, sz = 1) => { const g = new THREE.SphereGeometry(r, 16, 12); g.scale(sx, sy, sz); g.translate(p[0], p[1], p[2]); return g; };

  // J-shaped stomach: fundus dome -> body (greater curvature to the left) -> antrum -> pylorus
  function stomach() {
    const pts = [[0.74, 10.98, -0.04], [0.86, 10.7, 0.06], [0.9, 10.38, 0.2], [0.76, 10.07, 0.36], [0.46, 9.95, 0.45], [0.18, 10.0, 0.45], [-0.04, 10.1, 0.4]];
    const r = (t) => t < 0.1 ? 0.05 + 0.22 * Math.sin((t / 0.1) * Math.PI / 2) : t < 0.55 ? 0.27 - 0.03 * (t - 0.1) / 0.45 : t < 0.9 ? 0.24 - 0.12 * sstep(0.55, 0.9, t) : 0.12 - 0.04 * sstep(0.9, 1, t);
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
      const thick = 1 - 0.62 * Math.pow(u, 1.6);
      let y = d.y * 0.7 * thick; if (d.y < 0) y *= 0.62; // flatter visceral surface
      y += 0.13 * u - 0.05 * Math.max(0, d.z) * (1 - u); // left lobe higher, sharp anterior-inferior border
      let x = d.x * 1.02;
      let z = d.z * 0.52 * (1 - 0.38 * u);
      const fal = g2(d.x - 0.22, 0.06) * Math.max(0, d.y) * 0.05; // falciform ligament notch
      y -= fal; z -= fal * 0.5;
      o.set(C[0] + x, C[1] + y, C[2] + z);
    }, (d) => (d.x > 0.22 ? [1.12, 1.05, 1.0] : [0.92, 0.9, 0.9]));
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
    return vtube(pts, (t, a) => {
      const sac = 0.84 + 0.22 * Math.pow(Math.abs(Math.sin(t * N * Math.PI)), 0.6);
      const ten = 1 - 0.14 * (g2(Math.sin((a - 0.3) * 1.5), 0.22)); // 3 grooves (sin with period 2π/1.5 → 3 per turn)
      const taper = t > 0.82 ? 1 - 0.25 * sstep(0.82, 1, t) : 1; // sigmoid/rectum narrower, fewer haustra
      return R * taper * (t > 0.86 ? 1 : sac * ten);
    }, 260, 18);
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
    const C = [1.1, 10.35, -0.35], rot = -0.4;
    return deformSphere(48, 32, (d, o) => {
      let x = d.x * 0.16, y = d.y * 0.37, z = d.z * 0.27;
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
    if (side === "r") { const g = new THREE.ConeGeometry(0.15, 0.24, 3, 1); g.rotateY(0.4); g.scale(1, 1, 0.6); g.translate(-0.52, 10.6, -0.48); return g; }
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
  // Larynx: thyroid-cartilage shield with an anterior prow (laryngeal prominence)
  function larynx() {
    const C = [0, 14.62, 0.28];
    return deformSphere(36, 24, (d, o) => {
      let x = d.x * 0.2, y = d.y * 0.22, z = d.z * 0.17;
      if (d.z > 0) { z += 0.07 * Math.max(0, d.z) * g2(d.x, 0.45) * (1 - 0.5 * Math.max(0, -d.y)); x *= 1 - 0.3 * d.z; } // V-shaped prow
      if (d.y > 0.6) y -= 0.05 * g2(d.x, 0.15) * Math.max(0, d.z); // thyroid notch
      o.set(C[0] + x, C[1] + y, C[2] + z);
    });
  }
  M.OrganGeo = { brain, cerebellum, spleen, pancreas, thyroid, adrenal, prostate, testes, ovaries, larynx, heart, coronary, lung, bronchi, stomach, liver, gallbladder, kidney, renalhilum, colon, bladder, uterus, _util: { deformSphere, tube, merge, g2 } };
})();
