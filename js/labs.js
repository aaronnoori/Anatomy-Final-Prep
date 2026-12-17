/* Mini-labs (flow tracer, pleura needle, muscle contraction, pituitary matcher) + Relations Drill */
(function () {
  const M = window.MBS; const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem("mbs5130." + k)); localStorage.setItem("mbs5130." + k, JSON.stringify(v)); } catch (e) { return null; } };
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ================= HEART FLOW TRACER ================= */
  const N = { arm: [40, 376], cava: [60, 250], ra: [158, 152], tri: [166, 200], rv: [168, 262], pv: [212, 178], trunk: [207, 124], lungs: [220, 68], pvs: [330, 96], la: [296, 150], mit: [290, 198], lv: [284, 262], aov: [238, 178], aorta: [400, 230], body: [270, 376], nose: [220, 17], airway: [220, 38] };
  const NAMES = { arm: "Vein in the left arm", cava: "Superior/inferior vena cava", ra: "Right atrium", tri: "Tricuspid (right atrioventricular (AV)) valve", rv: "Right ventricle", pv: "Pulmonary valve", trunk: "Pulmonary trunk", lungs: "Lungs (alveoli & capillaries)", pvs: "Pulmonary veins", la: "Left atrium", mit: "Mitral (left atrioventricular (AV)) valve", lv: "Left ventricle", aov: "Aortic valve", aorta: "Aorta", body: "Body tissues (capillaries)", nose: "Nasal cavity", airway: "Larynx → trachea → bronchi" };
  const ROUTES = {
    iv: { title: "Intravenous (IV) antibiotic in a left-arm vein", path: ["arm", "cava", "ra", "tri", "rv", "pv", "trunk", "lungs", "pvs", "la", "mit", "lv", "aov", "aorta", "body"], first: "ra", why: "All systemic veins return through the venae cavae to the RIGHT ATRIUM — it doesn't matter which arm." },
    gas: { title: "Inhaled anesthetic gas (mask)", path: ["nose", "airway", "lungs", "pvs", "la", "mit", "lv", "aov", "aorta", "body", "cava", "ra"], first: "la", why: "The gas is absorbed in the alveoli and returns in the 4 pulmonary veins to the LEFT ATRIUM first. The first AIRWAY reached is the nasal cavity." }
  };
  const fl = { route: "iv", i: 0, mode: "trace", anim: null, wrong: 0, play: !reduce, slow: false, t: 0, raf: 0, last: 0 };
  // closed circulation loop for the particles; [x, y, colourKey] where colour turns blue→red across the lungs and red→blue across the body
  const LOOP = [[270, 376], [60, 376], [60, 182], [120, 176], [150, 168], [166, 200], [168, 262], [204, 246], [212, 178], [207, 124], [205, 92], [178, 72], [262, 64], [330, 68], [330, 104], [300, 150], [290, 198], [284, 266], [246, 246], [238, 178], [240, 118], [262, 98], [380, 100], [400, 140], [400, 376], [270, 376]];
  const LL = (() => { const c = [0]; for (let i = 1; i < LOOP.length; i++) c.push(c[i - 1] + Math.hypot(LOOP[i][0] - LOOP[i - 1][0], LOOP[i][1] - LOOP[i - 1][1])); return c; })();
  const LTOT = LL[LL.length - 1];
  const OXY = [LL[11], LL[13]], DEOXY = [LL[24], LL[25] + 0]; // lungs segment, body segment (400,376)->(270,376) and on to (60,376)
  function loopAt(d) {
    d = ((d % LTOT) + LTOT) % LTOT; let i = 1; while (LL[i] < d) i++;
    const k = (d - LL[i - 1]) / (LL[i] - LL[i - 1] || 1), A = LOOP[i - 1], B = LOOP[i];
    return [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k];
  }
  function oxyAt(d) { // 0 = deoxygenated (blue), 1 = oxygenated (red)
    d = ((d % LTOT) + LTOT) % LTOT;
    if (d < LL[2]) return 0; // venous return along the bottom
    if (d < OXY[0]) return 0; if (d < OXY[1]) return (d - OXY[0]) / (OXY[1] - OXY[0]);
    if (d < LL[24]) return 1; return 1 - (d - LL[24]) / (LTOT - LL[24]);
  }
  const mix = (o) => `rgb(${Math.round(59 + (239 - 59) * o)},${Math.round(130 + (68 - 130) * o)},${Math.round(246 + (68 - 246) * o)})`;
  const NP = 64;
  // ---- valves: AV valves = two leaflets + chordae to papillary muscles; semilunar = three pocket cusps
  const VALVES = {
    "v-tri": { t: "av", x1: 138, x2: 204, y: 202, pap: [[150, 268], [194, 274]] },
    "v-mit": { t: "av", x1: 250, x2: 322, y: 202, pap: [[262, 272], [310, 262]] },
    "v-pul": { t: "sl", x1: 203, x2: 221, y: 178 },
    "v-aor": { t: "sl", x1: 229, x2: 247, y: 178 }
  };
  function valve(id) { const v = VALVES[id]; return `<g id="${id}" class="hv-valve ${v.t}"></g>`; }
  const P2 = (q) => q[0].toFixed(1) + "," + q[1].toFixed(1);
  const lerp2 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  function setValve(id, open) {
    const g = $(id); if (!g) return; const v = VALVES[id]; let h = "";
    if (v.t === "av") {
      const half = (v.x2 - v.x1) / 2, L = half * 1.02, th = 0.22 + open * 1.12;
      [[v.x1, 1, v.pap[0]], [v.x2, -1, v.pap[1]]].forEach(([hx, sg, pp]) => {
        const H = [hx, v.y], T = [hx + sg * L * Math.cos(th), v.y + L * Math.sin(th)];
        const d = [T[0] - H[0], T[1] - H[1]], n = [-d[1] / L, d[0] / L], m = [(H[0] + T[0]) / 2, (H[1] + T[1]) / 2], k = sg * 7;
        h += `<path d="M${P2(H)} Q${P2([m[0] + n[0] * k, m[1] + n[1] * k])} ${P2(T)} Q${P2([m[0] - n[0] * k * 0.35, m[1] - n[1] * k * 0.35])} ${P2(H)}Z" fill="url(#hvLeaf)" stroke="#b45309" stroke-width=".8"/>`;
        // chordae tendineae: slack (curved) when open, taut (straight) when shut
        [-4, 0, 4].forEach((o, i) => {
          const tp = lerp2(H, T, 0.72 + i * 0.12), pt = [pp[0] + o, pp[1]], mid = lerp2(tp, pt, 0.5), sag = open * 6 * sg;
          h += `<path d="M${P2(tp)} Q${P2([mid[0] + sag, mid[1]])} ${P2(pt)}" fill="none" stroke="#fde68a" stroke-opacity=".75" stroke-width=".7"/>`;
        });
      });
    } else {
      const cx = (v.x1 + v.x2) / 2, W = v.x2 - v.x1, y = v.y;
      const cusp = (cl, op) => { const q = cl.map((p, i) => lerp2(p, op[i], open)); return `<path d="M${P2(q[0])} Q${P2(q[1])} ${P2(q[2])} Q${P2(q[3])} ${P2(q[0])}Z" fill="url(#hvLeaf)" stroke="#b45309" stroke-width=".7"/>`; };
      h += cusp([[cx - W * 0.22, y + 1], [cx, y + 8], [cx + W * 0.22, y + 1], [cx, y + 3]], [[cx - 1.5, y], [cx, y - 6], [cx + 1.5, y - 11], [cx + 0.5, y - 5]]).replace('fill="url(#hvLeaf)"', 'fill="url(#hvLeaf)" opacity=".6"');
      h += cusp([[v.x1, y], [(v.x1 + cx) / 2, y + 11], [cx, y], [(v.x1 + cx) / 2, y + 4]], [[v.x1, y], [v.x1 + 5, y - 6], [v.x1 + 2.5, y - 13], [v.x1 + 1, y - 6]]);
      h += cusp([[v.x2, y], [(v.x2 + cx) / 2, y + 11], [cx, y], [(v.x2 + cx) / 2, y + 4]], [[v.x2, y], [v.x2 - 5, y - 6], [v.x2 - 2.5, y - 13], [v.x2 - 1, y - 6]]);
    }
    g.innerHTML = h;
  }
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  function heartFrame() {
    const host = $("hv-parts"); if (!host) { fl.raf = 0; return; }
    const now = performance.now(), dt = Math.min(0.05, (now - (fl.last || now)) / 1000); fl.last = now;
    if (fl.play) fl.t += dt * (fl.slow ? 0.3 : 1);
    const per = 1.4, p = (fl.t / per) % 1; // cardiac cycle
    const sys = sm(0.55, 0.6, p) * (1 - sm(0.92, 0.97, p)); // ventricular systole
    const atr = sm(0.4, 0.47, p) * (1 - sm(0.52, 0.57, p)); // atrial kick
    setValve("v-tri", 1 - sys); setValve("v-mit", 1 - sys); setValve("v-pul", sys); setValve("v-aor", sys);
    const vs = 1 - 0.06 * sys, as = 1 - 0.05 * atr;
    const V = $("hv-vent"), A = $("hv-atr");
    if (V) V.setAttribute("transform", `translate(${228 * (1 - vs)},${250 * (1 - vs)}) scale(${vs})`);
    if (A) A.setAttribute("transform", `translate(${228 * (1 - as)},${156 * (1 - as)}) scale(${as})`);
    const ph = $("hv-phase"); if (ph) ph.textContent = sys > 0.5 ? "SYSTOLE · ventricles contract · Atrioventricular (AV) valves shut, semilunar valves open" : atr > 0.3 ? "Atrial contraction · topping up the ventricles" : "DIASTOLE · ventricles fill · Atrioventricular (AV) valves open, semilunar valves shut";
    const c = host.children, speed = 34 + 60 * sys; fl.flow = (fl.flow || 0) + (fl.play ? dt * speed * (fl.slow ? 0.3 : 1) : 0);
    for (let i = 0; i < c.length; i++) { const d = fl.flow + (i / NP) * LTOT, q = loopAt(d); c[i].setAttribute("cx", q[0].toFixed(1)); c[i].setAttribute("cy", q[1].toFixed(1)); c[i].setAttribute("fill", mix(oxyAt(d))); }
    fl.raf = requestAnimationFrame(heartFrame);
  }
  function startHeart() { if (!fl.raf) { fl.last = 0; fl.raf = requestAnimationFrame(heartFrame); } }
  function flowSVG() {
    const pts = (a) => a.map((q) => q.join(",")).join(" ");
    return `<svg class="lab-svg" viewBox="0 0 440 400" role="img" aria-label="Four-chamber heart cross-section with blood flow">
      <defs>
        <radialGradient id="hvMyo" cx="45%" cy="40%" r="70%"><stop offset="0" stop-color="#9f1239"/><stop offset="1" stop-color="#4c0519"/></radialGradient>
        <linearGradient id="hvR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1e3a8a"/><stop offset="1" stop-color="#1d4ed8"/></linearGradient>
        <linearGradient id="hvL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7f1d1d"/><stop offset="1" stop-color="#b91c1c"/></linearGradient>
        <linearGradient id="hvLeaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbeb"/><stop offset="1" stop-color="#fcd34d"/></linearGradient>
        <radialGradient id="hvSheen" cx="35%" cy="25%" r="60%"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
        <linearGradient id="hvPap" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#4c0519"/><stop offset="1" stop-color="#9f1239"/></linearGradient>
        <filter id="hvGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      <g font-family="Inter,sans-serif" font-size="12" font-weight="700">
      <polyline points="${pts([[270, 376], [60, 376], [60, 182], [118, 176]])}" fill="none" stroke="#1d4ed8" stroke-width="16" stroke-linejoin="round" opacity=".45"/>
      <path d="M128,26 L128,124" stroke="#1d4ed8" stroke-width="18" opacity=".55" stroke-linecap="round"/><text x="98" y="22" fill="#93c5fd" font-size="10">SVC</text>
      <polyline points="${pts([[205, 92], [178, 72]])}" fill="none" stroke="#1d4ed8" stroke-width="14" opacity=".45"/>
      <polyline points="${pts([[262, 64], [330, 68], [330, 110]])}" fill="none" stroke="#b91c1c" stroke-width="14" stroke-linejoin="round" opacity=".45"/>
      <path d="M360,112 L340,126 M364,138 L342,146 M306,84 L304,118" stroke="#b91c1c" stroke-width="7" opacity=".6" stroke-linecap="round"/>
      <polyline points="${pts([[380, 100], [400, 140], [400, 376], [270, 376]])}" fill="none" stroke="#b91c1c" stroke-width="16" stroke-linejoin="round" opacity=".45"/>
      <rect x="170" y="4" width="100" height="26" rx="8" fill="#334155"/><text x="220" y="21" text-anchor="middle" fill="#e2e8f0">Airway</text>
      <rect x="140" y="46" width="160" height="44" rx="14" fill="#0e7490" opacity=".9"/><text x="220" y="62" text-anchor="middle" fill="#fff">LUNGS</text><text x="220" y="80" text-anchor="middle" fill="#a5f3fc" font-size="9">gas exchange: blue → red</text>
      <path d="M110,162 Q108,118 150,112 L205,116 Q224,104 242,116 L318,110 Q354,116 354,154 Q358,236 306,300 Q272,342 246,346 Q220,346 198,320 Q130,266 114,208Z" fill="url(#hvMyo)" stroke="#fda4af" stroke-opacity=".35" stroke-width="2"/>
      <path d="M110,162 Q108,118 150,112 L205,116 Q224,104 242,116 L318,110 Q354,116 354,154 Q358,236 306,300 Q272,342 246,346 Q220,346 198,320 Q130,266 114,208Z" fill="url(#hvSheen)"/>
      <g id="hv-atr">
        <path d="M122,128 Q124,122 150,122 L216,124 L216,192 L126,194 Q118,160 122,128Z" fill="url(#hvR)"/>
        <path d="M234,124 L316,120 Q342,124 342,152 L340,190 L234,192Z" fill="url(#hvL)"/>
      </g>
      <g id="hv-vent">
        <path d="M128,206 L214,206 L214,300 Q206,318 196,310 Q144,268 128,206Z" fill="url(#hvR)"/>
        <path d="M240,206 L330,206 Q330,250 300,286 Q272,318 254,318 Q240,312 240,290Z" fill="url(#hvL)"/>
      </g>
      <g fill="url(#hvPap)"><path d="M142,300 Q146,280 150,268 Q156,282 160,298Z"/><path d="M190,310 Q192,288 194,274 Q200,290 204,306Z"/><path d="M252,300 Q258,284 262,272 Q268,286 272,302Z"/><path d="M300,290 Q306,274 310,262 Q316,276 320,286Z"/></g>
      <g stroke="#3f0712" stroke-opacity=".55" stroke-width="1.4" fill="none"><path d="M132,226 q6,4 2,9 q-5,5 1,10 M136,256 q7,3 3,9 M210,226 q-6,5 -2,10 q4,6 -2,11 M244,232 q6,4 2,10 q-4,6 2,11 M326,226 q-7,4 -3,10 q4,6 -3,11 M284,306 q4,-6 10,-4"/></g>
      <path d="M225,116 L225,320" stroke="#4c0519" stroke-width="10" stroke-linecap="round"/>
      <ellipse cx="224" cy="160" rx="4" ry="7" fill="#7f1d1d" opacity=".7"/>
      <text x="168" y="150" text-anchor="middle" fill="#fff">RA</text><text x="168" y="248" text-anchor="middle" fill="#fff">RV</text>
      <text x="290" y="146" text-anchor="middle" fill="#fff">LA</text><text x="286" y="244" text-anchor="middle" fill="#fff">LV</text>
      <text x="292" y="300" text-anchor="middle" fill="#fecdd3" font-size="9">thick LV wall</text>
      <path d="M204,246 Q214,214 212,178 Q210,140 207,124 L205,92" fill="none" stroke="#2563eb" stroke-width="16" opacity=".75" stroke-linecap="round"/>
      <path d="M207,112 Q190,100 170,96 M207,112 Q226,100 250,94" stroke="#2563eb" stroke-width="9" fill="none" opacity=".7" stroke-linecap="round"/>
      <path d="M262,98 L258,72 M282,97 L282,70 M300,98 L306,72" stroke="#dc2626" stroke-width="6" opacity=".7" stroke-linecap="round"/>
      <path d="M246,246 Q236,214 238,178 Q240,130 252,104 Q268,96 300,98 L380,100" fill="none" stroke="#dc2626" stroke-width="16" opacity=".75" stroke-linecap="round" stroke-linejoin="round"/>
      ${valve("v-tri", 138, 202, 204, 202, 1)}${valve("v-mit", 250, 202, 322, 202, 1)}${valve("v-pul", 202, 178, 222, 178, -1)}${valve("v-aor", 228, 178, 248, 178, -1)}
      <text x="150" y="292" fill="#fecdd3" font-size="8" text-anchor="middle">papillary m.</text><text x="316" y="232" fill="#fef3c7" font-size="8" text-anchor="middle">chordae</text>
      <g id="hv-parts" filter="url(#hvGlow)">${Array.from({ length: NP }, () => `<circle r="3.6" cx="-20" cy="-20"/>`).join("")}</g>
      <rect x="170" y="362" width="200" height="30" rx="8" fill="#334155"/><text x="270" y="381" text-anchor="middle" fill="#e2e8f0">BODY TISSUES</text>
      <text x="68" y="300" fill="#93c5fd" font-size="10">IVC</text><text x="148" y="110" fill="#93c5fd" font-size="10">Pulm. trunk ↑</text><text x="336" y="132" fill="#fca5a5" font-size="10">Pulm. veins</text><text x="344" y="94" fill="#fca5a5">Aorta</text>
      <text x="171" y="222" text-anchor="middle" fill="#fde047" font-size="10">tricuspid</text><text x="286" y="222" text-anchor="middle" fill="#fde047" font-size="10">mitral</text>
      <text x="196" y="170" fill="#fde047" font-size="9" text-anchor="end">pulm.</text><text x="254" y="170" fill="#fde047" font-size="9">aortic</text>
      <text x="220" y="398" text-anchor="middle" fill="#cbd5e1" font-size="10" id="hv-phase"></text>
      <circle id="flow-dot" r="9" fill="#60a5fa" stroke="#fff" stroke-width="2"/>
      </g></svg>`;
  }
  function renderFlow() {
    const r = ROUTES[fl.route]; const done = r.path.slice(0, fl.i + 1);
    const nextKey = r.path[fl.i + 1];
    let opts = "";
    if (fl.mode === "trace" && nextKey) {
      const pool = shuffle(Object.keys(NAMES).filter((k) => k !== nextKey && !done.includes(k))).slice(0, 3);
      opts = shuffle([nextKey, ...pool]).map((k) => `<button class="btn" data-next="${k}">${esc(NAMES[k])}</button>`).join("");
    }
    $("lab-body").innerHTML = `<div class="lab-grid"><div class="card">${flowSVG()}</div><div class="card">
      <div class="seg" id="flow-route"><button data-r="iv" class="${fl.route === "iv" ? "on" : ""}">Intravenous (IV) drug (left arm)</button><button data-r="gas" class="${fl.route === "gas" ? "on" : ""}">Inhaled gas</button></div>
      <div class="row gap wrap mt"><div class="seg" id="flow-mode"><button data-m="trace" class="${fl.mode === "trace" ? "on" : ""}">I trace it</button><button data-m="watch" class="${fl.mode === "watch" ? "on" : ""}">Watch</button></div><button class="btn sm ghost" id="flow-reset">Restart</button></div>
      <div class="row gap wrap mt"><button class="btn sm" id="hv-play">${fl.play ? "❚❚ Pause heart" : "▶ Play heart"}</button><label class="switch"><input type="checkbox" id="hv-slow" ${fl.slow ? "checked" : ""}><span></span>Slow motion</label></div>
      <h3 class="mt">${esc(r.title)}</h3>
      <div class="steps">${done.map((k) => `<span class="step done">${esc(NAMES[k])}</span>`).join("")}</div>
      ${nextKey ? (fl.mode === "trace" ? `<p><b>Where does it go next?</b> <span class="muted">${fl.wrong ? `${fl.wrong} miss${fl.wrong > 1 ? "es" : ""}` : ""}</span></p><div class="choices">${opts}</div>` : `<button class="btn primary" id="flow-play">Play route</button>`)
        : `<div class="fact"><b class="good">Route complete.</b> First heart chamber reached: <b>${esc(NAMES[r.first])}</b>. ${esc(r.why)}</div>`}
      <div class="fact hy"><b>Valve check:</b> right atrium (RA) → <b>tricuspid</b> → right ventricle (RV) → <b>pulmonary valve</b> → pulmonary trunk · Left atrium (LA) → <b>mitral</b> → left ventricle (LV) → <b>aortic valve</b> → aorta. Chordae tendineae stop the atrioventricular (AV) valve leaflets everting into the atria.</div>
    </div></div>`;
    placeDot(N[r.path[fl.i]]);
    startHeart();
  }
  function placeDot(p) { const d = $("flow-dot"); if (d) { d.setAttribute("cx", p[0]); d.setAttribute("cy", p[1]); } }
  function moveDot(a, b, cb) {
    if (reduce) { placeDot(b); cb && cb(); return; }
    const t0 = performance.now();
    const f = (t) => { const k = Math.min(1, (t - t0) / 450); placeDot([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); if (k < 1) fl.anim = requestAnimationFrame(f); else cb && cb(); };
    fl.anim = requestAnimationFrame(f);
  }
  function flowClick(e) {
    if (e.target.id === "hv-slow") { fl.slow = e.target.checked; return; }
    const b = e.target.closest("button"); if (!b) return; const r = ROUTES[fl.route];
    if (b.dataset.r) { fl.route = b.dataset.r; fl.i = 0; fl.wrong = 0; renderFlow(); }
    else if (b.dataset.m) { fl.mode = b.dataset.m; fl.i = 0; fl.wrong = 0; renderFlow(); }
    else if (b.id === "flow-reset") { fl.i = 0; fl.wrong = 0; renderFlow(); }
    else if (b.id === "hv-play") { fl.play = !fl.play; b.textContent = fl.play ? "❚❚ Pause heart" : "▶ Play heart"; }
    else if (b.dataset.next) {
      if (b.dataset.next === r.path[fl.i + 1]) { const a = N[r.path[fl.i]]; fl.i++; b.classList.add("ok-flash"); moveDot(a, N[r.path[fl.i]], renderFlow); }
      else { fl.wrong++; b.classList.add("no-flash"); b.disabled = true; }
    } else if (b.id === "flow-play") {
      b.disabled = true;
      const go = () => { if (fl.i >= r.path.length - 1) return renderFlow(); const a = N[r.path[fl.i]]; fl.i++; moveDot(a, N[r.path[fl.i]], () => setTimeout(go, 120)); };
      go();
    }
  }

  /* ================= LUNG vs PLEURA NEEDLE ================= */
  const COLS = [{ k: "mcl", name: "Midclavicular line", x: 120, lung: 6, pl: 8 }, { k: "mal", name: "Mid-axillary line", x: 270, lung: 8, pl: 10 }, { k: "post", name: "Posterior (vertebral level)", x: 420, lung: 10, pl: 12 }];
  const rowY = (n) => 30 + (n - 4) * 38;
  const pl = { side: "left", pick: null, quiz: null, score: store("pleura") || { ok: 0, n: 0 } };
  function classify(col, n) { // space between level n and n+1
    if (n + 1 <= col.lung) return "lung";
    if (n < col.pl) return "recess";
    return "below";
  }
  const RES = {
    lung: ["LUNG (parenchyma)", "#38bdf8", "Above the lung's inferior edge, so the needle enters lung tissue (through parietal pleura, pleural cavity and visceral pleura)."],
    recess: ["PLEURAL CAVITY: costodiaphragmatic recess", "#fbbf24", "Below the lung edge but above the pleural reflection. The needle enters the pleural cavity, NOT the lung (the 2-rib rule)."],
    below: ["Below the pleural reflection", "#94a3b8", "Past the lower limit of the parietal pleura: the needle passes below the pleural cavity, through the diaphragm toward the abdomen (liver on the right; stomach/spleen on the left)."]
  };
  function pleuraSVG() {
    const pts = (key) => COLS.map((c) => `${c.x},${rowY(c[key])}`);
    const L = pts("lung"), P = pts("pl");
    let rows = "";
    for (let n = 4; n <= 13; n++) {
      rows += n <= 12 ? `<path d="M40,${rowY(n) - 1} Q270,${rowY(n) - 7} 500,${rowY(n) + 3}" stroke="#57534e" stroke-width="13" fill="none" opacity=".55"/><path d="M40,${rowY(n) - 1} Q270,${rowY(n) - 7} 500,${rowY(n) + 3}" stroke="url(#plRib)" stroke-width="9" fill="none"/><path d="M40,${rowY(n) + 3} Q270,${rowY(n) - 3} 500,${rowY(n) + 7}" stroke="#a8a29e" stroke-width="1.2" fill="none" opacity=".7"/>` : `<line x1="40" x2="500" y1="${rowY(n)}" y2="${rowY(n)}" stroke="#94a3b8" stroke-opacity=".5" stroke-dasharray="4 4"/>`;
      rows += `<text x="8" y="${rowY(n) + 4}" font-size="11" fill="#94a3b8">${n <= 12 ? "rib " + n : ""}</text><text x="${COLS[2].x + 52}" y="${rowY(n) + 4}" font-size="11" fill="#ddd6fe" stroke="#0f172a" stroke-width="3">${n <= 12 ? "T" + n : "L1"}</text>`;
    }
    let cells = "";
    COLS.forEach((c) => {
      const maxN = c.k === "post" ? 12 : 11;
      for (let n = 4; n <= maxN; n++) {
        const y0 = rowY(n), y1 = rowY(n + 1);
        cells += `<rect class="ics" data-c="${c.k}" data-n="${n}" x="${c.x - 55}" y="${y0 + 3}" width="110" height="${y1 - y0 - 6}" rx="6" fill="transparent" stroke="transparent"/>`;
      }
    });
    return `<svg class="lab-svg" id="pl-svg" viewBox="0 0 520 420" role="img" aria-label="Lung and pleura levels diagram">
      <g font-family="Inter,sans-serif" font-weight="600" style="paint-order:stroke;stroke-linejoin:round">
      <defs>
        <linearGradient id="plRib" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fafaf9"/><stop offset=".55" stop-color="#e7e5e4"/><stop offset="1" stop-color="#a8a29e"/></linearGradient>
        <linearGradient id="plWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7f1d1d" stop-opacity=".55"/><stop offset="1" stop-color="#450a0a" stop-opacity=".55"/></linearGradient>
        <radialGradient id="plLung" cx="50%" cy="30%" r="80%"><stop offset="0" stop-color="#fda4af"/><stop offset="1" stop-color="#be5a7a"/></radialGradient>
        <linearGradient id="plRec" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde68a" stop-opacity=".55"/><stop offset="1" stop-color="#f59e0b" stop-opacity=".35"/></linearGradient>
        <pattern id="plAlv" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="4.5" cy="4.5" r="3" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1"/></pattern>
        <pattern id="plIcm" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><line x1="0" y1="0" x2="0" y2="8" stroke="#fecaca" stroke-opacity=".12" stroke-width="2"/></pattern>
        <filter id="plSoft"><feGaussianBlur stdDeviation="1.2"/></filter>
      </defs>
      <rect x="40" y="10" width="460" height="400" rx="6" fill="url(#plWall)"/><rect x="40" y="10" width="460" height="400" rx="6" fill="url(#plIcm)"/>
      <path d="M40,${rowY(7) + 30} Q150,${rowY(9) + 10} 270,${rowY(11) - 6} Q390,${rowY(12) + 10} 500,${rowY(12) + 40} L500,410 L40,410Z" fill="#7c2d12" opacity=".5"/>
      <text x="210" y="${rowY(13) + 20}" font-size="11" fill="#fdba74" opacity=".9" text-anchor="middle">↓ diaphragm</text>
      <path d="M40,10 L500,10 L500,${rowY(10) + 20} L${COLS[2].x},${rowY(COLS[2].pl)} L${COLS[1].x},${rowY(COLS[1].pl)} L${COLS[0].x},${rowY(COLS[0].pl)} L40,${rowY(7) + 4}Z" fill="url(#plRec)"/>
      <path d="M40,10 L500,10 L500,${rowY(10) - 18} L${L[2]} L${L[1]} L${L[0]} L40,${rowY(5) + 6}Z" fill="url(#plLung)" opacity=".8" filter="url(#plSoft)"/>
      <path d="M40,10 L500,10 L500,${rowY(10) - 18} L${L[2]} L${L[1]} L${L[0]} L40,${rowY(5) + 6}Z" fill="url(#plAlv)"/>
      ${rows}
      <polyline points="40,${rowY(5) + 6} ${L.join(" ")} 500,${rowY(10) - 18}" fill="none" stroke="#38bdf8" stroke-width="4"/>
      <polyline points="40,${rowY(7) + 4} ${P.join(" ")} 500,${rowY(10) + 20}" fill="none" stroke="#fbbf24" stroke-width="4" stroke-dasharray="9 5"/>
      ${COLS.map((c) => `<line x1="${c.x}" x2="${c.x}" y1="10" y2="410" stroke="#e2e8f0" stroke-opacity=".35" stroke-dasharray="3 5"/><text x="${c.x}" y="${c.k === "mal" ? 404 : 404}" text-anchor="middle" font-size="12" fill="#e2e8f0">${c.k === "mcl" ? "MCL" : c.k === "mal" ? "MAL" : "Posterior"}</text>`).join("")}
      ${COLS.map((c) => `<circle cx="${c.x}" cy="${rowY(c.lung)}" r="6" fill="#38bdf8"/><text x="${c.x + 9}" y="${rowY(c.lung) - 6}" font-size="12" fill="#7dd3fc" stroke="#0f172a" stroke-width="3">lung ${c.k === "post" ? "T" : ""}${c.lung}</text><circle cx="${c.x}" cy="${rowY(c.pl)}" r="6" fill="#fbbf24"/><text x="${c.x + 9}" y="${rowY(c.pl) - 6}" font-size="12" fill="#fde68a" stroke="#0f172a" stroke-width="3">pleura ${c.k === "post" ? "T" : ""}${c.pl}</text>`).join("")}
      ${cells}
      <g id="needle"></g>
      </g></svg>`;
  }
  function renderPleura() {
    const s = pl.score;
    $("lab-body").innerHTML = `<div class="lab-grid"><div class="card"><p class="muted sm">Chest wall "unrolled" from front (midclavicular line, MCL) to side (mid-axillary line, MAL) to back. Blue = lung; yellow = pleural cavity below the lung (costodiaphragmatic recess). Click any intercostal space to insert the needle.</p>${pleuraSVG()}</div>
      <div class="card"><div class="row gap wrap"><div class="seg" id="pl-side"><button data-s="right" class="${pl.side === "right" ? "on" : ""}">Right side</button><button data-s="left" class="${pl.side === "left" ? "on" : ""}">Left side</button></div><button class="btn sm" id="pl-quiz">Quiz me</button></div>
      <div class="fact hy"><b>2-rib rule</b><br>Lung edge: Midclavicular line (MCL) <b>rib 6</b> · Mid-axillary line (MAL) <b>rib 8</b> · posterior <b>T10</b><br>Parietal pleura: MCL <b>rib 8</b> · MAL <b>rib 10</b> · posterior <b>T12</b></div>
      <div id="pl-out"><p class="muted">Pick an intercostal space on the diagram.</p></div>
      <p class="muted">Quiz score: <b>${s.ok}</b> / ${s.n}</p></div></div>`;
  }
  function needleAt(c, n, kind) {
    const col = COLS.find((x) => x.k === c); const y = (rowY(n) + rowY(n + 1)) / 2;
    const color = RES[kind][1];
    $("needle").innerHTML = `<g transform="rotate(11 ${col.x} ${y})"><line x1="${col.x - 46}" y1="${y}" x2="${col.x}" y2="${y}" stroke="#e5e7eb" stroke-width="2.2"/><rect x="${col.x - 98}" y="${y - 7}" width="52" height="14" rx="3" fill="#e0f2fe" fill-opacity=".85" stroke="#94a3b8"/><rect x="${col.x - 94}" y="${y - 5}" width="30" height="10" fill="${color}" opacity=".7"/><rect x="${col.x - 110}" y="${y - 9}" width="12" height="18" rx="2" fill="#cbd5e1"/></g><circle cx="${col.x}" cy="${y}" r="7" fill="${color}" stroke="#fff" stroke-width="2"><animate attributeName="r" values="7;10;7" dur="1.2s" repeatCount="indefinite"/></circle>`;
    document.querySelectorAll("#pl-svg .ics").forEach((r) => { r.setAttribute("stroke", "transparent"); });
    const cell = document.querySelector(`#pl-svg .ics[data-c="${c}"][data-n="${n}"]`); cell && cell.setAttribute("stroke", color);
  }
  const spaceName = (c, n) => c === "post" ? `T${n}–T${n + 1} level, posteriorly` : `${n}${["th", "st", "nd", "rd"][n % 10 > 3 || [11, 12, 13].includes(n) ? 0 : n % 10] || "th"} intercostal space, ${c === "mcl" ? "midclavicular line" : "mid-axillary line"}`;
  function pleuraPick(c, n) {
    const col = COLS.find((x) => x.k === c); const kind = classify(col, n);
    needleAt(c, n, kind);
    const [name, color, why] = RES[kind];
    const sideTxt = kind === "lung" ? `${pl.side} lung` : kind === "recess" ? `${pl.side} pleural cavity` : "";
    $("pl-out").innerHTML = `<div class="fact" style="border-left-color:${color}"><b>${esc(spaceName(c, n))} (${pl.side})</b><br>→ <b style="color:${color}">${esc(name)}</b>${sideTxt ? ` · ${esc(sideTxt)}` : ""}<br><span class="muted">${esc(why)}</span></div>`;
  }
  function pleuraQuiz() {
    const col = COLS[Math.floor(Math.random() * 3)];
    const lo = 4, hi = col.k === "post" ? 12 : 11;
    // bias toward the high-yield zone around the lower edges
    const n = Math.random() < 0.75 ? Math.max(lo, Math.min(hi, col.lung - 1 + Math.floor(Math.random() * 4))) : lo + Math.floor(Math.random() * (hi - lo + 1));
    pl.quiz = { c: col.k, n, kind: classify(col, n) };
    $("pl-out").innerHTML = `<div class="fact"><b>A needle is inserted at the ${esc(spaceName(col.k, n))} on the ${pl.side}.</b><br>What does it enter?</div>
      <div class="choices"><button class="btn" data-pa="lung">${pl.side === "left" ? "Left" : "Right"} lung</button><button class="btn" data-pa="recess">${pl.side === "left" ? "Left" : "Right"} pleural cavity (recess)</button><button class="btn" data-pa="below">Below the pleura (abdomen)</button></div>`;
  }
  function pleuraAnswer(a) {
    const q = pl.quiz; pl.quiz = null; const ok = a === q.kind; pl.score.n++; if (ok) pl.score.ok++; store("pleura", pl.score);
    needleAt(q.c, q.n, q.kind);
    const [name, color, why] = RES[q.kind];
    $("pl-out").innerHTML = `<div class="fact" style="border-left-color:${ok ? "var(--good)" : "var(--bad)"}"><b class="${ok ? "good" : "bad"}">${ok ? "✓ Correct" : "✗ Not quite"}</b> — ${esc(spaceName(q.c, q.n))}: <b style="color:${color}">${esc(name)}</b><br><span class="muted">${esc(why)}</span></div><button class="btn primary" id="pl-quiz">Next question</button>`;
    document.querySelector("#lab-body .card:last-child p.muted:last-child").innerHTML = `Quiz score: <b>${pl.score.ok}</b> / ${pl.score.n}`;
  }
  function pleuraClick(e) {
    const r = e.target.closest(".ics"); if (r && !pl.quiz) return pleuraPick(r.dataset.c, +r.dataset.n);
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.s) { pl.side = b.dataset.s; renderPleura(); }
    else if (b.id === "pl-quiz") pleuraQuiz();
    else if (b.dataset.pa) pleuraAnswer(b.dataset.pa);
  }

  /* ================= MUSCLE CONTRACTION ================= */
  const mu = { ang: 15, len: 100, tension: 0, move: "—", type: "Relaxed", busy: false, q: 0, score: store("muscle") || { ok: 0, n: 0 } };
  const SCEN = [
    ["You push as hard as you can against a solid wall; nothing moves.", "Isometric"],
    ["You lift a heavy suitcase off the floor.", "Concentric"],
    ["You slowly lower a suitcase back to the floor.", "Eccentric"],
    ["You hold a dumbbell perfectly still with your elbow bent at 90°.", "Isometric"],
    ["You pull yourself up to a bar — the working muscles shorten.", "Concentric"],
    ["You sit down slowly and controlled into a chair.", "Eccentric"],
    ["You try to lift a suitcase that's far too heavy; it doesn't budge.", "Isometric"],
    ["You stand up from a squat — the working muscles shorten.", "Concentric"],
    ["You walk down stairs, controlling each step as the working muscles lengthen.", "Eccentric"],
    ["You hold a plank position without moving.", "Isometric"]
  ];
  function armSVG(opt) {
    opt = opt || {};
    const S = [110, 34], E = [110, 142], Lf = 108, a = (mu.ang * Math.PI) / 180;
    const u = [Math.sin(a), Math.cos(a)], n = [Math.cos(a), -Math.sin(a)]; // forearm axis, anterior normal
    const P = (o, du, dn) => [o[0] + u[0] * du + n[0] * dn, o[1] + u[1] * du + n[1] * dn];
    const f = (q) => q[0].toFixed(1) + "," + q[1].toFixed(1);
    const W = P(E, Lf, 0);
    const O = [118, 52], I = P(E, 28, 6);
    const d = [I[0] - O[0], I[1] - O[1]], dl = Math.hypot(d[0], d[1]);
    let m = [-d[1] / dl, d[0] / dl]; if (m[0] < 0) m = [-m[0], -m[1]];
    const T1 = [O[0] + d[0] * 0.14, O[1] + d[1] * 0.14], T2 = [O[0] + d[0] * 0.8, O[1] + d[1] * 0.8];
    const bw = 8 + Math.max(0, 100 - mu.len) * 0.42 + mu.tension * 0.05;
    const C = (t, k) => [T1[0] + (T2[0] - T1[0]) * t + m[0] * k, T1[1] + (T2[1] - T1[1]) * t + m[1] * k];
    const belly = `M${f(T1)} C${f(C(0.22, bw * 1.35))} ${f(C(0.78, bw * 1.35))} ${f(T2)} C${f(C(0.78, -bw * 0.55))} ${f(C(0.22, -bw * 0.55))} ${f(T1)}Z`;
    const stri = [0.25, 0.5, 0.75].map((k) => `M${f(C(0.08, bw * (k * 1.6 - 0.5)))} Q${f(C(0.5, bw * (k * 2.2 - 0.4)))} ${f(C(0.92, bw * (k * 1.6 - 0.5)))}`).join(" ");
    const sat = 0.55 + mu.tension / 220;
    const floorY = 330, caseTop = Math.min(W[1] + 16, floorY - 62), cx = W[0];
    const load = mu.heavy ? 1 : 0.55;
    const shake = mu.type === "Isometric" && mu.tension > 50 && !reduce && !mu.paused ? `<animateTransform attributeName="transform" type="translate" values="0 0;1 0;-1 0;0 0" dur=".15s" repeatCount="indefinite"/>` : "";
    const fl = 18 + mu.tension * 0.55, fu = [-d[0] / dl, -d[1] / dl], FA = [I[0] + fu[0] * fl, I[1] + fu[1] * fl];
    const gy = caseTop + 8, gl = 22 + load * 30;
    const rel = { Isometric: "Muscle force = load → no movement", Concentric: "Muscle force > load → muscle SHORTENS", Eccentric: "Muscle force < load → muscle LENGTHENS (controlled)", Relaxed: "Pick an action, then ▶ Play" }[mu.type];
    const bone = (A, B, w) => `<line x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" stroke="#a8a29e" stroke-width="${w + 3}" stroke-linecap="round"/><line x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" stroke="#f5f5f4" stroke-width="${w}" stroke-linecap="round"/>`;
    return `<svg class="lab-svg" viewBox="0 0 420 340" role="img" aria-label="Anatomical elbow model lifting a suitcase">
      <defs>
        <linearGradient id="muBelly" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fb7185" stop-opacity="${sat}"/><stop offset="1" stop-color="#be123c" stop-opacity="${Math.min(1, sat + 0.15)}"/></linearGradient>
        <marker id="arF" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="3.6" markerHeight="3.6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10Z" fill="#fbbf24"/></marker>
        <marker id="arQ" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10Z" fill="#fde047"/></marker>
        <marker id="arG" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="3.6" markerHeight="3.6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10Z" fill="#38bdf8"/></marker>
      </defs>
      <line x1="0" x2="420" y1="${floorY}" y2="${floorY}" stroke="#64748b" stroke-width="3"/>
      <g opacity=".14" stroke="#cbd5e1" stroke-linecap="round" fill="none"><line x1="${S[0]}" y1="${S[1]}" x2="${E[0]}" y2="${E[1]}" stroke-width="54"/><line x1="${E[0]}" y1="${E[1]}" x2="${W[0].toFixed(1)}" y2="${W[1].toFixed(1)}" stroke-width="40"/></g>
      <circle cx="${S[0]}" cy="${S[1]}" r="17" fill="#f5f5f4" stroke="#a8a29e" stroke-width="3"/>
      <path d="M101,46 Q110,52 119,46 L117,122 Q127,132 123,146 Q110,154 97,146 Q93,132 103,122Z" fill="#f5f5f4" stroke="#a8a29e" stroke-width="3"/>
      ${bone(P(E, -12, -6), P(E, Lf - 6, -3), 7)}
      ${bone(P(E, 8, 5), P(E, Lf - 4, 5), 6)}
      <circle cx="${E[0]}" cy="${E[1]}" r="8" fill="#e7e5e4" stroke="#78716c" stroke-width="2"/>
      <ellipse cx="${W[0].toFixed(1)}" cy="${W[1].toFixed(1)}" rx="9" ry="13" transform="rotate(${(-mu.ang).toFixed(1)} ${W[0].toFixed(1)} ${W[1].toFixed(1)})" fill="#fcd9bd" stroke="#d6a77a" stroke-width="2"/>
      <line x1="${O[0]}" y1="${O[1]}" x2="${T1[0].toFixed(1)}" y2="${T1[1].toFixed(1)}" stroke="#f1f5f9" stroke-width="4" stroke-linecap="round"/>
      <line x1="${T2[0].toFixed(1)}" y1="${T2[1].toFixed(1)}" x2="${I[0].toFixed(1)}" y2="${I[1].toFixed(1)}" stroke="#f1f5f9" stroke-width="4" stroke-linecap="round"/>
      <path d="${belly}" fill="url(#muBelly)" stroke="#fecdd3" stroke-width="1.5"/>
      <path d="${stri}" fill="none" stroke="#fff1f2" stroke-width="1" opacity=".55"/>
      <line x1="${I[0].toFixed(1)}" y1="${I[1].toFixed(1)}" x2="${FA[0].toFixed(1)}" y2="${FA[1].toFixed(1)}" stroke="#fbbf24" stroke-width="4" marker-end="url(#arF)" opacity="${mu.tension ? 1 : 0.25}"/>
      <g>${shake}<line x1="${cx.toFixed(1)}" y1="${W[1].toFixed(1)}" x2="${cx.toFixed(1)}" y2="${caseTop}" stroke="#e2e8f0" stroke-width="3"/>
      <rect x="${(cx - 45).toFixed(1)}" y="${caseTop}" width="90" height="60" rx="8" fill="#b45309"/><rect x="${(cx - 15).toFixed(1)}" y="${caseTop - 8}" width="30" height="10" rx="4" fill="none" stroke="#e2e8f0" stroke-width="3"/>
      <text x="${cx.toFixed(1)}" y="${caseTop + 22}" text-anchor="middle" font-size="12" font-weight="800" fill="#fff" font-family="Inter,sans-serif">${mu.heavy ? "TOO HEAVY" : "SUITCASE"}</text>
      <line x1="${(cx + 52).toFixed(1)}" y1="${gy}" x2="${(cx + 52).toFixed(1)}" y2="${gy + gl}" stroke="#38bdf8" stroke-width="4" marker-end="url(#arG)"/></g>
      ${opt.blind ? `<g class="tq">${[[O, T1], [T2, I]].map(([A, B], k) => { const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, tx = mx + (k ? 70 : 64), ty = my + (k ? 26 : -18); return `<line x1="${A[0].toFixed(1)}" y1="${A[1].toFixed(1)}" x2="${B[0].toFixed(1)}" y2="${B[1].toFixed(1)}" stroke="#fde047" stroke-width="6" stroke-linecap="round" opacity=".9"/><line x1="${tx.toFixed(1)}" y1="${ty.toFixed(1)}" x2="${(mx + 7).toFixed(1)}" y2="${my.toFixed(1)}" stroke="#fde047" stroke-width="3" marker-end="url(#arQ)"/>`; }).join("")}</g>` : ""}
      <g font-family="Inter,sans-serif" font-size="11" font-weight="700" ${opt.blind ? 'display="none"' : ""}>
        <g transform="translate(300,42)"><rect width="112" height="44" rx="8" fill="#0f172a" opacity=".85"/><line x1="10" y1="15" x2="30" y2="15" stroke="#fbbf24" stroke-width="4" marker-end="url(#arF)"/><text x="36" y="19" fill="#fbbf24">Muscle force</text><line x1="10" y1="33" x2="30" y2="33" stroke="#38bdf8" stroke-width="4" marker-end="url(#arG)"/><text x="36" y="37" fill="#38bdf8">Gravity (load)</text></g>
        <text x="${(C(0.5, bw * 1.6)[0] + 6).toFixed(1)}" y="${C(0.5, bw * 1.6)[1].toFixed(1)}" fill="#fda4af">muscle belly</text>
        <text x="${(O[0] + 10).toFixed(1)}" y="${O[1] - 2}" fill="#e2e8f0" font-size="10">tendon</text>
        <text x="58" y="92" fill="#d6d3d1" font-size="10">humerus</text>
        <text x="60" y="${E[1] + 4}" fill="#d6d3d1" font-size="10">elbow</text>
        <text x="${P(E, 48, -20)[0].toFixed(1)}" y="${P(E, 48, -20)[1].toFixed(1)}" fill="#d6d3d1" font-size="10" text-anchor="middle">ulna</text>
        <text x="${P(E, 48, 22)[0].toFixed(1)}" y="${P(E, 48, 22)[1].toFixed(1)}" fill="#d6d3d1" font-size="10" text-anchor="middle">radius</text>
        <rect x="190" y="8" width="222" height="24" rx="8" fill="#0f172a" opacity=".85"/><text x="301" y="24" text-anchor="middle" fill="#fef3c7">${rel}</text>
      </g>
    </svg>`;
  }
  function renderMuscle() {
    $("lab-body").innerHTML = `<div class="lab-grid"><div class="card" id="mu-arm">${armSVG()}</div><div class="card">
      <h3>The suitcase test</h3>
      <div class="choices"><button class="btn" data-mu="iso">Try to lift (too heavy)</button><button class="btn" data-mu="con">Lift it off the floor</button><button class="btn" data-mu="ecc">Lower it slowly</button><button class="btn" data-mu="hold">Hold it still</button></div>
      <div class="row gap wrap mt"><button class="btn sm" id="mu-play">${mu.looping && !mu.paused ? "❚❚ Pause" : "▶ Play"}</button><label class="switch"><input type="checkbox" id="mu-slow" ${mu.slow ? "checked" : ""}><span></span>Slow motion</label></div>
      <div id="mu-read"></div>
      <h3 class="mt">Classify it</h3><div id="mu-quiz"></div></div></div>`;
    readout(); muQuiz();
  }
  function readout() {
    const r = $("mu-read"); if (!r) return;
    r.innerHTML = `<div class="meter"><span>Muscle length</span><div class="bar"><i style="width:${mu.len * 0.75}%;--c:#f472b6"></i></div><b>${mu.len}%</b></div>
      <div class="meter"><span>Tension</span><div class="bar"><i style="width:${mu.tension}%;--c:#fbbf24"></i></div><b>${mu.tension}%</b></div>
      <div class="meter"><span>Movement</span><span></span><b>${mu.move}</b></div>
      <div class="fact"><b style="font-size:18px">${mu.type}</b><br><span class="muted">${{ Isometric: "Tension develops but muscle length stays the same — no movement.", Concentric: "Contraction creates movement: the muscle SHORTENS (force exceeds the load).", Eccentric: "The muscle gradually LENGTHENS under tension to control the lowering.", Relaxed: "Muscles attach to bone at two points through tendons or aponeuroses. Pick an action." }[mu.type]}</span></div>`;
  }
  function animateArm(toAng, toLen, dur, done) {
    cancelAnimationFrame(mu.raf);
    const a0 = mu.ang, l0 = mu.len; let el = 0, last = performance.now();
    const f = (t) => {
      if (!$("mu-arm")) { mu.busy = false; return; }
      const dt = t - last; last = t; if (!mu.paused) el += dt * (mu.slow ? 0.3 : 1);
      const k = reduce ? 1 : Math.min(1, el / dur), e = k * k * (3 - 2 * k);
      mu.ang = a0 + (toAng - a0) * e; mu.len = Math.round(l0 + (toLen - l0) * e); $("mu-arm").innerHTML = armSVG(); readout();
      if (k < 1) mu.raf = requestAnimationFrame(f); else { mu.busy = false; done && done(); }
    };
    mu.busy = true; mu.raf = requestAnimationFrame(f);
  }
  function muscleAct(k, fromLoop) {
    if (mu.busy && !fromLoop) { mu.paused = false; }
    mu.lastAct = k; if (!fromLoop) mu.looping = false;
    const again = () => { if (mu.looping && !mu.paused) mu.loopT = setTimeout(() => { if (mu.looping && $("mu-arm")) muscleAct(k, true); }, 700 * (mu.slow ? 2 : 1)); };
    if (k === "iso") { mu.heavy = true; mu.type = "Isometric"; mu.tension = 100; mu.move = "None"; animateArm(15, 100, 900, again); }
    if (k === "con") { mu.heavy = false; mu.ang = 15; mu.len = 100; mu.type = "Concentric"; mu.tension = 80; mu.move = "Lifting ↑"; animateArm(105, 70, 1600, () => { mu.move = "Lifted"; readout(); again(); }); }
    if (k === "ecc") { mu.heavy = false; mu.ang = 105; mu.len = 70; mu.type = "Eccentric"; mu.tension = 65; mu.move = "Lowering ↓"; animateArm(15, 100, 2000, () => { mu.move = "On the floor"; readout(); again(); }); }
    if (k === "hold") { mu.heavy = false; mu.type = "Isometric"; mu.tension = 60; mu.move = "None (held)"; animateArm(90, 76, 700, again); }
  }
  function muPlay(b) {
    if (mu.looping && !mu.paused) { mu.paused = true; clearTimeout(mu.loopT); }
    else if (mu.busy && mu.paused) { mu.paused = false; mu.looping = true; }
    else { mu.paused = false; mu.looping = true; clearTimeout(mu.loopT); muscleAct(mu.lastAct || "con", true); }
    b.textContent = mu.looping && !mu.paused ? "❚❚ Pause" : "▶ Play";
  }
  function muQuiz(fb) {
    const s = SCEN[mu.q % SCEN.length];
    $("mu-quiz").innerHTML = `${fb || ""}<div class="fact">${esc(s[0])}</div><div class="choices">${["Isometric", "Concentric", "Eccentric"].map((t) => `<button class="btn" data-mq="${t}">${t}</button>`).join("")}</div><p class="muted">Score: ${mu.score.ok}/${mu.score.n}</p>`;
  }
  function muscleClick(e) {
    if (e.target.id === "mu-slow") { mu.slow = e.target.checked; return; }
    const b = e.target.closest("button"); if (!b) return;
    if (b.id === "mu-play") return muPlay(b);
    if (b.dataset.mu) { clearTimeout(mu.loopT); mu.paused = false; muscleAct(b.dataset.mu); const pb = $("mu-play"); if (pb) pb.textContent = "▶ Play"; }
    if (b.dataset.mq) {
      const s = SCEN[mu.q % SCEN.length]; const ok = b.dataset.mq === s[1]; mu.score.n++; if (ok) mu.score.ok++; store("muscle", mu.score); mu.q++;
      muQuiz(`<p class="${ok ? "good" : "bad"}"><b>${ok ? "✓ Correct" : "✗ It was " + s[1]}</b> — ${esc(s[0])}</p>`);
    }
  }

  /* ================= PITUITARY & ENDOCRINE MATCHER ================= */
  const ROUNDS = [
    { t: "Which lobe releases each hormone?", b: ["Anterior pituitary (adenohypophysis)", "Posterior pituitary (neurohypophysis)"], i: [["Growth hormone (GH)", 0], ["Adrenocorticotropic hormone (ACTH)", 0], ["Thyroid-stimulating hormone (TSH)", 0], ["Follicle-stimulating hormone (FSH)", 0], ["Luteinizing hormone (LH)", 0], ["Prolactin (PRL)", 0], ["Antidiuretic hormone (ADH; vasopressin)", 1], ["Oxytocin", 1]] },
    { t: "Vascular or nervous connection?", b: ["ANTERIOR lobe · vascular link", "POSTERIOR lobe · nervous link"], i: [["Hypophyseal portal veins", 0], ["Hypothalamic releasing & inhibiting hormones", 0], ["Glandular tissue", 0], ["Hypothalamo-hypophyseal tract", 1], ["Axons from supraoptic & paraventricular nuclei", 1], ["Nerve tissue that stores hormones", 1]] },
    { t: "Match the clinical picture to the hormone", b: ["Growth hormone (GH)", "Adrenocorticotropic hormone (ACTH)", "Antidiuretic hormone (ADH)", "Prolactin", "Triiodothyronine (T3) / thyroxine (T4)", "Parathyroid hormone (PTH)"], i: [["Acromegaly (adult: big hands, feet, jaw)", 0], ["Gigantism (before growth plates close)", 0], ["Cushing disease (moon face, buffalo hump)", 1], ["Diabetes insipidus (too little)", 2], ["Syndrome of inappropriate antidiuretic hormone (SIADH): hyponatremia (too much)", 2], ["Galactorrhea + amenorrhea", 3], ["Graves disease: exophthalmos", 4], ["Cretinism (infant)", 4], ["Tetany after thyroidectomy", 5]] },
    { t: "Link each product to its organ (cross-system)", b: ["Pituitary", "Thyroid", "Parathyroid", "Adrenal cortex", "Adrenal medulla", "Pancreas (islets)", "Ovary", "Testis"], i: [["Thyroid-stimulating hormone (TSH)", 0], ["Growth hormone", 0], ["T3 & T4", 1], ["Calcitonin", 1], ["Parathyroid hormone (PTH)", 2], ["Aldosterone", 3], ["Cortisol", 3], ["Epinephrine", 4], ["Insulin", 5], ["Estrogen", 6], ["Progesterone (corpus luteum)", 6], ["Testosterone (Leydig cells)", 7]] }
  ];
  const pm = { r: 0, sel: null, done: {}, miss: 0, order: [] };
  function pitSVG() {
    return `<svg class="lab-svg" viewBox="0 0 420 220" role="img" aria-label="Hypothalamus and pituitary connections"><defs>
      <radialGradient id="ptHy" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="#a78bfa"/><stop offset="1" stop-color="#5b21b6"/></radialGradient>
      <radialGradient id="ptA" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#f87171"/><stop offset="1" stop-color="#991b1b"/></radialGradient>
      <radialGradient id="ptP" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fcd34d"/><stop offset="1" stop-color="#a16207"/></radialGradient>
      <linearGradient id="ptBone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6d3d1"/><stop offset="1" stop-color="#78716c"/></linearGradient>
      <filter id="ptGlow"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
      <g font-family="Inter,sans-serif" font-size="12" font-weight="700">
      <path d="M40,206 L40,176 Q90,170 120,186 Q150,212 210,214 Q270,212 300,186 Q330,170 380,176 L380,206Z" fill="url(#ptBone)" opacity=".85"/><text x="46" y="200" fill="#292524" font-size="10">sella turcica</text>
      <path d="M50,40 Q210,-6 370,40 Q380,74 330,82 Q210,96 90,82 Q40,74 50,40Z" fill="url(#ptHy)" opacity=".9"/>
      <text x="210" y="44" text-anchor="middle" fill="#fff">HYPOTHALAMUS</text><text x="210" y="62" text-anchor="middle" fill="#ede9fe" font-size="10">supraoptic &amp; paraventricular nuclei</text>
      <path d="M190,86 Q186,120 196,150 L226,150 Q236,120 230,86Z" fill="#c4b5fd" opacity=".4"/><text x="240" y="118" fill="#c4b5fd" font-size="11">stalk</text>
      <path d="M150,84 C152,110 160,130 168,150" stroke="#ef4444" stroke-width="5" fill="none" filter="url(#ptGlow)"/><path d="M170,86 C172,112 176,132 182,152" stroke="#ef4444" stroke-width="3" fill="none"/>
      <g fill="#fca5a5">${[0, 1, 2].map((i) => `<circle r="3"><animateMotion dur="${1.8 + i * 0.4}s" repeatCount="indefinite" path="M150,84 C152,110 160,130 168,150"/></circle>`).join("")}</g>
      <path d="M224,86 C226,112 240,134 252,154 M236,86 C240,112 252,132 264,152" stroke="#fde047" stroke-width="3" fill="none" stroke-dasharray="5 4"/>
      <g fill="#fef08a">${[0, 1].map((i) => `<circle r="2.6"><animateMotion dur="${1.4 + i * 0.5}s" repeatCount="indefinite" path="M224,86 C226,112 240,134 252,154"/></circle>`).join("")}</g>
      <path d="M100,170 Q104,146 150,146 Q206,148 206,176 Q202,200 150,202 Q104,200 100,170Z" fill="url(#ptA)"/><text x="153" y="172" text-anchor="middle" fill="#fff">ANTERIOR</text><text x="153" y="188" text-anchor="middle" fill="#fee2e2" font-size="10">blood (portal)</text>
      <path d="M220,176 Q220,148 262,146 Q312,148 316,172 Q312,198 266,200 Q222,198 220,176Z" fill="url(#ptP)"/><text x="268" y="172" text-anchor="middle" fill="#fff">POSTERIOR</text><text x="268" y="188" text-anchor="middle" fill="#fef9c3" font-size="10">nerves</text>
      <text x="60" y="130" fill="#fca5a5" font-size="10">portal vessels</text><text x="282" y="124" fill="#fde68a" font-size="10">nerve fibers</text>
    </g></svg>`;
  }

  function renderPit() {
    const R = ROUNDS[pm.r];
    if (!pm.order.length) pm.order = shuffle(R.i.map((_, k) => k));
    const left = pm.order.filter((k) => !pm.done[k]);
    $("lab-body").innerHTML = `<div class="lab-grid"><div class="card">${pitSVG()}<div class="fact hy"><b>Say it out loud:</b> Nerves go to the back (posterior); blood goes to the front (anterior). Anterior lobe = <b>FLAT PiG</b>: Follicle-stimulating hormone (FSH) · Luteinizing hormone (LH) · Adrenocorticotropic hormone (ACTH) · Thyroid-stimulating hormone (TSH) · Prolactin (PRL) · Growth hormone (GH). Posterior releases only antidiuretic hormone (ADH) + oxytocin.</div></div>
      <div class="card"><div class="row between wrap gap"><div class="seg" id="pm-rounds">${ROUNDS.map((x, k) => `<button data-pr="${k}" class="${k === pm.r ? "on" : ""}">${k + 1}</button>`).join("")}</div><span class="muted">${Object.keys(pm.done).length}/${R.i.length} · misses ${pm.miss}</span></div>
      <h3 class="mt">${esc(R.t)}</h3><p class="muted sm">Tap a tile, then tap where it belongs.</p>
      <div class="tiles">${left.map((k) => `<button class="tile${pm.sel === k ? " sel" : ""}" data-pt="${k}">${esc(R.i[k][0])}</button>`).join("") || `<p class="good"><b>Round complete!</b> ${pm.r < ROUNDS.length - 1 ? `<button class="btn sm primary" data-pr="${pm.r + 1}">Next round →</button>` : ""}</p>`}</div>
      <div class="buckets mt">${R.b.map((b, bi) => `<button class="bucket" data-pb="${bi}"><b>${esc(b)}</b>${R.i.map((it, k) => (pm.done[k] && it[1] === bi ? `<span class="got">✓ ${esc(it[0])}</span>` : "")).join("")}</button>`).join("")}</div></div></div>`;
  }
  function pitClick(e) {
    const b = e.target.closest("button"); if (!b) return; const R = ROUNDS[pm.r];
    if (b.dataset.pr) { pm.r = +b.dataset.pr; pm.sel = null; pm.done = {}; pm.miss = 0; pm.order = []; renderPit(); }
    else if (b.dataset.pt) { pm.sel = +b.dataset.pt; renderPit(); }
    else if (b.dataset.pb && pm.sel !== null) {
      if (R.i[pm.sel][1] === +b.dataset.pb) { pm.done[pm.sel] = 1; pm.sel = null; renderPit(); }
      else { pm.miss++; b.classList.add("no-flash"); setTimeout(() => b.classList.remove("no-flash"), 500); const sp = document.querySelector("#lab-body .row .muted"); sp && (sp.textContent = `${Object.keys(pm.done).length}/${R.i.length} · misses ${pm.miss}`); }
    }
  }

  /* ================= wiring ================= */
  const LABS = { flow: [renderFlow, flowClick], pleura: [renderPleura, pleuraClick], muscle: [renderMuscle, muscleClick], pit: [renderPit, pitClick] };
  let cur = "flow";
  function initLabs() {
    if (initLabs.done) return; initLabs.done = true;
    $("lab-tabs").addEventListener("click", (e) => { const b = e.target.closest("[data-lab]"); if (!b) return; cur = b.dataset.lab; document.querySelectorAll("#lab-tabs .chip").forEach((c) => c.classList.toggle("on", c === b)); LABS[cur][0](); });
    $("lab-body").addEventListener("click", (e) => LABS[cur][1](e));
    LABS[cur][0]();
  }

  /* ================= RELATIONS DRILL ================= */
  const dr = { mode: "rapid", deck: [], cur: null, score: 0, n: 0, streak: 0, t: 0, timer: null, running: false, flip: false, best: store("drillbest") || 0 };
  function deal() { if (!dr.deck.length) dr.deck = shuffle(M.DRILL.map((_, i) => i)); dr.cur = dr.deck.pop(); dr.flip = false; }
  function renderDrill() {
    const c = $("drill-card");
    if (dr.mode === "rapid" && !dr.running) {
      c.innerHTML = `<div class="row between wrap gap"><div><div class="big">${dr.n ? dr.score + "/" + dr.n : "60 s"}</div><p class="muted">${dr.n ? "Last run · best " + dr.best : "As many relations as you can. Best: " + dr.best}</p></div><button class="btn primary" id="dr-go">${dr.n ? "Go again" : "Start"}</button></div>
        <p class="muted">${M.DRILL.length} cross-system relations: thyroid ↔ trachea, heart ↔ esophagus, liver ↔ right kidney, stomach ↔ stomach bed, bladder ↔ prostate/rectum, pituitary ↔ optic chiasm and more.</p>`;
      return;
    }
    const [q, a, ds] = M.DRILL[dr.cur];
    if (dr.mode === "rapid") {
      const opts = dr.opts || (dr.opts = shuffle([a, ...ds]));
      c.innerHTML = `<div class="row between"><span class="pill" style="--c:var(--acc)">⏱ ${dr.t}s</span><span class="muted">Score ${dr.score}/${dr.n} · streak ${dr.streak}</span></div>
        <div class="q">${esc(q)}</div><div class="opts">${opts.map((o) => `<button class="opt" data-o="${esc(o)}">${esc(o)}</button>`).join("")}</div>`;
    } else {
      c.innerHTML = `<div class="row between"><span class="muted">Card ${M.DRILL.length - dr.deck.length}/${M.DRILL.length}</span><span class="muted">Tap the card to flip</span></div>
        <div class="flash" id="dr-flip"><div class="in">${dr.flip ? `<div><div class="muted" style="font-size:15px">${esc(q)}</div><div class="ans mt">${esc(a)}</div></div>` : esc(q)}</div></div>
        <div class="row gap"><button class="btn" id="dr-again">Again</button><button class="btn primary" id="dr-got">Got it</button></div>`;
    }
  }
  function drillClick(e) {
    if (e.target.closest("#dr-flip")) { dr.flip = !dr.flip; return renderDrill(); }
    const b = e.target.closest("button"); if (!b) return;
    if (b.id === "dr-go") {
      dr.running = true; dr.score = 0; dr.n = 0; dr.streak = 0; dr.t = 60; dr.opts = null; deal();
      clearInterval(dr.timer); dr.timer = setInterval(() => { dr.t--; if (dr.t <= 0) { clearInterval(dr.timer); dr.running = false; if (dr.score > dr.best) { dr.best = dr.score; store("drillbest", dr.best); } } renderDrill(); }, 1000);
      renderDrill();
    } else if (b.dataset.o !== undefined && dr.running && !dr.lock) {
      const [, a] = M.DRILL[dr.cur]; const ok = b.dataset.o === a; dr.n++;
      if (ok) { dr.score++; dr.streak++; } else { dr.streak = 0; dr.deck.splice(Math.max(0, dr.deck.length - 3), 0, dr.cur); }
      b.classList.add(ok ? "ok" : "no"); if (!ok) document.querySelectorAll("#drill-card .opt").forEach((x) => x.dataset.o === a && x.classList.add("ok"));
      dr.lock = true; setTimeout(() => { dr.lock = false; dr.opts = null; deal(); if (dr.running) renderDrill(); }, ok ? 350 : 1300);
    } else if (b.id === "dr-got") { deal(); renderDrill(); }
    else if (b.id === "dr-again") { dr.deck.splice(Math.max(0, dr.deck.length - 4), 0, dr.cur); deal(); renderDrill(); }
  }
  function initDrill() {
    if (initDrill.done) return; initDrill.done = true;
    $("drill-mode").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; dr.mode = b.dataset.m; clearInterval(dr.timer); dr.running = false; document.querySelectorAll("#drill-mode button").forEach((x) => x.classList.toggle("on", x === b)); if (dr.mode === "cards") deal(); renderDrill(); });
    $("drill-card").addEventListener("click", drillClick);
    renderDrill();
  }
  // Unlabeled elbow diagram for image-based bank questions (tendons highlighted, no names)
  function tendonFig() {
    const keep = { ang: mu.ang, len: mu.len, tension: mu.tension, type: mu.type, heavy: mu.heavy };
    Object.assign(mu, { ang: 55, len: 92, tension: 0, type: "Relaxed", heavy: false });
    const svg = armSVG({ blind: true }).replace('aria-label="Anatomical elbow model lifting a suitcase"', 'aria-label="Unlabeled diagram: a muscle crossing the elbow joint, attached to two bones"');
    Object.assign(mu, keep); return svg;
  }
  M.Labs = { init: initLabs, tendonFig }; M.Drill = { init: initDrill };
})();
