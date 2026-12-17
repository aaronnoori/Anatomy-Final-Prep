/* Cross-links between the 3D explorer and the question bank:
   - M.Links.qOrgan(q): which 3D organ a question is about (keyword scoring)
   - M.Links.organQs(key): bank questions for an organ (used by the 3D "Quick check")
   - M.QuickCheck.show(key): renders the quick-check card under the Relations card */
(function () {
  const M = window.MBS; const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const KW = {
    brain: ["brain", "cerebr", "cerebell", "brainstem", "brain stem", "corpus callosum", "thalam", "pons", "medulla oblongata", "midbrain", "frontal lobe", "occipital", "temporal lobe", "parietal", "gyr", "sulc", "4th ventricle", "fourth ventricle", "lateral ventricle", "3rd ventricle", "third ventricle", "aqueduct"],
    pituitary: ["pituitar", "hypophys", "adenohypophys", "neurohypophys", "sella", "hypothalam", "oxytocin", "adh", "vasopressin", "prolactin", "acth", "tsh", "growth hormone"],
    spinalcord: ["spinal cord", "conus", "cauda equina", "lumbar puncture", "subarachnoid", "epidural", "filum", "csf", "cerebrospinal", "spinal nerve"],
    thyroid: ["thyroid", "parathyroid", "isthmus", "calcitonin", "thyroxine"],
    trachea: ["trachea", "laryn", "carina", "epiglott", "main bronch", "cricoid"],
    esophagus: ["esophag", "swallow", "dysphag", "gerd"],
    heart: ["heart", "atri", "ventric", "valve", "mitral", "tricuspid", "pericard", "coronar", "myocard", "chordae", "vena cava", "pulmonary trunk", "cardiac", "apex"],
    rlung: ["right lung", "horizontal fissure", "middle lobe", "three lobes", "3 lobes", "pleura", "costodiaphragmatic", "lung", "alveol", "needle", "intercostal"],
    llung: ["left lung", "lingula", "cardiac notch", "two lobes", "2 lobes"],
    diaphragm: ["diaphragm", "phrenic", "hiatus", "caval opening", "dome"],
    liver: ["liver", "hepat", "portal"],
    gallbladder: ["gallbladder", "gall bladder", "bile", "cystic", "biliary", "gallstone"],
    stomach: ["stomach", "gastric", "fundus", "pylor", "rugae", "curvature", "stomach bed"],
    spleen: ["spleen", "splen"],
    pancreas: ["pancrea", "insulin", "islet", "glucagon"],
    duodenum: ["duoden", "ampulla"],
    rkidney: ["right kidney", "kidney", "renal", "nephron", "calyx", "calyces", "hilum"],
    lkidney: ["left kidney"],
    adrenals: ["suprarenal", "adrenal", "cortisol", "aldosterone", "epinephrine"],
    smallint: ["small intestine", "jejun", "ileum", "ileal", "plicae", "villi", "peyer"],
    largeint: ["colon", "cecum", "caecum", "appendi", "rectum", "rectal", "haustr", "teniae", "sigmoid", "large intestine"],
    bladder: ["bladder", "ureter", "urethra", "micturition", "trigone"],
    prostate: ["prostat"],
    testes: ["testi", "testes", "spermat", "scrot", "vas deferens", "ductus deferens", "epididym"],
    uterus: ["uter", "ovar", "fallopian", "cervix", "endometr", "menstru", "vagina"]
  };
  const hits = (txt, words) => words.reduce((n, w) => n + (txt.includes(w) ? (w.length > 5 ? 2 : 1) : 0), 0);
  const cache = {};
  function qOrgan(q) {
    if (q.id in cache) return cache[q.id];
    const stem = q.q.toLowerCase(), rest = (q.opts[q.ans] + " " + (q.exp || "")).toLowerCase();
    let best = null, bs = 0;
    Object.entries(KW).forEach(([k, w]) => { const sc = hits(stem, w) * 3 + hits(rest, w); if (sc > bs) { bs = sc; best = k; } });
    return (cache[q.id] = bs >= 3 && M.ORGANS[best] ? best : null);
  }
  function organQs(key) {
    const w = KW[key] || [];
    const main = M.QUESTIONS.filter((q) => q.sys !== "mus" && (qOrgan(q) === key || hits(q.q.toLowerCase(), w) >= 2));
    if (main.length >= 4) return main;
    // sparse organ: add questions that mention it anywhere (stem, answer or explanation)
    const more = M.QUESTIONS.filter((q) => q.sys !== "mus" && !main.includes(q) && hits((q.q + " " + q.opts.join(" ") + " " + (q.exp || "")).toLowerCase(), w) >= 2);
    return main.concat(more);
  }
  function lensFor(q, key) {
    const t = q.q.toLowerCase(), rel = (M.ORGANS[key] || {}).rel || {};
    const map = [["Posterior", /posterior|behind|back of/], ["Anterior", /anterior|in front/], ["Superior", /superior|above/], ["Inferior", /inferior|below|beneath|under/], ["Medial", /medial/], ["Lateral", /lateral/]];
    for (const [d, re] of map) if (re.test(t) && rel[d]) return d;
    return "All";
  }
  M.Links = { qOrgan, organQs, lensFor };

  /* ---------- 3D tab quick check ---------- */
  const qc = { key: null, deck: [], cur: null, order: null, pick: null, ok: 0, n: 0 };
  function show(key, blind) {
    const card = $("qc-card"); if (!card) return;
    if (!key || blind) { card.hidden = true; return; }
    if (key !== qc.key) { qc.key = key; qc.deck = shuffle(organQs(key)); qc.ok = 0; qc.n = 0; next(); }
    card.hidden = false; render();
  }
  function next() { qc.cur = qc.deck.length ? qc.deck[qc.n % qc.deck.length] : null; qc.order = shuffle([0, 1, 2, 3, 4]); qc.pick = null; }
  function render() {
    const card = $("qc-card"), q = qc.cur, org = M.ORGANS[qc.key];
    if (!q) { card.innerHTML = `<h3>Quick check</h3><p class="muted">No bank questions are tagged to ${esc(org.name)} yet.</p>`; return; }
    const rev = qc.pick !== null, L = "ABCDE";
    card.innerHTML = `<div class="row between wrap gap"><h3 style="margin:0">Quick check · ${esc(org.name.split(" (")[0])}</h3><span class="muted sm">${qc.ok}/${qc.n} this organ · ${qc.deck.length} in bank</span></div>
      <div class="qstem" style="font-size:15px;margin:10px 0">${esc(q.q)}</div>
      <div style="display:flex;flex-direction:column;gap:6px">${qc.order.map((oi, k) => {
        let c = "qopt sm"; if (rev) { if (oi === q.ans) c += " ok"; else if (qc.pick === k) c += " no"; }
        return `<button class="${c}" data-qc="${k}" ${rev ? "disabled" : ""}><span class="let">${L[k]}</span><span>${esc(q.opts[oi])}</span></button>`; }).join("")}</div>
      ${rev ? `<div class="exp"><b class="${qc.order[qc.pick] === q.ans ? "good" : "bad"}">${qc.order[qc.pick] === q.ans ? "Correct." : "Incorrect."}</b> ${esc(q.exp || "")}</div>` : ""}
      <div class="row gap mt" style="justify-content:flex-end">${rev ? `<button class="btn sm primary" data-qcnext>Next question →</button>` : `<button class="btn sm ghost" data-qcnext>Skip</button>`}</div>`;
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("#qc-card button"); if (!b) return;
    if (b.dataset.qc !== undefined && qc.pick === null) {
      qc.pick = +b.dataset.qc; const ok = qc.order[qc.pick] === qc.cur.ans; qc.n++; if (ok) qc.ok++;
      M.Quiz && M.Quiz.record && M.Quiz.record(qc.cur.id, ok); render();
    } else if (b.hasAttribute("data-qcnext")) { if (qc.pick === null) qc.n++; next(); render(); }
  });
  M.QuickCheck = { show };
})();
