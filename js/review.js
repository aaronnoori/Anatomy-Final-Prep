/* Weak-spot review: every miss (question bank, Quick checks, Blind 3D, Imaging Pinpoint) enters a
   spaced queue. A miss is due now; each later correct answer pushes it out 1 → 3 → 7 days, then it graduates. */
(function () {
  const M = window.MBS; const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const KEY = "mbs5130.review", DAY = 864e5, GAPS = [1, 3, 7];
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };
  function mark(id, ok) {
    const d = load(), r = d[id], now = Date.now();
    if (!ok) d[id] = { step: 0, due: now, miss: ((r && r.miss) || 0) + 1 };
    else if (r) { if (r.due > now) return; if (r.step >= GAPS.length) delete d[id]; else { r.step++; r.due = now + GAPS[r.step - 1] * DAY; } }
    else return;
    save(d); render();
  }
  function lists() {
    const d = load(), now = Date.now(), due = [], later = [];
    Object.entries(d).forEach(([id, r]) => (r.due <= now ? due : later).push({ id, ...r }));
    due.sort((a, b) => b.miss - a.miss); later.sort((a, b) => a.due - b.due);
    return { due, later };
  }
  function label(id) {
    const [k, a, b] = id.split(":");
    if (k === "q") { const q = M.QUESTIONS.find((x) => x.id === a); return q ? q.q : id; }
    if (k === "org") return "3D · locate the " + (M.ORGANS[a] ? M.ORGANS[a].name.split(" (")[0] : a);
    if (k === "img") { const f = M.Imaging && M.Imaging.FILMS[a]; const h = f && f.hot.find((x) => x[0] === b); return (f ? f.title.split(" (")[0] : a) + " · " + (h ? h[1] : b); }
    if (k === "mx") return "Mix & Match · " + (M.Mix ? M.Mix.label(id.slice(3)) : id.slice(3));
    if (k === "zt") return "3D Test me · " + (M.STRUCT[b] ? M.STRUCT[b].name.split(" (")[0] : b) + " (" + (M.ORGANS[a] ? M.ORGANS[a].name.split(" (")[0] : a) + " view)";
    return id;
  }
  const icon = (id) => ({ img: "🩻", mx: "🧩", zt: "🎯" }[id.split(":")[0]] || "🧊");
  function when(t) { const d = Math.ceil((t - Date.now()) / DAY); return d <= 1 ? "tomorrow" : "in " + d + " days"; }
  function render() {
    const el = $("review-card"); if (!el) return;
    const { due, later } = lists();
    const qs = due.filter((x) => x.id.startsWith("q:")), other = due.filter((x) => !x.id.startsWith("q:"));
    if (!due.length && !later.length) { el.innerHTML = `<div class="row between wrap gap"><h3 style="margin:0">Weak spots · review my misses</h3><span class="muted sm">Nothing yet</span></div><p class="muted sm" style="margin:6px 0 0">Anything you miss in the bank, Mix &amp; Match, 3D Test me, Quick checks, Blind 3D or Pinpoint lands here and comes back after 1, 3 and 7 days.</p>`; return; }
    el.innerHTML = `<div class="row between wrap gap"><h3 style="margin:0">Weak spots · review my misses</h3><span class="muted sm"><b class="rv-n">${due.length}</b> due now · ${later.length} scheduled${later.length ? " (next " + when(later[0].due) + ")" : ""}</span></div>
      ${qs.length ? `<button class="btn primary mt" data-rv-start>Review ${qs.length} missed question${qs.length > 1 ? "s" : ""} →</button>` : ""}
      ${other.some((x) => x.id.startsWith("mx:")) ? `<a class="btn mt" href="#mix" data-rv-mix>Drill ${other.filter((x) => x.id.startsWith("mx:")).length} Mix &amp; Match weak spot${other.filter((x) => x.id.startsWith("mx:")).length > 1 ? "s" : ""} →</a>` : ""}
      ${other.length ? `<div class="rv-list mt">${other.slice(0, 8).map((x) => `<div class="rv-item"><button class="rv-go" data-rv-open="${esc(x.id)}">${icon(x.id)} ${esc(label(x.id))}</button><button class="btn sm ghost" data-rv-ok="${esc(x.id)}" title="I reviewed it and know it now">✓ Got it</button></div>`).join("")}</div>` : ""}`;
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-rv-start],[data-rv-open],[data-rv-ok],[data-rv-mix]"); if (!b) return;
    if (b.hasAttribute("data-rv-mix")) { M.Mix && M.Mix.weak(); return; }
    if (b.hasAttribute("data-rv-start")) { const ids = lists().due.filter((x) => x.id.startsWith("q:")).map((x) => x.id.slice(2)); location.hash = "#quiz"; setTimeout(() => M.Quiz.startReview(ids), 30); }
    else if (b.dataset.rvOpen) {
      const [k, a, c] = b.dataset.rvOpen.split(":");
      if (k === "mx") M.Mix.open(b.dataset.rvOpen.slice(3)); else if (k === "zt") M.Body3D.open(a); else if (k === "org") M.Body3D.open(a); else if (k === "img") { location.hash = "#imaging"; setTimeout(() => M.Imaging.open(a, c), 30); }
    } else if (b.dataset.rvOk) { const d = load(), r = d[b.dataset.rvOk]; if (r) { r.due = 0; save(d); } mark(b.dataset.rvOk, true); }
  });
  M.Review = { mark, render, lists };
})();
