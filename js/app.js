/* App shell: routing, theme, home dashboard, summary sheets */
(function () {
  const M = window.MBS; const $ = (id) => document.getElementById(id);
  const TABS = ["home", "body", "imaging", "labs", "mix", "drill", "quiz", "summary"];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* theme: dark by default, remembered */
  function setTheme(t) {
    document.documentElement.classList.toggle("light", t === "light");
    $("theme-btn").textContent = t === "light" ? "☾" : "☀";
    $("theme-btn").setAttribute("aria-label", t === "light" ? "Switch to dark mode" : "Switch to light mode");
    try { localStorage.setItem("mbs5130.theme", t); } catch (e) {}
    M.Body3D && M.Body3D.retheme();
  }
  let theme = "dark"; try { theme = localStorage.getItem("mbs5130.theme") || "dark"; } catch (e) {}
  setTheme(theme);
  $("theme-btn").addEventListener("click", () => { theme = theme === "light" ? "dark" : "light"; setTheme(theme); });

  /* routing */
  function route() {
    let t = (location.hash || "#home").slice(1); if (!TABS.includes(t)) t = "home";
    TABS.forEach((x) => ($("tab-" + x).hidden = x !== t));
    document.querySelectorAll("#nav a").forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + t));
    if (t === "body") M.Body3D.init();
    if (t === "imaging") M.Imaging.init();
    if (t === "labs") M.Labs.init();
    if (t === "drill") M.Drill.init();
    if (t === "mix") M.Mix.init();
    if (t === "home") renderHome();
    try { localStorage.setItem("mbs5130.tab", t); } catch (e) {}
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", route);

  /* home */
  const LAUNCH = [
    ["#body", "Body & Relations 3D", "Spin a translucent body, open any organ in ZOOM with its neighbours, then go blind."],
    ["#imaging", "Normal Radiology Lab", "Chest X-ray (CXR), barium swallow, double-contrast gastrointestinal (GI), computed tomography (CT), urogram, sagittal magnetic resonance imaging (MRI). Explore or pinpoint."],
    ["#labs", "Mini-Labs", "Blood-flow tracer, 2-rib needle rule, suitcase contractions, pituitary matcher."],
    ["#mix", "Mix & Match", "Name the unlabeled 3D structure, type its neighbours, match films to 3D, pairs, rib levels and tricky look-alikes."],
    ["#drill", "Relations Drill", "60-second rapid-fire: what's behind, in front, above, below?"],
    ["#quiz", "157-Question Bank", "140 + 17 official practice questions. Filter by lecture, instant rationales, flags, and a ratio-matched 30-Q mock."],
    ["#summary", "Summary Sheets", "One-screen review of every lecture, filtered to exam scope."]
  ];
  function renderHome() {
    M.Review && M.Review.render();
    const SY = Object.values(M.SYS);
    $("blueprint").innerHTML = `<div class="bp-bar" role="img" aria-label="30 questions by system">${SY.map((s) => `<i style="flex:${s.exam};--c:${s.color}" title="${s.lec} ${s.name}: ${s.exam}"></i>`).join("")}</div>
      <div class="bp-leg">${SY.map((s) => `<span><i style="--c:${s.color}"></i>${s.name.replace(" & Reproductive", "/Repro").replace("Cardio-circulatory", "Cardio")} <b>${s.exam}</b></span>`).join("")}</div>
      <p class="muted sm bp-note">30 single-best-answer (SBA) questions · 2 points each · no penalty · images = normal films</p>`;
    const LC = ["#60a5fa", "#38bdf8", "#f472b6", "#fbbf24", "#fb923c", "#a78bfa", "#34d399"];
    $("launch-cards").innerHTML = LAUNCH.map(([h, t, d], i) => `<a class="card launch" style="--lc:${LC[i]}" href="${h}"><b>${t}</b><span>${d}</span></a>`).join("");
    const m = M.Quiz.mastery();
    $("mastery").innerHTML = m.map((x) => `<div class="m-row"><span><span class="pill" style="--c:${x.s.color}">${x.s.lec}</span> ${x.s.name}</span><div class="bar" title="Accuracy"><i style="width:${x.acc || 0}%;--c:${x.s.color}"></i></div><span class="muted sm">${x.acc === null ? "not started" : x.acc + "% · " + x.seen + "/" + x.total + " seen"}</span></div>`).join("");
  }
  document.addEventListener("click", (e) => {
    const a = e.target.closest("[data-launch]"); if (a && a.dataset.launch === "mock") M.Quiz.setMode("mock");
  });
  $("reset-all").addEventListener("click", function () {
    if (this.dataset.armed) { M.Quiz.resetAll(); ["body3d", "imaging", "pleura", "muscle", "drillbest", "mix", "ztest"].forEach((k) => { try { localStorage.removeItem("mbs5130." + k); } catch (e) {} }); this.textContent = "Progress cleared"; delete this.dataset.armed; renderHome(); }
    else { this.dataset.armed = 1; this.textContent = "Tap again to erase everything"; setTimeout(() => { delete this.dataset.armed; this.textContent = "Reset all progress"; }, 4000); }
  });

  /* summary sheets */
  const SUM = [
    ["mus", `<h4>3 muscle types</h4><table><tr><th>Type</th><th>Striated?</th><th>Control</th><th>Notes</th></tr>
      <tr><td>Skeletal</td><td>Yes</td><td>Voluntary (somatic)</td><td>Elongated, multinucleated; moves limbs</td></tr>
      <tr><td>Cardiac</td><td>Yes</td><td>Involuntary (autonomic + pacemakers)</td><td>Branched, intercalated discs</td></tr>
      <tr><td>Smooth</td><td>No</td><td>Involuntary (autonomic)</td><td>Single central nucleus; gut, vessels</td></tr></table>
      <h4>Attachment</h4><ul><li>Muscle fibers can't attach directly to bone → collagenous <b>tendon</b> (cord) or <b>aponeurosis</b> (flat sheet)</li><li>Attached at two points (don't learn origin vs insertion)</li><li><b>Neuromuscular junction</b> connects motor nerve and muscle</li></ul>
      <h4>Suitcase test</h4><ul><li><b>Isometric</b>: too heavy, tension, no length change, no movement</li><li><b>Concentric</b>: lift off the floor, muscle shortens</li><li><b>Eccentric</b>: lower slowly, muscle lengthens under tension</li></ul>
      <h4>Clinical</h4><ul><li>Paralysis: can't move (brain, cord, nerve, neuromuscular junction (NMJ); stroke, polio, drugs)</li><li>Atrophy: wasting from nerve damage or disuse</li><li>Strain: sudden exertion, athletes</li></ul>`],
    ["car", `<h4>Relations of the heart</h4><table><tr><td>Anterior</td><td>Ribs, sternum</td></tr><tr><td>Posterior</td><td>Thoracic vertebrae, <b>esophagus</b></td></tr><tr><td>Superior</td><td>Great vessels, trachea, bronchi</td></tr><tr><td>Inferior</td><td>Diaphragm</td></tr><tr><td>Lateral</td><td>Medial surfaces of right and left lungs</td></tr></table>
      <h4>Borders</h4><ul><li>Right border = <b>right atrium</b>; left border + apex = <b>left ventricle</b>; base ≠ diaphragmatic surface</li></ul>
      <h4>Chambers</h4><ul><li>Right atrium (RA): Superior vena cava (SVC), inferior vena cava (IVC), coronary sinus; crista terminalis, pectinate muscles, fossa ovalis → tricuspid</li><li>Right ventricle (RV): trabeculae carneae, papillary muscles, chordae, moderator band → pulmonary valve</li><li>Left atrium (LA): 4 pulmonary veins → mitral</li><li>Left ventricle (LV): thickest wall → aortic valve → aorta</li></ul>
      <h4>Pericardium</h4><ul><li>Fibrous (outer) + serous (parietal against fibrous, visceral against heart); pericardial cavity between serous layers; lets the heart move</li></ul>
      <h4>Flow &amp; clinical</h4><ul><li>Intravenous (IV) drug in any arm vein → <b>RA</b> first; inhaled gas → <b>LA</b> first</li><li>Arteries carry blood away (smallest = capillaries); veins return it</li><li>Auscultation A, P, T, M don't match anatomical valve sites</li><li>Sinoatrial (SA) node in RA wall → atrioventricular (AV) node (right AV septum) → bundle branches</li><li>Ischemic pain refers to the left arm</li><li>Chest X-ray (CXR): heart radio-opaque, lungs radiolucent</li></ul>`],
    ["uri", `<h4>Kidneys (T12–L3; right lower because of the liver)</h4><ul><li>Poles, surfaces (ant/post), borders (lat/med), hilum</li><li>Anterior: intestines, <b>liver (R)</b>, stomach, pancreas, spleen (L)</li><li>Posterior: <b>ribs 11 & 12</b> · Superomedial: suprarenal glands</li><li>Renal arteries from the aorta; renal veins → inferior vena cava (IVC)</li><li>Papilla → minor calyx → major calyx → pelvis → ureter</li></ul>
      <h4>Ureter</h4><ul><li>On the lumbar transverse processes, crosses common iliac vessels; stones obstruct</li></ul>
      <h4>Bladder (detrusor)</h4><table><tr><td>Anterior</td><td>Pubic symphysis</td></tr><tr><td>Posterior</td><td>Rectum</td></tr><tr><td>Superior</td><td>Small intestine</td></tr><tr><td>Inferior</td><td>Prostate (male)</td></tr><tr><td>Inferolateral</td><td>Pelvic floor</td></tr></table>
      <h4>Urethra</h4><ul><li>Male 8 in: prostatic, membranous, spongy · Female 2 in</li></ul>
      <h4>Imaging</h4><ul><li>Urogram: poles, borders, pelvis, ureters, bladder</li><li>Transverse computed tomography (CT): liver in front of the right kidney only; spleen left upper quadrant (LUQ); kidneys flank the spine</li></ul>`],
    ["dig", `<h4>Mouth &amp; pharynx</h4><ul><li>Vestibule (lips/cheeks → teeth; <b>parotid</b> drains here) vs cavity proper (roof palate, floor tongue; <b>submandibular & sublingual</b> drain here)</li><li>Tongue: anterior 2/3 vs posterior 1/3 (sulcus terminalis)</li><li>Pharynx: naso-, oro-, laryngo-</li></ul>
      <h4>Esophagus (25 cm)</h4><ul><li>Anterior: trachea & <b>heart</b> · Posterior: vertebrae · Lateral: common carotids, aorta</li><li>Constrictions: start, <b>middle (aortic arch + left main bronchus)</b>, end</li><li>Nasogastric (NG) tube > 25 cm; gastroesophageal reflux disease (GERD) → distal end; enlarged heart → dysphagia</li></ul>
      <h4>Stomach (left upper quadrant, LUQ, celiac)</h4><ul><li>Cardia, <b>fundus (gas)</b>, body, pylorus; greater/lesser curvature</li><li>Stomach bed <b>DSK PTS</b>: Diaphragm, Spleen, L Kidney, Pancreas, Transverse colon, L Suprarenal</li></ul>
      <h4>Small intestine</h4><ul><li>Duodenum 10 in, C around pancreatic head; ducts → <b>2nd part</b>; 3rd part crosses aorta, inferior vena cava (IVC), spine</li><li>Jejunum 40% (plicae circulares) · Ileum 60% (upper pelvis, Peyer's patches)</li></ul>
      <h4>Large intestine (1.5 m)</h4><ul><li>Cecum (right lower quadrant, RLQ) + appendix → ascending → transverse → descending → sigmoid → rectum</li><li><b>Teniae coli + haustra</b> distinguish colon on contrast films</li></ul>
      <h4>Liver &amp; gallbladder</h4><ul><li>Liver: Right upper quadrant (RUQ), largest, under the <b>diaphragm</b>; 2 lobes + bare area</li><li>Gallbladder fundus: <b>9th right costal cartilage, midclavicular line (MCL)</b>; cystic duct</li></ul>
      <h4>Blood supply</h4><ul><li><b>Celiac</b> (stomach, liver, spleen) · <b>Superior mesenteric artery (SMA)</b> (small intestine, proximal colon) · <b>Inferior mesenteric artery (IMA)</b> (distal colon)</li><li>Portal vein ← superior mesenteric vein (SMV) + inferior mesenteric vein (IMV) + splenic vein</li></ul>`],
    ["res", `<h4>Airway</h4><ul><li>Conducting (no gas exchange): nose (septum, turbinates) → nasopharynx → larynx (epiglottis, vocal cords; thyroid cartilage in front) → trachea (C-shaped hyaline rings + smooth muscle) → carina (<b>sternal angle, T4–T5</b>) → main → lobar → segmental bronchi → bronchioles → terminal bronchioles</li><li>Respiratory: respiratory bronchioles → alveolar ducts → sacs</li><li>Right main bronchus: shorter, wider, more vertical</li><li>Trachea in front, <b>esophagus behind</b>; aortic arch + pulmonary trunk by the carina</li></ul>
      <h4>Lungs</h4><table><tr><th></th><th>Right</th><th>Left</th></tr><tr><td>Lobes / fissures</td><td>3 / 2 (oblique + horizontal)</td><td>2 / 1 (oblique); cardiac notch, lingula</td></tr><tr><td>Medial relations</td><td>Heart, superior vena cava (SVC), inferior vena cava (IVC)</td><td>Heart, aorta, esophagus</td></tr></table>
      <ul><li>10 bronchopulmonary segments each (tertiary bronchus + pulmonary artery branch)</li></ul>
      <h4>2-rib rule</h4><table><tr><th></th><th>Midclavicular line (MCL)</th><th>Mid-axillary line (MAL)</th><th>Posterior</th></tr><tr><td>Lung edge</td><td>Rib 6</td><td>Rib 8</td><td>T10</td></tr><tr><td>Parietal pleura</td><td>Rib 8</td><td>Rib 10</td><td>T12</td></tr></table>
      <ul><li>9th intercostal space (ICS) MAL → pleural cavity (costodiaphragmatic recess), not lung</li><li>Visceral pleura covers every lung surface, including the diaphragmatic surface</li><li>Pneumothorax air · hydrothorax fluid · hemothorax blood</li><li>Inspiration: diaphragm + external intercostals; quiet expiration passive</li><li>Chest X-ray (CXR): trachea = dark air column; lungs radiolucent</li></ul>`],
    ["neu", `<h4>Organisation</h4><ul><li>Central nervous system (CNS) = brain + cord · Peripheral nervous system (PNS) = 12 cranial + 31 spinal nerve pairs, ganglia, enteric plexuses, receptors</li><li>Sensory/afferent → integrative (interneurons) → motor/efferent</li><li>Somatic (voluntary) · autonomic (sympathetic fight/flight, parasympathetic rest/digest) · enteric ("brain of the gut")</li></ul>
      <h4>Structures</h4><ul><li>Meninges: dura → arachnoid → pia</li><li>Brain: gray outside; cord: H-shaped gray inside</li><li>Corpus callosum: rostrum, genu, body, splenium</li><li>Diencephalon: thalamus (80%, sensory relay), hypothalamus (homeostasis), epithalamus (pineal)</li><li>Brainstem: midbrain → pons (anterior bulge) → medulla (pyramids, olives; foramen magnum)</li><li>Cerebellum: dorsal to pons, over the 4th ventricle; damage → <b>ataxia</b></li><li>Basal nuclei: caudate, putamen, globus pallidus · limbic system = emotional brain</li></ul>
      <h4>Cerebrospinal fluid (CSF) &amp; cord</h4><ul><li>Choroid plexus → lateral ventricles → interventricular foramen → 3rd → <b>cerebral aqueduct</b> → 4th → Luschka (2) + Magendie → subarachnoid space; block = hydrocephalus</li><li>Cord: foramen magnum → <b>L1–L2</b> (conus); filum terminale to the coccyx</li><li>Lumbar puncture (LP): fetal position; iliac crest = <b>L4</b>; needle at L3–L4 / L4–L5</li></ul>
      <h4>Imaging</h4><ul><li>Sagittal magnetic resonance imaging (MRI): hemisphere, corpus callosum, thalamus, cerebellum, midbrain, pons, medulla</li></ul>`],
    ["end", `<h4>Pituitary (sella turcica, under the optic chiasm)</h4><table><tr><th>Lobe</th><th>Link</th><th>Hormones</th></tr><tr><td>Posterior (neuro-)</td><td>Nervous: hypothalamo-hypophyseal tract</td><td>Antidiuretic hormone (ADH), oxytocin (made in supraoptic & paraventricular nuclei)</td></tr><tr><td>Anterior (adeno-)</td><td>Vascular: portal system</td><td>FLAT PiG: Follicle-stimulating hormone (FSH), luteinizing hormone (LH), adrenocorticotropic hormone (ACTH), thyroid-stimulating hormone (TSH), prolactin (PRL), growth hormone (GH)</td></tr></table>
      <ul><li>↓ADH = diabetes insipidus · ↑ADH = Syndrome of inappropriate antidiuretic hormone (SIADH) · GH: gigantism (before plates close) vs acromegaly (after) · ↑ACTH = Cushing disease · ↑PRL = galactorrhea + amenorrhea · tumor → bitemporal hemianopia</li></ul>
      <h4>Thyroid &amp; parathyroids</h4><ul><li>H-shaped, 2 lobes + isthmus over the anterior <b>trachea</b> → trachea is BEHIND it</li><li>Triiodothyronine (T3) and thyroxine (T4) (Graves: neck mass + exophthalmos; cretinism) · calcitonin ↓Ca²⁺</li><li>Parathyroids: 2 pairs on the posterior thyroid; parathyroid hormone (PTH) ↑Ca²⁺; loss → tetany</li></ul>
      <h4>Suprarenals</h4><ul><li>Between the superomedial kidney and the diaphragm; renal fascia (to the crura); fascial septum from the kidney</li><li>Cortex: aldosterone (salt) · cortisol (sugar) · androgens (sex) — essential to life · Medulla: epinephrine, norepinephrine</li></ul>
      <h4>Pancreas</h4><ul><li>Islets: insulin ↓glucose (lack = diabetes mellitus) · Acini: enzymes → main duct + bile duct → ampulla → 2nd part of duodenum</li></ul>
      <h4>Male</h4><ul><li>Tunica vaginalis (hydrocele = fluid, glows; hematocele = blood) vs tunica albuginea (septa)</li><li>Seminiferous tubules → rete testis → efferent ductules → epididymis → ductus deferens</li><li>Spermatic cord: ductus deferens, testicular artery, pampiniform plexus, lymphatics, nerves; varicocele left > right (left testicular vein → left renal vein)</li><li>Prostate below the bladder; prostatic urethra</li></ul>
      <h4>Female</h4><ul><li>Ovary: mesovarium (posterior broad ligament), suspensory ligament (lateral pelvic wall, ovarian vessels), ovarian ligament (to the uterus)</li><li>Peritoneum drapes uterus, tubes, ovaries · follicle → estrogen (FSH); corpus luteum → progesterone (LH)</li></ul>`]
  ];
  // High-yield points tested in the 17 official practice questions (weeks 8–14)
  const HY = {
    mus: `<li><b>Tendon</b> = cord-like collagen band joining muscle to bone · <b>aponeurosis</b> = broad FLAT sheet for flat muscles (to bone, deep fascia or other muscles) · <b>ligament</b> = bone to bone</li>`,
    car: `<li><b>Left anterior descending artery (LAD)</b>, also called the anterior interventricular artery, runs in the <b>anterior interventricular sulcus</b>; blockage = the "widowmaker" myocardial infarction (MI)</li><li><b>Mitral valve</b> is best heard at the apex: <b>5th left intercostal space (ICS), midclavicular line</b></li>`,
    uri: `<li><b>Renal medulla</b> = triangular <b>pyramids</b> deep to the cortex (loops of Henle + collecting ducts) → papillae → minor calyces</li><li><b>Loop of Henle</b> (U-shaped) sets up the <b>medullary osmotic gradient</b> that concentrates urine</li>`,
    dig: `<li><b>Ileum</b> = final and longest part (~60%), most Peyer's patches</li><li><b>Fundus</b> = dome above the cardiac notch, holds swallowed air</li><li>Colon outer surface: <b>teniae coli</b> (3 bands) → <b>haustra</b> (sacculations) + <b>epiploic appendages</b> (small fat-filled peritoneal pouches)</li>`,
    res: `<li><b>Carina</b> = ridge where the trachea splits into the right and left main bronchi (sternal angle, T4–T5)</li><li><b>Visceral pleura</b> adheres to the lung surface, into the fissures · costal, diaphragmatic, mediastinal = regions of the <b>parietal</b> pleura</li>`,
    neu: `<li><b>Central canal</b>: Cerebrospinal fluid (CSF) channel in the gray commissure, continuous with the ventricles</li><li><b>Posterior (dorsal) ramus</b> → intrinsic back muscles + skin of the back · anterior ramus → front/side of trunk + limbs · dorsal root and dorsal root ganglion (DRG) are sensory only</li><li><b>Cranial nerve X (CN X, vagus)</b> = parasympathetic supply to the heart, lungs and gut (III, VII, IX only to the head)</li>`,
    end: `<li>Adrenal cortex, outer → inner: <b>glomerulosa</b> = aldosterone (Na⁺/K⁺, "salt") · <b>fasciculata</b> = cortisol ("sugar") · <b>reticularis</b> = androgens ("sex") · medulla = epinephrine/norepinephrine</li><li><b>Adenohypophysis</b> (glandular, anterior) makes growth hormone (GH), thyroid-stimulating hormone (TSH), follicle-stimulating hormone (FSH), luteinizing hormone (LH), adrenocorticotropic hormone (ACTH), prolactin (PRL) · neurohypophysis (pars nervosa) only releases antidiuretic hormone (ADH) + oxytocin</li><li><b>Uterus</b>: thick muscular organ between the <b>bladder (anterior)</b> and <b>rectum (posterior)</b>; site of implantation</li>`
  };
  SUM.forEach((x) => { if (HY[x[0]]) x[1] += `<h4 class="hy">★ Official practice high-yield</h4><ul class="hy">${HY[x[0]]}</ul>`; });
  $("summary").className = "sum";
  $("summary").innerHTML = SUM.map(([k, html], i) => { const s = M.SYS[k]; return `<details ${i === 0 ? "open" : ""}><summary><span class="pill" style="--c:${s.color}">${s.lec}</span>&nbsp; ${esc(s.name)} · ${s.exam} exam questions</summary>${html}</details>`; }).join("");

  /* cross-link: open a lecture's sheet at the line that best matches some text, and flash it */
  const SUMSTOP = new Set("the of and a an to in on is are for with which one following best this that its it by from at as or not".split(" "));
  const toks = (t) => String(t).toLowerCase().replace(/<[^>]+>/g, " ").replace(/[^a-z0-9²⁺ ]+/g, " ").split(/\s+/).filter((w) => w.length > 2 && !SUMSTOP.has(w)).map((w) => w.slice(0, 6));
  function openSummary(sys, text) {
    const idx = SUM.findIndex((x) => x[0] === sys); if (idx < 0) return;
    if (location.hash !== "#summary") location.hash = "#summary";
    setTimeout(() => {
      const det = $("summary").querySelectorAll(":scope > details")[idx]; if (!det) return; det.open = true;
      const want = new Set(toks(text)); let best = null, bs = 0;
      det.querySelectorAll("li, tr").forEach((el) => { const t = new Set(toks(el.textContent)); let sc = 0; want.forEach((w) => { if (t.has(w)) sc++; }); sc = sc / Math.sqrt(t.size + 2); if (sc > bs) { bs = sc; best = el; } });
      const tgt = best && bs > 0.2 ? best : det.querySelector("summary");
      tgt.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      if (best) { best.classList.remove("sum-flash"); void best.offsetWidth; best.classList.add("sum-flash"); }
    }, 80);
  }
  M.Summary = { open: openSummary };

  M.Quiz.init();
  if (!location.hash) { let last = null; try { last = localStorage.getItem("mbs5130.tab"); } catch (e) {} if (last && last !== "home") location.hash = last; }
  route();
})();
