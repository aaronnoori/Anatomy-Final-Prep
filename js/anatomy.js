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
    hi_wall:    { name: "Myocardium: thick LV wall · thin RV wall", color: "#8c1d29", cut: true, body: false, parts: [{ g: "hiWall" }] },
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
    trunks:     { name: "Celiac · SMA · IMA (aortic trunks)", color: "#f43f5e", body: false, parts: [{ t: { pts: [[0.1, 10.45, -0.1], [0.12, 10.48, 0.12]], rad: 0.045 } }, { t: { pts: [[0.1, 10.2, -0.08], [0.1, 10.05, 0.15]], rad: 0.045 } }, { t: { pts: [[0.1, 9.6, -0.06], [0.2, 9.5, 0.1]], rad: 0.035 } }] },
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
    largeint:   { name: "Large intestine (colon)", color: "#d946ef", vc: true, parts: [{ g: "colon", pts: LI_PTS, rad: 0.15 }, { e: { p: [-0.85, 8.4, 0.2], s: [0.2, 0.18, 0.2] } }, { t: { pts: [[-0.82, 8.25, 0.25], [-0.72, 8.05, 0.3], [-0.6, 8.0, 0.32]], rad: 0.03 } }], org: "largeint" },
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

  /* Relation cards. Each rel item: [label, [structure ids to highlight]] */
  const O = {
    brain: {
      name: "Brain (cerebrum · cerebellum · brainstem)", sys: "neu", focus: ["brain", "cerebellum", "brainstem"],
      zoom: ["brain", "cerebellum", "brainstem", "hypothal", "pituitary", "chiasm", "spinalcord", "skull"],
      rel: {
        Superior: [["Skull and meninges (dura → arachnoid → pia)", ["skull"]]],
        Inferior: [["Brainstem: midbrain → pons → medulla, continuous with the spinal cord at the foramen magnum", ["brainstem", "spinalcord"]], ["Hypothalamus → pituitary (stalk) in the sella turcica", ["hypothal", "pituitary"]]],
        Posterior: [["Cerebellum: dorsal to the pons, overlying the 4th ventricle", ["cerebellum"]]],
        Anterior: [["Optic chiasm just above the pituitary", ["chiasm"]]],
        Lateral: [["Two cerebral hemispheres joined by the corpus callosum (rostrum, genu, body, splenium)", ["brain"]]]
      },
      feat: ["Cerebrum: gray cortex OUTSIDE, white matter (tracts) inside", "Diencephalon: thalamus (80%, sensory relay), hypothalamus (homeostasis), epithalamus (pineal)", "Basal nuclei: caudate, putamen, globus pallidus; limbic system = emotional brain"],
      clues: ["Sagittal MRI: identify cerebral hemisphere, corpus callosum, thalamus, cerebellum, midbrain, pons, medulla", "Cerebellar damage → ATAXIA", "CSF: choroid plexus → lateral → interventricular foramen → 3rd → cerebral aqueduct → 4th → Luschka/Magendie → subarachnoid space; blockage = hydrocephalus"]
    },
    pituitary: {
      name: "Pituitary gland (hypophysis)", sys: "end", focus: ["pituitary"],
      zoom: ["pituitary", "hypothal", "chiasm", "sella", "brainstem", "brain"],
      rel: {
        Superior: [["Hypothalamus — attached by the infundibulum (stalk); forms floor of 3rd ventricle", ["hypothal"]], ["Optic chiasm lies just above", ["chiasm"]]],
        Inferior: [["Pituitary fossa (sella turcica) of the sphenoid bone", ["sella"]]],
        Posterior: [["Near the interpeduncular fossa / brainstem", ["brainstem"]]]
      },
      feat: ["POSTERIOR lobe (neurohypophysis): NERVOUS link — hypothalamo-hypophyseal tract from supraoptic & paraventricular nuclei → releases ADH + oxytocin", "ANTERIOR lobe (adenohypophysis): VASCULAR link — hypophyseal portal system → makes FLAT PiG: FSH, LH, ACTH, TSH, PRL, GH"],
      clues: ["Tumor compresses optic chiasm → bitemporal hemianopia", "Stalk injury → ↓ADH → diabetes insipidus", "GH excess: before plates close = gigantism; after = acromegaly", "ACTH excess = Cushing disease; PRL excess = galactorrhea + amenorrhea"]
    },
    spinalcord: {
      name: "Spinal cord", sys: "neu", focus: ["spinalcord"],
      zoom: ["spinalcord", "cauda", "vertebrae", "brainstem", "pelvis"],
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
      feat: ["H-shaped: 2 lobes + isthmus overlying the anterior trachea", "Secretes T3/T4 (metabolism) and calcitonin (C cells, ↓Ca²⁺)", "Parathyroids: 2 pairs, PTH ↑Ca²⁺"],
      clues: ["'What lies behind the thyroid?' → TRACHEA (a respiratory organ, not endocrine)", "Post-thyroidectomy tetany → parathyroids removed → ↓PTH", "Graves disease: neck mass + exophthalmos; cretinism = infant hypothyroidism"]
    },
    trachea: {
      name: "Larynx & trachea", sys: "res", focus: ["trachea", "larynx"],
      zoom: ["trachea", "bronchi", "larynx", "thyroid", "esophagus", "aorta", "pulmtrunk", "rlung", "llung", "vertebrae"],
      rel: {
        Anterior: [["Thyroid isthmus (neck)", ["thyroid"]]],
        Posterior: [["ESOPHAGUS — trachea in front, esophagus behind", ["esophagus"]]],
        Superior: [["Larynx (epiglottis, vocal cords; thyroid cartilage anterior)", ["larynx"]]],
        Inferior: [["Carina at the sternal angle (T4–T5) → right & left main bronchi", ["trachea"]]],
        Lateral: [["Great vessels beside the carina: arch of aorta, pulmonary trunk", ["aorta", "pulmtrunk"]]]
      },
      feat: ["C-shaped hyaline cartilage rings + smooth muscle (prevent collapse)", "Right main bronchus: shorter, wider, more vertical", "Conducting zone: warms, humidifies, filters — no gas exchange"],
      clues: ["CXR: trachea = dark midline AIR column (cartilage & muscle don't show; air does)", "Inhaled gas reaches the nasal cavity first, then larynx → trachea"]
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
      clues: ["NG tube must go > 25 cm", "GERD damages the DISTAL esophagus", "Barium swallow: indentations from aortic arch, left bronchus, heart"]
    },
    heart: {
      name: "Heart", sys: "car", focus: ["heart", "coronary"],
      zoom: ["heart", "coronary", "ra_mark", "lv_mark", "esophagus", "diaphragm", "rlung", "llung", "aorta", "svc", "ivc", "pulmtrunk", "pulmveins", "trachea", "sternum", "vertebrae", "hi_wall", "hi_ra", "hi_rv", "hi_la", "hi_lv", "hi_tri", "hi_mit", "hi_pap", "hi_semi"],
      rel: {
        Anterior: [["Ribs and sternum", ["sternum"]]],
        Posterior: [["Thoracic vertebrae", ["vertebrae"]], ["ESOPHAGUS", ["esophagus"]]],
        Superior: [["Large arteries and veins, trachea, bronchi", ["aorta", "svc", "pulmtrunk", "trachea"]]],
        Inferior: [["Diaphragm (heart sits on its superior surface)", ["diaphragm"]]],
        Lateral: [["Right: medial surface of the right lung", ["rlung"]], ["Left: medial surface of the left lung", ["llung"]]]
      },
      feat: ["Right border = RIGHT ATRIUM; left border & apex = LEFT VENTRICLE", "Base ≠ diaphragmatic surface", "Pericardium: fibrous (outer) + serous (parietal & visceral); pericardial cavity between serous layers"],
      clues: ["IV drug (any arm vein) → RA first; inhaled gas → LA first", "CXR: heart radio-opaque (white), lungs radiolucent (black)", "Auscultation areas A, P, T, M do NOT match anatomical valve positions", "Ischemic pain refers to the left arm"]
    },
    rlung: {
      name: "Right lung", sys: "res", focus: ["rlung"],
      zoom: ["rlung", "bronchi", "heart", "svc", "ivc", "diaphragm", "liver", "trachea", "ribs"],
      rel: {
        Medial: [["Heart, superior vena cava, inferior vena cava", ["heart", "svc", "ivc"]]],
        Inferior: [["Right dome of the diaphragm (liver below it)", ["diaphragm", "liver"]]],
        Lateral: [["Ribs / chest wall, lined by costal parietal pleura", ["ribs"]]],
        Superior: [["Apex rises into the root of the neck", []]]
      },
      feat: ["3 lobes (superior, middle, inferior), 2 fissures (oblique + horizontal)", "Horizontal fissure: superior from middle lobe", "10 bronchopulmonary segments (tertiary bronchus + pulmonary artery branch)"],
      clues: ["Lung edge: MCL rib 6 · MAL rib 8 · posterior T10", "Pleura: MCL rib 8 · MAL rib 10 · posterior T12", "9th ICS mid-axillary → pleural cavity (costodiaphragmatic recess), NOT lung"]
    },
    llung: {
      name: "Left lung", sys: "res", focus: ["llung"],
      zoom: ["llung", "bronchi", "heart", "aorta", "esophagus", "diaphragm", "stomach", "spleen", "trachea", "ribs"],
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
      clues: ["CXR: identify right and left domes; gastric bubble sits under the left dome", "Part of the stomach bed (D in 'DSK PTS')"]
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
      feat: ["Largest visceral organ, right upper quadrant", "2 lobes (right, left) + bare area not covered by peritoneum", "Portal vein: SMV + IMV + splenic vein"],
      clues: ["Transverse CT: large organ anterior to the RIGHT kidney, not the left", "Coronal CT: largest organ under the right dome"]
    },
    gallbladder: {
      name: "Gallbladder", sys: "dig", focus: ["gallbladder"],
      zoom: ["gallbladder", "liver", "duodenum", "stomach", "largeint", "ribs"],
      rel: {
        Superior: [["Inferior surface of the liver", ["liver"]]],
        Medial: [["Duodenum (common bile duct → 2nd part)", ["duodenum"]]],
        Anterior: [["Surface: 9th right costal cartilage at the midclavicular line", ["ribs"]]]
      },
      feat: ["Pear-shaped: fundus, body, neck", "Stores bile; drains via the cystic duct"],
      clues: ["Fundus surface marking = 9th right costal cartilage + MCL", "Bile duct + main pancreatic duct → hepatopancreatic ampulla → 2nd part of duodenum"]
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
      clues: ["Anterior relation of the LEFT kidney", "CT: LUQ organ posterior-lateral to the stomach"]
    },
    pancreas: {
      name: "Pancreas", sys: "end", focus: ["pancreas"],
      zoom: ["pancreas", "duodenum", "stomach", "lkidney", "spleen", "aorta", "ivc", "trunks"],
      rel: {
        Anterior: [["Stomach (pancreas lies behind it, across the posterior abdominal wall)", ["stomach"]]],
        Posterior: [["Left kidney", ["lkidney"]], ["Aorta and IVC", ["aorta", "ivc"]]],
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
        Posterior: [["3rd part crosses the AORTA, IVC and vertebral column", ["aorta", "ivc", "vertebrae"]]],
        Superior: [["Pylorus of the stomach (1st part)", ["stomach"]], ["Liver and gallbladder", ["liver", "gallbladder"]]]
      },
      feat: ["10 inches, C-shaped, 4 parts: superior, descending, transverse, ascending", "Common bile duct + main pancreatic duct open into the 2nd (descending) part"],
      clues: ["Barium: C-shaped loop around the pancreatic head", "Small intestine supply: celiac + superior mesenteric"]
    },
    rkidney: {
      name: "Right kidney", sys: "uri", focus: ["rkidney", "rhilum"],
      zoom: ["rkidney", "rhilum", "liver", "radrenal", "ribs1112", "duodenum", "ivc", "ureters", "largeint", "vertebrae", "diaphragm"],
      rel: {
        Anterior: [["LIVER — also pushes the right kidney lower", ["liver"]], ["Intestines (duodenum, hepatic flexure)", ["duodenum", "largeint"]]],
        Posterior: [["Ribs 11 and 12", ["ribs1112"]]],
        Superior: [["Right suprarenal gland (superomedial), separated by a fascial septum", ["radrenal"]]],
        Medial: [["Hilum: renal vessels, renal pelvis → ureter; renal vein → IVC", ["ureters", "ivc"]]]
      },
      feat: ["Posterior abdomen T12–L3; RIGHT is lower", "Poles (superior/inferior), surfaces (anterior/posterior), borders (lateral/medial), hilum", "Cortex → medulla (pyramids → papillae) → minor calyx → major calyx → pelvis → ureter"],
      clues: ["Transverse CT: liver in front of the right kidney but not the left", "Urogram: identify poles, borders, pelvis, ureter, bladder"]
    },
    lkidney: {
      name: "Left kidney", sys: "uri", focus: ["lkidney", "lhilum"],
      zoom: ["lkidney", "lhilum", "stomach", "pancreas", "spleen", "ladrenal", "ribs1112", "largeint", "aorta", "ureters", "vertebrae", "diaphragm"],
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
      name: "Large intestine (cecum → colon → rectum)", sys: "dig", focus: ["largeint"],
      zoom: ["largeint", "smallint", "liver", "spleen", "stomach", "bladder", "trunks", "aorta"],
      rel: {
        Superior: [["Transverse colon lies below the stomach (stomach bed)", ["stomach"]], ["Hepatic flexure under the liver; splenic flexure by the spleen", ["liver", "spleen"]]],
        Posterior: [["Rectum lies POSTERIOR to the urinary bladder", ["bladder"]]],
        Medial: [["Small intestine is framed by the colon", ["smallint"]]]
      },
      feat: ["1.5 m: cecum (RLQ) + appendix → ascending (right) → transverse → descending (left) → sigmoid → rectum → anal canal", "Teniae coli + haustrations"],
      clues: ["Barium/double contrast: HAUSTRA identify colon", "Supply: SMA (proximal colon) + IMA (distal colon)"]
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
      clues: ["Follicles → estrogen (FSH); corpus luteum → progesterone (LH)", "Ovary surface smooth before puberty, scarred after repeated ovulations"]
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
    ["Name the posterior relations of the stomach (stomach bed).", "Diaphragm, spleen, L kidney, pancreas, transverse colon, L suprarenal", ["Liver, gallbladder, R kidney", "Bladder, rectum, prostate", "Heart, esophagus, aorta"]],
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
    ["What lies medial to the RIGHT lung (unique to the right)?", "SVC & IVC", ["Aorta", "Esophagus", "Stomach"]],
    ["What lies medial to the LEFT lung (unique to the left)?", "Aorta & esophagus", ["SVC", "IVC", "Liver"]],
    ["What structures sit beside the carina?", "Aortic arch & pulmonary trunk", ["Thyroid lobes", "Kidneys", "Suprarenal glands"]],
    ["What causes the MIDDLE esophageal constriction?", "Aortic arch & left main bronchus", ["Heart & diaphragm", "Thyroid & larynx", "Right bronchus & SVC"]],
    ["What lies POSTERIOR to the 3rd part of the duodenum?", "Aorta, IVC, vertebral column", ["Stomach", "Gallbladder", "Transverse colon"]],
    ["What lies within the C-loop of the duodenum?", "Head of the pancreas", ["Tail of the pancreas", "Spleen", "Left kidney"]],
    ["What lies ANTERIOR to the pancreas?", "Stomach", ["Left kidney", "Aorta", "Spleen"]],
    ["Where are the parathyroid glands?", "Posterior surface of the thyroid", ["Superior pole of kidney", "Sella turcica", "Anterior to trachea"]],
    ["What lies just anterior to the larynx?", "Thyroid cartilage", ["Esophagus", "Trachea", "Vertebral body C6"]],
    ["The spinal cord ends at which level (adult)?", "L1–L2", ["L4", "T12", "S2"]],
    ["Which landmark marks the L4 spine for lumbar puncture?", "Top of the iliac crest", ["Sternal angle", "Xiphoid", "9th costal cartilage"]],
    ["At which surface landmark is the carina?", "Sternal angle (T4–T5)", ["Xiphoid (T10)", "Iliac crest (L4)", "Thyroid cartilage (C4)"]],
    ["Gallbladder fundus surface marking?", "9th right costal cartilage at the MCL", ["2nd left ICS", "Umbilicus", "5th left ICS MCL"]],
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
    ovaries: "Ovaries & tubes", ribs: "Ribs", ribs1112: "Ribs 11–12", clavicles: "Clavicles", sternum: "Sternum"
  };
  Object.entries(SHORT).forEach(([k, v]) => { if (S[k]) S[k].short = v; });

  // "Top 5" per organ: the relations and clues Dr. Ettarh stressed most (end-of-course review + slides)
  const TOP5 = {
    brain: ["Brainstem order, top → bottom: midbrain → pons → medulla (medulla meets the cord at the foramen magnum)", "Cerebellum sits DORSAL to the pons, over the 4th ventricle; damage → ataxia", "Corpus callosum front → back: rostrum, genu, body, splenium", "Cerebrum: gray matter OUTSIDE, white inside (the cord is the opposite)", "CSF: choroid plexus → lateral → 3rd → cerebral aqueduct → 4th → subarachnoid space"],
    pituitary: ["Sits in the sella turcica; OPTIC CHIASM directly above → tumor = bitemporal hemianopia", "Posterior lobe = NERVOUS link (tract) → releases ADH + oxytocin", "Anterior lobe (adenohypophysis) = VASCULAR link (portal veins) → FLAT PiG", "ADH and oxytocin are MADE in the supraoptic + paraventricular nuclei", "Stalk injury → ↓ADH → diabetes insipidus"],
    spinalcord: ["Cord ends at L1–L2 (conus medullaris); filum terminale to the coccyx", "Iliac crest = L4 → lumbar puncture at L3–L4 / L4–L5", "H-shaped GRAY inside, WHITE outside; central canal in the middle (CSF)", "Posterior ramus → intrinsic back muscles + skin of the back", "Dorsal root and dorsal root ganglion are sensory only"],
    thyroid: ["TRACHEA lies directly POSTERIOR to the thyroid (the classic question)", "Esophagus is further back, behind the trachea", "H-shaped: 2 lobes + isthmus over the anterior trachea", "Parathyroids on the POSTERIOR thyroid → tetany if removed", "Calcitonin ↓Ca²⁺ · PTH ↑Ca²⁺"],
    trachea: ["Trachea in FRONT, esophagus BEHIND", "Carina = split into main bronchi at the sternal angle (T4–T5)", "Right main bronchus: shorter, wider, more vertical", "C-shaped cartilage rings, open at the back", "CXR: trachea = dark midline air column"],
    esophagus: ["HEART lies directly in front → enlarged heart → difficulty swallowing", "Trachea in front (neck); vertebrae behind", "Middle constriction = aortic arch + left main bronchus", "25 cm long → NG tube must pass > 25 cm", "GERD damages the DISTAL esophagus"],
    heart: ["POSTERIOR = esophagus + thoracic vertebrae", "INFERIOR = diaphragm · SUPERIOR = great vessels, trachea, bronchi", "Right border = RA · left border + apex = LV", "IV drug → RA first · inhaled gas → LA first", "LAD in the anterior interventricular sulcus = 'widowmaker' · mitral heard at 5th left ICS, MCL"],
    rlung: ["3 lobes, 2 fissures (horizontal + oblique)", "Medial: heart, SVC, IVC", "Lung edge rib 6 · 8 · T10 → pleura rib 8 · 10 · T12 (2-rib rule)", "9th ICS mid-axillary → pleural cavity, NOT lung", "Visceral pleura covers the lung surface, into the fissures"],
    llung: ["2 lobes, 1 oblique fissure, cardiac notch, lingula", "AORTA is a medial relation of the LEFT lung only", "Medial: heart, aorta, esophagus", "Inferior: left dome of the diaphragm (fundus, spleen below)", "Costal, mediastinal, diaphragmatic = parietal pleura regions"],
    diaphragm: ["Heart sits on its central part", "Right dome → liver below · left dome → stomach fundus + spleen below", "Gastric air bubble under the LEFT dome on CXR", "Main muscle of quiet inspiration", "D in the stomach bed 'DSK PTS'"],
    liver: ["LIVER is ANTERIOR to the RIGHT kidney (not the left) and pushes it lower", "Superior = diaphragm (right dome)", "Gallbladder on its inferior surface", "Largest visceral organ, right upper quadrant", "Celiac trunk supplies it"],
    gallbladder: ["Fundus surface marking: 9th right costal cartilage at the MCL", "Under the inferior surface of the liver", "Bile duct + pancreatic duct → ampulla → 2nd part of duodenum", "Pear-shaped: fundus, body, neck", "Drains via the cystic duct"],
    stomach: ["Stomach bed 'DSK PTS': Diaphragm, Spleen, L Kidney, Pancreas, Transverse colon, L Suprarenal", "Left kidney lies BEHIND the stomach", "Fundus = dome above the cardiac notch, holds the gas bubble", "Left upper quadrant · celiac trunk", "Posterior ulcer → pancreas at risk"],
    spleen: ["Left upper quadrant, under the left dome", "Part of the stomach bed", "Anterior relation of the LEFT kidney", "Tail of the pancreas reaches it", "Celiac trunk supplies it"],
    pancreas: ["Lies BEHIND the stomach (stomach bed)", "Head inside the duodenal C-loop", "Ducts open into the 2nd part of the duodenum", "Islets: insulin ↓glucose (lack = diabetes mellitus)", "Anterior to the left kidney, aorta and IVC"],
    duodenum: ["C-loop around the head of the pancreas", "2nd part receives the bile + pancreatic ducts", "3rd part crosses in FRONT of the aorta, IVC and spine", "10 inches, 4 parts", "Celiac + SMA supply"],
    rkidney: ["LIVER lies in front → right kidney sits LOWER", "Ribs 11 and 12 behind", "Suprarenal gland on the superomedial pole", "T12–L3", "Medulla = pyramids (loops of Henle) deep to the cortex"],
    lkidney: ["Lies BEHIND the stomach (stomach bed)", "Anterior: stomach, pancreas, spleen, intestines, NOT the liver", "Ribs 11 and 12 behind", "Higher than the right kidney", "Renal vein → IVC; left testicular vein drains into it"],
    adrenals: ["Superomedial pole of each kidney, separated by a fascial septum", "Glomerulosa = aldosterone (Na⁺/K⁺, salt)", "Fasciculata = cortisol (sugar) · reticularis = androgens (sex)", "Medulla = epinephrine + norepinephrine", "Left gland behind the stomach; right behind the liver"],
    smallint: ["Ileum: final + longest (~60%), Peyer's patches, upper pelvis", "Jejunum ~40%: plicae circulares (feathery on barium)", "Small intestine is SUPERIOR to the bladder", "No haustra (the colon has them)", "Celiac + SMA supply"],
    largeint: ["Teniae coli → haustra; epiploic appendages = fat pouches on the outside", "Haustra identify the colon on contrast films", "Rectum lies POSTERIOR to the bladder", "Ascending (right) → transverse → descending (left) → sigmoid → rectum", "SMA (proximal) + IMA (distal colon)"],
    bladder: ["ANTERIOR = pubic symphysis", "POSTERIOR = rectum (uterus in between in females)", "SUPERIOR = small intestine", "INFERIOR = prostate (male)", "Detrusor smooth muscle; urethra 8 in (male) vs 2 in"],
    prostate: ["Directly INFERIOR to the bladder", "Prostatic urethra passes through it", "Rectum behind it", "Pubic symphysis in front", "Links the reproductive tract to the urinary tract"],
    testes: ["Hydrocele = fluid in the tunica vaginalis (glows)", "Varicocele mostly LEFT: left testicular vein → left renal vein", "Tubules → rete testis → efferent ductules → epididymis → ductus deferens", "Spermatic cord: ductus deferens, testicular artery, pampiniform plexus", "Tunica albuginea sends septa inward"],
    uterus: ["Uterus sits BETWEEN the bladder (front) and rectum (back)", "Site of implantation and gestation", "Suspensory ligament → lateral pelvic wall, carries ovarian vessels", "Ovarian ligament → uterus · mesovarium → broad ligament", "Follicle → estrogen (FSH) · corpus luteum → progesterone (LH)"]
  };

  window.MBS = window.MBS || {};
  Object.assign(window.MBS, { STRUCT: S, ORGANS: O, DRILL, VL, torsoR, PROFILE, TOP5 });
})();
