/* Normal Radiology Lab — schematic films with Explore + Blind Pinpoint modes.
   Convention: frontal films show the patient's RIGHT on the viewer's LEFT; CT viewed from the feet (anterior at top). */
(function () {
  const M = window.MBS; const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const DEFS = `<defs>
    <filter id="b1" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.4"/></filter>
    <filter id="b3" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>
    <filter id="b6" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
    <radialGradient id="lungG" cx="50%" cy="45%" r="60%"><stop offset="0" stop-color="#0a0a0a"/><stop offset="1" stop-color="#2b2b2b"/></radialGradient>
    <radialGradient id="softG" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="#4a4a4a"/><stop offset="1" stop-color="#262626"/></radialGradient>
    <filter id="tex" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .9 -.35"/><feComposite in2="SourceGraphic" operator="in"/></filter>
    <filter id="mott" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="3" seed="9"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .7 -.25"/><feComposite in2="SourceGraphic" operator="in"/></filter>
    <radialGradient id="hausG" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#707070"/><stop offset=".6" stop-color="#848484"/><stop offset=".85" stop-color="#c4c4c4"/><stop offset="1" stop-color="#c4c4c4" stop-opacity="0"/></radialGradient>
    <radialGradient id="abdG" cx="50%" cy="45%" r="65%"><stop offset="0" stop-color="#4a4a4a"/><stop offset=".75" stop-color="#383838"/><stop offset="1" stop-color="#202020"/></radialGradient>
    <linearGradient id="stomG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a9a9a"/><stop offset=".45" stop-color="#cfcfcf"/><stop offset="1" stop-color="#f6f6f6"/></linearGradient>
    <radialGradient id="boneG" cx="50%" cy="50%" r="55%"><stop offset="0" stop-color="#bdbdbd"/><stop offset=".8" stop-color="#d6d6d6"/><stop offset="1" stop-color="#f7f7f7"/></radialGradient>
    <radialGradient id="livG" cx="40%" cy="40%" r="70%"><stop offset="0" stop-color="#9c9c9c"/><stop offset="1" stop-color="#868686"/></radialGradient>
    <radialGradient id="kidG" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#7a7a7a"/><stop offset=".55" stop-color="#9e9e9e"/><stop offset=".8" stop-color="#d4d4d4"/><stop offset="1" stop-color="#c8c8c8"/></radialGradient>
    <linearGradient id="mrG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a3a3a3"/><stop offset="1" stop-color="#8a8a8a"/></linearGradient>
  </defs>`;

  // helper: a scalloped (haustrated) colon segment along a polyline
  function colon(pts, w, notch) {
    const d = "M" + pts.map((p) => p.join(",")).join(" L");
    let folds = "";
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1]; const L = Math.hypot(x2 - x1, y2 - y1); const n = Math.floor(L / notch);
      const nx = -(y2 - y1) / L, ny = (x2 - x1) / L;
      for (let k = 1; k < n; k++) {
        const x = x1 + ((x2 - x1) * k) / n, y = y1 + ((y2 - y1) * k) / n;
        folds += `M${(x + nx * w * 0.52).toFixed(1)},${(y + ny * w * 0.52).toFixed(1)} L${(x + nx * w * 0.2).toFixed(1)},${(y + ny * w * 0.2).toFixed(1)} M${(x - nx * w * 0.52).toFixed(1)},${(y - ny * w * 0.52).toFixed(1)} L${(x - nx * w * 0.2).toFixed(1)},${(y - ny * w * 0.2).toFixed(1)} `;
      }
    }
    return `<path d="${d}" fill="none" stroke="#d4d4d4" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" filter="url(#b1)"/>
      <path d="${d}" fill="none" stroke="#3a3a3a" stroke-width="${w * 0.42}" stroke-linejoin="round" stroke-linecap="round" opacity=".55" filter="url(#b1)"/>
      <path d="${folds}" stroke="#111" stroke-width="3" stroke-linecap="round" opacity=".9"/>`;
  }
  function colon2(pts, w) {
    let out = "", folds = "";
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.round(L / (w * 0.42)));
      const nx = -(y2 - y1) / L, ny = (x2 - x1) / L;
      for (let k = 0; k < n; k++) {
        const t = k / n, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t, r = (w / 2) * (1 + 0.08 * Math.sin(i * 3 + k * 1.7));
        out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="url(#hausG)"/>`;
        if (k) folds += `M${(x + nx * r * 0.95).toFixed(1)},${(y + ny * r * 0.95).toFixed(1)} Q${(x + nx * r * 0.45).toFixed(1)},${(y + ny * r * 0.45).toFixed(1)} ${(x + nx * r * 0.2).toFixed(1)},${(y + ny * r * 0.2).toFixed(1)} M${(x - nx * r * 0.95).toFixed(1)},${(y - ny * r * 0.95).toFixed(1)} Q${(x - nx * r * 0.45).toFixed(1)},${(y - ny * r * 0.45).toFixed(1)} ${(x - nx * r * 0.2).toFixed(1)},${(y - ny * r * 0.2).toFixed(1)} `;
      }
    }
    return `<path d="M${pts.map((q) => q.join(",")).join(" L")}" fill="none" stroke="#7c7c7c" stroke-width="${w * 0.85}" stroke-linejoin="round" stroke-linecap="round" filter="url(#b3)"/><g filter="url(#b1)">${out}</g><path d="${folds}" fill="none" stroke="#e6e6e6" stroke-width="1.6" opacity=".75" filter="url(#b1)"/>`;
  }
  function loops(d, w, feather) { // small-bowel loop: bright barium column, feathery (jejunum) or smooth (ileum)
    return `<path d="${d}" stroke="#bdbdbd" stroke-width="${w + 3}" fill="none" stroke-linecap="round" filter="url(#b3)"/>
      <path d="${d}" stroke="#e8e8e8" stroke-width="${w}" fill="none" stroke-linecap="round" filter="url(#b1)"/>
      ${feather ? `<path d="${d}" stroke="#6a6a6a" stroke-width="${w + 1}" fill="none" stroke-dasharray="1.1 2.6" opacity=".75" filter="url(#b1)"/>` : `<path d="${d}" stroke="#9a9a9a" stroke-width="${w * 0.35}" fill="none" stroke-linecap="round" opacity=".55" filter="url(#b1)"/>`}`;
  }
  function ribs(side) { // posterior rib arcs for CXR
    let s = "";
    for (let i = 0; i < 10; i++) {
      const y = 70 + i * 30, x0 = 200 + side * 14, x1 = 200 + side * 165;
      s += `<path d="M${x0},${y} Q${200 + side * 120},${y - 26} ${x1},${y + 24}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="7"/>`;
    }
    return s;
  }

  function ribsA(side) { // fainter anterior rib arcs (slope down toward the midline)
    let s = "";
    for (let i = 0; i < 6; i++) {
      const y = 96 + i * 38, x0 = 200 + side * 168, x1 = 200 + side * 62;
      s += `<path d="M${x0},${y} Q${200 + side * 120},${y + 6} ${x1},${y + 44}" fill="none" stroke="#fff" stroke-opacity=".07" stroke-width="10" filter="url(#b1)"/>`;
    }
    return s;
  }
  function spine(x, y0, n, step, w, op) { // vertebral bodies + pedicles, seen end-on through soft tissue
    let s = "";
    for (let i = 0; i < n; i++) {
      const y = y0 + i * step;
      s += `<rect x="${x - w / 2}" y="${y}" width="${w}" height="${step * 0.78}" rx="${w * 0.16}" fill="#fff" opacity="${op}" filter="url(#b1)"/>` +
        `<ellipse cx="${x - w * 0.32}" cy="${y + step * 0.3}" rx="${w * 0.1}" ry="${step * 0.16}" fill="none" stroke="#fff" stroke-opacity="${op * 1.6}" stroke-width="1.6"/>` +
        `<ellipse cx="${x + w * 0.32}" cy="${y + step * 0.3}" rx="${w * 0.1}" ry="${step * 0.16}" fill="none" stroke="#fff" stroke-opacity="${op * 1.6}" stroke-width="1.6"/>`;
    }
    return s;
  }

  const FILMS = {
    cxr: {
      title: "Chest X-ray (posteroanterior, PA)", vb: "0 0 400 460",
      note: "Heart and mediastinum are radio-opaque (white); air-filled lungs are radiolucent (black). Air in the trachea makes a dark midline column.",
      draw: `<rect width="400" height="460" fill="#050505"/>
        <path d="M10,460 L18,120 Q30,50 120,40 L280,40 Q370,50 382,120 L390,460Z" fill="url(#softG)" filter="url(#b3)"/>
        <rect x="186" y="40" width="28" height="420" fill="#8d8d8d" opacity=".45" filter="url(#b3)"/>
        <path d="M128,66 Q84,95 62,190 Q52,280 66,368 Q110,326 150,322 Q176,326 182,315 L176,250 Q172,180 182,120 Q170,78 128,66Z" fill="#0c0c0c" filter="url(#b3)"/>
        <path d="M272,66 Q316,95 338,190 Q348,290 336,384 Q300,342 262,345 L240,340 Q296,330 296,300 L270,240 Q226,190 224,120 Q232,78 272,66Z" fill="#0c0c0c" filter="url(#b3)"/>
        <g stroke="#6b6b6b" stroke-width="2" fill="none" opacity=".55" filter="url(#b1)"><path d="M172,206 Q140,190 110,150 M170,220 Q130,230 96,260 M174,236 Q140,270 118,320 M232,206 Q262,186 292,150 M240,226 Q280,236 310,268 M244,250 Q276,290 300,326"/></g>
        <ellipse cx="166" cy="206" rx="15" ry="26" fill="#5c5c5c" opacity=".7" filter="url(#b3)"/><ellipse cx="236" cy="198" rx="13" ry="24" fill="#5c5c5c" opacity=".7" filter="url(#b3)"/>
        <path d="M26,92 Q64,150 46,236 M374,92 Q336,150 354,236" stroke="#fff" stroke-opacity=".1" stroke-width="12" fill="none" filter="url(#b3)"/>
        <path d="M14,320 Q70,290 146,336 L150,460 L14,460Z M386,320 Q330,290 254,336 L250,460 L386,460Z" fill="#fff" opacity=".07" filter="url(#b6)"/>
        ${ribs(-1)}${ribs(1)}${ribsA(-1)}${ribsA(1)}
        <path d="M95,62 Q150,58 190,78 M305,62 Q250,58 210,78" stroke="#e5e5e5" stroke-width="9" fill="none" stroke-linecap="round" opacity=".8" filter="url(#b1)"/>
        <path d="M184,40 L218,40 L222,136 Q236,132 244,140 Q252,152 244,166 Q236,174 226,172 L226,212 Q238,214 248,224 Q286,252 294,298 Q300,332 284,344 L182,336 Q160,324 158,292 Q158,252 178,228 L180,140Z" fill="#dcdcdc" filter="url(#b3)"/>
        ${spine(200, 44, 16, 26, 26, 0.09)}
        <path d="M193,20 L207,20 L208,165 L222,190 L216,194 L200,172 L184,194 L178,190 L192,165Z" fill="#141414" filter="url(#b1)"/>
        <path d="M14,460 L20,374 Q58,374 68,366 Q110,300 182,316 Q206,324 232,344 Q300,324 336,384 Q352,392 380,390 L386,460Z" fill="#c4c4c4" filter="url(#b6)"/>
        <ellipse cx="292" cy="384" rx="30" ry="15" fill="#151515" filter="url(#b3)"/>
        <text x="16" y="26" style="font-size:16px;font-weight:800">R</text>`,
      hot: [
        ["trachea", "Trachea (air column)", "M190,22 L210,22 L210,164 L190,164Z", 214, 70, "Dark because it's full of AIR. Cartilage rings and smooth muscle don't show on X-ray; air does. Divides at the carina (sternal angle, T4–T5)."],
        ["carina", "Carina", "M188,158 L212,158 L222,192 L178,192Z", 232, 172, "Bifurcation into right and left main bronchi at the sternal angle (T4–T5). The aortic arch and pulmonary trunk sit beside it. The right main bronchus is shorter, wider and more vertical."],
        ["rlung", "Right lung field", "M128,70 Q88,98 66,190 Q58,270 70,350 Q110,320 150,318 L170,250 Q168,180 178,124 Q168,82 128,70Z", 98, 200, "Radiolucent (black). Patient's right = viewer's left. 3 lobes, 2 fissures. Medial relations: heart, superior vena cava (SVC), inferior vena cava (IVC)."],
        ["llung", "Left lung field", "M272,70 Q312,98 334,190 Q342,280 332,368 Q300,340 300,300 L266,232 Q230,188 228,124 Q236,82 272,70Z", 306, 200, "Radiolucent (black). 2 lobes, 1 oblique fissure, cardiac notch, lingula. Medial relations: heart, aorta, esophagus."],
        ["aknob", "Aortic arch (aortic knob)", "M222,132 Q246,128 252,152 Q250,172 230,176 L224,168Z", 268, 140, "Arch of the aorta: left of the trachea, beside the carina. With the left main bronchus it causes the middle esophageal constriction."],
        ["rborder", "Right heart border → right atrium", "M164,236 Q152,272 160,318 L176,322 Q166,282 180,240Z", 104, 286, "The right border of the cardiac shadow is formed by the RIGHT ATRIUM. (An intravenous (IV) drug from any arm vein reaches this chamber first.)"],
        ["lborder", "Left heart border → left ventricle", "M248,222 Q288,252 296,300 L280,304 Q274,262 238,234Z", 312, 258, "The left border is formed by the LEFT VENTRICLE (thickest wall)."],
        ["apex", "Cardiac apex", "M280,336 m-16,0 a16,12 0 1,0 32,0 a16,12 0 1,0 -32,0", 300, 326, "The apex is formed by the left ventricle and sits on the diaphragm."],
        ["rdome", "Right dome of diaphragm", "M60,370 Q110,304 182,314 L182,330 Q110,322 70,382Z", 92, 344, "Right dome usually sits a little higher: the liver lies beneath it. The heart sits on the diaphragm (inferior relation)."],
        ["ldome", "Left dome of diaphragm", "M336,384 Q300,326 232,344 L232,358 Q300,342 330,396Z", 316, 358, "Stomach fundus (gas bubble) and spleen lie under the left dome."],
        ["gas", "Gastric bubble (fundus)", "M292,384 m-30,0 a30,15 0 1,0 60,0 a30,15 0 1,0 -60,0", 292, 414, "Gas in the stomach FUNDUS, under the left dome: dark on X-ray."],
        ["cpr", "Right costophrenic angle", "M58,350 L78,350 L70,384 L56,384Z", 40, 400, "Costodiaphragmatic recess: the pleura goes ~2 ribs lower than the lung (mid-axillary line, MAL lung rib 8 vs pleura rib 10). A needle in the 9th intercostal space (ICS) MAL enters this recess."],
        ["clav", "Clavicle", "M90,54 Q150,50 194,72 L188,86 Q150,66 92,70Z", 120, 50, "Clavicles frame the lung apices. Ribs and clavicles are bone (white)."]
      ]
    },
    swallow: {
      title: "Barium swallow (esophagus)", vb: "0 0 360 460",
      note: "Barium outlines the esophagus (10 in / 25 cm). Look for the normal indentations: aortic arch, left main bronchus, and the heart in front.",
      draw: `<rect width="360" height="460" fill="#2a2a2a"/>
        <path d="M60,460 L70,60 Q180,20 290,60 L300,460Z" fill="#3a3a3a" filter="url(#b6)"/>
        <path d="M70,120 Q60,260 80,330 L160,330 L170,120Z M290,120 Q300,260 280,330 L200,330 L190,120Z" fill="#171717" filter="url(#b6)"/>
        <path d="M150,230 Q170,200 230,220 Q290,250 280,320 Q250,350 180,340 Q150,320 150,280Z" fill="#7a7a7a" filter="url(#b6)"/>
        <rect x="170" y="20" width="22" height="440" fill="#555" opacity=".35" filter="url(#b3)"/>
        ${spine(181, 14, 17, 26, 30, 0.07)}
        <g stroke="#fff" stroke-opacity=".08" stroke-width="7" fill="none">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M${74},${86 + i * 34} Q130,${62 + i * 34} 168,${80 + i * 34} M${286},${86 + i * 34} Q230,${62 + i * 34} 196,${80 + i * 34}"/>`).join("")}</g>
        <path d="M172,10 L190,10 L190,140 Q182,150 190,160 L190,190 Q183,202 190,214 L192,250 Q182,272 194,300 L200,360 Q206,382 230,392 L222,404 Q196,396 184,372 L174,300 Q168,272 172,250 L170,214 Q176,202 170,190 L170,160 Q176,150 170,140Z" fill="#f2f2f2" filter="url(#b1)"/>
        <path d="M177,14 L177,138 M182,14 L182,140 M186,14 L186,138 M179,222 L181,300 M186,222 L190,320" stroke="#9e9e9e" stroke-width="1.3" opacity=".7"/>
        <path d="M222,392 Q250,374 290,388 Q312,410 300,438 Q262,456 226,436 Q210,418 222,392Z" fill="#e8e8e8" filter="url(#b1)"/>
        <path d="M250,398 Q256,378 274,376 Q294,378 298,398Z" fill="#111" filter="url(#b1)"/><path d="M248,398 L300,398" stroke="#fff" stroke-width="2"/>
        <path d="M40,372 Q120,340 220,372 Q290,352 330,380" stroke="#9a9a9a" stroke-width="6" fill="none" filter="url(#b3)"/>
        <text x="14" y="26" style="font-size:16px;font-weight:800">R</text>`,
      hot: [
        ["eso", "Esophagus (barium-filled)", "M168,12 L192,12 L194,120 L168,120Z", 120, 80, "Muscular tube from the pharynx (≈C6) to the stomach, ~25 cm. Nasogastric (NG) tube must pass > 25 cm."],
        ["arch", "Indentation: arch of the aorta", "M186,134 L206,134 L206,166 L186,166Z", 238, 150, "Upper part of the MIDDLE constriction: the aortic arch presses on the left side."],
        ["bronch", "Indentation: left main bronchus", "M186,184 L206,184 L206,220 L186,220Z", 238, 204, "The left main bronchus completes the middle constriction."],
        ["heart", "Indentation: heart (in front)", "M164,244 L200,244 L202,304 L166,304Z", 100, 274, "The HEART lies ANTERIOR to the esophagus. An enlarged heart compresses it → difficulty swallowing (dysphagia)."],
        ["gej", "Gastroesophageal junction (end constriction)", "M184,350 L214,350 L232,398 L212,406Z", 110, 372, "Third constriction at the diaphragm. In gastroesophageal reflux disease (GERD), the distal esophagus here is most at risk."],
        ["fundus", "Stomach fundus (gas)", "M272,392 m-22,0 a22,12 0 1,0 44,0 a22,12 0 1,0 -44,0", 300, 380, "Gas rises into the fundus: a dark bubble on the film."]
      ]
    },
    gi: {
      title: "Double-contrast gastrointestinal (GI; barium + air)", vb: "0 0 400 460",
      note: "The colon is recognised by HAUSTRA (sacculations from teniae coli). The small intestine has no haustra; the jejunum looks feathery from its plicae circulares.",
      draw: () => `<rect width="400" height="460" fill="#1c1c1c"/>
        <path d="M14,0 L386,0 Q398,200 384,460 L16,460 Q2,200 14,0Z" fill="url(#abdG)" filter="url(#b6)"/>
        <path d="M184,110 L118,440 L172,440 L196,120Z M216,110 L282,440 L228,440 L204,120Z" fill="#4c4c4c" filter="url(#b6)"/>
        ${spine(200, 0, 11, 36, 40, 0.1)}
        <path d="M30,30 Q100,20 178,66 M370,30 Q300,20 222,66 M20,74 Q80,80 150,112 M380,74 Q320,80 250,112" stroke="#fff" stroke-opacity=".09" stroke-width="11" fill="none" filter="url(#b3)"/>
        <path d="M30,350 Q60,318 120,330 Q160,340 178,392 L170,420 Q120,392 60,404 Q34,390 30,350Z M370,350 Q340,318 280,330 Q240,340 222,392 L230,420 Q280,392 340,404 Q366,390 370,350Z" fill="#fff" opacity=".13" filter="url(#b3)"/>
        <path d="M176,390 L224,390 L214,452 L186,452Z" fill="#fff" opacity=".12" filter="url(#b3)"/>
        <path d="M226,60 Q300,40 322,90 Q336,150 300,178 Q258,200 222,186 Q196,176 186,160 L178,150 Q206,150 222,140 Q252,118 236,92Z" fill="url(#stomG)" filter="url(#b3)"/>
        <path d="M238,62 Q296,46 314,88 L314,93 L240,93Z" fill="#141414" filter="url(#b1)"/>
        <path d="M238,93 L316,93" stroke="#fafafa" stroke-width="2.2" filter="url(#b1)"/>
        <path d="M244,112 Q262,124 252,142 Q244,158 262,170 M264,108 Q282,124 272,144 Q264,160 284,172 M288,108 Q304,126 296,148 Q290,162 304,170 M232,140 Q246,150 238,166" stroke="#8a8a8a" stroke-width="3" fill="none" opacity=".7" filter="url(#b1)"/>
        <path d="M180,152 Q160,152 146,164 Q132,186 140,214 Q154,236 186,232 Q206,228 210,208" stroke="#d6d6d6" stroke-width="15" fill="none" stroke-linecap="round" filter="url(#b1)"/>
        <path d="M180,152 Q160,152 146,164 Q132,186 140,214 Q154,236 186,232 Q206,228 210,208" stroke="#707070" stroke-width="15" fill="none" stroke-dasharray="1 3" opacity=".6" filter="url(#b1)"/>
        ${loops("M214,204 Q250,212 268,238 Q290,262 262,276 Q236,286 252,306 Q280,318 300,296 Q318,266 290,236", 14, true)}
        ${loops("M232,214 Q214,236 236,252 Q262,260 246,232", 12, true)}
        ${loops("M292,214 Q316,226 310,250", 11, true)}
        ${loops("M200,300 Q170,282 140,300 Q118,320 144,338 Q176,350 168,372 Q150,392 126,380", 13, false)}
        ${loops("M206,330 Q190,352 206,370 Q222,384 210,400", 12, false)}
        ${colon2([[96, 392], [86, 330], [84, 250], [92, 176], [120, 150], [200, 166], [282, 158], [334, 132], [338, 210], [336, 300], [318, 362], [270, 372], [236, 350], [208, 372], [204, 420]], 32)}
        <circle cx="98" cy="402" r="25" fill="url(#hausG)" filter="url(#b1)"/>
        <path d="M84,420 Q78,440 90,452" stroke="#d0d0d0" stroke-width="5" fill="none" stroke-linecap="round" filter="url(#b1)"/>
        <rect x="16" y="0" width="368" height="460" fill="#fff" opacity=".12" filter="url(#tex)"/>
        <text x="14" y="26" style="font-size:16px;font-weight:800">R</text>`,
      hot: [
        ["fundus", "Stomach fundus (gas bubble)", "M238,62 Q296,46 314,88 Q300,94 270,94 Q246,92 238,62Z", 290, 40, "Air rises into the fundus — the dark gas bubble on films. Stomach = left upper quadrant (viewer's right)."],
        ["stomach", "Body of stomach", "M232,96 Q300,90 322,110 Q330,160 296,176 Q258,192 230,180 Q246,140 232,96Z", 350, 150, "Body between fundus and pylorus. Greater curvature on the left/lateral side, lesser curvature on the right/medial side. Supplied by the celiac trunk."],
        ["pylorus", "Pylorus", "M176,142 L214,140 L222,186 L182,170Z", 214, 128, "Outlet to the duodenum (antrum + canal)."],
        ["duod", "Duodenum (C-loop)", "M132,160 L186,150 L196,236 L136,226Z", 60, 196, "C-shaped loop around the head of the pancreas. Common bile duct + main pancreatic duct open into the 2nd (descending) part."],
        ["jej", "Jejunum (feathery folds)", "M214,196 L310,220 L312,316 L236,316Z", 312, 330, "About 40% of the small intestine; plicae circulares give a feathery look. No haustra."],
        ["ileum", "Ileum", "M116,286 L206,286 L178,396 L116,392Z", 168, 410, "About 60% of the small intestine, in the upper pelvis; Peyer's patches. No haustra."],
        ["cecum", "Cecum", "M98,402 m-26,0 a26,22 0 1,0 52,0 a26,22 0 1,0 -52,0", 66, 444, "Blind pouch in the right lower quadrant; the appendix attaches here."],
        ["asc", "Ascending (right) colon", "M68,180 L104,180 L110,380 L74,380Z", 40, 290, "Right colon — note the haustra. Supplied by the superior mesenteric artery (SMA)."],
        ["trans", "Transverse colon", "M118,136 L284,140 L284,180 L118,172Z", 168, 190, "Crosses the abdomen below the stomach (part of the stomach bed)."],
        ["desc", "Descending (left) colon", "M320,130 L356,130 L352,300 L318,300Z", 362, 250, "Left colon with haustra. Distal colon is supplied by the inferior mesenteric artery (IMA)."],
        ["sig", "Sigmoid colon", "M240,330 L330,330 L322,380 L236,376Z", 300, 398, "S-shaped segment leading to the rectum."],
        ["rect", "Rectum", "M190,372 L218,372 L218,428 L190,428Z", 232, 440, "From the sigmoid colon to the anal canal; lies POSTERIOR to the urinary bladder."]
      ]
    },
    ct: {
      title: "Abdominal computed tomography (CT; transverse, kidney level)", vb: "0 0 400 320",
      note: "Viewed from the feet: anterior at the top, patient's RIGHT on the viewer's LEFT. The liver lies in front of the right kidney but not the left.",
      draw: `<rect width="400" height="320" fill="#000"/>
        <ellipse cx="200" cy="168" rx="186" ry="138" fill="#9a9a9a" filter="url(#b1)"/>
        <ellipse cx="200" cy="168" rx="183" ry="135" fill="#2f2f2f"/>
        <ellipse cx="200" cy="168" rx="183" ry="135" fill="#fff" opacity=".05" filter="url(#tex)"/>
        <ellipse cx="200" cy="168" rx="168" ry="120" fill="#5e5e5e" filter="url(#b1)"/>
        <ellipse cx="200" cy="166" rx="160" ry="112" fill="#3a3a3a" filter="url(#b1)"/>
        <g fill="#efefef" filter="url(#b1)">${[[60, 96], [44, 150], [52, 206], [86, 252], [340, 96], [356, 150], [348, 206], [314, 252], [120, 284], [280, 284]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="4.5"/>`).join("")}</g>
        <path d="M44,150 Q60,60 170,52 Q186,60 190,90 Q170,150 176,206 Q150,240 110,250 Q60,240 44,150Z" fill="url(#livG)" filter="url(#b1)"/>
        <path d="M44,150 Q60,60 170,52 Q186,60 190,90 Q170,150 176,206 Q150,240 110,250 Q60,240 44,150Z" fill="#fff" opacity=".18" filter="url(#mott)"/>
        <path d="M168,96 Q140,120 110,118 M160,130 Q130,150 96,168 M150,108 Q150,150 128,196" stroke="#b8b8b8" stroke-width="3.2" fill="none" opacity=".7" filter="url(#b1)"/>
        <ellipse cx="128" cy="138" rx="15" ry="22" fill="#4e4e4e" transform="rotate(-20 128 138)" filter="url(#b1)"/>
        <path d="M210,64 Q290,52 318,102 Q322,140 290,150 Q246,156 222,134 Q204,104 210,64Z" fill="#7c7c7c" filter="url(#b1)"/>
        <path d="M214,66 Q290,54 312,96 L214,96Z" fill="#050505" filter="url(#b1)"/>
        <path d="M222,112 Q240,120 232,134 M250,118 Q266,128 256,142 M280,116 Q296,126 288,140" stroke="#9a9a9a" stroke-width="3" fill="none" opacity=".7" filter="url(#b1)"/>
        <path d="M306,150 Q352,158 352,206 Q340,238 310,226 Q296,196 306,150Z" fill="#949494" filter="url(#b1)"/>
        <path d="M306,150 Q352,158 352,206 Q340,238 310,226 Q296,196 306,150Z" fill="#fff" opacity=".12" filter="url(#mott)"/>
        <path d="M168,168 Q210,150 260,158 Q300,162 302,176 Q270,186 230,178 Q196,182 170,186Z" fill="#8e8e8e" filter="url(#b1)"/>
        <path d="M168,168 Q210,150 260,158 Q300,162 302,176 Q270,186 230,178 Q196,182 170,186Z" fill="#fff" opacity=".22" filter="url(#tex)"/>
        <g filter="url(#b1)">${[[150, 92], [176, 70], [120, 268], [292, 268], [300, 110]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${10 + (i % 3) * 2}" fill="${i % 2 ? "#d2d2d2" : "#6e6e6e"}" stroke="#8a8a8a" stroke-width="2"/>${i % 3 === 0 ? `<circle cx="${x + 2}" cy="${y - 4}" r="4.5" fill="#080808"/>` : ""}`).join("")}</g>
        <path d="M116,206 Q150,196 158,222 Q160,252 136,262 Q106,262 104,236 Q104,214 116,206Z" fill="url(#kidG)" filter="url(#b1)"/>
        <path d="M284,204 Q252,196 244,222 Q242,252 266,262 Q296,262 298,236 Q298,214 284,204Z" fill="url(#kidG)" filter="url(#b1)"/>
        <g fill="#6e6e6e" filter="url(#b1)">${[[118, 214, -30], [146, 214, 30], [112, 244, -60], [148, 248, 60], [282, 214, 30], [254, 214, -30], [288, 244, 60], [252, 248, -60]].map(([x, y, r]) => `<path d="M${x},${y} l-5,-8 l10,0Z" transform="rotate(${r} ${x} ${y})"/>`).join("")}</g>
        <path d="M150,226 Q140,232 150,238 M252,226 Q262,232 252,238" stroke="#3a3a3a" stroke-width="7" fill="none" filter="url(#b1)"/>
        <path d="M150,226 Q143,232 150,238 M252,226 Q259,232 252,238" stroke="#f4f4f4" stroke-width="3.5" fill="none" filter="url(#b1)"/>
        <ellipse cx="160" cy="246" rx="17" ry="14" fill="#6c6c6c" filter="url(#b1)"/><ellipse cx="240" cy="246" rx="17" ry="14" fill="#6c6c6c" filter="url(#b1)"/>
        <path d="M150,270 Q176,302 196,298 L196,284 Q176,284 160,262Z M250,270 Q224,302 204,298 L204,284 Q224,284 240,262Z" fill="#6a6a6a" filter="url(#b1)"/>
        <circle cx="216" cy="196" r="11" fill="#ececec" filter="url(#b1)"/>
        <ellipse cx="180" cy="194" rx="13" ry="9" fill="#bdbdbd" filter="url(#b1)"/>
        <circle cx="214" cy="176" r="4" fill="#e0e0e0" filter="url(#b1)"/><ellipse cx="200" cy="176" rx="5" ry="4" fill="#bcbcbc" filter="url(#b1)"/>
        <circle cx="200" cy="236" r="26" fill="url(#boneG)" filter="url(#b1)"/>
        <circle cx="200" cy="236" r="26" fill="#000" opacity=".25" filter="url(#tex)"/>
        <circle cx="200" cy="270" r="9" fill="#2c2c2c" filter="url(#b1)"/>
        <path d="M184,262 L174,292 M216,262 L226,292 M200,279 L200,300" stroke="#f0f0f0" stroke-width="7" stroke-linecap="round" filter="url(#b1)"/>
        <ellipse cx="200" cy="168" rx="186" ry="138" fill="#fff" opacity=".14" filter="url(#tex)"/>
        <text x="194" y="18" style="font-size:13px;font-weight:800">A</text><text x="8" y="172" style="font-size:13px;font-weight:800">R</text><text x="384" y="172" style="font-size:13px;font-weight:800">L</text>`,
      hot: [
        ["liver", "Liver", "M44,150 Q60,60 170,52 Q186,60 190,90 Q170,150 176,206 Q150,240 110,250 Q60,240 44,150Z", 84, 110, "Largest organ, right upper quadrant (viewer's left on computed tomography (CT)). It covers the front of the RIGHT kidney, not the left."],
        ["gb", "Gallbladder", "M128,138 m-16,0 a16,22 0 1,0 32,0 a16,22 0 1,0 -32,0", 128, 176, "Low-density (fluid) sac on the liver's inferior surface; fundus at the 9th right costal cartilage, midclavicular line (MCL)."],
        ["stomach", "Stomach (air + fluid)", "M210,64 Q290,52 318,102 Q322,140 290,150 Q246,156 222,134 Q204,104 210,64Z", 270, 44, "Left upper quadrant, anterior. Air (black) floats anteriorly when supine."],
        ["spleen", "Spleen", "M306,150 Q352,158 352,206 Q340,238 310,226 Q296,196 306,150Z", 352, 140, "Left upper quadrant, posterolateral; part of the stomach bed and anterior to the left kidney."],
        ["panc", "Pancreas", "M168,168 Q210,150 260,158 Q300,162 302,176 Q270,186 230,178 Q196,182 170,186Z", 236, 148, "Lies across the posterior abdominal wall BEHIND the stomach, in front of the aorta and left kidney."],
        ["rk", "Right kidney", "M116,206 Q150,196 158,222 Q160,252 136,262 Q106,262 104,236 Q104,214 116,206Z", 96, 280, "Kidneys flank the spine (T12–L3). The right kidney is lower and has the liver in front of it."],
        ["lk", "Left kidney", "M284,204 Q252,196 244,222 Q242,252 266,262 Q296,262 298,236 Q298,214 284,204Z", 306, 280, "Anterior relations: stomach, pancreas, spleen, intestines. Posterior: ribs 11/12."],
        ["aorta", "Abdominal aorta", "M216,196 m-12,0 a12,12 0 1,0 24,0 a12,12 0 1,0 -24,0", 246, 186, "Just left of midline, in front of the vertebral body. Gives the celiac trunk, superior mesenteric artery (SMA), inferior mesenteric artery (IMA) and renal arteries."],
        ["ivc", "Inferior vena cava", "M180,194 m-14,0 a14,10 0 1,0 28,0 a14,10 0 1,0 -28,0", 148, 196, "Right of the aorta. Receives the renal veins."],
        ["vert", "Vertebral body (lumbar)", "M200,236 m-27,0 a27,27 0 1,0 54,0 a27,27 0 1,0 -54,0", 200, 214, "Bone = white. The kidneys flank it on each side."],
        ["canal", "Vertebral canal", "M200,270 m-10,0 a10,10 0 1,0 20,0 a10,10 0 1,0 -20,0", 236, 274, "Contains the spinal cord down to L1–L2 (conus medullaris), then the cauda equina."]
      ]
    },
    ivu: {
      title: "Contrast urogram (intravenous urogram, IVU)", vb: "0 0 360 460",
      note: "Excreted contrast outlines calyces, pelves, ureters and bladder. The right kidney is lower. Ureters run down on the lumbar transverse processes.",
      draw: `<rect width="360" height="460" fill="#5e5e5e"/>
        ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="164" y="${36 + i * 46}" width="32" height="36" rx="5" fill="#8f8f8f" filter="url(#b1)"/><path d="M164,${54 + i * 46} L132,${52 + i * 46} M196,${54 + i * 46} L228,${52 + i * 46}" stroke="#808080" stroke-width="7" filter="url(#b1)"/>`).join("")}
        <path d="M60,40 Q120,30 168,52 M300,40 Q240,30 192,52 M78,22 Q130,8 168,28 M282,22 Q230,8 192,28" stroke="#9a9a9a" stroke-width="8" fill="none" filter="url(#b1)"/>
        <path d="M168,360 Q100,300 54,330 Q40,390 120,410 M192,360 Q260,300 306,330 Q320,390 240,410" stroke="#9c9c9c" stroke-width="12" fill="none" filter="url(#b3)"/>
        <path d="M150,420 L210,420" stroke="#9c9c9c" stroke-width="12" filter="url(#b3)"/>
        <path d="M96,96 Q136,90 142,140 Q146,190 120,212 Q84,222 74,176 Q66,120 96,96Z" fill="#a8a8a8" filter="url(#b1)"/>
        <path d="M264,72 Q224,66 218,116 Q214,166 240,188 Q276,198 286,152 Q294,96 264,72Z" fill="#a8a8a8" filter="url(#b1)"/>
        <path d="M170,150 L120,370 L150,372 L178,160Z M190,150 L240,370 L210,372 L182,160Z" fill="#6c6c6c" filter="url(#b6)"/>
        <path d="M140,330 Q180,312 220,330 L214,400 Q180,410 146,400Z" fill="#7a7a7a" filter="url(#b3)"/>
        <g fill="#262626" filter="url(#b3)"><ellipse cx="96" cy="268" rx="18" ry="11"/><ellipse cx="268" cy="250" rx="22" ry="12"/><ellipse cx="248" cy="296" rx="14" ry="9"/><ellipse cx="120" cy="300" rx="12" ry="8"/></g>
        <g fill="none" stroke="#fff" stroke-linecap="round" filter="url(#b3)" opacity=".55">
          <path d="M140,156 Q122,150 112,128 M140,156 Q118,160 100,172 M126,144 l-14,4 M222,132 Q240,126 250,104 M222,132 Q244,136 262,148 M236,120 l14,4" stroke-width="11"/>
          <path d="M140,156 Q150,168 156,178 Q148,240 154,300 Q146,340 160,386 M222,132 Q212,146 206,156 Q212,220 206,290 Q214,340 200,386" stroke-width="8"/>
        </g>
        <g fill="none" stroke="#fff" stroke-linecap="round" filter="url(#b1)">
          <path d="M140,156 Q122,150 112,128 M140,156 Q118,160 100,172 M112,128 l-10,-8 m10,8 l-2,-12 M100,172 l-12,0 m12,0 l-6,10 M126,144 l-14,4" stroke-width="5"/>
          <path d="M222,132 Q240,126 250,104 M222,132 Q244,136 262,148 M250,104 l10,-8 m-10,8 l2,-12 M262,148 l12,0 m-12,0 l6,10 M236,120 l14,4" stroke-width="5"/>
          <path d="M140,156 Q150,168 156,178 Q148,240 154,300 Q146,340 160,386" stroke-width="4"/>
          <path d="M222,132 Q212,146 206,156 Q212,220 206,290 Q214,340 200,386" stroke-width="4"/>
        </g>
        <path d="M134,150 Q148,152 156,176 L146,170Z M228,126 Q214,128 206,154 L216,148Z" fill="#fff" filter="url(#b1)"/>
        <g fill="#fff">${[[102, 120], [110, 116], [88, 172], [94, 182], [260, 96], [252, 92], [274, 148], [268, 158]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2"/>`).join("")}</g>
        <ellipse cx="180" cy="404" rx="46" ry="28" fill="#f2f2f2" filter="url(#b1)"/>
        <text x="14" y="26" style="font-size:16px;font-weight:800">R</text>`,
      hot: [
        ["rup", "Right kidney: superior pole", "M80,92 L140,92 L140,120 L80,120Z", 46, 84, "Poles: superior and inferior. The RIGHT kidney sits lower because of the liver."],
        ["rlow", "Right kidney: inferior pole", "M74,186 L132,186 L132,216 L74,216Z", 52, 232, "Inferior pole. Kidneys extend T12–L3."],
        ["rlat", "Right kidney: lateral border", "M64,120 L88,120 L88,186 L64,186Z", 34, 150, "Lateral (convex) border; the medial border holds the hilum."],
        ["hilum", "Hilum (medial border)", "M134,140 L156,140 L156,176 L134,176Z", 160, 138, "On the medial border: renal pelvis exits, renal vessels enter (artery from the aorta; vein → inferior vena cava (IVC))."],
        ["minor", "Minor calyx", "M90,160 L112,160 L112,184 L90,184Z", 74, 200, "Receives urine from a renal papilla: papilla → minor calyx → major calyx → renal pelvis → ureter."],
        ["major", "Major calyx", "M108,116 L130,116 L130,140 L108,140Z", 94, 110, "Formed by several minor calyces; drains to the renal pelvis."],
        ["pelvis", "Renal pelvis", "M206,122 L230,122 L230,158 L206,158Z", 242, 166, "Funnel at the hilum that continues as the ureter."],
        ["ureter", "Ureter", "M196,200 L218,200 L214,380 L194,380Z", 236, 300, "Muscular tube from renal pelvis to bladder; descends on the lumbar transverse processes and crosses the common iliac vessels. Common site of stone obstruction."],
        ["lk", "Left kidney", "M222,70 L290,70 L290,196 L222,196Z", 306, 60, "Higher than the right. Posterior relation: ribs 11/12. Superomedial: left suprarenal gland."],
        ["bladder", "Urinary bladder", "M180,404 m-46,0 a46,28 0 1,0 92,0 a46,28 0 1,0 -92,0", 180, 448, "Anterior: pubic symphysis · Posterior: rectum · Superior: small intestine · Inferior: prostate."],
        ["ribs", "Ribs 11–12", "M190,30 L300,30 L300,52 L190,52Z", 306, 30, "Posterior relations of the kidneys."],
        ["crest", "Iliac crest (≈ L4)", "M42,318 L84,318 L84,348 L42,348Z", 40, 370, "Highest point of the iliac crest marks the L4 spine (lumbar puncture landmark)."]
      ]
    },
    mri: {
      title: "Brain magnetic resonance imaging (MRI; midsagittal, T1)", vb: "0 0 400 400",
      note: "Anterior (face) on the viewer's left. White matter (corpus callosum) is bright on T1; cerebrospinal fluid (CSF; ventricles) is dark.",
      draw: `<rect width="400" height="400" fill="#000"/>
        <path d="M60,250 Q40,120 150,52 Q260,10 336,96 Q380,170 350,260 Q330,300 300,320 L250,330 L240,400 L200,400 L196,330 Q150,320 120,300 Q74,290 60,250Z" fill="#b0b0b0" filter="url(#b1)"/>
        <path d="M64,250 Q46,124 152,57 Q259,17 332,99 Q374,170 346,258 Q326,296 298,316 L248,326 L238,400 L202,400 L198,326 Q150,316 122,297 Q77,288 64,250Z" fill="#141414"/>
        <path d="M68,248 Q51,127 154,61 Q258,22 329,101 Q369,171 342,256 Q323,293 296,312 L247,322 L237,400 L204,400 L201,322 Q151,312 124,295 Q80,286 68,248Z" fill="#8c8c8c" filter="url(#b1)"/>
        <path d="M68,248 Q51,127 154,61 Q258,22 329,101 Q369,171 342,256 Q323,293 296,312 L247,322 L237,400 L204,400 L201,322 Q151,312 124,295 Q80,286 68,248Z" fill="#fff" opacity=".15" filter="url(#mott)"/>
        <path d="M73,246 Q57,130 157,67 Q257,29 324,104 Q362,172 337,253 Q320,290 293,308 L246,318 L236,400 L206,400 L203,318 Q152,307 126,293 Q83,283 73,246Z" fill="#161616"/>
        <path d="M60,250 Q46,290 62,318 Q78,330 70,346 Q96,372 150,380 L196,382 L196,330 Q150,320 120,300 Q74,290 60,250Z" fill="#4e4e4e" filter="url(#b1)"/>
        <path d="M74,318 Q120,322 168,312" stroke="#bdbdbd" stroke-width="3" fill="none" filter="url(#b1)"/>
        <path d="M86,330 Q130,322 176,330 Q182,356 150,366 Q104,364 86,330Z" fill="#7e7e7e" filter="url(#b1)"/>
        <path d="M80,276 Q120,272 160,290 L156,306 Q110,302 76,304Z" fill="#0c0c0c" filter="url(#b1)"/>
        <ellipse cx="80" cy="176" rx="7" ry="13" fill="#050505" filter="url(#b1)"/>
        <path d="M82,240 Q70,136 160,76 Q256,40 318,110 Q350,170 328,240 Q300,262 270,262 Q240,240 220,232 Q180,250 150,262 Q110,264 82,240Z" fill="#7a7a7a" filter="url(#b1)"/>
        <path d="M98,232 Q88,146 164,92 Q252,58 306,118 Q334,170 314,232 Q292,248 268,248 Q240,230 220,224 Q182,240 150,250 Q118,252 98,232Z" fill="#b4b4b4" filter="url(#b3)"/>
        <g stroke="#3c3c3c" stroke-width="2" fill="none" stroke-linecap="round" filter="url(#b1)" opacity=".8">
          <path d="M96,206 Q112,204 116,190 M92,176 Q110,172 118,160 M100,146 Q118,146 124,132 M116,118 Q130,122 140,108 M136,96 Q148,106 160,94 M164,82 Q170,96 186,90 M196,72 Q198,88 212,86 M230,68 Q228,84 242,88 M262,76 Q256,92 270,98 M288,92 Q278,104 292,114 M308,112 Q296,124 310,136 M322,142 Q306,150 318,166 M330,178 Q312,182 324,200 M328,214 Q310,214 318,232 M112,230 Q124,220 120,206 M300,246 Q296,234 306,224"/>
        </g>
        <path d="M128,176 Q150,128 210,124 Q266,124 282,170 Q284,190 266,194 Q262,160 212,152 Q164,152 152,188 Q140,198 128,176Z" fill="#efefef" filter="url(#b1)"/>
        <path d="M152,188 Q164,152 212,152 Q262,160 266,194 Q240,186 212,182 Q178,184 160,198Z" fill="#1c1c1c" filter="url(#b1)"/>
        <path d="M160,196 Q200,170 250,188" stroke="#cfcfcf" stroke-width="3" fill="none" filter="url(#b1)"/>
        <ellipse cx="214" cy="208" rx="28" ry="18" fill="#9e9e9e" filter="url(#b1)"/>
        <path d="M168,222 Q178,218 190,226 Q186,240 172,240Z" fill="#949494" filter="url(#b1)"/>
        <path d="M150,246 L176,240 M150,240 L176,246" stroke="#c4c4c4" stroke-width="4" filter="url(#b1)"/>
        <ellipse cx="164" cy="288" rx="16" ry="10" fill="#060606" filter="url(#b1)"/>
        <path d="M168,256 Q176,250 186,256 Q186,268 176,270 Q166,268 168,256Z" fill="#c4c4c4" filter="url(#b1)"/><circle cx="182" cy="262" r="2.6" fill="#f4f4f4"/>
        <path d="M156,272 Q176,284 196,270" stroke="#d6d6d6" stroke-width="4" fill="none" filter="url(#b1)"/>
        <path d="M186,276 L204,318" stroke="#bcbcbc" stroke-width="7" filter="url(#b1)"/>
        <path d="M196,228 Q230,224 244,238 L240,262 Q218,264 200,256Z" fill="#9a9a9a" filter="url(#b1)"/>
        <path d="M196,262 Q236,258 248,272 Q256,296 244,316 Q216,322 198,306 Q184,286 196,262Z" fill="#a4a4a4" filter="url(#b1)"/>
        <path d="M204,314 Q226,318 242,318 L238,346 Q220,350 208,346Z" fill="#9c9c9c" filter="url(#b1)"/>
        <path d="M210,346 L236,346 L234,400 L212,400Z" fill="#a0a0a0" filter="url(#b1)"/>
        <g fill="#8a8a8a" filter="url(#b1)">${[0, 1].map((i) => `<rect x="180" y="${352 + i * 26}" width="24" height="20" rx="3"/>`).join("")}</g>
        <path d="M232,250 Q240,256 252,262" stroke="#0a0a0a" stroke-width="3" fill="none"/>
        <path d="M250,268 L272,294 L250,314 Q246,290 250,268Z" fill="#0c0c0c" filter="url(#b1)"/>
        <path d="M262,258 Q312,248 330,280 Q336,318 300,330 Q266,334 254,316 L274,294Z" fill="#7e7e7e" filter="url(#b1)"/>
        <g stroke="#2a2a2a" stroke-width="1.6" fill="none" filter="url(#b1)">${[0, 1, 2, 3, 4, 5, 6].map((i) => `<path d="M${276 + i * 2},${262 + i * 10} Q${306},${256 + i * 11} ${328 - i},${276 + i * 8}"/>`).join("")}</g>
        <path d="M268,296 L322,282 M268,296 L318,302 M268,296 L312,318 M268,296 L300,268 M290,290 L304,276 M292,300 L306,312" stroke="#d6d6d6" stroke-width="2.6" filter="url(#b1)"/>
        <rect width="400" height="400" fill="#fff" opacity=".1" filter="url(#tex)"/>`,
      hot: [
        ["cereb", "Cerebral hemisphere (cortex)", "M100,150 Q120,90 190,72 Q260,60 300,110 Q320,140 300,150 Q250,112 200,116 Q140,120 120,170Z", 196, 92, "Gray matter cortex outside, white matter inside. Lobes: frontal (anterior), parietal, temporal, occipital (posterior)."],
        ["frontal", "Frontal lobe", "M86,200 Q74,140 120,108 L140,128 Q118,160 124,210Z", 78, 112, "Planning, decision-making, motor movement, Broca's speech area."],
        ["occip", "Occipital lobe", "M300,150 Q330,170 330,226 Q320,246 300,250 L286,214 Q300,190 290,170Z", 350, 200, "Visual processing; posterior pole of the hemisphere above the cerebellum."],
        ["cc", "Corpus callosum (body)", "M160,136 Q210,120 262,140 L262,160 Q210,146 166,158Z", 212, 116, "C-shaped white band joining the two hemispheres (all lobes except temporal). Parts: rostrum, genu, body, splenium."],
        ["genu", "Genu of corpus callosum", "M126,160 L156,150 L162,194 L132,190Z", 108, 170, "Anterior bend (front) of the corpus callosum; rostrum curls below it."],
        ["splen", "Splenium of corpus callosum", "M260,154 L286,160 L284,196 L262,194Z", 302, 172, "Thick POSTERIOR end of the corpus callosum."],
        ["thal", "Thalamus", "M214,208 m-28,0 a28,18 0 1,0 56,0 a28,18 0 1,0 -56,0", 214, 210, "80% of the diencephalon; relays almost all sensory pathways. Flanks the 3rd ventricle."],
        ["hypo", "Hypothalamus", "M166,220 L192,222 L190,242 L168,242Z", 150, 222, "Below the thalamus; homeostasis (temperature, hunger, thirst, autonomic, endocrine). Controls the pituitary."],
        ["pit", "Pituitary gland", "M176,262 m-12,0 a12,9 0 1,0 24,0 a12,9 0 1,0 -24,0", 140, 290, "In the sella turcica, below the optic chiasm. Posterior lobe = nervous link; anterior lobe = portal (vascular) link."],
        ["mid", "Midbrain", "M196,228 Q230,224 244,238 L240,262 Q218,264 200,256Z", 260, 232, "Most superior, shortest part of the brainstem (cerebral peduncles, colliculi)."],
        ["pons", "Pons", "M196,262 Q236,258 248,272 Q256,296 244,316 Q216,322 198,306 Q184,286 196,262Z", 172, 296, "Large ANTERIOR swelling between midbrain and medulla; the cerebellum lies dorsal to it."],
        ["med", "Medulla oblongata", "M204,314 Q226,318 242,318 L238,346 Q220,350 208,346Z", 178, 334, "Lowest brainstem; continuous with the spinal cord at the foramen magnum (pyramids, olives)."],
        ["cbl", "Cerebellum", "M262,258 Q312,248 330,280 Q336,318 300,330 Q266,334 254,316 L274,294Z", 314, 346, "Dorsal to the pons, overlying the 4th ventricle; balance, posture, coordination. Damage → ataxia."],
        ["v4", "4th ventricle", "M250,268 L272,294 L250,314 Q246,290 250,268Z", 262, 250, "Between the brainstem and cerebellum; reached from the 3rd ventricle via the cerebral aqueduct; drains via the foramina of Luschka and Magendie."],
        ["cord", "Spinal cord", "M210,346 L236,346 L234,400 L212,400Z", 262, 384, "Continues from the medulla; ends at L1–L2 (conus medullaris)."]
      ]
    }
  };
  const ORDER = [["cxr", "Chest X-ray"], ["swallow", "Barium swallow"], ["gi", "Gastrointestinal (GI) double contrast"], ["ct", "Abdominal computed tomography (CT)"], ["ivu", "Urogram"], ["mri", "Brain magnetic resonance imaging (MRI)"]];
  const st = { key: "cxr", mode: "explore", sel: null, labels: false, target: null, queue: [], stats: load() };
  function load() { try { return JSON.parse(localStorage.getItem("mbs5130.imaging")) || {}; } catch (e) { return {}; } }
  function save() { try { localStorage.setItem("mbs5130.imaging", JSON.stringify(st.stats)); } catch (e) {} }


  /* ---------- Radiograph engine: rasterise the schematic, then film-process it on a canvas ----------
     density curve (S-shaped contrast + gamma), soft halation, film grain, vignette and a cool silver tint.
     Falls back silently to the plain SVG if the browser refuses canvas read-back. */
  const FX = {
    cxr: { k: 3.2, g: 0.92, grain: 16, vig: 0.42, glow: 0.14, tint: [0.98, 1.0, 1.03] },
    swallow: { k: 3.0, g: 1.0, grain: 14, vig: 0.45, glow: 0.18, tint: [0.98, 1.0, 1.03] },
    gi: { k: 3.0, g: 1.0, grain: 14, vig: 0.45, glow: 0.18, tint: [0.98, 1.0, 1.03] },
    ct: { k: 2.6, g: 1.0, grain: 9, vig: 0.12, glow: 0.08, tint: [1, 1, 1] },
    ivu: { k: 3.0, g: 1.0, grain: 14, vig: 0.42, glow: 0.18, tint: [0.98, 1.0, 1.03] },
    mri: { k: 2.4, g: 1.0, grain: 7, vig: 0.2, glow: 0.06, tint: [1, 1, 1] }
  };
  const RASTER = {};
  function rasterize(key, draw, W, H) {
    const S = 2, fx = FX[key] || FX.cxr;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * S}" height="${H * S}" viewBox="0 0 ${W} ${H}"><style>text{font:800 15px Arial,sans-serif;fill:#fff}</style>${DEFS}${draw}</svg>`;
    const img = new Image();
    img.onload = () => {
      try {
        const cw = W * S, ch = H * S, c = document.createElement("canvas"); c.width = cw; c.height = ch;
        const x = c.getContext("2d"); x.drawImage(img, 0, 0, cw, ch);
        // halation: a blurred copy screened over bright areas
        if (fx.glow) { x.save(); x.globalAlpha = fx.glow; x.globalCompositeOperation = "screen"; x.filter = "blur(" + 6 * S + "px)"; x.drawImage(c, 0, 0); x.restore(); }
        const id = x.getImageData(0, 0, cw, ch), d = id.data;
        let sd = 1234567; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
        const s0 = 1 / (1 + Math.exp(fx.k * 0.5)), s1 = 1 / (1 + Math.exp(-fx.k * 0.5));
        const lut = new Float32Array(256);
        for (let i = 0; i < 256; i++) { const L = Math.pow(i / 255, fx.g); lut[i] = (1 / (1 + Math.exp(-fx.k * (L - 0.5))) - s0) / (s1 - s0); }
        for (let yy = 0; yy < ch; yy++) {
          const dy = (yy / ch - 0.5) * 2;
          for (let xx = 0; xx < cw; xx++) {
            const i = (yy * cw + xx) * 4, dx = (xx / cw - 0.5) * 2;
            let L = lut[(d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) | 0];
            L *= 1 - fx.vig * Math.pow((dx * dx + dy * dy) / 2, 1.3);
            const n = (rnd() + rnd() + rnd() - 1.5) * fx.grain * (0.55 + 0.45 * (1 - L));
            const v = L * 255 + n;
            d[i] = v * fx.tint[0]; d[i + 1] = v * fx.tint[1]; d[i + 2] = v * fx.tint[2];
          }
        }
        x.putImageData(id, 0, 0);
        RASTER[key] = c.toDataURL("image/jpeg", 0.88);
        document.querySelectorAll(`.vthumb[data-film="${key}"] .vt-base`).forEach((g) => { g.innerHTML = `<image href="${RASTER[key]}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="none"/>`; });
        if (st.key === key) { const g = document.getElementById("film-base"); if (g) g.innerHTML = `<image href="${RASTER[key]}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="none"/>`; }
      } catch (e) { /* keep the vector film */ }
    };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }
  function renderFilm() {
    const f = FILMS[st.key];
    const draw = typeof f.draw === "function" ? f.draw() : f.draw;
    const hots = f.hot.map(([id, name, d]) => `<path class="hot" data-h="${id}" d="${d}"><title>${st.mode === "blind" ? "?" : esc(name)}</title></path>`).join("");
    const labels = st.mode === "explore" && st.labels ? f.hot.map(([id, name, , x, y]) => `<text x="${x}" y="${y}" text-anchor="middle" style="paint-order:stroke;stroke:#000;stroke-width:3px">${esc(name.split(" (")[0].split(":")[0])}</text>`).join("") : "";
    $("film").className = "film" + (st.mode === "blind" ? " blind" : "");
    const [, , W, H] = f.vb.split(" ").map(Number);
    const cached = RASTER[st.key];
    const base = cached ? `<image href="${cached}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="none"/>` : draw;
    $("film").innerHTML = `<svg viewBox="${f.vb}" role="img" aria-label="${esc(f.title)} schematic"><g id="film-base">${DEFS}${base}</g>${hots}${labels}</svg>`;
    if (!cached) rasterize(st.key, draw, W, H);
    if (st.sel && st.mode === "explore") { const el = $("film").querySelector(`[data-h="${st.sel}"]`); el && el.classList.add("hl"); }
  }
  function renderSide() {
    const f = FILMS[st.key]; const side = $("img-side");
    const s = st.stats[st.key] || { ok: 0, n: 0 };
    if (st.mode === "explore") {
      const cur = f.hot.find((h) => h[0] === st.sel);
      side.innerHTML = `<h3>${esc(f.title)}</h3><p class="muted">${esc(f.note)}</p>
        <label class="switch"><input type="checkbox" id="img-labels" ${st.labels ? "checked" : ""}><span></span>Show all labels</label>
        <div class="side-list">${f.hot.map(([id, name]) => `<button class="chip${st.sel === id ? " on" : ""}" data-pick="${id}">${esc(name)}</button>`).join("")}</div>
        ${cur ? `<div class="fact"><b>${esc(cur[1])}</b><br>${esc(cur[5])}</div>` : `<p class="muted">Tap a region on the film or a name above.</p>`}`;
    } else {
      const t = f.hot.find((h) => h[0] === st.target);
      side.innerHTML = `<h3>Blind Pinpoint · ${esc(f.title)}</h3>
        <p class="muted">Click the structure on the film. No labels, no hover names.</p>
        <div class="fact"><span class="muted">Find:</span><br><b style="font-size:20px">${t ? esc(t[1]) : "Done!"}</b></div>
        <div id="pin-fb"></div>
        <p><b>${s.ok}</b> / ${s.n} correct on this film (all-time)</p>
        <div class="row gap wrap"><button class="btn sm" id="pin-skip">Skip</button><button class="btn sm ghost" id="pin-reset">Reset film score</button></div>`;
    }
  }
  function nextTarget() {
    const f = FILMS[st.key];
    if (!st.queue.length) st.queue = f.hot.map((h) => h[0]).sort(() => Math.random() - 0.5);
    st.target = st.queue.pop();
  }
  function onFilmClick(e) {
    const h = e.target.closest("[data-h]"); if (!h) return;
    const id = h.dataset.h; const f = FILMS[st.key];
    if (st.mode === "explore") { st.sel = id; renderFilm(); renderSide(); return; }
    if (st.lock) return;
    const s = (st.stats[st.key] = st.stats[st.key] || { ok: 0, n: 0 });
    const ok = id === st.target; s.n++; if (ok) s.ok++; save();
    M.Review && M.Review.mark("img:" + st.key + ":" + st.target, ok);
    const t = f.hot.find((x) => x[0] === st.target), got = f.hot.find((x) => x[0] === id);
    h.classList.add(ok ? "ok" : "no");
    if (!ok) { const right = $("film").querySelector(`[data-h="${st.target}"]`); right && right.classList.add("ok"); }
    st.lock = true;
    renderSide();
    $("pin-fb").innerHTML = ok ? `<div class="fact" style="border-left-color:var(--good)"><b class="good">✓ Correct.</b> ${esc(t[5])}</div>` : `<div class="fact" style="border-left-color:var(--bad)"><b class="bad">✗ You clicked: ${esc(got[1])}.</b> The green region is the ${esc(t[1])}. ${esc(t[5])}</div>`;
    setTimeout(() => { st.lock = false; nextTarget(); renderFilm(); renderSide(); }, ok ? 1500 : 3200);
  }
  function init() {
    if (st.inited) return; st.inited = true;
    $("img-tabs").innerHTML = ORDER.map(([k, n]) => `<button class="chip${k === st.key ? " on" : ""}" data-film="${k}">${n}</button>`).join("");
    $("img-tabs").addEventListener("click", (e) => { const b = e.target.closest("[data-film]"); if (!b) return; st.key = b.dataset.film; st.sel = null; st.queue = []; nextTarget(); document.querySelectorAll("#img-tabs .chip").forEach((c) => c.classList.toggle("on", c === b)); renderFilm(); renderSide(); });
    $("img-mode").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; st.mode = b.dataset.mode; document.querySelectorAll("#img-mode button").forEach((c) => c.classList.toggle("on", c === b)); st.queue = []; nextTarget(); renderFilm(); renderSide(); });
    $("film").addEventListener("click", onFilmClick);
    $("img-side").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.pick) { st.sel = b.dataset.pick; renderFilm(); renderSide(); }
      else if (b.id === "pin-skip") { nextTarget(); renderFilm(); renderSide(); }
      else if (b.id === "pin-reset") { st.stats[st.key] = { ok: 0, n: 0 }; save(); renderSide(); }
    });
    $("img-side").addEventListener("change", (e) => { if (e.target.id === "img-labels") { st.labels = e.target.checked; renderFilm(); } });
    nextTarget(); renderFilm(); renderSide();
  }
  function open(film, hot) {
    init(); if (!FILMS[film]) return;
    st.key = film; st.mode = "explore"; st.sel = hot; st.queue = []; nextTarget();
    document.querySelectorAll("#img-tabs .chip").forEach((c) => c.classList.toggle("on", c.dataset.film === film));
    document.querySelectorAll("#img-mode button").forEach((c) => c.classList.toggle("on", c.dataset.mode === "explore"));
    renderFilm(); renderSide();
  }
  /* Unlabeled film preview for image-based bank questions: no names, an arrow marks the region asked about */
  function thumb(el, film, hot) {
    const f = FILMS[film]; if (!el || !f) return;
    const [, , W, H] = f.vb.split(" ").map(Number), draw = typeof f.draw === "function" ? f.draw() : f.draw;
    const h = hot && f.hot.find((x) => x[0] === hot);
    el.classList.add("vthumb"); el.dataset.film = film;
    el.innerHTML = `<svg viewBox="${f.vb}" role="img" aria-label="Unlabeled ${esc(f.title.split(" (")[0])} image${h ? " with an arrow marking one structure" : ""}"><g class="vt-base">${RASTER[film] ? `<image href="${RASTER[film]}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="none"/>` : DEFS + draw}</g>${h ? `<path class="vt-hot" d="${h[2]}"/>` : ""}<g class="vt-arrow"></g></svg>`;
    if (!RASTER[film]) rasterize(film, draw, W, H);
    if (!h) return;
    const p = el.querySelector(".vt-hot"); let b; try { b = p.getBBox(); } catch (e) { return; }
    if (!b || !b.width) return;
    // tip on the region's edge nearest the (clear) label spot; tail pushed outward from there
    const lx = h[3], ly = h[4], tx = Math.min(Math.max(lx, b.x + 4), b.x + b.width - 4), ty = Math.min(Math.max(ly, b.y + 4), b.y + b.height - 4);
    let dx = lx - tx, dy = ly - ty; const L = Math.hypot(dx, dy) || 1; if (L < 6) { dx = 1; dy = -0.6; } else { dx /= L; dy /= L; }
    const k = Math.hypot(dx, dy); dx /= k; dy /= k; const len = Math.min(W, H) * 0.16;
    const x2 = tx + dx * 3, y2 = ty + dy * 3, x1 = Math.min(W - 6, Math.max(6, tx + dx * len)), y1 = Math.min(H - 6, Math.max(6, ty + dy * len));
    const ang = Math.atan2(y2 - y1, x2 - x1), hw = 9, hl = 15, pt = (a, r) => `${(x2 - Math.cos(ang) * hl + Math.cos(a) * r).toFixed(1)},${(y2 - Math.sin(ang) * hl + Math.sin(a) * r).toFixed(1)}`;
    el.querySelector(".vt-arrow").innerHTML = `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${(x2 - Math.cos(ang) * hl).toFixed(1)}" y2="${(y2 - Math.sin(ang) * hl).toFixed(1)}"/><polygon points="${x2.toFixed(1)},${y2.toFixed(1)} ${pt(ang + Math.PI / 2, hw)} ${pt(ang - Math.PI / 2, hw)}"/>`;
  }
  M.Imaging = { open, init, thumb, stats: () => st.stats, FILMS };
})();
