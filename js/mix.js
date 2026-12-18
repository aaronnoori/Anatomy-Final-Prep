/* Mix & Match: active-recall drills by lecture.
   Modes: Name it (unlabeled 3D, typed) · Neighbors (typed relations) · Film → 3D (tap the same structure)
          · Match pairs (tap or drag) · Rib levels (typed) · Tricky pairs (pick one) · Weak spots (due misses).
   Every graded item feeds the shared spaced "Weak spots" queue (M.Review, ids "mx:<key>"). */
(function () {
  const M = window.MBS; const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const S = M.STRUCT, O = M.ORGANS;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const LECS = ["mus", "car", "uri", "dig", "res", "neu", "end"];
  const short = (k) => (O[k] ? O[k].name.split(" (")[0] : k);

  /* ---------- answer matching (typo-tolerant) ---------- */
  const STOP = new Set(["the", "of", "and", "gland", "glands", "a", "an", "its", "to"]);
  function norm(s) {
    return String(s).toLowerCase().replace(/œ/g, "oe").replace(/[^a-z0-9]+/g, " ").split(" ").filter((w) => w && !STOP.has(w))
      .map((w) => (w.length > 4 && /[^s]s$/.test(w) ? w.slice(0, -1) : w)).join(" ");
  }
  function lev(a, b) {
    if (a === b) return 0; const m = a.length, n = b.length; if (!m || !n) return m || n;
    let p = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
    return p[n];
  }
  const tol = (n) => (n <= 4 ? 0 : n <= 7 ? 1 : 2);
  const close = (x, a) => x && a && (x === a || lev(x, a) <= tol(a.length));
  const HAS_SIDE = /\b(right|left)\b/, noSide = (a) => a.replace(/\b(right|left)\b/g, " ").replace(/\s+/g, " ").trim();
  const ALIAS = {
    skull: ["skull"], brain: ["cerebrum", "brain", "cerebral hemisphere", "cerebral hemispheres", "cerebral cortex"], cerebellum: ["cerebellum"],
    brainstem: ["brainstem", "brain stem", "pons", "medulla", "medulla oblongata", "midbrain"], hypothal: ["hypothalamus"], chiasm: ["optic chiasm", "chiasm"],
    pituitary: ["pituitary", "hypophysis", "pituitary gland"], sella: ["sella turcica", "sella", "sphenoid"], spinalcord: ["spinal cord", "cord"],
    cauda: ["cauda equina", "filum terminale", "filum"], vertebrae: ["vertebral column", "vertebrae", "vertebra", "spine", "thoracic vertebrae", "lumbar vertebrae", "vertebral bodies"],
    larynx: ["larynx", "voice box", "thyroid cartilage", "cricoid", "cricoid cartilage"], trachea: ["trachea", "windpipe"], thyroid: ["thyroid", "thyroid gland"],
    parathyroids: ["parathyroid", "parathyroids", "parathyroid glands"], esophagus: ["esophagus", "oesophagus"], rlung: ["right lung"], llung: ["left lung"],
    bronchi: ["bronchi", "bronchus", "main bronchi", "main bronchus", "bronchial tree"], heart: ["heart"], coronary: ["coronary arteries", "coronary artery", "coronaries", "coronary vessels", "lad", "cardiac veins"],
    pulmveins: ["pulmonary veins", "pulmonary vein"], ra_mark: ["right atrium", "ra"], lv_mark: ["left ventricle", "lv", "apex"],
    aorta: ["aorta", "aortic arch", "arch of aorta", "descending aorta", "abdominal aorta"], svc: ["superior vena cava", "svc"], ivc: ["inferior vena cava", "ivc"],
    pulmtrunk: ["pulmonary trunk", "pulmonary artery", "pulmonary arteries"], trunks: ["celiac trunk", "celiac", "superior mesenteric artery", "sma", "inferior mesenteric artery", "ima", "aortic trunks", "celiac sma ima"],
    diaphragm: ["diaphragm"], liver: ["liver"], gallbladder: ["gallbladder", "gall bladder"], stomach: ["stomach"], spleen: ["spleen"], pancreas: ["pancreas"], duodenum: ["duodenum"],
    rkidney: ["right kidney"], lkidney: ["left kidney"], rhilum: ["right renal hilum", "right hilum", "right renal pelvis"], lhilum: ["left renal hilum", "left hilum", "left renal pelvis"],
    radrenal: ["right suprarenal", "right adrenal", "right suprarenal gland", "right adrenal gland"], ladrenal: ["left suprarenal", "left adrenal", "left suprarenal gland", "left adrenal gland"],
    ureters: ["ureter", "ureters"], appendix: ["appendix", "vermiform appendix"], smallint: ["small intestine", "small bowel", "jejunum", "ileum", "jejunum ileum"], largeint: ["large intestine", "colon", "large bowel", "transverse colon"],
    bladder: ["bladder", "urinary bladder"], pubis: ["pubic symphysis", "pubis", "symphysis pubis", "pubic bone"], pelvis: ["iliac crest", "iliac crests", "ilium", "pelvis"],
    prostate: ["prostate", "prostate gland"], testes: ["testis", "testes", "testicle", "testicles"], vas: ["ductus deferens", "vas deferens", "spermatic cord", "vas"],
    uterus: ["uterus", "womb"], ovaries: ["ovary", "ovaries", "uterine tube", "uterine tubes", "fallopian tube"], ribs: ["ribs", "rib", "rib cage", "chest wall"],
    ribs1112: ["ribs 11 12", "ribs 11 and 12", "rib 11 12", "11th 12th ribs", "floating ribs", "rib 12", "rib 11"], clavicles: ["clavicle", "clavicles"], sternum: ["sternum"]
  };
  const names = (id) => ALIAS[id] || (S[id] ? S[id].name.split(/[(&·/]/)[0].split("→")[0].trim().toLowerCase().split(/\s*,\s*/) : [id]);
  // phrases inside relation text ("Thoracic vertebrae, ESOPHAGUS (behind)") → accepted answers
  const phrases = (txt) => String(txt).replace(/\([^)]*\)/g, ",").split(/,|;|·|\/|\+| and | or |:|→/i).map((x) => x.trim()).filter((x) => norm(x).length >= 4);
  // returns "ok" | "side" (right structure, side missing) | "no"
  function judge(input, answers) {
    const n = norm(input); if (n.length < 2) return "no";
    const A = answers.map(norm).filter(Boolean);
    if (A.some((a) => close(n, a))) return "ok";
    if (!HAS_SIDE.test(n) && A.some((a) => HAS_SIDE.test(a) && close(n, noSide(a)))) return "side";
    return "no";
  }

  /* ---------- content (all checked against the lecture slides, the review transcript and the bank's rationales) ---------- */
  // Name it: [structure, organ view] by lecture
  const NAME = {
    car: [["heart", "heart"], ["coronary", "heart"], ["ra_mark", "heart"], ["lv_mark", "heart"], ["aorta", "heart"], ["svc", "heart"], ["ivc", "heart"], ["pulmtrunk", "heart"], ["pulmveins", "heart"]],
    uri: [["rkidney", "rkidney"], ["lkidney", "lkidney"], ["rhilum", "rkidney"], ["ureters", "bladder"], ["bladder", "bladder"], ["ribs1112", "rkidney"], ["pubis", "bladder"]],
    dig: [["esophagus", "esophagus"], ["liver", "liver"], ["gallbladder", "gallbladder"], ["stomach", "stomach"], ["spleen", "spleen"], ["duodenum", "duodenum"], ["smallint", "smallint"], ["largeint", "largeint"], ["appendix", "largeint"], ["trunks", "stomach"], ["pancreas", "duodenum"]],
    res: [["trachea", "trachea"], ["larynx", "trachea"], ["bronchi", "rlung"], ["rlung", "rlung"], ["llung", "llung"], ["diaphragm", "diaphragm"], ["ribs", "rlung"]],
    neu: [["brain", "brain"], ["cerebellum", "brain"], ["brainstem", "brain"], ["spinalcord", "spinalcord"], ["cauda", "spinalcord"], ["vertebrae", "spinalcord"], ["hypothal", "pituitary"], ["chiasm", "pituitary"], ["pelvis", "spinalcord"]],
    end: [["pituitary", "pituitary"], ["sella", "pituitary"], ["thyroid", "thyroid"], ["parathyroids", "thyroid"], ["radrenal", "adrenals"], ["ladrenal", "adrenals"], ["pancreas", "pancreas"], ["prostate", "prostate"], ["testes", "testes"], ["vas", "testes"], ["uterus", "uterus"], ["ovaries", "uterus"]]
  };
  // Film → 3D: [lecture, film, hot region, organ view, accepted structure ids]
  const FILM3D = [
    ["res", "cxr", "trachea", "trachea", ["trachea"]], ["res", "cxr", "carina", "trachea", ["trachea", "bronchi"]], ["res", "cxr", "rlung", "rlung", ["rlung"]], ["res", "cxr", "llung", "llung", ["llung"]],
    ["res", "cxr", "rdome", "diaphragm", ["diaphragm"]], ["car", "cxr", "aknob", "heart", ["aorta"]], ["car", "cxr", "rborder", "heart", ["ra_mark", "heart"]], ["car", "cxr", "lborder", "heart", ["lv_mark", "heart"]],
    ["dig", "cxr", "gas", "stomach", ["stomach"]], ["dig", "swallow", "eso", "esophagus", ["esophagus"]], ["car", "swallow", "arch", "esophagus", ["aorta"]], ["car", "swallow", "heart", "esophagus", ["heart"]],
    ["dig", "gi", "stomach", "stomach", ["stomach"]], ["dig", "gi", "duod", "duodenum", ["duodenum"]], ["dig", "gi", "jej", "smallint", ["smallint"]], ["dig", "gi", "ileum", "smallint", ["smallint"]],
    ["dig", "gi", "trans", "smallint", ["largeint"]], ["dig", "gi", "asc", "smallint", ["largeint"]], ["dig", "gi", "desc", "smallint", ["largeint"]],
    ["dig", "ct", "liver", "liver", ["liver"]], ["dig", "ct", "gb", "gallbladder", ["gallbladder"]], ["dig", "ct", "stomach", "stomach", ["stomach"]], ["dig", "ct", "spleen", "spleen", ["spleen"]],
    ["end", "ct", "panc", "pancreas", ["pancreas"]], ["uri", "ct", "rk", "liver", ["rkidney"]], ["uri", "ct", "lk", "lkidney", ["lkidney", "lhilum"]], ["car", "ct", "aorta", "pancreas", ["aorta"]], ["car", "ct", "ivc", "pancreas", ["ivc"]],
    ["uri", "ivu", "rup", "rkidney", ["rkidney", "rhilum"]], ["uri", "ivu", "lk", "lkidney", ["lkidney", "lhilum"]], ["uri", "ivu", "ureter", "bladder", ["ureters"]], ["uri", "ivu", "bladder", "bladder", ["bladder"]],
    ["uri", "ivu", "ribs", "rkidney", ["ribs1112"]], ["neu", "ivu", "crest", "spinalcord", ["pelvis"]],
    ["neu", "mri", "cereb", "brain", ["brain"]], ["neu", "mri", "cbl", "brain", ["cerebellum"]], ["neu", "mri", "pons", "brain", ["brainstem"]], ["neu", "mri", "med", "brain", ["brainstem"]],
    ["neu", "mri", "cord", "brain", ["spinalcord"]], ["end", "mri", "pit", "pituitary", ["pituitary"]], ["neu", "mri", "hypo", "pituitary", ["hypothal"]]
  ];
  // Match pairs: [id, lecture, title, [[left, right], ...]]
  const PAIRS = [
    ["contract", "mus", "Suitcase contractions", [["Isometric", "Too heavy: tension, no length change"], ["Concentric", "Lifting it: muscle shortens"], ["Eccentric", "Lowering it: muscle lengthens"]]],
    ["attach", "mus", "Attachments", [["Tendon", "Cord: muscle to bone"], ["Aponeurosis", "Broad flat sheet"], ["Ligament", "Bone to bone"], ["Neuromuscular junction", "Nerve meets muscle"]]],
    ["mtypes", "mus", "Muscle types", [["Skeletal", "Striated, voluntary"], ["Cardiac", "Striated, involuntary"], ["Smooth", "Non-striated, involuntary"]]],
    ["valves", "car", "Valves", [["Tricuspid", "Right atrium (RA) → right ventricle (RV)"], ["Mitral", "Left atrium (LA) → left ventricle (LV)"], ["Pulmonary valve", "Right ventricle (RV) → pulmonary trunk"], ["Aortic valve", "Left ventricle (LV) → aorta"], ["Mitral (heard)", "Apex: 5th left intercostal space (ICS), midclavicular line (MCL)"]]],
    ["heartrel", "car", "Heart relations & borders", [["Posterior", "Esophagus, vertebrae"], ["Inferior", "Diaphragm"], ["Anterior", "Sternum, ribs"], ["Right border", "Right atrium"], ["Left border + apex", "Left ventricle"]]],
    ["firsts", "car", "First chamber reached", [["Intravenous (IV) drug in an arm vein", "Right atrium"], ["Inhaled gas (pulmonary veins)", "Left atrium"], ["Coronary sinus drains to", "Right atrium "], ["Left anterior descending artery (LAD) lies in", "Anterior interventricular sulcus"]]],
    ["bladrel", "uri", "Bladder relations", [["Anterior", "Pubic symphysis"], ["Posterior", "Rectum"], ["Superior", "Small intestine"], ["Inferior (male)", "Prostate"]]],
    ["kidflow", "uri", "Kidney inside out", [["Renal pyramids", "Loops of Henle, collecting ducts"], ["Papilla", "Drains into a minor calyx"], ["Minor calyx", "Joins a major calyx"], ["Major calyx", "Joins the renal pelvis"], ["Renal pelvis", "Continues as the ureter"]]],
    ["kidrel", "uri", "Kidney facts", [["Right kidney sits lower", "Liver above it"], ["Behind both kidneys", "Ribs 11 and 12"], ["Kidney span", "T12–L3"], ["Suprarenal gland", "Superomedial pole"]]],
    ["supply", "dig", "Blood supply (3 trunks)", [["Stomach", "Celiac"], ["Small intestine", "Celiac + superior mesenteric artery (SMA)"], ["Large intestine", "Superior mesenteric artery (SMA) + inferior mesenteric artery (IMA)"]]],
    ["gut", "dig", "Spot the gut segment", [["Haustra", "Colon"], ["Plicae circulares", "Jejunum"], ["Peyer's patches", "Ileum"], ["Gas bubble on chest X-ray (CXR)", "Stomach fundus"], ["Ducts open here", "2nd part of duodenum"]]],
    ["digland", "dig", "Landmarks", [["Gallbladder fundus", "9th right costal cartilage, midclavicular line (MCL)"], ["3rd part of duodenum", "Crosses aorta, inferior vena cava (IVC), spine"], ["Esophagus middle constriction", "Aortic arch + left main bronchus"], ["Stomach bed", "DSK PTS"]]],
    ["pleura", "res", "Pleural collections", [["Pneumothorax", "Air"], ["Hydrothorax", "Fluid"], ["Hemothorax", "Blood"], ["9th intercostal space (ICS) mid-axillary", "Costodiaphragmatic recess"]]],
    ["lungs", "res", "Lungs & airway", [["Right lung", "3 lobes, 2 fissures"], ["Left lung", "2 lobes, lingula"], ["Right main bronchus", "Shorter, wider, vertical"], ["Carina", "Sternal angle, T4–T5"], ["Visceral pleura", "On the lung surface"]]],
    ["csf", "neu", "Cerebrospinal fluid (CSF) route", [["Choroid plexus", "Makes cerebrospinal fluid (CSF)"], ["Interventricular foramen", "Lateral → 3rd ventricle"], ["Cerebral aqueduct", "3rd → 4th ventricle"], ["Luschka + Magendie", "4th → subarachnoid space"], ["Blocked flow", "Hydrocephalus"]]],
    ["stem", "neu", "Brainstem & cord", [["Midbrain", "Cerebral peduncles, colliculi"], ["Pons", "Anterior bulge"], ["Medulla", "Pyramids, olives"], ["Conus medullaris", "L1–L2"], ["Lumbar puncture", "L3–L4"]]],
    ["rami", "neu", "Spinal nerve parts", [["Posterior ramus", "Intrinsic back muscles"], ["Anterior ramus", "Front of trunk, limbs"], ["Dorsal root", "Purely sensory"], ["Central canal", "Cerebrospinal fluid (CSF) channel in the cord"]]],
    ["adrenal", "end", "Adrenal zones", [["Zona glomerulosa", "Aldosterone (salt)"], ["Zona fasciculata", "Cortisol (sugar)"], ["Zona reticularis", "Androgens (sex)"], ["Medulla", "Epinephrine"]]],
    ["pit", "end", "Pituitary", [["Posterior lobe", "Antidiuretic hormone (ADH), oxytocin"], ["Nervous link", "Hypothalamo-hypophyseal tract"], ["Anterior lobe", "Glandular tissue"], ["Sits in", "Sella turcica"], ["Above it", "Optic chiasm"]]],
    ["disorders", "end", "Disorders", [["Growth hormone (GH) excess before plates close", "Gigantism"], ["Growth hormone (GH) excess in an adult", "Acromegaly"], ["Excess adrenocorticotropic hormone (ACTH)", "Cushing disease"], ["Parathyroids removed", "Low Ca²⁺, tetany"], ["Fluid in tunica vaginalis", "Hydrocele"]]],
    ["hormones", "end", "Hormone jobs", [["Calcitonin", "Lowers blood Ca²⁺"], ["Parathyroid hormone (PTH)", "Raises blood Ca²⁺"], ["Insulin", "Lowers blood glucose"], ["Antidiuretic hormone (ADH)", "Water reabsorption"]]]
  ];
  // Rib & vertebral levels: [id, lecture, question, default prefix, need[], allowed[], shown answer]
  const RIBS = [
    ["lmcl", "res", "Lower edge of the LUNG at the midclavicular line: which rib?", "", ["6"], ["6"], "Rib 6"],
    ["lmal", "res", "Lower edge of the LUNG at the mid-axillary line: which rib?", "", ["8"], ["8"], "Rib 8"],
    ["lpos", "res", "Lower edge of the LUNG posteriorly: which vertebra?", "t", ["t10"], ["t10"], "T10"],
    ["pmcl", "res", "Lower edge of the PLEURA at the midclavicular line: which rib?", "", ["8"], ["8"], "Rib 8"],
    ["pmal", "res", "Lower edge of the PLEURA at the mid-axillary line: which rib?", "", ["10"], ["10"], "Rib 10"],
    ["ppos", "res", "Lower edge of the PLEURA posteriorly: which vertebra?", "t", ["t12"], ["t12"], "T12"],
    ["carina", "res", "Carina (tracheal bifurcation): which vertebral level?", "t", ["t4", "t5"], ["t4", "t5"], "T4–T5 (sternal angle)"],
    ["kid", "uri", "Kidneys extend between which vertebrae?", "t", ["t12", "l3"], ["t12", "l3"], "T12–L3"],
    ["kribs", "uri", "Which two ribs lie behind the kidneys?", "", ["11", "12"], ["11", "12"], "Ribs 11 and 12"],
    ["gb", "dig", "Gallbladder fundus at the midclavicular line: which right costal cartilage?", "", ["9"], ["9"], "9th right costal cartilage"],
    ["mitral", "car", "Mitral valve is best heard at the apex: which left intercostal space (midclavicular line, MCL)?", "", ["5"], ["5"], "5th left intercostal space (ICS), midclavicular line"],
    ["conus", "neu", "Conus medullaris (end of the cord): which vertebral level?", "l", ["l1", "l2"], ["l1", "l2"], "L1–L2"],
    ["lp", "neu", "Lumbar puncture needle goes between which vertebrae?", "l", ["l3", "l4"], ["l3", "l4"], "L3–L4"],
    ["crest", "neu", "A line across the iliac crests marks which vertebra?", "l", ["l4"], ["l4"], "L4"]
  ];
  // Tricky pairs: [id, lecture, title, options, [[clue, answer], ...]]
  const TRICKY = [
    ["tal", "mus", "Tendon · aponeurosis · ligament", ["Tendon", "Aponeurosis", "Ligament"], [["Cord-like collagen band from muscle to bone", "Tendon"], ["Broad flat sheet that attaches a flat muscle", "Aponeurosis"], ["Joins bone to bone", "Ligament"]]],
    ["ce", "mus", "Isometric · concentric · eccentric", ["Isometric", "Concentric", "Eccentric"], [["Lowering the suitcase to the ground", "Eccentric"], ["Lifting the suitcase off the floor", "Concentric"], ["Suitcase too heavy to move", "Isometric"], ["Muscle lengthens under tension", "Eccentric"], ["Muscle shortens", "Concentric"]]],
    ["mt", "car", "Mitral · tricuspid", ["Mitral", "Tricuspid"], [["Between left atrium and left ventricle", "Mitral"], ["Between right atrium and right ventricle", "Tricuspid"], ["Also called bicuspid", "Mitral"], ["Best heard at the apex (5th left intercostal space (ICS), midclavicular line (MCL))", "Mitral"]]],
    ["peri", "car", "Visceral · parietal serous pericardium", ["Visceral serous", "Parietal serous", "Fibrous"], [["Lies on the heart surface", "Visceral serous"], ["Lines the inside of the fibrous sac", "Parietal serous"], ["Tough outermost layer", "Fibrous"]]],
    ["border", "car", "Right atrium · left ventricle on chest X-ray (CXR)", ["Right atrium", "Left ventricle"], [["Right heart border", "Right atrium"], ["Left heart border", "Left ventricle"], ["Apex", "Left ventricle"], ["First chamber an arm-vein drug reaches", "Right atrium"]]],
    ["calyx", "uri", "Minor · major calyx", ["Minor calyx", "Major calyx"], [["Receives urine from a renal papilla", "Minor calyx"], ["Empties into the renal pelvis", "Major calyx"]]],
    ["rlk", "uri", "Right · left kidney", ["Right kidney", "Left kidney"], [["Sits lower", "Right kidney"], ["Liver lies in front of it", "Right kidney"], ["Stomach and spleen lie in front of it", "Left kidney"], ["Its renal vein receives the testicular vein", "Left kidney"]]],
    ["ji", "dig", "Jejunum · ileum", ["Jejunum", "Ileum"], [["~40% of the small intestine", "Jejunum"], ["Final and longest part (~60%)", "Ileum"], ["Most Peyer's patches", "Ileum"], ["Feathery plicae on barium", "Jejunum"], ["Lies in the upper pelvis", "Ileum"]]],
    ["colon", "dig", "Haustra · teniae coli · epiploic appendages", ["Haustra", "Teniae coli", "Epiploic appendages"], [["Sacculations of the colon wall", "Haustra"], ["Three longitudinal muscle bands", "Teniae coli"], ["Fat-filled pouches on the outer surface", "Epiploic appendages"]]],
    ["sl", "dig", "Small · large intestine", ["Small intestine", "Large intestine"], [["Has haustra on contrast films", "Large intestine"], ["Plicae circulares, no haustra", "Small intestine"], ["Supplied by superior mesenteric artery (SMA) + inferior mesenteric artery (IMA)", "Large intestine"], ["Supplied by celiac + superior mesenteric artery (SMA)", "Small intestine"]]],
    ["pleura", "res", "Visceral · parietal pleura", ["Visceral pleura", "Parietal pleura"], [["Adheres to the lung, dips into fissures", "Visceral pleura"], ["Costal, cervical, diaphragmatic, mediastinal parts", "Parietal pleura"], ["Covers the diaphragmatic surface of the lung", "Visceral pleura"], ["Reflection lines: rib 8 midclavicular line (MCL), rib 10 mid-axillary line (MAL), T12", "Parietal pleura"]]],
    ["rll", "res", "Right · left lung", ["Right lung", "Left lung"], [["3 lobes, 2 fissures", "Right lung"], ["Lingula and cardiac notch", "Left lung"], ["Horizontal fissure", "Right lung"], ["Aortic arch on its medial surface", "Left lung"]]],
    ["bron", "res", "Right · left main bronchus", ["Right main bronchus", "Left main bronchus"], [["Shorter, wider, more vertical", "Right main bronchus"], ["Where an aspirated object usually lodges", "Right main bronchus"], ["Longer and more horizontal", "Left main bronchus"]]],
    ["drpr", "neu", "Dorsal root · posterior ramus · anterior ramus", ["Dorsal root", "Posterior ramus", "Anterior ramus"], [["Purely sensory, carries the ganglion", "Dorsal root"], ["Intrinsic back muscles + skin of the back", "Posterior ramus"], ["Front and side of the trunk, the limbs", "Anterior ramus"]]],
    ["canal", "neu", "Aqueduct · interventricular foramen · central canal", ["Cerebral aqueduct", "Interventricular foramen", "Central canal"], [["3rd → 4th ventricle", "Cerebral aqueduct"], ["Lateral → 3rd ventricle", "Interventricular foramen"], ["Cerebrospinal fluid (CSF) channel inside the spinal cord", "Central canal"]]],
    ["conus", "neu", "Conus medullaris · filum terminale", ["Conus medullaris", "Filum terminale"], [["Tapered end of the cord at L1–L2", "Conus medullaris"], ["Anchors the cord below", "Filum terminale"]]],
    ["cc", "neu", "Genu · splenium", ["Genu", "Splenium"], [["Anterior bend of the corpus callosum", "Genu"], ["Thick posterior end of the corpus callosum", "Splenium"]]],
    ["ga", "end", "Gigantism · acromegaly", ["Gigantism", "Acromegaly"], [["Excess growth hormone (GH) before the growth plates close", "Gigantism"], ["Excess growth hormone (GH) in an adult: hands, jaw, feet enlarge", "Acromegaly"]]],
    ["ca", "end", "Cushing · Addison", ["Cushing disease", "Addison disease"], [["Too much cortisol (excess adrenocorticotropic hormone (ACTH))", "Cushing disease"], ["Too little cortisol", "Addison disease"]]],
    ["hyp", "end", "Adenohypophysis · neurohypophysis", ["Adenohypophysis", "Neurohypophysis"], [["Glandular tissue (anterior lobe)", "Adenohypophysis"], ["Nerve tissue; releases antidiuretic hormone (ADH) and oxytocin", "Neurohypophysis"], ["Linked by the hypothalamo-hypophyseal tract", "Neurohypophysis"], ["Makes growth hormone (GH), adrenocorticotropic hormone (ACTH), thyroid-stimulating hormone (TSH), prolactin", "Adenohypophysis"]]],
    ["cpth", "end", "Calcitonin · Parathyroid hormone (PTH)", ["Calcitonin", "Parathyroid hormone (PTH)"], [["Lowers blood Ca²⁺", "Calcitonin"], ["Raises blood Ca²⁺", "Parathyroid hormone (PTH)"], ["Lost after the parathyroids are removed → tetany", "Parathyroid hormone (PTH)"], ["Made by the thyroid", "Calcitonin"]]],
    ["zone", "end", "Glomerulosa · fasciculata · reticularis", ["Glomerulosa", "Fasciculata", "Reticularis"], [["Aldosterone (salt)", "Glomerulosa"], ["Cortisol (sugar)", "Fasciculata"], ["Androgens (sex)", "Reticularis"], ["Outermost cortical zone", "Glomerulosa"]]],
    ["tun", "end", "Tunica vaginalis · tunica albuginea", ["Tunica vaginalis", "Tunica albuginea"], [["Fluid here = hydrocele", "Tunica vaginalis"], ["Fibrous capsule that sends in septa", "Tunica albuginea"]]],
    ["hh", "end", "Hydrocele · hematocele", ["Hydrocele", "Hematocele"], [["Glows when a light is shone through", "Hydrocele"], ["Blood around the testis", "Hematocele"]]]
  ];

  /* ---------- item catalogue ---------- */
  const ITEMS = {}; // key → { mode, lec, ... }
  Object.entries(NAME).forEach(([lec, arr]) => arr.forEach(([sid, org]) => { if (S[sid] && O[org]) ITEMS["nm:" + sid] = { mode: "name", lec, sid, org }; }));
  Object.entries(O).forEach(([k, o]) => Object.entries(o.rel || {}).forEach(([dir, list]) => {
    const ent = list.filter((e) => e[1] && e[1].length); if (!ent.length) return;
    ITEMS["nb:" + k + ":" + dir] = { mode: "nb", lec: o.sys, org: k, dir, list };
  }));
  FILM3D.forEach(([lec, film, hot, org, ok]) => { const f = M.Imaging && M.Imaging.FILMS[film]; if (f && f.hot.some((h) => h[0] === hot) && O[org]) ITEMS["fm:" + film + ":" + hot] = { mode: "film", lec, film, hot, org, ok }; });
  PAIRS.forEach(([id, lec, title, pairs]) => (ITEMS["pr:" + id] = { mode: "pairs", lec, title, pairs }));
  const RIB3D = { lmcl: "rlung", lmal: "rlung", lpos: "rlung", pmcl: "rlung", pmal: "rlung", ppos: "rlung", carina: "trachea", kid: "rkidney", kribs: "rkidney", gb: "gallbladder", mitral: "heart", conus: "spinalcord", lp: "spinalcord", crest: "spinalcord" };
  RIBS.forEach(([id, lec, q, pre, need, allow, show]) => (ITEMS["rb:" + id] = { mode: "ribs", lec, q, pre, need, allow, show, org: RIB3D[id], via3d: true }));
  TRICKY.forEach(([id, lec, title, opts, clues]) => clues.forEach((c, i) => (ITEMS["tp:" + id + ":" + i] = { mode: "tricky", lec, title, opts, clue: c[0], ans: c[1] })));

  const MODES = [["mixed", "Mixed"], ["name", "Name it"], ["nb", "Neighbors"], ["film", "Film → 3D"], ["pairs", "Match pairs"], ["ribs", "Rib levels"], ["tricky", "Tricky pairs"], ["weak", "⟳ Weak spots"]];
  const MODE_W = { name: 3, nb: 3, film: 2, pairs: 1.5, ribs: 1, tricky: 2 };
  const is3D = (m) => m === "name" || m === "nb" || m === "film";

  /* ---------- state ---------- */
  const KEY = "mbs5130.mix";
  const st = { lec: "all", mode: "mixed", cur: null, done: false, sess: [0, 0], last: [], inited: false, focusOrg: null };
  let stats = {}; try { stats = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  stats.n = stats.n || 0; stats.ok = stats.ok || 0; stats.by = stats.by || {};
  const saveStats = () => { try { localStorage.setItem(KEY, JSON.stringify(stats)); } catch (e) {} };
  function grade(key, ok) {
    st.sess[1]++; if (ok) st.sess[0]++; stats.n++; if (ok) stats.ok++;
    const m = ITEMS[key] ? ITEMS[key].mode : "x"; const b = (stats.by[m] = stats.by[m] || [0, 0]); b[1]++; if (ok) b[0]++;
    saveStats(); M.Review && M.Review.mark("mx:" + key, ok); renderScore(); renderChips();
  }
  const dueKeys = () => (M.Review ? M.Review.lists().due.map((x) => x.id).filter((id) => id.startsWith("mx:")).map((id) => id.slice(3)).filter((k) => ITEMS[k]) : []);

  function pool(mode) {
    return Object.keys(ITEMS).filter((k) => { const it = ITEMS[k]; return it.mode === mode && (st.lec === "all" || it.lec === st.lec) && (!st.focusOrg || it.org === st.focusOrg || !is3D(mode)); });
  }
  function draw() {
    let key = null;
    const due = dueKeys().filter((k) => st.lec === "all" || ITEMS[k].lec === st.lec);
    if (st.mode === "weak") { key = due.filter((k) => !st.last.includes(k))[0] || due[0] || null; if (!key) return null; }
    else if (st.mode === "mixed") {
      if (due.length && Math.random() < 0.3) key = pick(due.filter((k) => !st.last.includes(k)).concat(due).slice(0, 6));
      if (!key) {
        const av = Object.keys(MODE_W).map((m) => [m, pool(m)]).filter((x) => x[1].length);
        if (!av.length) return null; let r = Math.random() * av.reduce((s, x) => s + MODE_W[x[0]], 0), ch = av[0];
        for (const x of av) { r -= MODE_W[x[0]]; if (r <= 0) { ch = x; break; } }
        const p = ch[1].filter((k) => !st.last.includes(k)); key = pick(p.length ? p : ch[1]);
      }
    } else {
      let p = pool(st.mode); if (st.focusOrg) { const f = p.filter((k) => ITEMS[k].org === st.focusOrg); if (f.length) p = f; }
      if (!p.length) return null; const q = p.filter((k) => !st.last.includes(k)); key = pick(q.length ? q : p);
    }
    st.last.push(key); if (st.last.length > 8) st.last.shift();
    return key;
  }

  /* ---------- rendering ---------- */
  function renderChips() {
    const due = dueKeys().length;
    $("mix-lec").innerHTML = `<button class="chip${st.lec === "all" ? " on" : ""}" data-mlec="all">All lectures</button>` + LECS.map((k) => { const s = M.SYS[k]; return `<button class="chip${st.lec === k ? " on" : ""}" data-mlec="${k}" style="--c:${s.color}">${s.lec} ${esc(s.name.replace(" & Reproductive", "/Repro").replace("Cardio-circulatory", "Cardio"))}</button>`; }).join("");
    $("mix-mode").innerHTML = MODES.map(([m, t]) => `<button class="${st.mode === m ? "on" : ""}" data-mmode="${m}">${t}${m === "weak" ? ` <b class="mx-due">${due}</b>` : ""}</button>`).join("");
  }
  function renderScore() {
    const a = stats.n ? Math.round((stats.ok / stats.n) * 100) : 0;
    $("mix-score").innerHTML = `This session <b>${st.sess[0]}/${st.sess[1]}</b> · all-time ${a}% of ${stats.n}${st.focusOrg ? ` · <button class="linkish" data-mclear>showing ${esc(short(st.focusOrg))} only ✕</button>` : ""}`;
  }
  const lecPill = (lec) => { const s = M.SYS[lec]; return s ? `<span class="pill" style="--c:${s.color}">${s.lec}</span>` : ""; };
  const MODE_NAME = Object.fromEntries(MODES);

  function next(key) {
    key = key || draw(); const el = $("mix-card");
    if (!key) {
      el.className = "card mix-card";
      el.innerHTML = st.mode === "weak" ? `<h3>No weak spots due${st.lec !== "all" ? " in this lecture" : ""} 🎉</h3><p class="muted">Anything you miss here, in the bank, in 3D Test me or in Pinpoint comes back after 1, 3 and 7 days.</p><button class="btn" data-mmode="mixed">Back to Mixed</button>`
        : `<h3>Nothing of this kind for ${esc(M.SYS[st.lec] ? M.SYS[st.lec].lec + " " + M.SYS[st.lec].name : "this filter")}</h3><p class="muted">${st.lec === "mus" ? "Muscular has no organ models in scope; try Match pairs or Tricky pairs." : "Try another mode."}</p><button class="btn" data-mmode="mixed">Mixed</button>`;
      return;
    }
    st.cur = key; st.done = false; st.tries = 0; const it = ITEMS[key];
    el.className = "card mix-card" + (is3D(it.mode) ? " mx3d" : "");
    const head = `<div class="mx-head">${lecPill(it.lec)} <span class="mx-kind">${MODE_NAME[it.mode]}</span>${M.Review && M.Review.lists().due.some((x) => x.id === "mx:" + key) ? ` <span class="mx-weak" title="You missed this before">⟳ weak spot</span>` : ""}</div>`;
    if (it.mode === "name") {
      el.innerHTML = `${head}<div class="mx-grid"><div class="mx-3d" id="mix-3d"></div><div class="mx-side"><h3 class="mx-q">Name the structure under the <span class="mx-pinic">?</span></h3><p class="muted sm">Drag to rotate, pinch or scroll to zoom. Spelling can be a little off.</p>${typeBox("e.g. inferior vena cava")}<div class="mx-fb" id="mx-fb"></div></div></div>`;
      const o = O[it.org]; M.Body3D.mini($("mix-3d"), it.org, { focus: [it.sid], frame: [...o.focus, it.sid], pin: it.sid });
    } else if (it.mode === "nb") {
      const o = O[it.org];
      el.innerHTML = `${head}<div class="mx-grid"><div class="mx-3d" id="mix-3d"></div><div class="mx-side"><h3 class="mx-q">Type a structure directly <b class="mx-dir">${esc(it.dir.toLowerCase())}</b> to the ${esc(short(it.org).toLowerCase())}.</h3><p class="muted sm">The ${esc(short(it.org).toLowerCase())} glows; its neighbours are unlabeled. Rotate to check your answer.</p>${typeBox("type one neighbour")}<div class="mx-fb" id="mx-fb"></div></div></div>`;
      M.Body3D.mini($("mix-3d"), it.org, {});
    } else if (it.mode === "film") {
      const f = M.Imaging.FILMS[it.film];
      el.innerHTML = `${head}<div class="mx-grid film"><figure class="mx-film"><div id="mx-thumb"></div><figcaption class="muted sm">${esc(f.title.split(" (")[0])}, unlabeled</figcaption></figure><div class="mx-3d" id="mix-3d"></div></div><h3 class="mx-q">Tap the structure the arrow marks, on the 3D model.</h3><div class="mx-fb" id="mx-fb"></div><div class="row gap mt"><button class="btn sm ghost" data-mgive>Show me</button><button class="btn sm" data-mnext hidden>Next →</button></div>`;
      M.Imaging.thumb($("mx-thumb"), it.film, it.hot);
      M.Body3D.mini($("mix-3d"), it.org, { plain: true, frame: O[it.org].focus, zoom: 0.8, onPick: (sid, all) => filmPick(sid, all) });
    } else if (it.mode === "pairs") renderPairs(el, head, it);
    else if (it.mode === "ribs") {
      el.innerHTML = `${head}<h3 class="mx-q">${esc(it.q)}</h3><p class="muted sm">Type a number or level, e.g. <i>8</i>, <i>T10</i> or <i>L1–L2</i>.</p>${typeBox("rib or level")}<div class="mx-fb" id="mx-fb"></div>`;
    } else if (it.mode === "tricky") {
      el.innerHTML = `${head}<p class="muted sm mx-tt">${esc(it.title)}</p><h3 class="mx-q">${esc(it.clue)}</h3><div class="mx-opts">${shuffle(it.opts).map((o) => `<button class="btn mx-opt" data-mopt="${esc(o)}">${esc(o)}</button>`).join("")}</div><div class="mx-fb" id="mx-fb"></div><div class="row gap mt"><button class="btn sm" data-mnext hidden>Next →</button></div>`;
    }
    const inp = el.querySelector(".mx-in"); if (inp && !matchMedia("(pointer: coarse)").matches) setTimeout(() => inp.focus({ preventScroll: true }), 50);
  }
  const typeBox = (ph) => `<form class="mx-form" autocomplete="off"><input class="mx-in" type="text" placeholder="${ph}" aria-label="Your answer" autocapitalize="off" spellcheck="false"><button class="btn primary" type="submit">Check</button></form><div class="row gap mt"><button class="btn sm ghost" data-mgive>Show answer</button><button class="btn sm" data-mnext hidden>Next →</button></div>`;
  const fb = (html, cls) => { const f = $("mx-fb"); if (f) { f.className = "mx-fb " + (cls || ""); f.innerHTML = html; } };
  function finish(ok, html) {
    if (st.done) return; st.done = true; grade(st.cur, ok); fb(html, ok ? "good" : "bad");
    const c = $("mix-card"); c.querySelectorAll("[data-mgive]").forEach((b) => (b.hidden = true)); c.querySelectorAll("[data-mnext]").forEach((b) => { b.hidden = false; if (!matchMedia("(pointer: coarse)").matches) b.focus({ preventScroll: true }); });
    c.querySelectorAll(".mx-in,.mx-form button").forEach((b) => (b.disabled = true));
  }
  const nameOf = (sid) => (S[sid] ? S[sid].name : sid);
  const xlinks = (it) => { const sys = it.lec, org = it.org; const L = [];
    if (org) L.push(`<button class="linkish" data-m3d="${org}">🧊 ${it.via3d ? "See the markers in 3D" : esc(short(org)) + " in 3D"}</button>`);
    const film = org && M.Links.filmFor && M.Links.filmFor(org); if (film && it.mode !== "film") L.push(`<button class="linkish" data-mfilm="${film[0]}:${film[1]}">🩻 On film</button>`);
    L.push(`<button class="linkish" data-msum="${sys}" data-mtext="${esc(it.title || it.q || it.clue || (org ? short(org) : "") + " " + (it.dir || "") + " " + (it.sid ? nameOf(it.sid) : ""))}">📄 Summary line</button>`);
    return `<div class="mx-links">${L.join("")}</div>`; };
  function check(val) {
    const it = ITEMS[st.cur]; if (st.done || !it) return; val = val.trim(); if (!val) return;
    if (it.mode === "name") {
      const r = judge(val, names(it.sid));
      if (r === "side" && !st.sideAsked) { st.sideAsked = true; fb("Right structure. Which side? Add <b>right</b> or <b>left</b>.", "warn"); return; }
      st.sideAsked = false; M.Body3D.miniShow(it.sid);
      finish(r === "ok", `${r === "ok" ? "✓ Yes:" : "✗ It's the"} <b>${esc(nameOf(it.sid))}</b>${r === "ok" ? "" : ` <span class="muted">(you typed “${esc(val)}”)</span>`}${tipFor(it.sid)}${xlinks(it)}`);
    } else if (it.mode === "nb") {
      let hit = null, side = false;
      it.list.forEach((e) => { if (hit) return; const ans = e[1].flatMap(names).concat(phrases(e[0])); const r = judge(val, ans); if (r === "ok") hit = e; else if (r === "side") side = true; });
      if (!hit && side && !st.sideAsked) { st.sideAsked = true; fb("Close. Which side? Add <b>right</b> or <b>left</b>.", "warn"); return; }
      st.sideAsked = false;
      // a wrong answer that names a real neighbour in another direction gets a helpful nudge
      let other = ""; if (!hit) { const o = O[it.org]; Object.entries(o.rel).forEach(([d, l]) => { if (d !== it.dir && !other && l.some((e) => judge(val, e[1].flatMap(names).concat(phrases(e[0]))) === "ok")) other = d; }); }
      const ids = (hit || it.list.find((e) => e[1].length))[1]; if (ids[0]) M.Body3D.miniShow(ids[0]);
      finish(!!hit, `${hit ? "✓ Yes." : "✗ Not " + esc(it.dir.toLowerCase()) + "."}${other ? ` <span class="muted">That one is <b>${esc(other.toLowerCase())}</b>.</span>` : ""}<div class="mx-all"><b>${esc(it.dir)} to the ${esc(short(it.org).toLowerCase())}:</b><ul>${it.list.map((e) => `<li${e === hit ? ' class="hit"' : ""}>${esc(e[0])}</li>`).join("")}</ul></div>${xlinks(it)}`);
    } else if (it.mode === "ribs") {
      const toks = parseLevels(val, it.pre), ok = toks.length && it.need.every((t) => toks.includes(t)) && toks.every((t) => it.allow.includes(t));
      finish(!!ok, `${ok ? "✓" : "✗"} <b>${esc(it.show)}</b>${ok ? "" : ` <span class="muted">(you typed “${esc(val)}”)</span>`}${ribTip(it)}${xlinks(it)}`);
    }
  }
  function parseLevels(s, pre) {
    const out = []; let cur = pre; s = s.toLowerCase().replace(/(\d+)(st|nd|rd|th)\b/g, "$1");
    if (/sternal angle/.test(s)) out.push("t4", "t5");
    s.replace(/([tlc])?\s*(\d+)/g, (_, l, d) => { if (l) cur = l; out.push((l || cur || "") + d); });
    return [...new Set(out)];
  }
  const ribTip = (it) => (it.lec === "res" && /edge/.test(it.q) ? `<p class="muted sm">2-rib rule: lung 6 · 8 · T10, pleura two lower: 8 · 10 · T12.</p>` : "");
  function tipFor(sid) { const t = { ra_mark: "Right border on chest X-ray (CXR) = right atrium.", lv_mark: "Left border + apex = left ventricle.", trunks: "Celiac · Superior mesenteric artery (SMA) · Inferior mesenteric artery (IMA) are the only 3 gut trunks you need.", ribs1112: "Ribs 11 & 12 lie behind both kidneys.", pelvis: "Iliac crest = L4: lumbar puncture at L3–L4.", cauda: "Cord ends at L1–L2 (conus); below it the cauda equina.", parathyroids: "On the POSTERIOR thyroid; removal → low Ca²⁺, tetany.", rhilum: "Hilum: vein, artery, pelvis (front to back).", pubis: "Directly ANTERIOR to the bladder.", sella: "Pituitary sits in it, under the optic chiasm." }[sid]; return t ? `<p class="muted sm">${esc(t)}</p>` : ""; }
  function filmPick(sid, all) {
    const it = ITEMS[st.cur]; if (!it || it.mode !== "film" || st.done || !sid) return;
    // a tap "through" one see-through layer still counts (e.g. the liver behind the diaphragm)
    const h = M.Imaging.FILMS[it.film].hot.find((x) => x[0] === it.hot), ok = it.ok.includes(sid) || (all || []).slice(0, 2).some((s) => it.ok.includes(s));
    M.Body3D.miniShow(it.ok.find((s) => S[s]) || it.ok[0]);
    finish(ok, `${ok ? "✓ Yes, the" : "✗ You tapped the " + esc(nameOf(sid)) + ". The arrow marks the"} <b>${esc(h ? h[1] : it.hot)}</b>.${xlinks(it)}`);
  }

  /* match pairs: tap a left card then a right card, or press-drag from left to right */
  function renderPairs(el, head, it) {
    const ps = shuffle(it.pairs).slice(0, 5); st.pairs = { ps, left: null, done: 0, miss: 0 };
    const R = shuffle(ps.map((p, i) => [p[1], i]));
    el.innerHTML = `${head}<h3 class="mx-q">${esc(it.title)}: match each pair</h3><p class="muted sm">Tap a left card then its match, or drag across.</p>
      <div class="mx-pairs"><div class="mx-col">${ps.map((p, i) => `<button class="mx-card" data-pl="${i}">${esc(p[0])}</button>`).join("")}</div><div class="mx-col">${R.map(([t, i]) => `<button class="mx-card" data-pr="${i}">${esc(t)}</button>`).join("")}</div></div>
      <div class="mx-fb" id="mx-fb"></div><div class="row gap mt"><button class="btn sm" data-mnext hidden>Next →</button></div>`;
  }
  function pairTry(l, r) {
    const P = st.pairs, c = $("mix-card"); if (!P || st.done) return;
    const lb = c.querySelector(`[data-pl="${l}"]`), rb = c.querySelector(`[data-pr="${r}"]`); if (!lb || !rb || lb.disabled || rb.disabled) return;
    c.querySelectorAll(".mx-card.sel").forEach((b) => b.classList.remove("sel")); P.left = null;
    if (+l === +r) { [lb, rb].forEach((b) => { b.classList.add("ok"); b.disabled = true; }); P.done++; }
    else { P.miss++; [lb, rb].forEach((b) => { b.classList.add("no"); setTimeout(() => b.classList.remove("no"), 600); }); }
    if (P.done === P.ps.length) { const it = ITEMS[st.cur]; finish(P.miss <= 1, P.miss ? `${P.miss <= 1 ? "✓ Done with 1 slip." : "✗ " + P.miss + " slips: this set goes into Weak spots."}${xlinks(it)}` : `✓ Perfect.${xlinks(it)}`); }
  }

  /* ---------- events ---------- */
  function bind() {
    const tab = $("tab-mix");
    tab.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.mlec) { st.lec = b.dataset.mlec; st.focusOrg = null; renderChips(); renderScore(); next(); }
      else if (b.dataset.mmode) { st.mode = b.dataset.mmode; renderChips(); next(); }
      else if (b.hasAttribute("data-mclear")) { st.focusOrg = null; renderScore(); next(); }
      else if (b.hasAttribute("data-mnext")) next();
      else if (b.hasAttribute("data-mgive")) {
        const it = ITEMS[st.cur]; if (!it || st.done) return;
        if (it.mode === "name") { M.Body3D.miniShow(it.sid); finish(false, `It's the <b>${esc(nameOf(it.sid))}</b>.${tipFor(it.sid)}${xlinks(it)}`); }
        else if (it.mode === "nb") { const ids = it.list.find((e) => e[1].length)[1]; M.Body3D.miniShow(ids[0]); finish(false, `<div class="mx-all"><b>${esc(it.dir)} to the ${esc(short(it.org).toLowerCase())}:</b><ul>${it.list.map((x) => `<li>${esc(x[0])}</li>`).join("")}</ul></div>${xlinks(it)}`); }
        else if (it.mode === "film") { const h = M.Imaging.FILMS[it.film].hot.find((x) => x[0] === it.hot); M.Body3D.miniShow(it.ok.find((s) => S[s])); finish(false, `The arrow marks the <b>${esc(h ? h[1] : it.hot)}</b>; it lights up on the model.${xlinks(it)}`); }
        else if (it.mode === "ribs") finish(false, `<b>${esc(it.show)}</b>${ribTip(it)}${xlinks(it)}`);
      }
      else if (b.dataset.mopt) {
        const it = ITEMS[st.cur]; if (st.done) return; const ok = b.dataset.mopt === it.ans;
        $("mix-card").querySelectorAll(".mx-opt").forEach((x) => { x.disabled = true; if (x.dataset.mopt === it.ans) x.classList.add("ok"); else if (x === b) x.classList.add("no"); });
        finish(ok, `${ok ? "✓" : "✗"} <b>${esc(it.ans)}</b>: ${esc(it.clue)}${xlinks(it)}`);
      }
      else if (b.dataset.pl != null && !b.disabled) { const P = st.pairs; if (!P) return; $("mix-card").querySelectorAll(".mx-card.sel").forEach((x) => x.classList.remove("sel")); P.left = b.dataset.pl; b.classList.add("sel"); }
      else if (b.dataset.pr != null) { const P = st.pairs; if (P && P.left != null) pairTry(P.left, b.dataset.pr); }
      else if (b.dataset.m3d) { M.Body3D.open(b.dataset.m3d); const it = ITEMS[st.cur]; if (it && it.via3d) { const t = setInterval(() => { if (M.Body3D.ribs(true) !== false) clearInterval(t); }, 150); setTimeout(() => clearInterval(t), 4000); } }
      else if (b.dataset.mfilm) { const [f, h] = b.dataset.mfilm.split(":"); location.hash = "#imaging"; setTimeout(() => M.Imaging.open(f, h), 30); }
      else if (b.dataset.msum) M.Summary.open(b.dataset.msum, b.dataset.mtext || "");
    });
    tab.addEventListener("submit", (e) => { e.preventDefault(); const i = e.target.querySelector(".mx-in"); if (i) check(i.value); });
    // drag from a left card to a right card
    let drag = null;
    tab.addEventListener("pointerdown", (e) => { const b = e.target.closest("[data-pl]"); if (b && !b.disabled) drag = { l: b.dataset.pl, x: e.clientX, y: e.clientY, el: b }; });
    tab.addEventListener("pointermove", (e) => { if (drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 10) { drag.moved = true; drag.el.classList.add("sel"); } });
    window.addEventListener("pointerup", (e) => {
      if (!drag) return; const d = drag; drag = null; if (!d.moved) return;
      const t = document.elementFromPoint(e.clientX, e.clientY), r = t && t.closest && t.closest("[data-pr]");
      if (r) { pairTry(d.l, r.dataset.pr); st.pairs && (st.pairs.left = null); } else d.el.classList.remove("sel");
    });
    document.addEventListener("keydown", (e) => {
      if ($("tab-mix").hidden || e.target.closest("input,textarea") || e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.key === "Enter" || e.key === "n") && st.done) { e.preventDefault(); next(); }
      const it = ITEMS[st.cur]; if (it && it.mode === "tricky" && !st.done && /^[1-3]$/.test(e.key)) { const o = $("mix-card").querySelectorAll(".mx-opt")[+e.key - 1]; o && o.click(); }
    });
  }

  function init() {
    if (!st.inited) { st.inited = true; bind(); }
    renderChips(); renderScore(); if (!st.cur || !$("mix-card").innerHTML) next();
    else if (is3D(ITEMS[st.cur].mode) && !st.done) next(st.cur); // remount the 3D view after a tab switch
  }
  // open one item (from the Weak spots list)
  function open(key) { if (!ITEMS[key]) return; location.hash = "#mix"; setTimeout(() => { init(); st.lec = "all"; renderChips(); next(key); }, 40); }
  // open Mix & Match on one organ (from its 3D card)
  function openOrgan(org) { if (!O[org]) return; location.hash = "#mix"; setTimeout(() => { st.lec = O[org].sys; st.focusOrg = org; st.mode = "nb"; init(); renderChips(); renderScore(); next(); }, 40); }
  function label(key) {
    const it = ITEMS[key]; if (!it) return key;
    if (it.mode === "name") return "Name it · " + nameOf(it.sid).split(" (")[0];
    if (it.mode === "nb") return "Neighbors · " + it.dir.toLowerCase() + " to the " + short(it.org).toLowerCase();
    if (it.mode === "film") return "Film → 3D · " + ((M.Imaging.FILMS[it.film].hot.find((x) => x[0] === it.hot) || [])[1] || it.hot);
    if (it.mode === "pairs") return "Match · " + it.title;
    if (it.mode === "ribs") return "Level · " + it.q;
    return "Tricky · " + it.title + ": " + it.clue;
  }
  function weak() { setTimeout(() => { st.mode = "weak"; st.focusOrg = null; init(); renderChips(); next(); }, 40); }
  M.Mix = { init, open, openOrgan, weak, label, items: ITEMS, judge, norm, names, dbg: () => st };
})();
