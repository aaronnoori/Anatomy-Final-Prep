/* Sculpted translucent human silhouette (procedural). Same coordinate frame as anatomy.js:
   +y up, +z anterior, +x = patient's left. Exposes MBS.Silhouette.build(hexColor) -> THREE.Group */
(function () {
  const M = window.MBS;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const g2 = (d, s) => Math.exp(-(d * d) / (s * s));

  function rimMat(hex) {
    return new THREE.ShaderMaterial({
      uniforms: { c: { value: new THREE.Color(hex) }, k: { value: 0.62 }, L: { value: V(0.4, 0.6, 0.7).normalize() } },
      vertexShader: "varying vec3 n; varying vec3 v; void main(){ n=normalize(normalMatrix*normal); vec4 mv=modelViewMatrix*vec4(position,1.0); v=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }",
      fragmentShader: "uniform vec3 c; uniform float k; uniform vec3 L; varying vec3 n; varying vec3 v; void main(){ vec3 N=normalize(n); float ndv=abs(dot(N,v)); float f=pow(1.0-ndv,2.4); vec3 h=normalize(L+v); float sp=pow(max(dot(N,h),0.0),40.0)*0.35; gl_FragColor=vec4(c*(1.0+f*0.6)+vec3(sp), f*k+0.035+sp*0.4); }",
      transparent: true, depthWrite: false, side: THREE.DoubleSide
    });
  }

  /* ---- torso: super-elliptic cross-sections along y ---- */
  function torsoGeo() {
    const rows = 90, cols = 72, y0 = 6.95, y1 = 14.3;
    const pos = [], idx = [];
    for (let i = 0; i <= rows; i++) {
      const y = y0 + ((y1 - y0) * i) / rows;
      const w = M.torsoR(y);
      const n = y > 11 ? 2.7 : y > 8.6 ? 2.25 : 2.5;
      const dBase = w * 0.68;
      for (let j = 0; j <= cols; j++) {
        const a = (j / cols) * Math.PI * 2;
        const c = Math.cos(a), s = Math.sin(a);
        const px = Math.sign(c) * Math.pow(Math.abs(c), 2 / n);
        const pz = Math.sign(s) * Math.pow(Math.abs(s), 2 / n);
        let x = w * px, z = dBase * pz;
        if (s > 0) { // anterior sculpting
          z += 0.13 * g2(y - 12.35, 0.55) * (g2(x - 0.7, 0.55) + g2(x + 0.7, 0.55)); // pectoral contour
          z -= 0.05 * g2(y - 12.0, 0.9) * g2(x, 0.18); // sternal groove
          z += 0.05 * g2(y - 9.6, 1.2) * g2(x, 0.8); // abdomen
          z -= 0.05 * g2(y - 9.2, 0.12) * g2(x, 0.25); // umbilicus
          z += 0.05 * g2(y - 13.7, 0.12) * (g2(x - 0.75, 0.4) + g2(x + 0.75, 0.4)); // clavicle ridge
          z -= 0.05 * g2(y - 13.95, 0.1) * (g2(x - 0.7, 0.35) + g2(x + 0.7, 0.35)); // supraclavicular hollow
        } else { // posterior
          z -= 0.08 * g2(y - 12.6, 0.9) * (g2(x - 0.75, 0.5) + g2(x + 0.75, 0.5)); // scapulae
          z += 0.04 * g2(y - 11, 2.5) * g2(x, 0.12); // spinal groove (inward = less negative)
          z -= 0.18 * g2(y - 7.6, 0.45) * (g2(x - 0.6, 0.55) + g2(x + 0.6, 0.55)); // gluteal
        }
        // shoulder slope: lower the top edge laterally
        let yy = y;
        if (y > 13.4) yy -= (y - 13.4) * 0.35 * Math.abs(px);
        pos.push(x, yy, z);
      }
    }
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
      const a = i * (cols + 1) + j, b = a + cols + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  /* ---- head: displaced sphere with facial landmarks ---- */
  function headGeo() {
    const geo = new THREE.SphereGeometry(1, 96, 72);
    const p = geo.attributes.position, d = V(0, 0, 0);
    for (let i = 0; i < p.count; i++) {
      d.fromBufferAttribute(p, i).normalize();
      const { x, y, z } = d; let r = 1;
      const front = Math.max(0, z);
      // jaw narrowing + chin
      if (y < -0.15) { const t = (-0.15 - y); r -= 0.22 * t * (1 - front * 0.4) * (Math.abs(x) > 0.2 ? 1 : 0.6); }
      r += 0.1 * g2(y + 0.78, 0.12) * g2(x, 0.25) * front;                      // chin
      r += 0.05 * g2(y + 0.55, 0.18) * g2(Math.abs(x) - 0.55, 0.15);           // jaw angle
      r += 0.07 * g2(y - 0.2, 0.07) * g2(x, 0.55) * Math.pow(front, 3);         // brow ridge
      r -= 0.07 * g2(y - 0.05, 0.1) * g2(Math.abs(x) - 0.32, 0.13) * front;     // eye sockets
      r += 0.2 * g2(x, 0.075) * g2(y + 0.2, 0.2) * Math.pow(front, 6) * (y < 0.12 ? 1 : 0.3); // nose bridge/tip
      r += 0.04 * g2(y + 0.47, 0.07) * g2(x, 0.2) * front;                      // lips
      r += 0.04 * g2(y + 0.05, 0.15) * g2(Math.abs(x) - 0.58, 0.15) * front;    // cheekbones
      r -= 0.04 * g2(y - 0.1, 0.25) * g2(Math.abs(x) - 0.92, 0.2);              // temples
      r += 0.05 * g2(y - 0.25, 0.5) * Math.max(0, -z);                          // occiput
      p.setXYZ(i, x * r, y * r, z * r);
    }
    geo.computeVertexNormals();
    return geo;
  }
  function earGeo() {
    const geo = new THREE.TorusGeometry(0.15, 0.06, 10, 24, Math.PI * 1.6);
    geo.scale(1, 1.6, 0.7);
    return geo;
  }

  /* ---- tapered tube with a radius profile ---- */
  function limbGeo(pts, rf, segs = 48, radial = 20) {
    const curve = new THREE.CatmullRomCurve3(pts.map((a) => V(...a)));
    const geo = new THREE.TubeGeometry(curve, segs, 1, radial, false);
    const pos = geo.attributes.position, tmp = V(0, 0, 0);
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, c = curve.getPointAt(t), rr = rf(t);
      for (let j = 0; j <= radial; j++) {
        const k = i * (radial + 1) + j; if (k >= pos.count) continue;
        tmp.fromBufferAttribute(pos, k).sub(c).multiplyScalar(rr).add(c); pos.setXYZ(k, tmp.x, tmp.y, tmp.z);
      }
    }
    geo.computeVertexNormals();
    return { geo, curve };
  }

  /* ---- hand (anatomical position: palm forward, thumb lateral, fingers down) ---- */
  function hand(group, mat, wrist, side) {
    const lat = side; // +1 = patient's left side, lateral = +x on left, -x on right
    const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), mat);
    palm.scale.set(0.27, 0.36, 0.1); palm.position.set(wrist[0] + lat * 0.02, wrist[1] - 0.36, wrist[2]); group.add(palm);
    const baseY = wrist[1] - 0.6;
    // index(lateral) → little(medial)
    const F = [[0.16, 0.5], [0.055, 0.56], [-0.055, 0.52], [-0.16, 0.42]];
    F.forEach(([off, len], fi) => {
      let p = [wrist[0] + lat * off, baseY, wrist[2] + 0.01];
      const segL = [0.42, 0.33, 0.25].map((f) => f * len * 1.05);
      const curl = [0.12, 0.22, 0.3];
      let ang = 0; const spread = (off) * 0.25 * lat;
      segL.forEach((L, si) => {
        ang += curl[si];
        const q = [p[0] + spread * L, p[1] - L * Math.cos(ang), p[2] + L * Math.sin(ang)];
        const r0 = 0.064 - si * 0.007 - fi * 0.003, r1 = r0 - 0.007;
        const { geo } = limbGeo([p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], q], (t) => r0 + (r1 - r0) * t, 8, 10);
        group.add(new THREE.Mesh(geo, mat));
        const k = new THREE.Mesh(new THREE.SphereGeometry(r1 * 1.02, 10, 8), mat); k.position.set(...q); group.add(k);
        p = q;
      });
    });
    // thumb: from lateral palm, angled down-out-forward
    let p = [wrist[0] + lat * 0.15, wrist[1] - 0.28, wrist[2] + 0.04];
    const dirs = [[lat * 0.55, -0.7, 0.45], [lat * 0.25, -0.85, 0.45]];
    [0.3, 0.26].forEach((L, si) => {
      const d = V(...dirs[si]).normalize().multiplyScalar(L);
      const q = [p[0] + d.x, p[1] + d.y, p[2] + d.z];
      const r0 = 0.068 - si * 0.01;
      const { geo } = limbGeo([p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], q], (t) => r0 - 0.008 * t, 8, 10);
      group.add(new THREE.Mesh(geo, mat));
      const k = new THREE.Mesh(new THREE.SphereGeometry(r0 * 0.9, 10, 8), mat); k.position.set(...q); group.add(k);
      p = q;
    });
  }

  function build(hex) {
    const grp = new THREE.Group(); const mat = rimMat(hex); grp.userData.mat = mat;
    const add = (geo, pos, scl, rot) => { const m = new THREE.Mesh(geo, mat); if (pos) m.position.set(...pos); if (scl) m.scale.set(...scl); if (rot) m.rotation.set(...rot); grp.add(m); return m; };
    add(torsoGeo());
    add(headGeo(), [0, 16.2, 0.05], [0.95, 1.22, 1.08]);
    add(earGeo(), [0.96, 16.1, -0.02], null, [0, Math.PI / 2 - 0.25, 0.1]);
    add(earGeo(), [-0.96, 16.1, -0.02], null, [0, -Math.PI / 2 + 0.25, -0.1]);
    // neck with a slight forward tilt
    add(limbGeo([[0, 13.9, -0.12], [0, 14.6, -0.05], [0, 15.3, 0.02]], (t) => 0.58 - 0.1 * t + 0.04 * g2(t - 0.15, 0.2), 24, 28).geo, null, [1, 1, 0.92]);
    for (const s of [1, -1]) {
      // deltoid cap
      add(new THREE.SphereGeometry(1, 28, 20), [s * 1.66, 13.5, -0.02], [0.42, 0.48, 0.45]);
      // arm: shoulder → elbow → wrist, upper-arm and forearm bulges
      const arm = limbGeo([[s * 1.72, 13.55, -0.02], [s * 1.95, 12.4, -0.05], [s * 2.12, 11.2, -0.02], [s * 2.28, 10.0, 0.12], [s * 2.42, 8.95, 0.25]], (t) =>
        0.37 - 0.17 * t + 0.05 * g2(t - 0.22, 0.12) - 0.04 * g2(t - 0.5, 0.06) + 0.05 * g2(t - 0.62, 0.1), 64, 22);
      add(arm.geo);
      add(new THREE.SphereGeometry(1, 20, 16), [s * 2.42, 8.9, 0.25], [0.2, 0.16, 0.13]); // wrist
      hand(grp, mat, [s * 2.42, 8.95, 0.25], s);
      // leg: hip → knee → ankle with thigh/calf shaping
      const leg = limbGeo([[s * 0.72, 7.35, 0.0], [s * 0.76, 5.6, 0.06], [s * 0.78, 4.0, 0.08], [s * 0.8, 2.4, -0.02], [s * 0.82, 0.75, -0.05]], (t) =>
        0.66 - 0.38 * t + 0.06 * g2(t - 0.15, 0.15) - 0.05 * g2(t - 0.47, 0.06) + 0.07 * g2(t - 0.62, 0.1), 64, 24);
      add(leg.geo);
      add(new THREE.SphereGeometry(1, 24, 18), [s * 0.8, 4.0, 0.2], [0.2, 0.22, 0.12]); // patella hint
      add(new THREE.SphereGeometry(1, 28, 20), [s * 0.84, 0.32, 0.32], [0.23, 0.17, 0.58]); // foot
      add(new THREE.SphereGeometry(1, 20, 16), [s * 0.82, 0.38, -0.12], [0.17, 0.2, 0.2]);  // heel
    }
    grp.traverse((o) => (o.renderOrder = 10));
    return grp;
  }

  /* fresnel rim + specular boost for organ materials (MeshStandard/Physical) */
  function addRim(mat, strength = 0.55) {
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.rimStr = { value: strength };
      sh.uniforms.rimCol = { value: new THREE.Color(0xbfe9ff) };
      sh.fragmentShader = "uniform float rimStr; uniform vec3 rimCol;\n" + sh.fragmentShader.replace(
        "#include <output_fragment>",
        "float fr = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.6);\n outgoingLight += mix(diffuseColor.rgb, rimCol, 0.5) * fr * rimStr;\n#include <output_fragment>");
    };
    mat.customProgramCacheKey = () => "rim" + strength;
    return mat;
  }
  M.Silhouette = { build, addRim, rimMat };
})();
