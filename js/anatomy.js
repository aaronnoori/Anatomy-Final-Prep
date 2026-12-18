/* Anatomy data: 3D structure geometry (schematic, not to scale) + relation cards.
   Coordinates: +y up, +z anterior, +x = patient's LEFT (so an anterior view shows the patient's left on the viewer's right).
   1 unit ≈ 8 cm. Vertebral levels: T1 y=13.9, T12 y=10.82, L1 10.45, L2 10.08, L3 9.71, L4 9.34 (iliac crest). */
(function () {
  const VL = {};
  for (let i = 1; i <= 7; i++) VL["C" + i] = 15.0 - (i - 1) * 0.15;
  for (let i = 1; i <= 12; i++) VL["T" + i] = 13.9 - (i - 1) * 0.28;
  for (let i = 1; i <= 5; i++) VL["L" + i] = 10.45 - (i - 1) * 0.37;

  // torso half-width profile (y, r) — depth = r * 0.68
  const PROFILE = [[6.95, 0.05], [7.0, 1.2], [7.4, 1.5], [8.2, 1.47], [9.0, 1.32], [9.8, 1.34], [10.6, 1.46], [11.5, 1.6], [12.5, 1.7], [13.4, 1.78], [13.85, 1.7], [14.1, 1.2], [14.25, 0.55]];
  function torsoR(y) {
    for (let i = 0; i < PROFILE.length - 1; i++) {
      const [y0, r0] = PROFILE[i], [y1, r1] = PROFILE[i + 1];
      if (y >= y0 && y <= y1) return r0 + (r1 - r0) * (y - y0) / (y1 - y0);
    }
    return 0.5;
  }

  function ribPts(n) {
    // rib n: posterior end at vertebra Tn, slopes down anteriorly
    const yb = VL["T" + n];
    const pts = [];
    const floating = n >= 11;
    const a0 = -Math.PI / 2; // back (z negative)
    const sweep = floating ? Math.PI * 0.55 : (n <= 7 ? Math.PI * 0.98 : Math.PI * 0.85);
    for (const side of [1, -1]) {
      const arr = [];
      for (let k = 0; k <= 14; k++) {
        const a = a0 + (k / 14) * sweep;           // angle around torso
        const t = k / 14;
        const y = yb - t * (n <= 7 ? 1.0 : 0.75) - Math.sin(t * Math.PI) * 0.1;
        const r = torsoR(Math.max(y, 7.2)) * 0.94;
        arr.push([side * Math.cos(a) * r, y, Math.sin(a) * r * 0.68]);
      }
      pts.push(arr);
    }
    return pts; // [left, right]
  }

  // Small intestine coil
  function smallIntPts() {
    const pts = [[0.25, 9.72, -0.02], [0.45, 9.55, 0.15]];
    const rows = 6;
    for (let r = 0; r < rows; r++) {
      const y = 9.45 - r * 0.17;
      const dir = r % 2 === 0 ? -1 : 1;
      for (let k = 0; k <= 4; k++) {
        const x = dir * (0.55 - k * 0.275);
        const z = 0.22 + 0.18 * Math.sin((k + r) * 1.7);
        pts.push([x, y + 0.04 * Math.cos(k * 2.1), z]);
      }
    }
    pts.push([-0.6, 8.48, 0.22], [-0.8, 8.5, 0.2]);
    return pts;
  }

  const LI_PTS = [[-0.85, 8.45, 0.2], [-0.93, 9.2, 0.15], [-0.88, 9.95, 0.22], [-0.5, 9.62, 0.6], [0, 9.52, 0.68], [0.5, 9.62, 0.6], [0.97, 10.15, 0.12], [1.03, 9.3, -0.05], [0.98, 8.6, 0.0], [0.7, 8.22, 0.18], [0.3, 8.32, 0.02], [0.08, 8.2, -0.35], [0.03, 7.8, -0.5], [0, 7.35, -0.47]];

  /* Structures. parts: e=ellipsoid {p,s,r}, t=tube {pts,rad}, b=box {p,s,r}, c=cone {p,rad,h,r}, d=diaphragm, sph=sphere list */
  const S = {
    skull:      { name: "Skull & scalp", color: "#94a3b8", body: false, parts: [{ e: { p: [0, 16.2, 0], s: [1.0, 1.25, 1.1] } }], ghost: true },
    brain:      { name: "Cerebrum", color: "#ec8fbf", vc: true, parts: [{ g: "brain" }], org: "brain" },
    cerebellum: { name: "Cerebellum", color: "#c084fc", vc: true, parts: [{ g: "cerebellum" }], org: "brain" },
    brainstem:  { name: "Brainstem (midbrain · pons · medulla)", color: "#a78bfa", parts: [{ t: { pts: [[0, 15.98, -0.12], [0, 15.6, -0.2], [0, 15.2, -0.3]], rad: 0.13 } }], org: "brain" },
    hypothal:   { name: "Hypothalamus", color: "#fde047", body: false, parts: [{ e: { p: [0, 15.82, 0.16], s: [0.1, 0.07, 0.1] } }] },
    chiasm:     { name: "Optic chiasm", color: "#e2e8f0", body: false, parts: [{ b: { p: [0, 15.74, 0.36], s: [0.3, 0.03, 0.06] } }] },
    pituitary:  { name: "Pituitary gland", color: "#facc15", parts: [{ e: { p: [0, 15.62, 0.22], s: [0.09, 0.07, 0.08] } }], org: "pituitary" },
    sella:      { name: "Sella turcica (sphenoid)", color: "#cbd5e1", body: false, parts: [{ b: { p: [0, 15.52, 0.22], s: [0.32, 0.06, 0.26] } }], bone: true },
    spinalcord: { name: "Spinal cord", color: "#c4b5fd", parts: [{ g: "spinalcord" }], org: "spinalcord" },
    cauda:      { name: "Cauda equina & filum terminale", color: "#ddd6fe", body: false, parts: [{ g: "cauda" }] },
    vertebrae:  { name: "Vertebral column", color: "#e2e8f0", bone: true, vc: true, parts: [{ g: "vertebrae" }] },
    larynx:     { name: "Larynx (thyroid & cricoid cartilages)", color: "#5eead4", vc: true, vcAbs: true, dbl: true, parts: [{ g: "larynx" }], org: "trachea" },
    trachea:    { name: "Trachea (C-shaped rings) & main bronchi", color: "#67e8f9", vc: true, vcAbs: true, parts: [{ g: "trachea" }], org: "trachea" },
    thyroid:    { name: "Thyroid gland", color: "#fb923c", parts: [{ g: "thyroid" }], org: "thyroid" },
    parathyroids: { name: "Parathyroid glands (posterior thyroid)", color: "#fde68a", body: false, parts: [{ sph: { pts: [[-0.2, 14.25, 0.25], [0.2, 14.25, 0.25], [-0.2, 14.03, 0.25], [0.2, 14.03, 0.25]], rad: 0.04 } }] },
    esophagus:  { name: "Esophagus", color: "#4ade80", parts: [{ t: { pts: [[0, 14.6, 0.08], [0.02, 13.8, 0.02], [0.04, 13.0, -0.28], [0.06, 12.2, -0.32], [0.1, 11.5, -0.3], [0.25, 11.05, -0.18], [0.45, 10.76, 0.02]], rad: 0.085 } }], org: "esophagus" },
    rlung:      { name: "Right lung (3 lobes)", color: "#7dd3fc", parts: [{ g: "lung", side: "r" }], org: "rlung", glass: 0.5, vc: true },
    llung:      { name: "Left lung (2 lobes, lingula)", color: "#93c5fd", parts: [{ g: "lung", side: "l" }], org: "llung", glass: 0.5, vc: true },
    bronchi:    { name: "Bronchial tree", color: "#a5f3fc", parts: [{ g: "bronchi" }], org: "trachea", glass: 0.6 },
    heart:      { name: "Heart", color: "#e5484d", vc: true, vcAbs: true, parts: [{ g: "heart" }], org: "heart" },
    coronary:   { name: "Coronary arteries & cardiac veins", color: "#fda4af", vc: true, vcAbs: true, parts: [{ g: "coronary" }], org: "heart" },
    pulmveins:  { name: "Pulmonary veins (4) → left atrium", color: "#f87171", parts: [{ g: "pulmveins" }], org: "heart", body: false },
    // cutaway interior (ZOOM — Heart only; shown when "Cutaway" is on)
    hi_wall:    { name: "Myocardium: thick left ventricle (LV) wall · thin right ventricle (RV) wall", color: "#8c1d29", cut: true, body: false, parts: [{ g: "hiWall" }] },
    hi_ra:      { name: "Right atrium", color: "#4c0b1e", cut: true, back: true, body: false, parts: [{ g: "hiChamber", side: "ra" }] },
    hi_rv:      { name: "Right ventricle", color: "#8f1d33", cut: true, back: true, body: false, parts: [{ g: "hiChamber", side: "rv" }] },
    hi_la:      { name: "Left atrium", color: "#8f1d33", cut: true, back: true, body: false, parts: [{ g: "hiChamber", side: "la" }] },
    hi_lv:      { name: "Left ventricle", color: "#8f1d33", cut: true, back: true, body: false, parts: [{ g: "hiChamber", side: "lv" }] },
    hi_tri:     { name: "Tricuspid valve + chordae tendineae", color: "#fef3c7", cut: true, dbl: true, body: false, parts: [{ g: "hiValve", side: "tri" }] },
    hi_mit:     { name: "Mitral valve + chordae tendineae", color: "#fde68a", cut: true, dbl: true, body: false, parts: [{ g: "hiValve", side: "mit" }] },
    hi_pap:     { name: "Papillary muscles", color: "#c2410c", cut: true, body: false, parts: [{ g: "hiPap" }] },
    hi_semi:    { name: "Aortic & pulmonary (semilunar) valves", color: "#fef9c3", cut: true, noclip: true, dbl: true, body: false, parts: [{ g: "hiSemi" }] },
    ra_mark:    { name: "Right atrium → RIGHT border", color: "#fda4af", glass: 0.42, body: false, parts: [{ g: "heartPatch", side: "ra" }] },
    lv_mark:    { name: "Left ventricle → LEFT border & apex", color: "#ef4444", glass: 0.42, body: false, parts: [{ g: "heartPatch", side: "lv" }] },
    aorta:      { name: "Aorta", color: "#dc2626", parts: [{ g: "aorta" }], org: "heart" },
    svc:        { name: "Superior vena cava", color: "#3b82f6", parts: [{ g: "svc" }], org: "heart" },
    ivc:        { name: "Inferior vena cava", color: "#2563eb", parts: [{ g: "ivc" }], org: "heart" },
    pulmtrunk:  { name: "Pulmonary trunk & arteries", color: "#60a5fa", org: "heart", parts: [{ g: "pulmtrunk" }] },
    trunks:     { name: "Aortic trunks: celiac · superior mesenteric artery (SMA) · inferior mesenteric artery (IMA)", color: "#f43f5e", body: false, parts: [{ t: { pts: [[0.1, 10.45, -0.1], [0.12, 10.48, 0.12]], rad: 0.045 } }, { t: { pts: [[0.1, 10.2, -0.08], [0.1, 10.05, 0.15]], rad: 0.045 } }, { t: { pts: [[0.1, 9.6, -0.06], [0.2, 9.5, 0.1]], rad: 0.035 } }] },
    diaphragm:  { name: "Diaphragm", color: "#f59e0b", parts: [{ d: {} }], org: "diaphragm", glass: 0.45 },
    liver:      { name: "Liver", color: "#6f2216", vc: true, parts: [{ g: "liverWithFalciform" }], org: "liver" },
    gallbladder:{ name: "Gallbladder", color: "#84cc16", parts: [{ g: "gallbladder" }, { t: { pts: [[-0.26, 10.42, 0.32], [-0.2, 10.32, 0.3], [-0.12, 10.12, 0.32]], rad: 0.022 } }], org: "gallbladder" },
    stomach:    { name: "Stomach", color: "#22c55e", parts: [{ g: "stomach" }], org: "stomach" },
    spleen:     { name: "Spleen", color: "#7c3aed", parts: [{ g: "spleen" }], org: "spleen" },
    pancreas:   { name: "Pancreas", color: "#fcd34d", parts: [{ g: "pancreas" }], org: "pancreas" },
    duodenum:   { name: "Duodenum", color: "#2dd4bf", parts: [{ t: { pts: [[-0.05, 10.12, 0.4], [-0.3, 10.05, 0.2], [-0.44, 9.8, 0.04], [-0.38, 9.48, 0.02], [-0.1, 9.4, 0.04], [0.2, 9.5, 0.02], [0.25, 9.72, -0.02]], rad: 0.09 } }], org: "duodenum" },
    rkidney:    { name: "Right kidney", color: "#e11d48", parts: [{ g: "kidney", side: "r" }], org: "rkidney" },
    rhilum:     { name: "Right renal hilum (vein, artery, pelvis)", color: "#ffffff", vc: true, parts: [{ g: "renalhilum", side: "r" }], org: "rkidney" },
    lkidney:    { name: "Left kidney", color: "#be123c", parts: [{ g: "kidney", side: "l" }], org: "lkidney" },
    lhilum:     { name: "Left renal hilum (vein, artery, pelvis)", color: "#ffffff", vc: true, parts: [{ g: "renalhilum", side: "l" }], org: "lkidney" },
    radrenal:   { name: "Right suprarenal gland", color: "#f2b231", parts: [{ g: "adrenal", side: "r" }], org: "adrenals" },
    ladrenal:   { name: "Left suprarenal gland", color: "#f2b231", parts: [{ g: "adrenal", side: "l" }], org: "adrenals" },
    ureters:    { name: "Ureters", color: "#fbbf24", parts: [{ t: { pts: [[-0.45, 9.95, -0.42], [-0.4, 9.3, -0.33], [-0.35, 8.6, -0.18], [-0.2, 8.05, 0.28]], rad: 0.035 } }, { t: { pts: [[0.45, 10.2, -0.42], [0.4, 9.3, -0.33], [0.35, 8.6, -0.18], [0.2, 8.05, 0.28]], rad: 0.035 } }], org: "bladder" },
    smallint:   { name: "Small intestine (jejunum & ileum)", color: "#f472b6", parts: [{ t: { pts: smallIntPts(), rad: 0.1 } }], org: "smallint" },
    largeint:   { name: "Large intestine (colon)", color: "#d946ef", vc: true, parts: [{ g: "colon", pts: LI_PTS, rad: 0.15 }, { e: { p: [-0.85, 8.4, 0.2], s: [0.2, 0.18, 0.2] } }], org: "largeint" },
    appendix:   { name: "Appendix (vermiform): hangs from the cecum, right lower quadrant", color: "#f0abfc", parts: [{ t: { pts: [[-0.8, 8.26, 0.27], [-0.74, 8.08, 0.33], [-0.62, 7.96, 0.35], [-0.5, 7.94, 0.31]], rad: 0.038 } }, { e: { p: [-0.5, 7.94, 0.31], s: [0.04, 0.038, 0.038] } }], org: "largeint" },
    bladder:    { name: "Urinary bladder", color: "#fde047", parts: [{ g: "bladder" }], org: "bladder" },
    pubis:      { name: "Pubic symphysis", color: "#e2e8f0", bone: true, parts: [{ b: { p: [0, 7.72, 0.88], s: [0.24, 0.3, 0.12] } }] },
    pelvis:     { name: "Iliac crests (L4)", color: "#e2e8f0", bone: true, parts: [{ t: { pts: [[-0.4, 8.1, 0.75], [-1.05, 8.6, 0.55], [-1.25, 9.34, 0.0], [-0.95, 9.0, -0.55], [-0.25, 8.6, -0.65]], rad: 0.05 } }, { t: { pts: [[0.4, 8.1, 0.75], [1.05, 8.6, 0.55], [1.25, 9.34, 0.0], [0.95, 9.0, -0.55], [0.25, 8.6, -0.65]], rad: 0.05 } }] },
    prostate:   { name: "Prostate", color: "#38bdf8", parts: [{ g: "prostate" }], org: "prostate", sex: "m" },
    testes:     { name: "Testes", color: "#0ea5e9", parts: [{ g: "testes" }], org: "testes", sex: "m" },
    vas:        { name: "Ductus (vas) deferens / spermatic cord", color: "#7dd3fc", body: false, sex: "m", parts: [{ t: { pts: [[-0.15, 6.82, 0.58], [-0.3, 7.4, 0.78], [-0.45, 8.05, 0.5], [-0.25, 8.0, 0.08], [-0.06, 7.7, 0.3]], rad: 0.022 } }, { t: { pts: [[0.15, 6.82, 0.58], [0.3, 7.4, 0.78], [0.45, 8.05, 0.5], [0.25, 8.0, 0.08], [0.06, 7.7, 0.3]], rad: 0.022 } }] },
    uterus:     { name: "Uterus", color: "#f0abfc", parts: [{ g: "uterus" }], org: "uterus", sex: "f" },
    ovaries:    { name: "Ovaries & uterine tubes", color: "#e879f9", parts: [{ g: "ovaries" }], org: "uterus", sex: "f" },
    ribs:       { name: "Ribs", color: "#e2e8f0", bone: true, parts: [] },
    ribs1112:   { name: "Ribs 11 & 12 (posterior)", color: "#f1f5f9", bone: true, body: false, parts: [] },
    clavicles:  { name: "Clavicles", color: "#e2e8f0", bone: true, parts: [{ t: { pts: [[-0.12, 13.6, 0.98], [-0.7, 13.72, 0.9], [-1.2, 13.86, 0.55], [-1.5, 13.92, 0.15]], rad: 0.055 } }, { t: { pts: [[0.12, 13.6, 0.98], [0.7, 13.72, 0.9], [1.2, 13.86, 0.55], [1.5, 13.92, 0.15]], rad: 0.055 } }] },
    sternum:    { name: "Sternum", color: "#e2e8f0", bone: true, parts: [{ b: { p: [0, 12.45, 1.08], s: [0.3, 1.9, 0.08] } }] }
  };
  for (let n = 1; n <= 12; n++) {
    const [l, r] = ribPts(n);
    const target = n >= 11 ? S.ribs1112.parts : S.ribs.parts;
    target.push({ t: { pts: l, rad: 0.035 } }, { t: { pts: r, rad: 0.035 } });
    if (n >= 11) S.ribs.parts.push({ t: { pts: l, rad: 0.035 } }, { t: { pts: r, rad: 0.035 } });
  }

  /* ---------- landmarks: vertebral levels (spine ZOOM) and rib relations (2-rib rule, surface markers) ---------- */
  const CANAL = [[15.2, -0.3], [14.5, -0.38], [13.6, -0.62], [12.2, -0.9], [11.0, -0.9], [10.27, -0.72], [9.3, -0.72], [8.3, -0.7]];
  const canalZ = (y) => { for (let i = 0; i < CANAL.length - 1; i++) { const [y0, z0] = CANAL[i], [y1, z1] = CANAL[i + 1]; if (y <= y0 && y >= y1) return z0 + (z1 - z0) * (y0 - y) / (y0 - y1); } return -0.7; };
  const mid = (a, b) => (VL[a] + VL[b]) / 2;
  // a level tag: a short tick from the side of the vertebral body out to a bead (patient's left, so it reads from the back and the side)
  const tag = (y, len) => { const z0 = canalZ(y), L = len || 0.62, ex = [L * 0.8, y, z0 - L * 0.55]; return [{ t: { pts: [[0.16, y, z0 + 0.12], [L * 0.45, y, z0 - L * 0.2], ex], rad: 0.016 } }, { e: { p: [ex[0] + 0.04, y, ex[2] - 0.03], s: [0.075, 0.075, 0.075] } }]; };
  const LM = "#fbbf24";
  Object.assign(S, {
    lm_fm:    { name: "Foramen magnum: medulla oblongata becomes the spinal cord", short: "Foramen magnum", color: LM, body: false, lm: true, parts: tag(15.12, 0.5) },
    lm_t4:    { name: "T4–T5: carina (tracheal split), at the sternal angle", short: "T4–T5 · carina", color: LM, body: false, lm: true, parts: tag(mid("T4", "T5")) },
    lm_t10:   { name: "T10: lower edge of the LUNG posteriorly", short: "T10 · lung edge", color: "#38bdf8", body: false, lm: true, parts: tag(VL.T10) },
    lm_t12:   { name: "T12: lower edge of the PLEURA posteriorly · kidneys span T12–L3", short: "T12 · pleura edge", color: "#f472b6", body: false, lm: true, parts: tag(VL.T12) },
    lm_conus: { name: "L1–L2: conus medullaris, where the spinal cord ends", short: "L1–L2 · conus", color: LM, body: false, lm: true, parts: tag(mid("L1", "L2")) },
    lm_lp:    { name: "L3–L4: lumbar puncture site, below the end of the cord", short: "L3–L4 · puncture", color: "#34d399", body: false, lm: true,
      parts: [...tag(mid("L3", "L4")), { c: { p: [0, mid("L3", "L4"), canalZ(mid("L3", "L4")) - 0.55], rad: 0.022, h: 0.9, r: [Math.PI / 2, 0, 0] } }, { e: { p: [0, mid("L3", "L4"), canalZ(mid("L3", "L4")) - 1.02], s: [0.06, 0.06, 0.04] } }] },
    lm_crest: { name: "L4: line across the tops of the iliac crests", short: "L4 · iliac crest line", color: "#e2e8f0", body: false, lm: true,
      parts: [{ sph: { pts: Array.from({ length: 19 }, (_, i) => { const u = -1 + i / 9, x = u * 1.22; return [x, VL.L4, -0.95 * (1 - u * u) - 0.05 * u * u]; }), rad: 0.022 } }] }
  });
  // rib geometry probes: where rib n meets the midclavicular line (|x| = MCLX, front) and the mid-axillary line (z = 0, side)
  const MCLX = 0.66;
  function ribProbe(n, where, side) { // side +1 = patient's left, -1 = right
    const arr = ribPts(n)[side > 0 ? 0 : 1];
    for (let k = 0; k < arr.length - 1; k++) {
      const a = arr[k], b = arr[k + 1];
      const fa = where === "mal" ? a[2] : Math.abs(a[0]) - MCLX, fb = where === "mal" ? b[2] : Math.abs(b[0]) - MCLX;
      if (where === "mcl" && a[2] < 0) continue;
      if ((fa <= 0 && fb >= 0) || (fa >= 0 && fb <= 0)) { const t = fa === fb ? 0 : fa / (fa - fb); return a.map((v, i) => v + (b[i] - v) * t); }
    }
    const e = arr[arr.length - 1]; return e.slice();
  }
  const out = (p, k) => [p[0] * k, p[1], p[2] * k]; // nudge a rib point just outside the chest wall
  function edgeLine(side, mclRib, malRib, postLevel) {
    const a = out(ribProbe(mclRib, "mcl", side), 1.04), b = out(ribProbe(malRib, "mal", side), 1.04);
    const pz = canalZ(VL[postLevel]) - 0.08, py = VL[postLevel];
    const c = [side * 0.95, (b[1] + py) / 2 - 0.05, pz + 0.25], d = [side * 0.42, py, pz];
    const s0 = out(ribProbe(mclRib, "mcl", side), 1.04); s0[0] = side * 0.3; s0[1] += 0.12; s0[2] += 0.03;
    return [s0, a, b, c, d];
  }
  const LUNG = [1, -1].map((sd) => edgeLine(sd, 6, 8, "T10")), PLEU = [1, -1].map((sd) => edgeLine(sd, 8, 10, "T12"));
  // vertical guide lines on the chest wall
  const guide = (fn) => [1, -1].map((sd) => { const pts = []; for (let y = 13.55; y >= 10.0; y -= 0.25) pts.push(fn(sd, y)); return { sph: { pts, rad: 0.016 } }; });
  const ell = (x, y) => { const r = torsoR(y) * 0.94 * 1.05; const c = Math.min(0.999, Math.abs(x) / r); return Math.sqrt(1 - c * c) * r * 0.68; };
  const numsAt = (where) => [1, -1].map((sd) => ({ num: { items: Array.from({ length: where === "mal" ? 12 : 10 }, (_, i) => { const p = out(ribProbe(i + 1, where, sd), where === "mal" ? 1.13 : 1.1); return [String(i + 1), p]; }) } }));
  const mitral = (() => { const a = ribProbe(5, "mcl", 1), b = ribProbe(6, "mcl", 1); return out([MCLX, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], 1.06); })();
  const gbMark = [-MCLX, 10.12, ell(MCLX, 10.12) + 0.02];
  Object.assign(S, {
    rr_lung:   { name: "Lung edge: rib 6 midclavicular · rib 8 mid-axillary · T10 posterior", short: "Lung edge 6 · 8 · T10", color: "#38bdf8", body: "ribs", lm: true, parts: LUNG.map((pts) => ({ t: { pts, rad: 0.026 } })) },
    rr_pleura: { name: "Pleura edge: rib 8 midclavicular · rib 10 mid-axillary · T12 posterior", short: "Pleura edge 8 · 10 · T12", color: "#f472b6", body: "ribs", lm: true, parts: PLEU.map((pts) => ({ t: { pts, rad: 0.026 } })) },
    rr_recess: { name: "Costodiaphragmatic recess: pleura without lung (9th intercostal space, mid-axillary → pleural cavity, not lung)", short: "Recess: pleura, no lung", color: "#fbbf24", body: "ribs", lm: true, dbl: true, glass: 0.42, parts: [0, 1].map((i) => ({ band: { a: LUNG[i], b: PLEU[i] } })) },
    rr_mcl:    { name: "Midclavicular line (rib numbers along it)", short: "Midclavicular line", color: "#94a3b8", body: "ribs", lm: true, parts: [...guide((sd, y) => [sd * MCLX, y, ell(MCLX, y)]), ...numsAt("mcl")] },
    rr_mal:    { name: "Mid-axillary line (rib numbers along it)", short: "Mid-axillary line", color: "#94a3b8", body: "ribs", lm: true, parts: [...guide((sd, y) => [sd * torsoR(y) * 0.94 * 1.05, y, 0]), ...numsAt("mal")] },
    rr_mitral: { name: "Mitral area: 5th left intercostal space, midclavicular line (heard at the apex)", short: "Mitral area · 5th left space", color: "#fb7185", body: "ribs", lm: true, parts: [{ e: { p: mitral, s: [0.07, 0.07, 0.035] } }] },
    rr_gb:     { name: "Gallbladder fundus: 9th right costal cartilage, midclavicular line", short: "Gallbladder · 9th cartilage", color: "#a3e635", body: "ribs", lm: true, parts: [{ e: { p: gbMark, s: [0.07, 0.07, 0.035] } }] }
  });

  /* ---------- brain midsagittal cutaway (shown with the brain ZOOM's "Cutaway"; left half removed, viewed from the left) ---------- */
  const BC = [0, 16.45, 0], bx = (k) => 0.003 + k * 0.005; // layers just in front of the cut plane (x = 0)
  const midOutline = (() => { const pts = []; for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2, dy = Math.sin(a), dz = Math.cos(a);
    let y = dy * 0.68; if (dy < 0) y *= 0.62; y -= 0.1 * Math.exp(-((dz - 0.15) ** 2) / 0.1225) * Math.max(0, -dy);
    const gy = (1 - 0.14 * Math.max(0, dy + 0.2)) * 0.965; pts.push([dz * gy, BC[1] + y * gy]); } return pts; })();
  const oval = (z, y, rz, ry, n) => Array.from({ length: n || 28 }, (_, i) => { const a = (i / (n || 28)) * Math.PI * 2; return [z + Math.cos(a) * rz, y + Math.sin(a) * ry]; });
  const CSF = "#38bdf8";
  Object.assign(S, {
    bc_face:  { name: "Cerebral hemisphere, medial surface (frontal · parietal · occipital lobes)", short: "Cerebrum (cut)", color: "#e9b7cc", cut: "brain", noclip: true, dbl: true, body: false, parts: [{ sag: { pts: midOutline, x: bx(0) } }] },
    bc_cc:    { name: "Corpus callosum: connects the two hemispheres", short: "Corpus callosum", color: "#f8fafc", cut: "brain", noclip: true, body: false, parts: [{ t: { pts: [[bx(2), 16.3, 0.4], [bx(2), 16.46, 0.36], [bx(2), 16.56, 0.16], [bx(2), 16.58, -0.12], [bx(2), 16.53, -0.36], [bx(2), 16.42, -0.48]], rad: 0.045 } }] },
    bc_genu:  { name: "Genu: anterior bend of the corpus callosum", short: "Genu", color: "#e2e8f0", cut: "brain", noclip: true, body: false, parts: [{ e: { p: [bx(3), 16.36, 0.43], s: [0.012, 0.075, 0.06] } }] },
    bc_splen: { name: "Splenium: thick posterior end of the corpus callosum", short: "Splenium", color: "#e2e8f0", cut: "brain", noclip: true, body: false, parts: [{ e: { p: [bx(3), 16.43, -0.5], s: [0.012, 0.08, 0.075] } }] },
    bc_latv:  { name: "Lateral ventricle (CSF; choroid plexus makes it)", short: "Lateral ventricle", color: CSF, cut: "brain", noclip: true, dbl: true, body: false, parts: [{ sag: { pts: oval(-0.04, 16.45, 0.34, 0.055), x: bx(1) } }] },
    bc_thal:  { name: "Thalamus: main sensory relay (~80% of the diencephalon)", short: "Thalamus", color: "#c4b5fd", cut: "brain", noclip: true, dbl: true, body: false, parts: [{ sag: { pts: oval(-0.12, 16.27, 0.2, 0.1), x: bx(1) } }] },
    bc_v3:    { name: "3rd ventricle (lateral → 3rd via the interventricular foramen)", short: "3rd ventricle", color: CSF, cut: "brain", noclip: true, dbl: true, body: false, parts: [{ sag: { pts: oval(0.12, 16.13, 0.12, 0.055), x: bx(2) } }] },
    bc_aq:    { name: "Cerebral aqueduct: 3rd → 4th ventricle (block = hydrocephalus)", short: "Cerebral aqueduct", color: CSF, cut: "brain", noclip: true, body: false, parts: [{ t: { pts: [[bx(3), 16.08, -0.1], [bx(3), 15.93, -0.17], [bx(3), 15.78, -0.27]], rad: 0.016 } }] },
    bc_mid:   { name: "Midbrain (cerebral peduncles, colliculi)", short: "Midbrain", color: "#a78bfa", cut: "brain", noclip: true, dbl: true, body: false, parts: [{ sag: { pts: oval(-0.12, 15.97, 0.12, 0.12), x: bx(1) } }] },
    bc_pons:  { name: "Pons: the anterior bulge of the brainstem", short: "Pons", color: "#8b5cf6", cut: "brain", noclip: true, dbl: true, body: false, parts: [{ sag: { pts: oval(-0.1, 15.71, 0.18, 0.17), x: bx(1) } }] },
    bc_med:   { name: "Medulla oblongata (pyramids, olives); becomes the cord at the foramen magnum", short: "Medulla", color: "#7c3aed", cut: "brain", noclip: true, dbl: true, body: false, parts: [{ sag: { pts: oval(-0.21, 15.4, 0.11, 0.18), x: bx(1) } }] },
    bc_v4:    { name: "4th ventricle → foramina of Luschka (2) + Magendie → subarachnoid space", short: "4th ventricle", color: CSF, cut: "brain", noclip: true, dbl: true, body: false, parts: [{ sag: { pts: [[-0.27, 15.8], [-0.4, 15.62], [-0.27, 15.5], [-0.3, 15.62]], x: bx(2) } }] },
    bc_cbl:   { name: "Cerebellum, cut: white-matter 'arbor vitae' (balance, coordination)", short: "Cerebellum (cut)", color: "#d8b4fe", cut: "brain", noclip: true, dbl: true, body: false,
      parts: [{ sag: { pts: oval(-0.63, 15.72, 0.29, 0.24, 36), x: bx(0) } }, ...[[0.12, 0.6], [0.05, 0.75], [-0.05, 0.8], [-0.14, 0.62]].map(([dy, L]) => ({ t: { pts: [[bx(1), 15.72, -0.4], [bx(1), 15.72 + dy * 0.6, -0.4 - 0.2 * L], [bx(1), 15.72 + dy, -0.4 - 0.36 * L]], rad: 0.012 } }))] }
  });

  /* Relation cards. Each rel item: [label, [structure ids to highlight]] */
  const O = {
    brain: {
      name: "Brain (cerebrum · cerebellum · brainstem)", sys: "neu", focus: ["brain", "cerebellum", "brainstem"],
      zoom: ["brain", "cerebellum", "brainstem", "hypothal", "pituitary", "chiasm", "spinalcord", "skull", "bc_face", "bc_cc", "bc_genu", "bc_splen", "bc_latv", "bc_thal", "bc_v3", "bc_aq", "bc_mid", "bc_pons", "bc_med", "bc_v4", "bc_cbl"],
      rel: {
        Superior: [["Skull and meninges (dura → arachnoid → pia)", ["skull"]]],
        Inferior: [["Brainstem: midbrain → pons → medulla, continuous with the spinal cord at the foramen magnum", ["brainstem", "spinalcord"]], ["Hypothalamus → pituitary (stalk) in the sella turcica", ["hypothal", "pituitary"]]],
        Posterior: [["Cerebellum: dorsal to the pons, overlying the 4th ventricle", ["cerebellum"]]],
        Anterior: [["Optic chiasm just above the pituitary", ["chiasm"]]],
        Lateral: [["Two cerebral hemispheres joined by the corpus callosum (rostrum, genu, body, splenium)", ["brain"]]]
      },
      feat: ["Cerebrum: gray cortex OUTSIDE, white matter (tracts) inside", "Diencephalon: thalamus (80%, sensory relay), hypothalamus (homeostasis), epithalamus (pineal)", "Basal nuclei: caudate, putamen, globus pallidus; limbic system = emotional brain"],
      clues: ["Sagittal magnetic resonance imaging (MRI): identify cerebral hemisphere, corpus callosum, thalamus, cerebellum, midbrain, pons, medulla", "Cerebellar damage → ATAXIA", "Cerebrospinal fluid (CSF): choroid plexus → lateral → interventricular foramen → 3rd → cerebral aqueduct → 4th → Luschka/Magendie → subarachnoid space; blockage = hydrocephalus"]
    },
    pituitary: {
      name: "Pituitary gland (hypophysis)", sys: "end", focus: ["pituitary"],
      zoom: ["pituitary", "hypothal", "chiasm", "sella", "brainstem", "brain"],
      rel: {
        Superior: [["Hypothalamus — attached by the infundibulum (stalk); forms floor of 3rd ventricle", ["hypothal"]], ["Optic chiasm lies just above", ["chiasm"]]],
        Inferior: [["Pituitary fossa (sella turcica) of the sphenoid bone", ["sella"]]],
        Posterior: [["Near the interpeduncular fossa / brainstem", ["brainstem"]]]
      },
      feat: ["POSTERIOR lobe (neurohypophysis): NERVOUS link — hypothalamo-hypophyseal tract from supraoptic & paraventricular nuclei → releases antidiuretic hormone (ADH) + oxytocin", "ANTERIOR lobe (adenohypophysis): VASCULAR link — hypophyseal portal system → makes FLAT PiG: Follicle-stimulating hormone (FSH), luteinizing hormone (LH), adrenocorticotropic hormone (ACTH), thyroid-stimulating hormone (TSH), prolactin (PRL), growth hormone (GH)"],
      clues: ["Tumor compresses optic chiasm → bitemporal hemianopia", "Stalk injury → ↓antidiuretic hormone (ADH) → diabetes insipidus", "Growth hormone (GH) excess: before plates close = gigantism; after = acromegaly", "Adrenocorticotropic hormone (ACTH) excess = Cushing disease; prolactin (PRL) excess = galactorrhea + amenorrhea"]
    },
    spinalcord: {
      name: "Spinal cord", sys: "neu", focus: ["spinalcord"],
      zoom: ["spinalcord", "cauda", "vertebrae", "brainstem", "pelvis", "lm_fm", "lm_t4", "lm_t10", "lm_t12", "lm_conus", "lm_lp", "lm_crest"],
      rel: {
        Superior: [["Continuous with the medulla oblongata at the foramen magnum", ["brainstem"]]],
        Inferior: [["Ends at L1–L2 (conus medullaris); filum terminale anchors it to the coccyx", ["cauda"]]],
        Anterior: [["Vertebral bodies (cord lies in the vertebral canal)", ["vertebrae"]]],
        Lateral: [["31 pairs of spinal nerves leave between vertebrae", ["vertebrae"]]]
      },
      feat: ["H-shaped GRAY matter inside, WHITE matter (tracts) outside — opposite of the cerebrum", "Same coverings as the brain: dura, arachnoid, pia (+ denticulate ligaments)", "Cervical and lumbar enlargements"],
      clues: ["Lumbar puncture: fetal position; top of the iliac crest = L4 spine → needle at L3–L4 / L4–L5, below the cord's end", "Children's cord ends lower than adults'"]
    },
    thyroid: {
      name: "Thyroid gland", sys: "end", focus: ["thyroid"],
      zoom: ["thyroid", "parathyroids", "trachea", "larynx", "esophagus", "vertebrae"],
      rel: {
        Posterior: [["TRACHEA — directly behind the isthmus (the classic exam question)", ["trachea"]], ["Parathyroid glands embedded on its posterior surface", ["parathyroids"]], ["Esophagus — further back, behind the trachea", ["esophagus"]]],
        Superior: [["Larynx / thyroid cartilage", ["larynx"]]],
        Lateral: [["Lobes wrap the sides of the trachea", ["trachea"]]],
        Inferior: [["Trachea continues down into the thorax", ["trachea"]]]
      },
      feat: ["H-shaped: 2 lobes + isthmus overlying the anterior trachea", "Secretes triiodothyronine (T3) and thyroxine (T4) (metabolism) and calcitonin (C cells, ↓Ca²⁺)", "Parathyroids: 2 pairs, parathyroid hormone (PTH) ↑Ca²⁺"],
      clues: ["'What lies behind the thyroid?' → TRACHEA (a respiratory organ, not endocrine)", "Post-thyroidectomy tetany → parathyroids removed → ↓parathyroid hormone (PTH)", "Graves disease: neck mass + exophthalmos; cretinism = infant hypothyroidism"]
    },
    trachea: {
      name: "Larynx & trachea", sys: "res", focus: ["trachea", "larynx"],
      zoom: ["trachea", "bronchi", "larynx", "thyroid", "esophagus", "aorta", "pulmtrunk", "rlung", "llung", "vertebrae", "lm_t4"],
      rel: {
        Anterior: [["Thyroid isthmus (neck)", ["thyroid"]]],
        Posterior: [["ESOPHAGUS — trachea in front, esophagus behind", ["esophagus"]]],
        Superior: [["Larynx (epiglottis, vocal cords; thyroid cartilage anterior)", ["larynx"]]],
        Inferior: [["Carina at the sternal angle (T4–T5) → right & left main bronchi", ["trachea"]]],
        Lateral: [["Great vessels beside the carina: arch of aorta, pulmonary trunk", ["aorta", "pulmtrunk"]]]
      },
      feat: ["C-shaped hyaline cartilage rings + smooth muscle (prevent collapse)", "Right main bronchus: shorter, wider, more vertical", "Conducting zone: warms, humidifies, filters — no gas exchange"],
      clues: ["Chest X-ray (CXR): trachea = dark midline AIR column (cartilage & muscle don't show; air does)", "Inhaled gas reaches the nasal cavity first, then larynx → trachea"]
    },
    esophagus: {
      name: "Esophagus", sys: "dig", focus: ["esophagus"],
      zoom: ["esophagus", "trachea", "heart", "aorta", "vertebrae", "diaphragm", "stomach"],
      rel: {
        Anterior: [["Trachea (neck & upper thorax)", ["trachea"]], ["HEART — an enlarged heart can compress it → dysphagia", ["heart"]]],
        Posterior: [["Cervical and thoracic vertebrae", ["vertebrae"]]],
        Lateral: [["Common carotid arteries (neck) and the aorta", ["aorta"]]],
        Inferior: [["Passes the diaphragm, deviates left and opens into the stomach", ["diaphragm", "stomach"]]],
        Superior: [["Pharynx (begins ≈ C6)", []]]
      },
      feat: ["10 inches (25 cm), pharynx → stomach", "3 constrictions: beginning, MIDDLE (arch of aorta + left main bronchus), end", "Begins in the median plane, deviates left at the diaphragm"],
      clues: ["Nasogastric (NG) tube must go > 25 cm", "Gastroesophageal reflux disease (GERD) damages the DISTAL esophagus", "Barium swallow: indentations from aortic arch, left bronchus, heart"]
    },
    heart: {
      name: "Heart", sys: "car", focus: ["heart", "coronary"],
      zoom: ["heart", "coronary", "ra_mark", "lv_mark", "esophagus", "diaphragm", "rlung", "llung", "aorta", "svc", "ivc", "pulmtrunk", "pulmveins", "trachea", "sternum", "vertebrae", "hi_wall", "hi_ra", "hi_rv", "hi_la", "hi_lv", "hi_tri", "hi_mit", "hi_pap", "hi_semi", "rr_mitral"],
      rel: {
        Anterior: [["Ribs and sternum", ["sternum"]]],
        Posterior: [["Thoracic vertebrae", ["vertebrae"]], ["ESOPHAGUS", ["esophagus"]]],
        Superior: [["Large arteries and veins, trachea, bronchi", ["aorta", "svc", "pulmtrunk", "trachea"]]],
        Inferior: [["Diaphragm (heart sits on its superior surface)", ["diaphragm"]]],
        Lateral: [["Right: medial surface of the right lung", ["rlung"]], ["Left: medial surface of the left lung", ["llung"]]]
      },
      feat: ["Right border = RIGHT ATRIUM; left border & apex = LEFT VENTRICLE", "Base ≠ diaphragmatic surface", "Pericardium: fibrous (outer) + serous (parietal & visceral); pericardial cavity between serous layers"],
      clues: ["Intravenous (IV) drug (any arm vein) → right atrium (RA) first; inhaled gas → left atrium (LA) first", "Chest X-ray (CXR): heart radio-opaque (white), lungs radiolucent (black)", "Auscultation areas A, P, T, M do NOT match anatomical valve positions", "Ischemic pain refers to the left arm"]
    },
    rlung: {
      name: "Right lung", sys: "res", focus: ["rlung"],
      zoom: ["rlung", "bronchi", "heart", "svc", "ivc", "diaphragm", "liver", "trachea", "ribs", "rr_lung", "rr_pleura", "rr_recess", "rr_mcl", "rr_mal"],
      rel: {
        Medial: [["Heart, superior vena cava, inferior vena cava", ["heart", "svc", "ivc"]]],
        Inferior: [["Right dome of the diaphragm (liver below it)", ["diaphragm", "liver"]]],
        Lateral: [["Ribs / chest wall, lined by costal parietal pleura", ["ribs"]]],
        Superior: [["Apex rises into the root of the neck", []]]
      },
      feat: ["3 lobes (superior, middle, inferior), 2 fissures (oblique + horizontal)", "Horizontal fissure: superior from middle lobe", "10 bronchopulmonary segments (tertiary bronchus + pulmonary artery branch)"],
      clues: ["Lung edge: Midclavicular line (MCL) rib 6 · Mid-axillary line (MAL) rib 8 · posterior T10", "Pleura: Midclavicular line (MCL) rib 8 · Mid-axillary line (MAL) rib 10 · posterior T12", "9th intercostal space (ICS) mid-axillary → pleural cavity (costodiaphragmatic recess), NOT lung"]
    },
    llung: {
      name: "Left lung", sys: "res", focus: ["llung"],
      zoom: ["llung", "bronchi", "heart", "aorta", "esophagus", "diaphragm", "stomach", "spleen", "trachea", "ribs", "rr_lung", "rr_pleura", "rr_recess", "rr_mcl", "rr_mal"],
      rel: {
        Medial: [["Heart, AORTA, esophagus", ["heart", "aorta", "esophagus"]]],
        Inferior: [["Left dome of the diaphragm (stomach fundus & spleen below)", ["diaphragm", "stomach", "spleen"]]],
        Lateral: [["Ribs / chest wall", ["ribs"]]]
      },
      feat: ["2 lobes, 1 oblique fissure", "Cardiac notch (apex of heart deviates left)", "Lingula = lower part of the superior lobe"],
      clues: ["Aorta is a medial relation of the LEFT lung only", "Inferior lung surface is covered by VISCERAL pleura"]
    },
    diaphragm: {
      name: "Diaphragm", sys: "res", focus: ["diaphragm"],
      zoom: ["diaphragm", "heart", "rlung", "llung", "liver", "stomach", "spleen", "radrenal", "ladrenal", "esophagus"],
      rel: {
        Superior: [["Heart (on the central part)", ["heart"]], ["Lungs on the right and left domes", ["rlung", "llung"]]],
        Inferior: [["RIGHT dome: liver", ["liver"]], ["LEFT dome: stomach (fundus) and spleen", ["stomach", "spleen"]], ["Suprarenal glands lie between kidney and diaphragm", ["radrenal", "ladrenal"]]]
      },
      feat: ["Main muscle of quiet inspiration (with external intercostals); quiet expiration is passive", "Esophagus passes through and turns left into the stomach"],
      clues: ["Chest X-ray (CXR): identify right and left domes; gastric bubble sits under the left dome", "Part of the stomach bed (D in 'DSK PTS')"]
    },
    liver: {
      name: "Liver", sys: "dig", focus: ["liver"],
      zoom: ["liver", "diaphragm", "gallbladder", "rkidney", "stomach", "duodenum", "ivc", "largeint", "rlung"],
      rel: {
        Superior: [["DIAPHRAGM (right dome) — attached by coronary & triangular ligaments", ["diaphragm"]]],
        Posterior: [["Right kidney — liver lies in front of it and pushes it lower", ["rkidney"]], ["Inferior vena cava", ["ivc"]]],
        Inferior: [["Gallbladder on its inferior surface", ["gallbladder"]], ["Hepatic (right colic) flexure", ["largeint"]]],
        Medial: [["Left lobe overlaps the front of the stomach", ["stomach"]]]
      },
      feat: ["Largest visceral organ, right upper quadrant", "2 lobes (right, left) + bare area not covered by peritoneum", "Portal vein: Superior mesenteric vein (SMV) + inferior mesenteric vein (IMV) + splenic vein"],
      clues: ["Transverse computed tomography (CT): large organ anterior to the RIGHT kidney, not the left", "Coronal computed tomography (CT): largest organ under the right dome"]
    },
    gallbladder: {
      name: "Gallbladder", sys: "dig", focus: ["gallbladder"],
      zoom: ["gallbladder", "liver", "duodenum", "stomach", "largeint", "ribs", "rr_gb"],
      rel: {
        Superior: [["Inferior surface of the liver", ["liver"]]],
        Medial: [["Duodenum (common bile duct → 2nd part)", ["duodenum"]]],
        Anterior: [["Surface: 9th right costal cartilage at the midclavicular line", ["ribs"]]]
      },
      feat: ["Pear-shaped: fundus, body, neck", "Stores bile; drains via the cystic duct"],
      clues: ["Fundus surface marking = 9th right costal cartilage + midclavicular line (MCL)", "Bile duct + main pancreatic duct → hepatopancreatic ampulla → 2nd part of duodenum"]
    },
    stomach: {
      name: "Stomach", sys: "dig", focus: ["stomach"],
      zoom: ["stomach", "diaphragm", "spleen", "lkidney", "pancreas", "largeint", "ladrenal", "liver", "esophagus", "trunks", "aorta"],
      rel: {
        Posterior: [["STOMACH BED 'DSK PTS': Diaphragm", ["diaphragm"]], ["Spleen", ["spleen"]], ["Left Kidney", ["lkidney"]], ["Pancreas (body & tail)", ["pancreas"]], ["Transverse colon / mesocolon", ["largeint"]], ["left Suprarenal gland", ["ladrenal"]]],
        Superior: [["Left dome of the diaphragm; esophagus enters at the cardia", ["diaphragm", "esophagus"]]],
        Anterior: [["Left lobe of the liver (upper right part)", ["liver"]]],
        Inferior: [["Transverse colon", ["largeint"]]]
      },
      feat: ["Left upper quadrant (hypochondrium)", "Parts: cardia, fundus, body, pylorus (antrum, canal); greater & lesser curvatures; esophageal & duodenal openings", "Blood supply: CELIAC trunk"],
      clues: ["Gas bubble on X-ray = FUNDUS", "Posterior ulcer perforation → stomach-bed organs at risk", "Left kidney and left suprarenal lie BEHIND the stomach"]
    },
    spleen: {
      name: "Spleen", sys: "dig", focus: ["spleen"],
      zoom: ["spleen", "stomach", "lkidney", "diaphragm", "largeint", "pancreas", "llung"],
      rel: {
        Superior: [["Left dome of the diaphragm", ["diaphragm"]]],
        Anterior: [["Stomach (spleen is part of the stomach bed)", ["stomach"]]],
        Medial: [["Tail of pancreas; left kidney", ["pancreas", "lkidney"]]],
        Inferior: [["Left (splenic) colic flexure", ["largeint"]]]
      },
      feat: ["Left upper quadrant", "Supplied by the celiac trunk"],
      clues: ["Anterior relation of the LEFT kidney", "Computed tomography (CT): Left upper quadrant (LUQ) organ posterior-lateral to the stomach"]
    },
    pancreas: {
      name: "Pancreas", sys: "end", focus: ["pancreas"],
      zoom: ["pancreas", "duodenum", "stomach", "lkidney", "spleen", "aorta", "ivc", "trunks"],
      rel: {
        Anterior: [["Stomach (pancreas lies behind it, across the posterior abdominal wall)", ["stomach"]]],
        Posterior: [["Left kidney", ["lkidney"]], ["Aorta and inferior vena cava (IVC)", ["aorta", "ivc"]]],
        Lateral: [["Head: inside the C-loop of the duodenum (right)", ["duodenum"]], ["Tail: toward the spleen (left)", ["spleen"]]]
      },
      feat: ["Head, neck, body, tail", "Endocrine (islets): insulin ↓ glucose", "Exocrine (acini): enzymes → main pancreatic duct (tail → head)"],
      clues: ["Main duct + bile duct → hepatopancreatic ampulla → major papilla, 2nd part of duodenum", "Insulin lack → diabetes mellitus"]
    },
    duodenum: {
      name: "Duodenum", sys: "dig", focus: ["duodenum"],
      zoom: ["duodenum", "pancreas", "stomach", "aorta", "ivc", "vertebrae", "gallbladder", "liver", "rkidney"],
      rel: {
        Medial: [["Head of the pancreas, inside the C-loop", ["pancreas"]]],
        Posterior: [["3rd part crosses the AORTA, inferior vena cava (IVC) and vertebral column", ["aorta", "ivc", "vertebrae"]]],
        Superior: [["Pylorus of the stomach (1st part)", ["stomach"]], ["Liver and gallbladder", ["liver", "gallbladder"]]]
      },
      feat: ["10 inches, C-shaped, 4 parts: superior, descending, transverse, ascending", "Common bile duct + main pancreatic duct open into the 2nd (descending) part"],
      clues: ["Barium: C-shaped loop around the pancreatic head", "Small intestine supply: celiac + superior mesenteric"]
    },
    rkidney: {
      name: "Right kidney", sys: "uri", focus: ["rkidney", "rhilum"],
      zoom: ["rkidney", "rhilum", "liver", "radrenal", "ribs1112", "duodenum", "ivc", "ureters", "largeint", "vertebrae", "diaphragm", "lm_t12"],
      rel: {
        Anterior: [["LIVER — also pushes the right kidney lower", ["liver"]], ["Intestines (duodenum, hepatic flexure)", ["duodenum", "largeint"]]],
        Posterior: [["Ribs 11 and 12", ["ribs1112"]]],
        Superior: [["Right suprarenal gland (superomedial), separated by a fascial septum", ["radrenal"]]],
        Medial: [["Hilum: renal vessels, renal pelvis → ureter; renal vein → inferior vena cava (IVC)", ["ureters", "ivc"]]]
      },
      feat: ["Posterior abdomen T12–L3; RIGHT is lower", "Poles (superior/inferior), surfaces (anterior/posterior), borders (lateral/medial), hilum", "Cortex → medulla (pyramids → papillae) → minor calyx → major calyx → pelvis → ureter"],
      clues: ["Transverse computed tomography (CT): liver in front of the right kidney but not the left", "Urogram: identify poles, borders, pelvis, ureter, bladder"]
    },
    lkidney: {
      name: "Left kidney", sys: "uri", focus: ["lkidney", "lhilum"],
      zoom: ["lkidney", "lhilum", "stomach", "pancreas", "spleen", "ladrenal", "ribs1112", "largeint", "aorta", "ureters", "vertebrae", "diaphragm", "lm_t12"],
      rel: {
        Anterior: [["Stomach", ["stomach"]], ["Pancreas (body/tail)", ["pancreas"]], ["Spleen", ["spleen"]], ["Intestines (descending colon)", ["largeint"]]],
        Posterior: [["Ribs 11 and 12", ["ribs1112"]]],
        Superior: [["Left suprarenal gland (superomedial)", ["ladrenal"]]],
        Medial: [["Hilum → ureter; renal artery from the abdominal aorta", ["ureters", "aorta"]]]
      },
      feat: ["Higher than the right kidney", "Part of the stomach bed"],
      clues: ["Stomach + left kidney: 'is the left kidney in front of or behind the stomach?' → BEHIND", "Liver is NOT an anterior relation of the left kidney"]
    },
    adrenals: {
      name: "Suprarenal (adrenal) glands", sys: "end", focus: ["radrenal", "ladrenal"],
      zoom: ["radrenal", "ladrenal", "rkidney", "lkidney", "diaphragm", "liver", "stomach", "aorta", "ivc"],
      rel: {
        Inferior: [["Superomedial pole of each kidney — separated by a fascial septum", ["rkidney", "lkidney"]]],
        Superior: [["Diaphragm (renal fascia attaches to the diaphragmatic crura)", ["diaphragm"]]],
        Anterior: [["Left gland: behind the stomach (stomach bed)", ["stomach"]], ["Right gland: behind the liver", ["liver"]]]
      },
      feat: ["Cortex (essential to life): glomerulosa → aldosterone (salt), fasciculata → cortisol (sugar), reticularis → androgens (sex)", "Medulla: epinephrine & norepinephrine (stress)"],
      clues: ["Fascial septum: kidney can be removed while the gland stays", "Aldosterone excess → hypertension + low K⁺", "Too little cortisol = Addison; too much = Cushing"]
    },
    smallint: {
      name: "Small intestine (jejunum & ileum)", sys: "dig", focus: ["smallint"],
      zoom: ["smallint", "largeint", "duodenum", "bladder", "trunks", "aorta"],
      rel: {
        Superior: [["Transverse colon frames it above", ["largeint"]]],
        Inferior: [["Urinary bladder — small intestine is SUPERIOR to the bladder", ["bladder"]]],
        Lateral: [["Ascending (right) and descending (left) colon", ["largeint"]]]
      },
      feat: ["Pylorus → ileocecal junction", "Jejunum ≈ 40%: mesentery + plicae circulares", "Ileum ≈ 60%: upper pelvis, mesentery + Peyer's patches"],
      clues: ["Barium: no haustra (colon has haustra)", "Blood supply: celiac + superior mesenteric", "Loops that push out of an abdominal incision = mobile, mesentery-suspended jejunum/ileum"]
    },
    largeint: {
      name: "Large intestine (cecum → colon → rectum)", sys: "dig", focus: ["largeint", "appendix"],
      zoom: ["largeint", "smallint", "liver", "spleen", "stomach", "bladder", "trunks", "aorta", "appendix"],
      rel: {
        Superior: [["Transverse colon lies below the stomach (stomach bed)", ["stomach"]], ["Hepatic flexure under the liver; splenic flexure by the spleen", ["liver", "spleen"]]],
        Posterior: [["Rectum lies POSTERIOR to the urinary bladder", ["bladder"]]],
        Medial: [["Small intestine is framed by the colon", ["smallint"]]]
      },
      feat: ["1.5 m: cecum (right lower quadrant, RLQ) + appendix → ascending (right) → transverse → descending (left) → sigmoid → rectum → anal canal", "Teniae coli + haustrations"],
      clues: ["Barium/double contrast: HAUSTRA identify colon", "Supply: Superior mesenteric artery (SMA; proximal colon) + inferior mesenteric artery (IMA; distal colon)"]
    },
    bladder: {
      name: "Urinary bladder", sys: "uri", focus: ["bladder"],
      zoom: ["bladder", "pubis", "largeint", "smallint", "prostate", "ureters", "uterus", "vas"],
      rel: {
        Anterior: [["PUBIC SYMPHYSIS", ["pubis"]]],
        Posterior: [["RECTUM", ["largeint"]]],
        Superior: [["Small intestine", ["smallint"]]],
        Inferior: [["PROSTATE (male)", ["prostate"]], ["Pelvic floor (inferolaterally)", []]]
      },
      feat: ["Muscular sac: fundus/base, apex, neck; superior + 2 inferolateral surfaces", "Detrusor smooth muscle", "Supply: superior & inferior vesical arteries (+ vaginal in females)"],
      clues: ["Urethra: 8 in (male: prostatic, membranous, spongy) vs 2 in (female)", "Urogram: ureters descend on lumbar transverse processes into the bladder"]
    },
    prostate: {
      name: "Prostate", sys: "end", focus: ["prostate"],
      zoom: ["prostate", "bladder", "vas", "pubis", "largeint", "testes"],
      rel: {
        Superior: [["Urinary bladder — prostate is directly INFERIOR to it", ["bladder"]]],
        Anterior: [["Pubic symphysis", ["pubis"]]],
        Posterior: [["Rectum", ["largeint"]]]
      },
      feat: ["Prostatic urethra passes through it", "Connects the male reproductive tract to the terminal urinary system"],
      clues: ["Bladder relations: anterior pubic symphysis, posterior rectum, superior small intestine, INFERIOR prostate"]
    },
    testes: {
      name: "Testes & spermatic cord", sys: "end", focus: ["testes"],
      zoom: ["testes", "vas", "prostate", "bladder", "pubis"],
      rel: {
        Superior: [["Spermatic cord: ductus deferens, testicular artery, pampiniform plexus, lymphatics, autonomic nerves", ["vas"]]],
        Medial: [["Ductus deferens travels up to join the urethra at the prostate", ["vas", "prostate"]]]
      },
      feat: ["Tunica vaginalis (outer serous sac) vs tunica albuginea (fibrous, sends septa → lobules)", "Seminiferous tubules → rete testis → efferent ductules → epididymis (head, body, tail) → ductus deferens", "Works best ~3 °C below body temperature"],
      clues: ["Hydrocele = fluid in tunica vaginalis (transilluminates); hematocele = blood (does not)", "Varicocele = dilated pampiniform plexus; LEFT more often (left testicular vein → left renal vein)"]
    },
    uterus: {
      name: "Uterus, uterine tubes & ovaries", sys: "end", focus: ["uterus", "ovaries"],
      zoom: ["uterus", "ovaries", "bladder", "largeint", "pubis", "pelvis"],
      rel: {
        Anterior: [["Urinary bladder", ["bladder"]]],
        Posterior: [["Rectum", ["largeint"]]],
        Lateral: [["Uterine tubes → ovaries; suspensory ligament to the lateral pelvic wall", ["ovaries", "pelvis"]]]
      },
      feat: ["Peritoneum drapes uterus, tubes and ovaries (broad ligament)", "Ovary attachments: MESOVARIUM (posterior broad ligament), SUSPENSORY ligament (lateral pelvic wall, carries ovarian vessels), OVARIAN ligament (inferior pole → uterus)"],
      clues: ["Follicles → estrogen (follicle-stimulating hormone, FSH); corpus luteum → progesterone (luteinizing hormone, LH)", "Ovary surface smooth before puberty, scarred after repeated ovulations"]
    }
  };

  // Rapid-fire relations drill facts: [question, answer, [distractors]]
  const DRILL = [
    ["What lies directly POSTERIOR to the thyroid gland?", "Trachea", ["Esophagus only", "Sternum", "Heart"]],
    ["What lies POSTERIOR to the trachea?", "Esophagus", ["Thyroid isthmus", "Aortic arch", "Sternum"]],
    ["What lies directly POSTERIOR to the heart?", "Esophagus & thoracic vertebrae", ["Sternum & ribs", "Diaphragm", "Trachea & bronchi"]],
    ["What lies ANTERIOR to the esophagus in the thorax?", "Heart (and trachea)", ["Thoracic vertebrae", "Spleen", "Aorta only"]],
    ["What lies INFERIOR to the heart?", "Diaphragm", ["Esophagus", "Liver directly", "Pericardial cavity"]],
    ["What lies SUPERIOR to the heart?", "Great vessels, trachea, bronchi", ["Diaphragm", "Esophagus", "Ribs & sternum"]],
    ["What forms the RIGHT border of the heart?", "Right atrium", ["Right ventricle", "Left atrium", "Superior vena cava"]],
    ["What forms the LEFT border & apex of the heart?", "Left ventricle", ["Left atrium", "Right ventricle", "Pulmonary trunk"]],
    ["Name the posterior relations of the stomach (stomach bed).", "Diaphragm, spleen, left kidney, pancreas, transverse colon, left suprarenal", ["Liver, gallbladder, right kidney", "Bladder, rectum, prostate", "Heart, esophagus, aorta"]],
    ["Is the left kidney in front of or behind the stomach?", "Behind the stomach", ["In front of the stomach", "Above the stomach", "Medial to the duodenum"]],
    ["What lies ANTERIOR to the right kidney (large organ)?", "Liver", ["Spleen", "Stomach", "Pancreas tail"]],
    ["What lies POSTERIOR to the kidneys?", "Ribs 11 & 12", ["Ribs 6 & 8", "Liver", "Pubic symphysis"]],
    ["What sits on the superomedial pole of each kidney?", "Suprarenal gland", ["Pancreas", "Spleen", "Ureter"]],
    ["What separates the suprarenal gland from the kidney?", "A fascial septum", ["Pleura", "Diaphragm", "Nothing — they are fused"]],
    ["What lies ANTERIOR to the urinary bladder?", "Pubic symphysis", ["Rectum", "Prostate", "Small intestine"]],
    ["What lies POSTERIOR to the urinary bladder?", "Rectum", ["Pubic symphysis", "Small intestine", "Prostate"]],
    ["What lies SUPERIOR to the urinary bladder?", "Small intestine", ["Prostate", "Pubic symphysis", "Liver"]],
    ["What lies INFERIOR to the urinary bladder (male)?", "Prostate", ["Rectum", "Small intestine", "Testis"]],
    ["What lies directly SUPERIOR to the liver?", "Diaphragm", ["Right kidney", "Stomach", "Gallbladder"]],
    ["Where does the gallbladder sit relative to the liver?", "Inferior surface of the liver", ["Superior surface", "Behind the right kidney", "Inside the stomach bed"]],
    ["What lies directly ABOVE the pituitary gland?", "Optic chiasm (and hypothalamus)", ["Cerebellum", "Pons", "Sphenoid sinus floor"]],
    ["What lies INFERIOR to the pituitary?", "Sella turcica of the sphenoid", ["Optic chiasm", "Hypothalamus", "Corpus callosum"]],
    ["What lies DORSAL to the pons, overlying the 4th ventricle?", "Cerebellum", ["Thalamus", "Medulla", "Corpus callosum"]],
    ["The medulla is continuous with what at the foramen magnum?", "Spinal cord", ["Pons", "Midbrain", "Cerebellum"]],
    ["What lies medial to the RIGHT lung (unique to the right)?", "Superior vena cava (SVC) & inferior vena cava (IVC)", ["Aorta", "Esophagus", "Stomach"]],
    ["What lies medial to the LEFT lung (unique to the left)?", "Aorta & esophagus", ["Superior vena cava (SVC)", "Inferior vena cava (IVC)", "Liver"]],
    ["What structures sit beside the carina?", "Aortic arch & pulmonary trunk", ["Thyroid lobes", "Kidneys", "Suprarenal glands"]],
    ["What causes the MIDDLE esophageal constriction?", "Aortic arch & left main bronchus", ["Heart & diaphragm", "Thyroid & larynx", "Right bronchus & superior vena cava (SVC)"]],
    ["What lies POSTERIOR to the 3rd part of the duodenum?", "Aorta, inferior vena cava (IVC), vertebral column", ["Stomach", "Gallbladder", "Transverse colon"]],
    ["What lies within the C-loop of the duodenum?", "Head of the pancreas", ["Tail of the pancreas", "Spleen", "Left kidney"]],
    ["What lies ANTERIOR to the pancreas?", "Stomach", ["Left kidney", "Aorta", "Spleen"]],
    ["Where are the parathyroid glands?", "Posterior surface of the thyroid", ["Superior pole of kidney", "Sella turcica", "Anterior to trachea"]],
    ["What lies just anterior to the larynx?", "Thyroid cartilage", ["Esophagus", "Trachea", "Vertebral body C6"]],
    ["The spinal cord ends at which level (adult)?", "L1–L2", ["L4", "T12", "S2"]],
    ["Which landmark marks the L4 spine for lumbar puncture?", "Top of the iliac crest", ["Sternal angle", "Xiphoid", "9th costal cartilage"]],
    ["At which surface landmark is the carina?", "Sternal angle (T4–T5)", ["Xiphoid (T10)", "Iliac crest (L4)", "Thyroid cartilage (C4)"]],
    ["Gallbladder fundus surface marking?", "9th right costal cartilage at the midclavicular line (MCL)", ["2nd left intercostal space (ICS)", "Umbilicus", "5th left intercostal space (ICS) midclavicular line (MCL)"]],
    ["Lung lower edge at the MID-AXILLARY line?", "Rib 8", ["Rib 6", "Rib 10", "T12"]],
    ["Pleural lower limit at the MIDCLAVICULAR line?", "Rib 8", ["Rib 6", "Rib 10", "T10"]],
    ["Pleural lower limit POSTERIORLY?", "T12", ["T10", "L2", "Rib 10"]],
    ["Which ovarian attachment carries the ovarian vessels?", "Suspensory ligament", ["Ovarian ligament", "Mesovarium", "Round ligament"]],
    ["The ovarian ligament attaches the ovary to…", "The uterus (from the inferior pole)", ["The lateral pelvic wall", "The posterior broad ligament", "The bladder"]],
    ["Where does the left testicular vein drain?", "Left renal vein", ["Inferior vena cava", "Left common iliac vein", "Portal vein"]],
    ["Into which heart chamber do the venae cavae drain?", "Right atrium", ["Left atrium", "Right ventricle", "Left ventricle"]],
    ["Into which heart chamber do the pulmonary veins drain?", "Left atrium", ["Right atrium", "Left ventricle", "Right ventricle"]]
  ];

  // Short on-model labels (full names stay on the card below the ZOOM view)
  const SHORT = {
    skull: "Skull", brain: "Cerebrum", cerebellum: "Cerebellum", brainstem: "Brainstem", hypothal: "Hypothalamus", chiasm: "Optic chiasm", pituitary: "Pituitary",
    sella: "Sella turcica", spinalcord: "Spinal cord", cauda: "Cauda equina", vertebrae: "Vertebrae", larynx: "Larynx", trachea: "Trachea", thyroid: "Thyroid",
    parathyroids: "Parathyroids", esophagus: "Esophagus", rlung: "R lung", llung: "L lung", bronchi: "Bronchi", heart: "Heart", coronary: "Coronaries",
    pulmveins: "Pulm. veins", hi_wall: "Myocardium", hi_ra: "RA", hi_rv: "RV", hi_la: "LA", hi_lv: "LV", hi_tri: "Tricuspid", hi_mit: "Mitral",
    hi_pap: "Papillary m.", hi_semi: "Semilunar valves", ra_mark: "RA (R border)", lv_mark: "LV (L border)", aorta: "Aorta", svc: "SVC", ivc: "IVC",
    pulmtrunk: "Pulm. trunk", trunks: "Celiac · SMA · IMA", diaphragm: "Diaphragm", liver: "Liver", gallbladder: "Gallbladder", stomach: "Stomach",
    spleen: "Spleen", pancreas: "Pancreas", duodenum: "Duodenum", rkidney: "R kidney", rhilum: "R hilum", lkidney: "L kidney", lhilum: "L hilum",
    radrenal: "R suprarenal", ladrenal: "L suprarenal", ureters: "Ureters", smallint: "Small int.", largeint: "Colon", bladder: "Bladder",
    pubis: "Pubic symphysis", pelvis: "Iliac crest", prostate: "Prostate", testes: "Testes", vas: "Ductus deferens", uterus: "Uterus",
    ovaries: "Ovaries & tubes", appendix: "Appendix", ribs: "Ribs", ribs1112: "Ribs 11–12", clavicles: "Clavicles", sternum: "Sternum"
  };
  Object.entries(SHORT).forEach(([k, v]) => { if (S[k]) S[k].short = v; });

  // "Top 5" per organ: the relations and clues Dr. Ettarh stressed most (end-of-course review + slides)
  const TOP5 = {
    brain: ["Brainstem order, top → bottom: midbrain → pons → medulla (medulla meets the cord at the foramen magnum)", "Cerebellum sits DORSAL to the pons, over the 4th ventricle; damage → ataxia", "Corpus callosum front → back: rostrum, genu, body, splenium", "Cerebrum: gray matter OUTSIDE, white inside (the cord is the opposite)", "Cerebrospinal fluid (CSF): choroid plexus → lateral → 3rd → cerebral aqueduct → 4th → subarachnoid space"],
    pituitary: ["Sits in the sella turcica; OPTIC CHIASM directly above → tumor = bitemporal hemianopia", "Posterior lobe = NERVOUS link (tract) → releases antidiuretic hormone (ADH) + oxytocin", "Anterior lobe (adenohypophysis) = VASCULAR link (portal veins) → FLAT PiG", "Antidiuretic hormone (ADH) and oxytocin are MADE in the supraoptic + paraventricular nuclei", "Stalk injury → ↓antidiuretic hormone (ADH) → diabetes insipidus"],
    spinalcord: ["Cord ends at L1–L2 (conus medullaris); filum terminale to the coccyx", "Iliac crest = L4 → lumbar puncture at L3–L4 / L4–L5", "H-shaped GRAY inside, WHITE outside; central canal in the middle (cerebrospinal fluid, CSF)", "Posterior ramus → intrinsic back muscles + skin of the back", "Dorsal root and dorsal root ganglion are sensory only"],
    thyroid: ["TRACHEA lies directly POSTERIOR to the thyroid (the classic question)", "Esophagus is further back, behind the trachea", "H-shaped: 2 lobes + isthmus over the anterior trachea", "Parathyroids on the POSTERIOR thyroid → tetany if removed", "Calcitonin ↓Ca²⁺ · Parathyroid hormone (PTH) ↑Ca²⁺"],
    trachea: ["Trachea in FRONT, esophagus BEHIND", "Carina = split into main bronchi at the sternal angle (T4–T5)", "Right main bronchus: shorter, wider, more vertical", "C-shaped cartilage rings, open at the back", "Chest X-ray (CXR): trachea = dark midline air column"],
    esophagus: ["HEART lies directly in front → enlarged heart → difficulty swallowing", "Trachea in front (neck); vertebrae behind", "Middle constriction = aortic arch + left main bronchus", "25 cm long → nasogastric (NG) tube must pass > 25 cm", "Gastroesophageal reflux disease (GERD) damages the DISTAL esophagus"],
    heart: ["POSTERIOR = esophagus + thoracic vertebrae", "INFERIOR = diaphragm · SUPERIOR = great vessels, trachea, bronchi", "Right border = Right atrium (RA) · left border + apex = Left ventricle (LV)", "Intravenous (IV) drug → right atrium (RA) first · inhaled gas → left atrium (LA) first", "Left anterior descending artery (LAD) in the anterior interventricular sulcus = 'widowmaker' · mitral heard at 5th left intercostal space (ICS), midclavicular line (MCL)"],
    rlung: ["3 lobes, 2 fissures (horizontal + oblique)", "Medial: heart, superior vena cava (SVC), inferior vena cava (IVC)", "Lung edge rib 6 · 8 · T10 → pleura rib 8 · 10 · T12 (2-rib rule)", "9th intercostal space (ICS) mid-axillary → pleural cavity, NOT lung", "Visceral pleura covers the lung surface, into the fissures"],
    llung: ["2 lobes, 1 oblique fissure, cardiac notch, lingula", "AORTA is a medial relation of the LEFT lung only", "Medial: heart, aorta, esophagus", "Inferior: left dome of the diaphragm (fundus, spleen below)", "Costal, mediastinal, diaphragmatic = parietal pleura regions"],
    diaphragm: ["Heart sits on its central part", "Right dome → liver below · left dome → stomach fundus + spleen below", "Gastric air bubble under the LEFT dome on chest X-ray (CXR)", "Main muscle of quiet inspiration", "D in the stomach bed 'DSK PTS'"],
    liver: ["LIVER is ANTERIOR to the RIGHT kidney (not the left) and pushes it lower", "Superior = diaphragm (right dome)", "Gallbladder on its inferior surface", "Largest visceral organ, right upper quadrant", "Celiac trunk supplies it"],
    gallbladder: ["Fundus surface marking: 9th right costal cartilage at the midclavicular line (MCL)", "Under the inferior surface of the liver", "Bile duct + pancreatic duct → ampulla → 2nd part of duodenum", "Pear-shaped: fundus, body, neck", "Drains via the cystic duct"],
    stomach: ["Stomach bed 'DSK PTS': Diaphragm, Spleen, L Kidney, Pancreas, Transverse colon, L Suprarenal", "Left kidney lies BEHIND the stomach", "Fundus = dome above the cardiac notch, holds the gas bubble", "Left upper quadrant · celiac trunk", "Posterior ulcer → pancreas at risk"],
    spleen: ["Left upper quadrant, under the left dome", "Part of the stomach bed", "Anterior relation of the LEFT kidney", "Tail of the pancreas reaches it", "Celiac trunk supplies it"],
    pancreas: ["Lies BEHIND the stomach (stomach bed)", "Head inside the duodenal C-loop", "Ducts open into the 2nd part of the duodenum", "Islets: insulin ↓glucose (lack = diabetes mellitus)", "Anterior to the left kidney, aorta and inferior vena cava (IVC)"],
    duodenum: ["C-loop around the head of the pancreas", "2nd part receives the bile + pancreatic ducts", "3rd part crosses in FRONT of the aorta, inferior vena cava (IVC) and spine", "10 inches, 4 parts", "Celiac + superior mesenteric artery (SMA) supply"],
    rkidney: ["LIVER lies in front → right kidney sits LOWER", "Ribs 11 and 12 behind", "Suprarenal gland on the superomedial pole", "T12–L3", "Medulla = pyramids (loops of Henle) deep to the cortex"],
    lkidney: ["Lies BEHIND the stomach (stomach bed)", "Anterior: stomach, pancreas, spleen, intestines, NOT the liver", "Ribs 11 and 12 behind", "Higher than the right kidney", "Renal vein → inferior vena cava (IVC); left testicular vein drains into it"],
    adrenals: ["Superomedial pole of each kidney, separated by a fascial septum", "Glomerulosa = aldosterone (Na⁺/K⁺, salt)", "Fasciculata = cortisol (sugar) · reticularis = androgens (sex)", "Medulla = epinephrine + norepinephrine", "Left gland behind the stomach; right behind the liver"],
    smallint: ["Ileum: final + longest (~60%), Peyer's patches, upper pelvis", "Jejunum ~40%: plicae circulares (feathery on barium)", "Small intestine is SUPERIOR to the bladder", "No haustra (the colon has them)", "Celiac + superior mesenteric artery (SMA) supply"],
    largeint: ["Teniae coli → haustra; epiploic appendages = fat pouches on the outside", "Haustra identify the colon on contrast films", "Rectum lies POSTERIOR to the bladder", "Ascending (right) → transverse → descending (left) → sigmoid → rectum", "Superior mesenteric artery (SMA; proximal) + inferior mesenteric artery (IMA; distal colon)"],
    bladder: ["ANTERIOR = pubic symphysis", "POSTERIOR = rectum (uterus in between in females)", "SUPERIOR = small intestine", "INFERIOR = prostate (male)", "Detrusor smooth muscle; urethra 8 in (male) vs 2 in"],
    prostate: ["Directly INFERIOR to the bladder", "Prostatic urethra passes through it", "Rectum behind it", "Pubic symphysis in front", "Links the reproductive tract to the urinary tract"],
    testes: ["Hydrocele = fluid in the tunica vaginalis (glows)", "Varicocele mostly LEFT: left testicular vein → left renal vein", "Tubules → rete testis → efferent ductules → epididymis → ductus deferens", "Spermatic cord: ductus deferens, testicular artery, pampiniform plexus", "Tunica albuginea sends septa inward"],
    uterus: ["Uterus sits BETWEEN the bladder (front) and rectum (back)", "Site of implantation and gestation", "Suspensory ligament → lateral pelvic wall, carries ovarian vessels", "Ovarian ligament → uterus · mesovarium → broad ligament", "Follicle → estrogen (follicle-stimulating hormone, FSH) · corpus luteum → progesterone (luteinizing hormone, LH)"]
  };

  // "Key" label mode: only the structures you must know for each organ view (the "All" mode still shows everything)
  const KEYLAB = {
    brain: ["brain", "cerebellum", "brainstem", "pituitary"], brain_cut: ["bc_cc", "bc_genu", "bc_splen", "bc_thal", "bc_latv", "bc_v3", "bc_aq", "bc_v4", "bc_mid", "bc_pons", "bc_med", "bc_cbl", "hypothal", "pituitary"],
    pituitary: ["pituitary", "hypothal", "chiasm", "sella"], spinalcord: ["spinalcord", "cauda", "lm_fm", "lm_conus", "lm_lp", "lm_crest"],
    thyroid: ["thyroid", "parathyroids", "trachea", "esophagus"], trachea: ["trachea", "larynx", "bronchi", "esophagus", "thyroid", "lm_t4"],
    esophagus: ["esophagus", "trachea", "heart", "aorta", "vertebrae"],
    heart: ["heart", "ra_mark", "lv_mark", "esophagus", "aorta", "svc", "ivc", "diaphragm", "rr_mitral"], heart_cut: ["hi_ra", "hi_rv", "hi_la", "hi_lv", "hi_tri", "hi_mit", "hi_semi", "hi_pap"],
    rlung: ["rlung", "rr_lung", "rr_pleura", "rr_recess", "heart", "diaphragm", "liver"], llung: ["llung", "rr_lung", "rr_pleura", "rr_recess", "heart", "aorta", "diaphragm"],
    diaphragm: ["diaphragm", "heart", "liver", "stomach", "rlung", "llung"], liver: ["liver", "diaphragm", "gallbladder", "rkidney", "ivc"],
    gallbladder: ["gallbladder", "liver", "duodenum", "rr_gb"], stomach: ["stomach", "spleen", "lkidney", "pancreas", "largeint", "ladrenal", "diaphragm"],
    spleen: ["spleen", "stomach", "lkidney", "diaphragm", "largeint"], pancreas: ["pancreas", "duodenum", "stomach", "lkidney", "spleen"],
    duodenum: ["duodenum", "pancreas", "aorta", "ivc", "vertebrae"], rkidney: ["rkidney", "rhilum", "liver", "radrenal", "ribs1112", "duodenum", "lm_t12"],
    lkidney: ["lkidney", "lhilum", "stomach", "spleen", "pancreas", "ladrenal", "ribs1112", "lm_t12"], adrenals: ["radrenal", "ladrenal", "rkidney", "lkidney", "liver", "stomach"],
    smallint: ["smallint", "largeint", "bladder", "trunks"], largeint: ["largeint", "appendix", "smallint", "bladder", "trunks"],
    bladder: ["bladder", "pubis", "largeint", "smallint", "prostate", "uterus"], prostate: ["prostate", "bladder", "largeint", "pubis"],
    testes: ["testes", "vas", "prostate"], uterus: ["uterus", "ovaries", "bladder", "largeint"]
  };

  window.MBS = window.MBS || {};
  Object.assign(window.MBS, { KEYLAB, STRUCT: S, ORGANS: O, DRILL, VL, torsoR, PROFILE, TOP5 });
})();
