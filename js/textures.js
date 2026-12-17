/* Procedural tissue textures (offscreen <canvas>, no external assets).
   Each kind returns { map, bump, rough } CanvasTextures that tile seamlessly; built lazily and cached.
   map   = near-white detail that multiplies the organ colour (so the organ keeps its colour coding)
   bump  = height field for bumpMap (grooves, striations, lobules)
   rough = roughness modulation (white = rougher) */
(function () {
  const M = window.MBS;
  const SIZE = Math.min(window.innerWidth || 1024, window.innerHeight || 768) < 700 ? 256 : 512;

  // ---------- periodic noise helpers (everything wraps at the tile edge) ----------
  function hash(i, j, s) { let h = (i * 374761393 + j * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; h = h ^ (h >>> 16); return ((h >>> 0) % 100000) / 100000; }
  const fade = (t) => t * t * (3 - 2 * t);
  function vnoise(x, y, n, s) { // x,y in [0,1) ; n = cells per tile
    const fx = x * n, fy = y * n, i = Math.floor(fx), j = Math.floor(fy), u = fade(fx - i), v = fade(fy - j);
    const w = (a) => ((a % n) + n) % n;
    const a = hash(w(i), w(j), s), b = hash(w(i + 1), w(j), s), c = hash(w(i), w(j + 1), s), d = hash(w(i + 1), w(j + 1), s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, n, oct, s) { let t = 0, amp = 0.5, tot = 0; for (let o = 0; o < oct; o++) { t += amp * vnoise(x, y, n << o, s + o * 17); tot += amp; amp *= 0.5; } return t / tot; }
  function worley(x, y, n, s) { // returns [d1, d2] distances to the two nearest feature points (wrapping)
    const fx = x * n, fy = y * n, i = Math.floor(fx), j = Math.floor(fy); let d1 = 9, d2 = 9;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const ci = i + a, cj = j + b, wi = ((ci % n) + n) % n, wj = ((cj % n) + n) % n;
      const px = ci + hash(wi, wj, s), py = cj + hash(wi, wj, s + 91);
      const d = Math.hypot(px - fx, py - fy); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    return [d1, d2];
  }

  // ---------- height + roughness generators per tissue ----------
  // each returns { h: height 0..1, c: brightness multiplier ~0.75..1, r: roughness 0..1 }
  const GEN = {
    tissue(x, y) { const n = fbm(x, y, 6, 4, 3); return { h: n, c: 0.9 + 0.1 * n, r: 0.55 + 0.2 * n }; },
    myo(x, y) { // diagonal muscle-fibre striations, gently warped
      const w = fbm(x, y, 4, 3, 5); const f = Math.sin((x * 2 + y) * Math.PI * 2 * 26 + w * 7);
      const s = 0.5 + 0.5 * f, n = fbm(x, y, 8, 4, 9);
      return { h: 0.16 * s + 0.84 * n, c: 0.92 + 0.018 * s + 0.062 * n, r: 0.44 + 0.12 * n };
    },
    lung(x, y) { // mottled parenchyma with a faint polygonal lobular network
      const [d1, d2] = worley(x, y, 18, 21), edge = Math.min(1, (d2 - d1) * 3), m = fbm(x, y, 8, 4, 23);
      return { h: 0.35 * edge + 0.65 * m, c: 0.86 + 0.06 * edge + 0.08 * m, r: 0.6 + 0.2 * m };
    },
    cortex(x, y) { // ridged noise → fine sulci between gyri
      const r = 1 - Math.abs(2 * fbm(x, y, 7, 4, 31) - 1), k = Math.pow(r, 2.2);
      return { h: k, c: 0.8 + 0.2 * k, r: 0.5 + 0.2 * (1 - k) };
    },
    folia(x, y) { // tightly packed transverse folia lines
      const w = fbm(x, y, 5, 2, 41); const s = 0.5 + 0.5 * Math.sin(y * Math.PI * 2 * 34 + w * 3);
      return { h: s, c: 0.8 + 0.2 * s, r: 0.5 + 0.15 * (1 - s) };
    },
    lobule(x, y) { // pancreas: lumpy lobules with granular surface
      const [d1, d2] = worley(x, y, 12, 51), lob = Math.min(1, (d2 - d1) * 3), g = fbm(x, y, 24, 2, 53);
      return { h: 0.7 * lob + 0.3 * g, c: 0.8 + 0.15 * lob + 0.05 * g, r: 0.58 + 0.2 * g };
    },
    capsule(x, y) { // liver: smooth glistening capsule, very fine grain
      const n = fbm(x, y, 10, 3, 61); return { h: n * 0.5, c: 0.93 + 0.07 * n, r: 0.36 + 0.1 * n };
    },
    rugae(x, y) { // stomach / bowel wall: soft longitudinal folds
      const w = fbm(x, y, 4, 3, 71); const s = 0.5 + 0.5 * Math.sin(y * Math.PI * 2 * 9 + w * 5);
      return { h: 0.5 * s + 0.5 * fbm(x, y, 10, 3, 73), c: 0.88 + 0.12 * s, r: 0.45 + 0.15 * s };
    },
    vessel(x, y) { const n = fbm(x, y, 3, 3, 81); return { h: n * 0.4, c: 0.94 + 0.06 * n, r: 0.38 + 0.08 * n }; },
    cartilage(x, y) { const n = fbm(x, y, 9, 3, 91); return { h: n * 0.5, c: 0.92 + 0.08 * n, r: 0.4 + 0.12 * n }; },
    bone(x, y) { // compact bone with fine porous stippling
      const n = fbm(x, y, 12, 4, 111), [d1] = worley(x, y, 26, 113), pore = 1 - Math.min(1, d1 * 3.2);
      return { h: 0.7 * n - 0.3 * pore, c: 0.88 + 0.12 * n - 0.1 * pore, r: 0.6 + 0.2 * n };
    },
    kidney(x, y) { const n = fbm(x, y, 5, 4, 101); return { h: n * 0.6, c: 0.9 + 0.1 * n, r: 0.4 + 0.12 * n }; }
  };

  const cache = {};
  function make(kind) {
    const gen = GEN[kind] || GEN.tissue, N = SIZE;
    const mk = () => { const c = document.createElement("canvas"); c.width = c.height = N; return c; };
    const cm = mk(), cb = mk(), cr = mk();
    const xm = cm.getContext("2d"), xb = cb.getContext("2d"), xr = cr.getContext("2d");
    const im = xm.createImageData(N, N), ib = xb.createImageData(N, N), ir = xr.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const o = gen(i / N, j / N), k = (j * N + i) * 4;
      const c = Math.max(0, Math.min(255, o.c * 255)), h = Math.max(0, Math.min(255, o.h * 255)), r = Math.max(0, Math.min(255, o.r * 255));
      im.data[k] = im.data[k + 1] = im.data[k + 2] = c; im.data[k + 3] = 255;
      ib.data[k] = ib.data[k + 1] = ib.data[k + 2] = h; ib.data[k + 3] = 255;
      ir.data[k] = ir.data[k + 1] = ir.data[k + 2] = r; ir.data[k + 3] = 255;
    }
    xm.putImageData(im, 0, 0); xb.putImageData(ib, 0, 0); xr.putImageData(ir, 0, 0);
    const T = (cv) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
    const map = T(cm); if (THREE.sRGBEncoding) map.encoding = THREE.LinearEncoding;
    return { map, bump: T(cb), rough: T(cr) };
  }
  // per-use copy so each structure can set its own repeat without re-generating pixels
  const reps = {};
  function get(kind, rx = 1, ry = 1) { // shared per (kind, repeat) so GPU memory stays small
    const base = cache[kind] || (cache[kind] = make(kind)), key = kind + ":" + rx + ":" + ry;
    if (reps[key]) return reps[key];
    if (rx === 1 && ry === 1) return (reps[key] = base);
    const cl = (t) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(rx, ry); return c; };
    return (reps[key] = { map: cl(base.map), bump: cl(base.bump), rough: cl(base.rough) });
  }
  M.Tex = { get, kinds: Object.keys(GEN) };
})();
