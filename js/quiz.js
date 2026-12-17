/* Question bank runner: practice (lecture filters, instant rationale, flags) + 30-question Mock Final (4/4/4/5/4/4/5). */
(function () {
  const M = window.MBS; const $ = (id) => document.getElementById(id);
  const { QUESTIONS: Q, SYS } = M;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const LET = "ABCDE";
  const ord = (q) => (q && q.off ? [0, 1, 2, 3, 4] : shuffle([0, 1, 2, 3, 4])); // official questions keep their A–E order
  const TAGS = { rel: "Relation", img: "Image", vig: "Vignette", con: "Concept" };
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem("mbs5130." + k)) ?? d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem("mbs5130." + k, JSON.stringify(v)); } catch (e) {} };
  const byId = Object.fromEntries(Q.map((q) => [q.id, q]));
  const S = { stats: get("qstats", {}), sess: { ok: 0, n: 0 }, filt: new Set(Object.keys(SYS)), off: false, mode: "practice", run: null, view: get("qview", "one") === "list" ? "list" : "one" };

  function record(id, ok) {
    const s = (S.stats[id] = S.stats[id] || { n: 0, ok: 0, last: null, flag: false });
    s.n++; if (ok) s.ok++; s.last = ok; put("qstats", S.stats);
    M.Review && M.Review.mark("q:" + id, ok);
    S.sess.n++; if (ok) S.sess.ok++; header();
  }
  function header() {
    let n = 0, ok = 0; Object.values(S.stats).forEach((s) => { n += s.n; ok += s.ok; });
    $("score-sess").textContent = `${S.sess.ok}/${S.sess.n}`;
    $("score-all").textContent = n ? `all-time ${Math.round((ok / n) * 100)}% · ${n} answered` : "all-time —";
  }
  function toggleFlag(id) { const s = (S.stats[id] = S.stats[id] || { n: 0, ok: 0, last: null, flag: false }); s.flag = !s.flag; put("qstats", S.stats); return s.flag; }

  /* ---------- setup panel ---------- */
  function pool() {
    const p = $("q-pool").value, t = $("q-tag").value;
    return Q.filter((q) => S.filt.has(q.sys) && (!S.off || q.off) && (!t || q.tag === t) && (p === "all" || (p === "unseen" && !(S.stats[q.id] && S.stats[q.id].n)) || (p === "missed" && S.stats[q.id] && S.stats[q.id].n > S.stats[q.id].ok) || (p === "flagged" && S.stats[q.id] && S.stats[q.id].flag)));
  }
  function renderFilters() {
    const all = S.filt.size === Object.keys(SYS).length;
    $("q-filters").innerHTML = `<button class="chip off-chip${S.off ? " on" : ""}" data-off="1" aria-pressed="${S.off}">★ Official Practice (${Q.filter((q) => q.off).length})</button><button class="chip${all ? " on" : ""}" data-f="all">All lectures</button>` + Object.entries(SYS).map(([k, s]) => `<button class="chip${!all && S.filt.has(k) ? " on" : ""}" data-f="${k}" style="--c:${s.color}">${s.lec} · ${s.name} (${Q.filter((q) => q.sys === k).length})</button>`).join("");
    $("q-count").textContent = pool().length + " questions match";
    const h = get("mocks", []);
    $("m-hist").textContent = h.length ? `Last mock: ${h[h.length - 1].score}/30 · best ${Math.max(...h.map((x) => x.score))}/30 · ${h.length} taken` : "No mocks taken yet";
  }

  /* ---------- practice ---------- */
  function startPractice() {
    const list = shuffle(pool()); S.hintOpen = null;
    if (!list.length) { S.run = null; $("quiz-run").innerHTML = `<div class="card muted">No questions match those filters.</div>`; return; }
    S.run = { kind: "practice", list: list.map((q) => ({ id: q.id, order: ord(q), pick: null })), i: 0, ok: 0, n: 0, shown: 20 };
    renderRun();
  }
  // practice starts as soon as the bank opens and re-deals whenever a filter changes (no Start button)
  function refresh() {
    renderFilters(); renderView();
    if (S.mode === "practice" && !(S.run && S.run.review)) { $("quiz-setup").hidden = false; startPractice(); }
  }
  function renderView() { document.querySelectorAll("#q-view button").forEach((x) => x.classList.toggle("on", x.dataset.v === S.view)); }
  const hintOn = (q) => (S.view === "list" ? S.hintOpen === q.id : !!S.hintOpen);
  // cross-links under a revealed answer: 3D view, the matching Summary line, a normal film
  function xrow(q, open3d, org3d) {
    const film = q.vis && q.vis.film ? [q.vis.film, q.vis.hot || ""] : org3d && M.Links.filmFor ? M.Links.filmFor(org3d) : null;
    const txt = q.opts[q.ans] + " " + q.opts[q.ans] + " " + q.exp.split(/[.;]/)[0];
    return `<div class="xlinks mt">${open3d}<button class="linkish" data-x-sum="${q.sys}" data-x-text="${esc(txt)}">📄 Summary line</button>${film ? `<button class="linkish" data-x-film="${film.join(":")}">🩻 ${q.vis && q.vis.film ? "Open this film" : "See it on film"}</button>` : ""}</div>`;
  }
  function qBlock(item, idx, total, reveal) {
    const q = byId[item.id]; const sys = SYS[q.sys]; const fl = S.stats[q.id] && S.stats[q.id].flag;
    const opts = item.order.map((oi, k) => {
      let cls = "qopt"; if (item.pick === k) cls += " pick";
      if (reveal) { if (oi === q.ans) cls += " ok"; else if (item.pick === k) cls += " no"; }
      return `<button class="${cls}" data-k="${k}" ${reveal ? "disabled" : ""}><span class="let">${LET[k]}</span><span>${esc(q.opts[oi])}</span></button>`;
    }).join("");
    const correctLetter = LET[item.order.indexOf(q.ans)];
    const org3d = reveal && M.Links ? M.Links.qOrgan(q) : null;
    const open3d = org3d ? `<button class="btn sm open3d" data-open3d="${org3d}" data-lens="${M.Links.lensFor(q, org3d)}">🧊 Open ${esc(M.ORGANS[org3d].name.split(" (")[0])} in 3D${M.Links.lensFor(q, org3d) !== "All" ? " · " + M.Links.lensFor(q, org3d) + " lens" : ""} →</button>` : "";
    const v = q.vis, v3 = v && v.o, mock = S.run && S.run.kind === "mock";
    let vis = "";
    if (v && v.film) vis = `<figure class="qvis"><div class="vis-film" data-film="${v.film}" data-hot="${v.hot || ""}"></div><figcaption>Unlabeled image${v.hot ? " · the arrow marks the structure in question" : ""}</figcaption></figure>`;
    else if (v && v.lab) vis = `<figure class="qvis"><div class="vis-lab">${M.Labs && M.Labs.tendonFig ? M.Labs.tendonFig() : ""}</div><figcaption>Unlabeled diagram · the highlighted structures connect the muscle to the two bones</figcaption></figure>`;
    else if (v3) {
      const open = mock || S.view !== "list" || S.hintOpen === q.id;
      vis = `${!mock && S.view === "list" ? `<div class="hint3d"><button class="btn sm ghost" data-hint3d="${q.id}">${open ? "Hide 3D image" : "🧊 Show 3D image"}</button></div>` : ""}${open ? `<figure class="qvis"><div class="mini3d" id="mini3d" data-org="${v.o}" data-focus="${(v.f || []).join(",")}" data-sex="${v.sex || ""}" data-zoom="${v.zoom || 1}" data-blind="1"><span class="mini-cap">Unlabeled 3D model · drag to rotate, pinch or scroll to zoom</span></div></figure>` : ""}`;
    }
    return `<div class="card qcard${q.off ? " is-off" : ""}">
      <div class="qmeta"><span class="pill" style="--c:${sys.color}">${sys.lec} · ${sys.name}</span>${q.off ? `<span class="offb" title="Official practice question ${q.off} of 17">★ Official Practice · Q${q.off}</span>` : ""}<span>Q ${idx + 1} of ${total}</span><span>${TAGS[q.tag]}</span><button class="btn sm ghost flag${fl ? " on" : ""}" data-flag="${q.id}" style="margin-left:auto">${fl ? "★ Flagged" : "☆ Flag"}</button></div>
      <div class="qstem">${esc(q.q)}</div>
      ${vis}
      ${S.run && S.run.kind === "practice" && q.hint && !v3 && !(M.Links && M.Links.qOrgan(q)) ? `<div class="hint3d"><button class="btn sm ghost" data-thint="${q.id}">${S.tHint && S.tHint.has(q.id) ? "Hide hint" : "💡 Hint"}</button>${S.tHint && S.tHint.has(q.id) ? `<div class="thint">${esc(q.hint)}</div>` : ""}</div>` : ""}
      ${S.run && S.run.kind === "practice" && !v3 && !(v && v.lab) && M.Links && M.Links.qOrgan(q) ? `<div class="hint3d"><button class="btn sm ghost" data-hint3d="${q.id}">${hintOn(q) ? "Hide 3D hint" : "🧊 3D hint"}</button>${hintOn(q) ? `<div class="mini3d" id="mini3d" data-org="${M.Links.qOrgan(q)}"><span class="mini-cap">Drag to rotate · ${q.tag === "img" ? "unlabeled" : esc(M.ORGANS[M.Links.qOrgan(q)].name) + " and neighbours"}</span></div>` : ""}</div>` : ""}
      <div class="qopts" style="display:flex;flex-direction:column;gap:8px">${opts}</div>
      ${reveal ? `<div class="exp"><b class="${item.pick !== null && item.order[item.pick] === q.ans ? "good" : "bad"}">${item.pick === null ? "Not answered." : item.order[item.pick] === q.ans ? "Correct." : "Incorrect."}</b> Answer: <b>${correctLetter}. ${esc(q.opts[q.ans])}</b><br>${esc(q.exp)}${xrow(q, open3d, org3d)}</div>` : ""}
    </div>`;
  }
  // mount whatever previews are on screen: unlabeled films (need layout for the arrow) and the single shared 3D viewer
  function mountVis() {
    document.querySelectorAll(".vis-film:not(.vthumb)").forEach((el) => M.Imaging && M.Imaging.thumb && M.Imaging.thumb(el, el.dataset.film, el.dataset.hot));
    const el = $("mini3d"); if (!el || !el.dataset.org || !M.Body3D || !M.Body3D.mini) return;
    const d = el.dataset; M.Body3D.mini(el, d.org, d.blind ? { focus: d.focus ? d.focus.split(",") : null, sex: d.sex || null, zoom: +d.zoom || 1 } : null);
  }
  function renderRun() {
    renderRun0();
    if (S.run && S.run.kind === "practice") mountVis();
  }
  /* ---------- Question Map (sticky right column; collapsible on narrow screens) ---------- */
  const layout = (main) => `<div class="qlayout"><div class="qmain">${main}</div><aside class="qmap${S.mapOpen ? " open" : ""}" id="qmap" aria-label="Question map"></aside></div>`;
  function tileState(r, x) {
    const q = byId[x.id];
    if (r.kind === "mock" && !r.submitted) return x.pick !== null ? "ans" : "";
    if (x.pick === null) return "";
    return x.order[x.pick] === q.ans ? "ok" : "no";
  }
  const curIdx = (r) => (r.kind === "practice" && S.view === "list" ? r.cur || 0 : r.i);
  function renderMap() {
    const r = S.run, el = $("qmap"); if (!r || !el) return;
    const g = el.querySelector(".qm-grid"), keep = g ? g.scrollTop : 0;
    const st = r.list.map((x) => tileState(r, x)), fl = r.list.map((x) => !!(S.stats[x.id] && S.stats[x.id].flag));
    const ans = st.filter((x) => x).length, ok = st.filter((x) => x === "ok").length, nf = fl.filter(Boolean).length;
    const f = S.mapF || "all", cur = curIdx(r), mockLive = r.kind === "mock" && !r.submitted;
    const show = (i) => f === "all" || (f === "todo" && !st[i]) || (f === "miss" && st[i] === "no") || (f === "flag" && fl[i]);
    const tiles = r.list.map((x, i) => show(i) ? `<button class="qm-t ${st[i]}${i === cur ? " cur" : ""}${fl[i] ? " fl" : ""}" data-qgo="${i}" aria-label="Question ${i + 1}${st[i] === "ok" ? ", correct" : st[i] === "no" ? ", incorrect" : st[i] === "ans" ? ", answered" : ", unanswered"}${fl[i] ? ", flagged" : ""}">${i + 1}</button>` : "").join("");
    const fbtn = (k, t) => `<button class="${f === k ? "on" : ""}" data-qmf="${k}">${t}</button>`;
    el.innerHTML = `<button class="qm-toggle" data-qmtoggle="1" aria-expanded="${!!S.mapOpen}"><b>Question map</b><span>${ans}/${r.list.length} answered${mockLive ? "" : ` · ${ok} correct`}</span><i aria-hidden="true">▾</i></button>
      <div class="qm-body">
        <div class="qm-head"><b>Question map</b></div>
        <div class="qm-stats"><div><b>${ans}<small>/${r.list.length}</small></b><span>Answered</span></div><div><b class="${mockLive ? "" : "good"}">${mockLive ? "—" : ok}</b><span>Correct</span></div><div><b class="amb">${nf}</b><span>Flagged</span></div></div>
        <div class="qm-filt" role="group" aria-label="Show">${fbtn("all", "All")}${fbtn("todo", "Open")}${mockLive ? "" : fbtn("miss", "Missed")}${fbtn("flag", "★")}</div>
        <div class="qm-grid">${tiles || `<p class="muted sm">None here yet.</p>`}</div>
        <button class="btn sm qm-next" data-qnext="1" ${ans === r.list.length ? "disabled" : ""}>Next unanswered →</button>
        <div class="qm-leg"><span><i class="cur"></i>Current</span>${mockLive ? `<span><i class="ans"></i>Answered</span>` : `<span><i class="ok"></i>Correct</span><span><i class="no"></i>Incorrect</span>`}<span><i></i>Open</span><span><i class="fl"></i>Flagged</span></div>
      </div>`;
    const ng = el.querySelector(".qm-grid"); if (ng) { ng.scrollTop = keep; reveal(ng.querySelector(".qm-t.cur")); }
  }
  function reveal(t) { // keep the current tile in view inside the map's own scroll area
    if (!t) return; const g = t.parentElement, top = t.offsetTop - g.offsetTop, h = t.offsetHeight;
    if (top < g.scrollTop) g.scrollTop = top - 4; else if (top + h > g.scrollTop + g.clientHeight) g.scrollTop = top + h - g.clientHeight + 4;
  }
  function markCur(i) { // cheap current-tile update while scrolling the list
    const r = S.run; if (!r) return; r.cur = i;
    document.querySelectorAll("#qmap .qm-t").forEach((t) => t.classList.toggle("cur", +t.dataset.qgo === i));
    reveal(document.querySelector("#qmap .qm-t.cur"));
  }
  let listObs = null, lockUntil = 0;
  function watchList() {
    if (listObs) listObs.disconnect(); if (!("IntersectionObserver" in window)) return;
    const vis = new Set();
    listObs = new IntersectionObserver((ents) => { ents.forEach((e) => (e.isIntersecting ? vis.add(+e.target.dataset.qi) : vis.delete(+e.target.dataset.qi))); if (vis.size && Date.now() > lockUntil) markCur(Math.min(...vis)); }, { rootMargin: "-38% 0px -60% 0px" });
    document.querySelectorAll(".qwrap").forEach((w) => listObs.observe(w));
  }
  function goTo(j) {
    const r = S.run; if (!r || j < 0 || j >= r.list.length) return;
    if (r.kind === "practice" && S.view === "list") {
      if (j >= r.shown) { r.shown = Math.ceil((j + 1) / 20) * 20; renderRun(); }
      const w = document.querySelector(`.qwrap[data-qi="${j}"]`); markCur(j); lockUntil = Date.now() + 1200;
      if (w) w.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      return;
    }
    r.i = j; renderRun();
    if (window.innerWidth <= 900) { const m = document.querySelector(".qmain"); m && m.scrollIntoView({ block: "start" }); }
  }
  function nextOpen() {
    const r = S.run; const n = r.list.length, c = curIdx(r);
    for (let k = 1; k <= n; k++) { const j = (c + k) % n; if (r.list[j].pick === null) return goTo(j); }
  }
  const progText = (r) => `${r.review ? "Review" : "Practice"} · ${r.ok}/${r.n} correct`;
  function renderList() {
    const r = S.run; const root = $("quiz-run"); const left = r.list.length - r.shown;
    root.innerHTML = layout(`<div class="row between wrap gap"><span class="muted" id="q-prog">${progText(r)} · ${r.list.length} questions</span>${r.review ? `<button class="btn sm ghost" id="q-quit">End review</button>` : `<button class="btn sm ghost" id="q-shuffle">↻ Reshuffle</button>`}</div>
      <div class="qlist">${r.list.slice(0, r.shown).map((it, i) => `<div class="qwrap" data-qi="${i}">${qBlock(it, i, r.list.length, it.pick !== null)}</div>`).join("")}</div>
      ${left > 0 ? `<div class="qnav"><button class="btn" id="q-more">Show ${Math.min(20, left)} more · ${left} left</button></div>` : ""}`);
    renderMap(); watchList();
  }
  function renderCard(i) { // re-render one list card in place so the page doesn't jump
    const r = S.run, w = document.querySelector(`.qwrap[data-qi="${i}"]`); if (!w) return renderRun();
    w.innerHTML = qBlock(r.list[i], i, r.list.length, r.list[i].pick !== null);
    const pg = $("q-prog"); if (pg) pg.textContent = `${progText(r)} · ${r.list.length} questions`;
    mountVis();
    renderMap();
  }
  function renderRun0() {
    const r = S.run; const root = $("quiz-run");
    if (r.kind === "practice") {
      if (S.view === "list") return renderList();
      if (r.i >= r.list.length) return practiceDone();
      const item = r.list[r.i]; const rev = item.pick !== null;
      root.innerHTML = layout(`<div class="row between wrap gap"><span class="muted">${progText(r)}</span>${r.review ? `<button class="btn sm ghost" id="q-quit">End review</button>` : `<button class="btn sm ghost" id="q-shuffle">↻ Reshuffle</button>`}</div>
        ${qBlock(item, r.i, r.list.length, rev)}
        <div class="qnav"><span class="muted sm">Keys: A–E to answer · Enter for next</span>${rev ? `<button class="btn primary" id="q-next">${r.i === r.list.length - 1 ? "Finish" : "Next question →"}</button>` : ""}</div>`);
      renderMap();
    } else mockRender();
  }
  function practiceDone() {
    const r = S.run;
    $("quiz-run").innerHTML = `<div class="card"><h2>Practice complete</h2><div class="big">${r.ok}/${r.n}</div><p class="muted">${r.n ? Math.round((r.ok / r.n) * 100) : 0}% correct. Missed questions are saved under "Missed before".</p><div class="row gap"><button class="btn primary" id="q-again">${r.review ? "Back to the bank" : "New practice set"}</button></div></div>`;
  }
  function answerPractice(k, at) {
    const r = S.run; const i = at == null ? r.i : at; const item = r.list[i]; if (!item || item.pick !== null) return;
    item.pick = k; const ok = item.order[k] === byId[item.id].ans; r.n++; if (ok) r.ok++;
    record(item.id, ok); if (at == null) renderRun(); else renderCard(i);
  }

  /* ---------- mock final ---------- */
  function buildMock() {
    const used = new Set(get("mockUsed", []));
    let picked = [];
    Object.entries(SYS).forEach(([k, s]) => {
      const qs = Q.filter((q) => q.sys === k);
      const fresh = shuffle(qs.filter((q) => !used.has(q.id))), old = shuffle(qs.filter((q) => used.has(q.id)));
      picked.push(...fresh.concat(old).slice(0, s.exam));
    });
    let nu = [...used, ...picked.map((q) => q.id)];
    if (nu.length >= Q.length) nu = picked.map((q) => q.id); // cycle restarts once the whole bank has been used
    put("mockUsed", [...new Set(nu)]);
    return shuffle(picked);
  }
  function startMock() {
    const qs = buildMock();
    S.run = { kind: "mock", list: qs.map((q) => ({ id: q.id, order: ord(q), pick: null })), i: 0, submitted: false, confirm: false, t0: Date.now() };
    $("quiz-setup").hidden = true; S.hintOpen = null; renderRun();
  }
  function mockRender() {
    const r = S.run; const root = $("quiz-run"); const item = r.list[r.i];
    const answered = r.list.filter((x) => x.pick !== null).length;
    if (r.submitted && r.i === -1) return mockResults();
    root.innerHTML = layout(`<div class="card"><div class="row between wrap gap"><b>${r.submitted ? "Mock Final · review" : "Mock Final · " + answered + "/30 answered"}</b>
        <div class="row gap">${r.submitted ? `<button class="btn sm" id="m-results">Back to results</button>` : r.confirm ? `<span class="bad sm">${30 - answered} unanswered.</span><button class="btn sm primary" id="m-submit2">Yes, submit</button><button class="btn sm ghost" id="m-cancel">Keep going</button>` : `<button class="btn sm primary" id="m-submit">Submit exam</button>`}<button class="btn sm ghost" id="q-quit">Exit</button></div></div></div>
      ${qBlock(item, r.i, 30, r.submitted)}
      <div class="qnav"><button class="btn" id="m-prev" ${r.i === 0 ? "disabled" : ""}>← Previous</button><button class="btn primary" id="m-nextq" ${r.i === 29 ? "disabled" : ""}>Next →</button></div>`);
    renderMap(); mountVis();
  }
  function submitMock() {
    const r = S.run; r.submitted = true; r.i = -1;
    let score = 0; const by = {};
    r.list.forEach((x) => { const q = byId[x.id]; const ok = x.pick !== null && x.order[x.pick] === q.ans; if (ok) score++; by[q.sys] = by[q.sys] || [0, 0]; by[q.sys][1]++; if (ok) by[q.sys][0]++; if (x.pick !== null) record(x.id, ok); });
    r.score = score; r.by = by;
    const h = get("mocks", []); h.push({ d: new Date().toLocaleDateString(), score, by, mins: Math.round((Date.now() - r.t0) / 60000) }); put("mocks", h.slice(-30));
    mockResults();
  }
  function mockResults() {
    const r = S.run; const pct = Math.round((r.score / 30) * 100);
    $("quiz-run").innerHTML = `<div class="card"><div class="res-top"><div><div class="big">${r.score}/30</div><p class="muted">${r.score * 2}/60 points · ${pct}%</p></div>
      <div style="flex:1;min-width:240px">${Object.entries(SYS).map(([k, s]) => { const [a, b] = r.by[k] || [0, 0]; return `<div class="bp-row"><span>${s.lec} ${s.name}</span><div class="bar"><i style="width:${b ? (a / b) * 100 : 0}%;--c:${s.color}"></i></div><b>${a}/${b}</b></div>`; }).join("")}</div></div>
      <div class="row gap wrap mt"><button class="btn primary" data-go="0">Review answers</button><button class="btn" id="m-new">New mock</button><button class="btn ghost" id="q-quit">Back to bank</button></div></div>`;
  }

  /* ---------- events ---------- */
  function init() {
    header(); refresh();
    $("q-filters").addEventListener("click", (e) => {
      if (e.target.closest("[data-off]")) { S.off = !S.off; refresh(); return; }
      const b = e.target.closest("[data-f]"); if (!b) return; const f = b.dataset.f; const all = S.filt.size === Object.keys(SYS).length;
      if (f === "all") S.filt = new Set(Object.keys(SYS));
      else if (all) S.filt = new Set([f]);
      else { S.filt.has(f) ? S.filt.delete(f) : S.filt.add(f); if (!S.filt.size) S.filt = new Set(Object.keys(SYS)); }
      refresh();
    });
    ["q-pool", "q-tag"].forEach((id) => $(id).addEventListener("change", refresh));
    $("q-mode").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; setMode(b.dataset.m); });
    $("q-view").addEventListener("click", (e) => {
      const b = e.target.closest("[data-v]"); if (!b || b.dataset.v === S.view) return;
      S.view = b.dataset.v; put("qview", S.view); renderView(); S.hintOpen = null;
      if (S.run && S.run.kind === "practice") { const r = S.run; if (S.view === "list") r.shown = Math.max(20, Math.ceil((r.i + 1) / 20) * 20); else { const j = r.list.findIndex((x) => x.pick === null); r.i = j < 0 ? r.list.length : j; } renderRun(); }
    });
    $("m-start").addEventListener("click", startMock);
    $("quiz-run").addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return; const r = S.run;
      if (b.dataset.qmtoggle) { S.mapOpen = !S.mapOpen; const m = $("qmap"); m.classList.toggle("open", S.mapOpen); b.setAttribute("aria-expanded", S.mapOpen); return; }
      if (b.dataset.qmf) { S.mapF = b.dataset.qmf; renderMap(); return; }
      if (b.dataset.qgo !== undefined) { goTo(+b.dataset.qgo); return; }
      if (b.dataset.qnext) { nextOpen(); return; }
      if (b.dataset.open3d) { M.Body3D.open(b.dataset.open3d, b.dataset.lens); return; }
      if (b.dataset.thint) {
        const id = b.dataset.thint; S.tHint = S.tHint || new Set(); S.tHint.has(id) ? S.tHint.delete(id) : S.tHint.add(id);
        const i = r && r.list.findIndex((x) => x.id === id); if (S.view === "list" && i >= 0) renderCard(i); else renderRun();
        return;
      }
      if (b.dataset.hint3d) {
        if (S.view === "list") { const prev = S.hintOpen; S.hintOpen = prev === b.dataset.hint3d ? null : b.dataset.hint3d; [prev, S.hintOpen].forEach((id) => { const i = id && r && r.list.findIndex((x) => x.id === id); if (typeof i === "number" && i >= 0) renderCard(i); }); }
        else { S.hintOpen = S.hintOpen ? null : b.dataset.hint3d; renderRun(); }
        return;
      }
      if (b.dataset.flag) { const on = toggleFlag(b.dataset.flag); b.classList.toggle("on", on); b.textContent = on ? "★ Flagged" : "☆ Flag"; renderMap(); return; }
      if (b.id === "q-quit" || b.id === "q-again") { S.run = null; $("quiz-run").innerHTML = ""; $("quiz-setup").hidden = false; refresh(); return; }
      if (b.id === "q-shuffle") { startPractice(); return; }
      if (b.id === "q-more") { r.shown += 20; renderRun(); return; }
      if (b.id === "m-new") return startMock();
      if (!r) return;
      if (r.kind === "practice") { if (b.dataset.k !== undefined) { const w = b.closest("[data-qi]"); answerPractice(+b.dataset.k, S.view === "list" && w ? +w.dataset.qi : null); } if (b.id === "q-next") { r.i++; renderRun(); } return; }
      if (b.dataset.k !== undefined && !r.submitted) { r.list[r.i].pick = +b.dataset.k; mockRender(); }
      else if (b.dataset.go !== undefined) { r.i = +b.dataset.go; mockRender(); }
      else if (b.id === "m-prev") { r.i--; mockRender(); } else if (b.id === "m-nextq") { r.i++; mockRender(); }
      else if (b.id === "m-submit") { const left = r.list.filter((x) => x.pick === null).length; if (left) { r.confirm = true; mockRender(); } else submitMock(); }
      else if (b.id === "m-submit2") submitMock(); else if (b.id === "m-cancel") { r.confirm = false; mockRender(); }
      else if (b.id === "m-results") { r.i = -1; mockResults(); }
    });
    document.addEventListener("keydown", (e) => {
      const r = S.run; if (!r || $("tab-quiz").hidden || e.target.matches("input,select,textarea")) return;
      const k = "abcde".indexOf(e.key.toLowerCase()); const n = "12345".indexOf(e.key); const idx = k >= 0 ? k : n;
      if (r.kind === "practice" && S.view === "one" && r.i < r.list.length) { if (idx >= 0) answerPractice(idx); else if (e.key === "Enter" && r.list[r.i].pick !== null) { r.i++; renderRun(); } }
      else if (r.kind === "mock" && r.i >= 0) {
        if (idx >= 0 && !r.submitted) { r.list[r.i].pick = idx; mockRender(); }
        else if (e.key === "ArrowRight" && r.i < 29) { r.i++; mockRender(); } else if (e.key === "ArrowLeft" && r.i > 0) { r.i--; mockRender(); }
      }
    });
  }
  function setMode(m) {
    S.mode = m; document.querySelectorAll("#q-mode button").forEach((x) => x.classList.toggle("on", x.dataset.m === m));
    $("q-practice-opts").hidden = m !== "practice"; $("q-mock-opts").hidden = m !== "mock";
    if (m === "mock" && S.run && S.run.kind === "practice") { S.run = null; $("quiz-run").innerHTML = ""; }
    if (m === "practice" && !S.run) refresh();
  }
  function mastery() {
    return Object.entries(SYS).map(([k, s]) => {
      const qs = Q.filter((q) => q.sys === k); let seen = 0, ok = 0, n = 0;
      qs.forEach((q) => { const st = S.stats[q.id]; if (st && st.n) { seen++; n += st.n; ok += st.ok; } });
      return { k, s, total: qs.length, seen, acc: n ? Math.round((ok / n) * 100) : null };
    });
  }
  function resetAll() { S.stats = {}; put("qstats", {}); put("mocks", []); put("mockUsed", []); S.sess = { ok: 0, n: 0 }; header(); if (S.run && S.run.kind === "practice" && !S.run.review) refresh(); else renderFilters(); }
  function startReview(ids) {
    const list = ids.filter((id) => byId[id]); if (!list.length) return;
    setMode("practice");
    S.run = { kind: "practice", review: true, list: shuffle(list).map((id) => ({ id, order: ord(byId[id]), pick: null })), i: 0, ok: 0, n: 0, shown: 20 }; S.hintOpen = null;
    $("quiz-setup").hidden = true; renderRun();
  }
  M.Quiz = { startReview, record, init, setMode, mastery, resetAll, header, filterTo: (k) => { S.filt = new Set([k]); refresh(); } };
})();
