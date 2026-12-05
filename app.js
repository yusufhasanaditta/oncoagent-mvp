// Static front end: fixed fictional data from data.js, no network calls except the 3D viewer library.
const P = window.PATIENTS;
const byId = id => P.find(p => p.id === id);
const $ = (s, r = document) => r.querySelector(s);
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmt = d => { const [y, m, day] = d.split("-"); return `${+day} ${MON[m - 1]} ${y}`; };
const daysOld = d => Math.round((new Date(window.AS_OF) - new Date(d)) / 864e5);
const run = {};        // patient id -> true once the agents ran
const decided = {};    // "P-001:0" -> { decision, reason }
const log = [];        // audit chain

// ---------- clinical helpers (shown values only; the real calculators come in the build phase) ----------
const bsa = p => Math.sqrt(p.heightCm * p.weightKg / 3600);
const crcl = p => (140 - p.age) * p.weightKg / (72 * p.creatinine) * (p.sex === "F" ? 0.85 : 1);
function recistCats(r) {
  const base = r[0].sum; let nadir = base;
  return r.map((x, i) => {
    if (i === 0) return "BL";
    const cat = x.newLesion || (x.sum >= nadir * 1.2 && x.sum - nadir >= 5) ? "PD" : x.sum <= base * 0.7 ? "PR" : "SD";
    nadir = Math.min(nadir, x.sum); return cat;
  });
}
const pending = p => p.cards.filter((_, i) => !decided[`${p.id}:${i}`]).length;

// ---------- router ----------
const VIEWS = ["overview", "queue", "patients", "patient", "cards", "audit", "report", "how"];
const CRUMB = { overview: "Overview", queue: "Decision queue", patients: "Patients", audit: "Audit log", how: "How it works" };
function route() {
  const [v, arg] = location.hash.slice(1).split("/");
  const ok = VIEWS.includes(v) && (!["patient", "cards", "report"].includes(v) || byId(arg));
  document.body.classList.toggle("auth", !ok);
  if (!ok) return;
  const p = byId(arg);
  if (v === "queue") renderQueue();
  if (v === "patients") renderPatients();
  if (v === "patient") renderPatient(p);
  if (v === "cards") renderCards(p);
  if (v === "report") renderReport(p);
  if (v === "how") renderHow();
  VIEWS.forEach(n => $("#v-" + n).classList.toggle("on", n === v));
  document.querySelectorAll("[data-nav]").forEach(a => a.classList.toggle("on", a.dataset.nav === v));
  document.querySelectorAll("#navPts a").forEach(a => a.classList.toggle("on", a.dataset.pid === arg));
  $("#crumb").innerHTML = p ? `<a href="#patients">Patients</a><span>/</span>${p.name}${v !== "patient" ? `<span>/</span>${{ cards: "Recommendations", report: "Tumour-board report" }[v]}` : ""}` : CRUMB[v];
  window.scrollTo(0, 0);
}
function refreshCounts() {
  const total = P.reduce((n, p) => n + pending(p), 0);
  $("#qcount").textContent = total;
  const ov = $("#ovPending"); if (ov) ov.textContent = total;
}
$("#navPts").innerHTML = P.map(p => `<a href="#patient/${p.id}" data-pid="${p.id}"><span class="dot ${p.flag}"></span>${p.name.split(" ")[0]} · ${p.variants[0].gene}<em>${p.id.slice(2)}</em></a>`).join("");
addEventListener("hashchange", route);

// ---------- queue & patients ----------
function renderQueue() {
  const flags = P.filter(p => p.flag === "red").length;
  $("#v-queue").innerHTML = `
    <header class="vh"><h1>Decision queue</h1><p>New reports since your last session. Flagged cards come first.</p></header>
    <div class="stats">
      <div class="stat"><b>${P.length}</b><span>cases waiting</span></div>
      <div class="stat"><b>${flags + 1}</b><span>red flags · 1 safety-critic flag</span></div>
      <div class="stat"><b>${P.reduce((n, p) => n + pending(p), 0)}</b><span>cards awaiting a decision</span></div>
      <div class="stat"><b>${log.length}</b><span>decisions signed today</span></div>
    </div>
    <div class="table">
      <div class="tr th"><span>Case</span><span>Patient · diagnosis</span><span>New since last visit</span><span>Status</span><span></span></div>
      ${P.map(p => `<div class="tr"><span class="mono">${p.id}</span><span><b>${p.name}</b><br><small class="muted">NSCLC stage ${p.stage} · ${p.variants[0].gene} ${p.variants[0].alt}</small></span><span>${p.queueNote}${p.cards.some(c => c.flagged) ? '<br><small class="t-red">Safety-critic flagged a card</small>' : ""}</span><span><span class="pill ${p.queueTag[0]}">${p.queueTag[1]}</span><br><small class="muted">${pending(p)} of ${p.cards.length} cards open</small></span><a class="btn ${p.flag === "red" ? "" : "ghost"}" href="#patient/${p.id}">Open</a></div>`).join("")}
    </div>`;
}
function renderPatients() {
  $("#v-patients").innerHTML = `
    <header class="vh"><h1>Patients</h1><p>Three fictional non-small-cell lung cancer cases with EGFR, KRAS G12C and ALK drivers.</p></header>
    <div class="pgrid">${P.map(p => {
      const cats = recistCats(p.recist), last = p.recist[p.recist.length - 1];
      return `<a class="panel pcard" href="#patient/${p.id}">
        <div class="ch"><span class="pill ${p.queueTag[0]}">${p.status}</span><span class="mono muted">${p.id}</span></div>
        <h3>${p.name}</h3><p class="muted">${p.age} y · ${p.sex === "F" ? "female" : "male"} · ${p.histology}</p>
        <div class="pfacts"><span><small>Driver</small>${p.variants[0].gene} ${p.variants[0].alt}</span><span><small>Stage</small>${p.stage}</span><span><small>RECIST</small><b class="${cats[cats.length - 1] === "PD" ? "t-red" : ""}">${cats[cats.length - 1] === "BL" ? "Baseline" : cats[cats.length - 1]}</b> ${last.sum} mm</span><span><small>Open cards</small>${pending(p)}</span></div>
        ${spark(p)}
      </a>`;
    }).join("")}</div>`;
}
function spark(p) {
  const r = p.recist; if (r.length < 2) return `<div class="spark-empty">Baseline only · ${r[0].sum} mm</div>`;
  const w = 260, h = 46, xm = r[r.length - 1].m, ym = Math.max(...r.map(x => x.sum)) * 1.1;
  const pts = r.map(x => `${(x.m / xm * (w - 8) + 4).toFixed(1)},${(h - 4 - x.sum / ym * (h - 8)).toFixed(1)}`).join(" ");
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" aria-label="Tumour size trend"><polyline points="${pts}" fill="none" stroke="#10b981" stroke-width="2" stroke-linejoin="round"/></svg>`;
}

// ---------- patient record ----------
const KIND = { referral: ["Referral", "#338ced"], imaging: ["Imaging", "#00a888"], pathology: ["Pathology", "#e24d8b"], molecular: ["Molecular", "#9887ef"], board: ["Tumour board", "#d28e05"], treatment: ["Treatment", "#0aac23"], lab: ["Lab", "#e76624"], symptom: ["Symptom", "#eb6263"] };
function renderPatient(p) {
  const cats = recistCats(p.recist), last = p.recist[p.recist.length - 1], cat = cats[cats.length - 1];
  const untested = window.PANEL.filter(g => !p.tested.includes(g));
  const kinds = [...new Set(p.events.map(e => e[1]))];
  $("#v-patient").innerHTML = `
  <section class="panel phead">
    <div class="p-top">
      <div>
        <div class="row tight"><span class="pill amber">Fictional patient</span><span class="pill ghostp mono">${p.id}</span><span class="pill ${p.queueTag[0]}"><span class="dot ${p.flag}"></span>${p.status}</span><span class="pill ghostp">Record as of ${fmt(window.AS_OF)}</span></div>
        <h1 class="p-name">${p.name}</h1>
        <p class="p-meta"><span><b>${p.age}</b> years · ${p.sex === "F" ? "female" : "male"}</span><span>${p.smoking}</span><span>${p.histology}</span><span>Stage <b>${p.stage}</b> (${p.sites})</span><span>ECOG <b>${p.ecog}</b></span></p>
      </div>
      <div class="p-side">
        <small>Latest RECIST 1.1</small>
        <b class="big ${cat === "PD" ? "t-red" : ""}">${cat === "BL" ? "Baseline" : cat}</b>
        <span class="muted">${last.sum} mm on ${fmt(last.date)}</span>
        <div class="row tight" style="justify-content:flex-end;margin-top:10px"><a class="btn ghost sm" href="#report/${p.id}">Tumour-board report</a><a class="btn sm" href="#cards/${p.id}">Recommendations · ${pending(p)}</a></div>
      </div>
    </div>
    <div class="facts">
      <div><small>Driver</small>${p.variants.filter(v => v.role !== "co-mutation").map(v => `${v.gene} ${v.alt}`).join(" · ")}</div>
      <div><small>PD-L1 TPS</small>${p.pdl1}%</div>
      <div><small>Medicines</small>${p.meds.map(m => m.name.split(" ")[0]).join(", ")}</div>
      <div><small>Kidney · body</small>Creatinine ${p.creatinine} mg/dL (${daysOld(p.creatinineDate)} days old) · ${p.weightKg} kg · ${p.heightCm} cm · BSA ${bsa(p).toFixed(2)} m²</div>
    </div>
    <div class="lines"><span class="eyebrow">Therapy</span>
      ${p.lines.length ? p.lines.map(l => `<span class="lpill"><b>Line ${l.line}</b> ${l.regimen} · ${fmt(l.start)} → ${fmt(l.end)} · ${l.months} months · best ${l.best} · stopped: ${l.stop}</span>`).join("") : `<span class="lpill none">Treatment-naive · first-line decision pending</span>`}
      ${p.meds.filter(m => m.tag).map(m => `<span class="lpill warn">${m.name.split(" ")[0]}: ${m.tag}</span>`).join("")}
    </div>
    <p class="question"><span>Question for the agents</span>${p.question}</p>
  </section>
  <nav class="subnav"><a href="#patient/${p.id}" data-j="response">Response</a><a href="#patient/${p.id}" data-j="agentsec">Agents</a><a href="#patient/${p.id}" data-j="timeline">Timeline</a><a href="#patient/${p.id}" data-j="molecular">Molecular</a><a href="#patient/${p.id}" data-j="structure">Structure</a><a href="#patient/${p.id}" data-j="trials">Trials</a><a href="#cards/${p.id}">Recommendations →</a></nav>
  <div class="grid2" id="response">
    <section class="panel"><div class="phd"><h3>Tumour size · RECIST 1.1</h3><span class="pill ghostp">sum of target lesions</span></div>${recistChart(p, cats)}</section>
    <section class="panel"><div class="phd"><h3>Circulating tumour DNA</h3><span class="pill ghostp">liquid biopsy · log scale</span></div>${ctdnaChart(p)}</section>
  </div>
  <section class="panel" id="agentsec">
    <div class="phd"><h3>Agent run</h3><span class="pill ghostp">pseudonymous ID ${p.id} · age band ${p.ageBand} · no name sent</span></div>
    <ol class="agents" id="agents">${window.AGENT_NAMES.map(([n, d], i) => `<li data-a class="${i === 7 ? "ai" : ""} ${run[p.id] ? "done" : ""}"><span class="an">${n}</span><small>${d}</small><span class="ares">${run[p.id] ? p.agents[i] : ""}</span></li>`).join("")}</ol>
    <div class="row"><button class="btn" id="run" ${run[p.id] ? "disabled" : ""}>${run[p.id] ? `Run complete · ${p.cards.length} cards · ${p.cards.filter(c => c.flagged).length} critic flags` : "Run 9 agents"}</button><a class="btn ghost ${run[p.id] ? "" : "hidden"}" id="toCards" href="#cards/${p.id}">See recommendation cards →</a><span class="muted" id="runclock"></span></div>
  </section>
  <div class="split">
    <section class="panel" id="timeline">
      <div class="phd"><h3>Patient timeline</h3><span class="pill ghostp">${p.events.length} events</span></div>
      <div class="tl-legend">${kinds.map(k => `<span><i style="background:${KIND[k][1]}"></i>${KIND[k][0]}</span>`).join("")}</div>
      <ol class="timeline">${[...p.events].reverse().map(([d, k, t, det, src], i) => `<li><span class="when">${fmt(d)}</span><span class="node" style="--c:${KIND[k][1]}" title="${KIND[k][0]}"></span><span class="what"><b>${t}</b><span>${det}</span><em>${src} · pt:e${p.events.length - i}</em></span></li>`).join("")}</ol>
    </section>
    <div class="stack">
      <section class="panel" id="molecular">
        <div class="phd"><h3>Molecular profile</h3><span class="pill ${untested.length ? "amber" : "ghostp"}">${p.tested.length}/${window.PANEL.length} panel markers</span></div>
        <div class="mtable">${p.variants.map(v => `<div class="mrow"><div><b>${v.gene} ${v.alt}</b> ${v.hgvs ? `<span class="mono muted">${v.hgvs}</span>` : ""}<span class="pill ${v.role === "resistance" ? "red" : v.role === "driver" ? "mint" : "ghostp"} xs">${v.role}</span></div><div class="mmeta"><span>${v.kind} · ${v.sample}</span><span class="mono">${v.vaf != null ? "VAF " + v.vaf + "%" : "no VAF · RNA panel"}</span><span>${fmt(v.date)}</span></div>${v.vaf != null ? `<span class="vafbar" title="VAF ${v.vaf}%"><i style="width:${Math.min(100, v.vaf * 2)}%;background:${v.role === "resistance" ? "#9887ef" : "#10b981"}"></i></span>` : ""}</div>`).join("")}</div>
        <div class="genes">${window.PANEL.map(g => `<span class="gene ${p.tested.includes(g) ? "on" : ""} ${p.variants.some(v => v.gene === g && v.role !== "co-mutation") ? "hit" : ""}">${g}</span>`).join("")}</div>
        <p class="muted" style="margin-top:8px">Guideline biomarker panel for NSCLC. Highlighted: positive driver.</p>
      </section>
      <section class="panel" id="structure">
        <div class="phd"><h3>Structure insight · ${p.structure.protein}</h3><span class="pill mint">PDB ${p.structure.pdb}</span></div>
        <div class="mol" id="mol"><button class="btn ghost" id="molbtn">Load 3D structure</button><small class="muted">${p.structure.title} · RCSB PDB</small></div>
        <ul class="marks">${p.structure.marks.map(([l, r, n]) => `<li><span class="pill ${r === "resistance" ? "red" : r === "driver" ? "mint" : "amber"} xs">${l}</span>${n}</li>`).join("")}</ul>
        <p class="muted">Explanatory view only: treatment choice follows guideline evidence.</p>
      </section>
    </div>
  </div>
  <section class="panel" id="trials">
    <div class="phd"><h3>Recruiting trials · ${p.trialTerm}</h3><a class="btn ghost sm" href="https://clinicaltrials.gov/search?cond=non-small%20cell%20lung%20cancer&term=${encodeURIComponent(p.trialTerm)}&aggFilters=status:rec" target="_blank" rel="noreferrer">ClinicalTrials.gov ↗</a></div>
    <div class="trial-grid">${p.trials.map(t => `<div class="trial"><div class="ch"><span class="mono">${t.id}</span><span class="pill mint xs">${t.phase}</span></div><b>${t.title}</b><span class="muted">${t.where} · match: ${t.fit}</span></div>`).join("")}</div>
    <p class="muted" style="margin-top:10px">Demo trial entries. Eligibility and site access are confirmed by the investigator.</p>
  </section>`;
  wireCharts($("#v-patient"));
  $("#run").onclick = () => runAgents(p);
  $("#molbtn").onclick = () => loadMol(p);
  document.querySelectorAll(".subnav [data-j]").forEach(a => a.onclick = e => { e.preventDefault(); document.getElementById(a.dataset.j).scrollIntoView({ behavior: "smooth", block: "start" }); });
}

// ---------- charts (single y-axis, thin marks, hover tooltip, table view) ----------
const W = 560, H = 250, M = { l: 44, r: 92, t: 16, b: 34 };
const sx = (v, max) => M.l + v / max * (W - M.l - M.r);
function axisX(max) {
  let s = ""; const step = max > 8 ? 3 : 1;
  for (let m = 0; m <= max + 1e-9; m += step) s += `<text x="${sx(m, max)}" y="${H - 12}" text-anchor="middle" class="ax">${m}</text>`;
  return s + `<text x="${W - M.r}" y="${H - 1}" text-anchor="end" class="ax">months since baseline</text>`;
}
function recistChart(p, cats) {
  const r = p.recist;
  const xmax = Math.max(3, Math.ceil(r[r.length - 1].m / 3) * 3), ymax = Math.ceil(Math.max(...r.map(x => x.sum)) * 1.2 / 20) * 20;
  const sy = v => H - M.b - v / ymax * (H - M.t - M.b);
  let g = "";
  for (let v = 0; v <= ymax; v += ymax / 4) g += `<line x1="${M.l}" x2="${W - M.r}" y1="${sy(v)}" y2="${sy(v)}" class="grid"/><text x="${M.l - 8}" y="${sy(v) + 4}" text-anchor="end" class="ax">${Math.round(v)}</text>`;
  const base = r[0].sum, nadir = Math.min(...r.map(x => x.sum));
  let refs = "";
  if (r.length > 1) {
    refs += `<line x1="${M.l}" x2="${W - M.r}" y1="${sy(base * .7)}" y2="${sy(base * .7)}" class="ref"/><text x="${W - M.r + 6}" y="${sy(base * .7) + 10}" class="reft">PR ≤ ${Math.round(base * .7)} mm</text>`;
    refs += `<line x1="${M.l}" x2="${W - M.r}" y1="${sy(nadir * 1.2)}" y2="${sy(nadir * 1.2)}" class="ref"/><text x="${W - M.r + 6}" y="${sy(nadir * 1.2) - 3}" class="reft">PD ≥ ${Math.round(nadir * 1.2)} mm</text>`;
  }
  const pts = r.map(x => [sx(x.m, xmax), sy(x.sum)]);
  const line = r.length > 1 ? `<polyline points="${pts.map(q => q.join(",")).join(" ")}" fill="none" stroke="#10b981" stroke-width="2" stroke-linejoin="round"/>` : "";
  const dots = r.map((x, i) => `<circle cx="${pts[i][0]}" cy="${pts[i][1]}" r="${x.newLesion ? 6 : 4.5}" fill="${x.newLesion ? "#0d1411" : "#10b981"}" stroke="${x.newLesion ? "#ff6f61" : "#0d1411"}" stroke-width="2"/>` + (x.newLesion ? `<text x="${pts[i][0] - 10}" y="${pts[i][1] - 12}" text-anchor="end" class="lab">${x.sum} mm · new lesion</text>` : x.note === "Nadir" ? `<text x="${pts[i][0]}" y="${pts[i][1] + 20}" text-anchor="middle" class="lab">nadir ${x.sum}</text>` : i === 0 ? `<text x="${pts[i][0] + 8}" y="${pts[i][1] - 10}" class="lab">baseline ${x.sum}</text>` : "")).join("");
  const tips = r.map((x, i) => ({ x: pts[i][0], html: `<b>${fmt(x.date)}</b> · month ${x.m}<br>Sum <b>${x.sum} mm</b> · ${cats[i] === "BL" ? "baseline" : cats[i]}${i ? `<br>${((x.sum / base - 1) * 100).toFixed(0)}% vs baseline · ${(x.sum / Math.min(...r.slice(0, i).map(y => y.sum)) * 100 - 100).toFixed(0)}% vs nadir` : ""}${x.note && x.note !== "Baseline" ? "<br>" + x.note : ""}` }));
  const table = `<table><tr><th>Date</th><th>Month</th><th>Sum (mm)</th><th>RECIST</th><th>Note</th></tr>${r.map((x, i) => `<tr><td>${fmt(x.date)}</td><td>${x.m}</td><td>${x.sum}</td><td>${cats[i]}</td><td>${x.note || ""}</td></tr>`).join("")}</table>`;
  const note = r.length === 1 ? `<p class="muted chart-note">Baseline only. Response is assessed at the first restaging CT.</p>` : `<p class="muted chart-note">Category calculated by the Sentinel agent: −30% from baseline is a partial response; +20% and +5 mm from the nadir, or any new lesion, is progression.</p>`;
  return chartShell(`<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Sum of target lesion diameters over time">${g}${refs}${axisX(xmax)}${line}${dots}<line class="xhair" y1="${M.t}" y2="${H - M.b}"/></svg>`, tips, table) + note;
}
function ctdnaChart(p) {
  const S = p.ctdna.series;
  if (!S.length) return `<div class="chart-empty">No liquid biopsy on record. Tissue RNA panel was used for the ALK fusion.</div>`;
  const all = S.flatMap(s => s.pts.map(q => q[0]));
  const xmax = Math.max(3, Math.ceil(Math.max(...all) / 3) * 3);
  const lo = Math.log10(0.1), hi = Math.log10(100), ND = H - M.b + 0;
  const sy = v => v == null ? ND - 2 : H - M.b - 16 - (Math.log10(v) - lo) / (hi - lo) * (H - M.t - M.b - 16);
  let g = "";
  [0.1, 1, 10, 100].forEach(v => g += `<line x1="${M.l}" x2="${W - M.r}" y1="${sy(v)}" y2="${sy(v)}" class="grid"/><text x="${M.l - 8}" y="${sy(v) + 4}" text-anchor="end" class="ax">${v}%</text>`);
  g += `<text x="${M.l - 8}" y="${ND + 2}" text-anchor="end" class="ax">ND</text>`;
  const COL = { driver: "#10b981", resistance: "#9887ef" };
  let marks = "";
  S.forEach(s => {
    const c = COL[s.role] || "#10b981", det = s.pts.filter(q => q[1] != null);
    if (det.length > 1) {
      // break the line where the marker was not detected
      let seg = [];
      s.pts.forEach(q => { if (q[1] == null) { if (seg.length > 1) marks += `<polyline points="${seg.join(" ")}" fill="none" stroke="${c}" stroke-width="2"/>`; seg = []; } else seg.push(`${sx(q[0], xmax)},${sy(q[1])}`); });
      if (seg.length > 1) marks += `<polyline points="${seg.join(" ")}" fill="none" stroke="${c}" stroke-width="2"/>`;
    }
    s.pts.forEach(q => {
      const x = sx(q[0], xmax), y = sy(q[1]);
      if (q[1] == null) marks += `<circle cx="${x}" cy="${y}" r="4" fill="#0d1411" stroke="${c}" stroke-width="1.5"/>`;
      else marks += s.role === "resistance" ? `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" transform="rotate(45 ${x} ${y})" fill="${c}" stroke="#0d1411" stroke-width="2"/>` : `<circle cx="${x}" cy="${y}" r="4.5" fill="${c}" stroke="#0d1411" stroke-width="2"/>`;
    });
    const lastDet = det[det.length - 1];
    if (lastDet) marks += `<text x="${sx(lastDet[0], xmax) - 9}" y="${sy(lastDet[1]) + (s.role === "resistance" ? 16 : -9)}" text-anchor="end" class="lab">${s.marker} ${lastDet[1]}%</text>`;
  });
  const xs = [...new Set(all)].sort((a, b) => a - b);
  const tips = xs.map(m => ({ x: sx(m, xmax), html: `<b>${fmt(p.ctdna.dates[m])}</b> · month ${m}` + S.map(s => { const q = s.pts.find(q => q[0] === m); return q ? `<br><i class="sw" style="background:${COL[s.role]}"></i>${s.marker}: <b>${q[1] == null ? "not detected" : q[1] + "%"}</b>` : ""; }).join("") }));
  const legend = S.length > 1 ? `<div class="legend">${S.map(s => `<span><i class="sw ${s.role}" style="background:${COL[s.role]}"></i>${s.marker} (${s.role})</span>`).join("")}<span><i class="sw nd"></i>not detected</span></div>` : `<div class="legend"><span><i class="sw" style="background:#10b981"></i>${S[0].marker} (${S[0].role})</span></div>`;
  const table = `<table><tr><th>Date</th><th>Month</th>${S.map(s => `<th>${s.marker} VAF</th>`).join("")}</tr>${xs.map(m => `<tr><td>${fmt(p.ctdna.dates[m])}</td><td>${m}</td>${S.map(s => { const q = s.pts.find(q => q[0] === m); return `<td>${!q ? "—" : q[1] == null ? "not detected" : q[1] + "%"}</td>`; }).join("")}</tr>`).join("")}</table>`;
  return legend + chartShell(`<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="ctDNA variant allele fraction over time, log scale">${g}${axisX(xmax)}${marks}<line class="xhair" y1="${M.t}" y2="${H - M.b}"/></svg>`, tips, table) + `<p class="muted chart-note">${S.length > 1 ? "The driver came back after two undetectable tests, and C797S appeared at progression." : "Single pre-treatment sample."}</p>`;
}
const TIPS = [];
function chartShell(svg, tips, table) {
  TIPS.push(tips);
  return `<div class="chartbox" data-tips="${TIPS.length - 1}">${svg}<div class="tip" hidden></div><button class="tbtn" type="button">Table</button><div class="ctable" hidden>${table}</div></div>`;
}
function wireCharts(root) {
  root.querySelectorAll(".chartbox").forEach(box => {
    const tips = TIPS[box.dataset.tips], svg = box.querySelector("svg"), tip = box.querySelector(".tip"), xh = box.querySelector(".xhair");
    box.querySelector(".tbtn").onclick = e => { const t = box.querySelector(".ctable"); t.hidden = !t.hidden; e.target.textContent = t.hidden ? "Table" : "Chart"; svg.style.display = t.hidden ? "" : "none"; };
    svg.addEventListener("mousemove", e => {
      const r = svg.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W;
      const t = tips.reduce((a, b) => Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a);
      xh.setAttribute("x1", t.x); xh.setAttribute("x2", t.x); xh.style.opacity = 1;
      tip.innerHTML = t.html; tip.hidden = false;
      const px = t.x / W * r.width; tip.style.left = Math.min(px + 12, r.width - 230) + "px"; tip.style.top = "34px";
    });
    svg.addEventListener("mouseleave", () => { tip.hidden = true; xh.style.opacity = 0; });
  });
}

// ---------- agent run ----------
function runAgents(p) {
  const btn = $("#run"), items = [...document.querySelectorAll("#agents [data-a]")], t0 = performance.now();
  btn.disabled = true; btn.textContent = "Running…";
  const clock = setInterval(() => $("#runclock") && ($("#runclock").textContent = ((performance.now() - t0) / 1000 * 6).toFixed(1) + " s"), 80);
  items.forEach((li, i) => {
    setTimeout(() => li.classList.add("busy"), i * 420);
    setTimeout(() => { li.classList.remove("busy"); li.classList.add("done"); li.querySelector(".ares").textContent = p.agents[i]; if (i === 8 && p.cards.some(c => c.flagged)) li.classList.add("flag"); }, i * 420 + 380);
  });
  setTimeout(() => {
    clearInterval(clock); run[p.id] = true;
    btn.textContent = `Run complete · ${p.cards.length} cards · ${p.cards.filter(c => c.flagged).length} critic flags`;
    $("#toCards").classList.remove("hidden");
  }, items.length * 420 + 200);
}

// ---------- recommendation cards & decisions ----------
function renderCards(p) {
  const order = p.cards.map((c, i) => i).sort((a, b) => (p.cards[b].flagged ? 1 : 0) - (p.cards[a].flagged ? 1 : 0));
  $("#v-cards").innerHTML = `
    <header class="vh"><h1>Recommendation cards · ${p.name}</h1><p>Each card shows its evidence. Approve, modify or reject. A reason is required to modify or reject. ${run[p.id] ? "" : `<a class="ul" href="#patient/${p.id}">Run the agents</a> to refresh these cards.`}</p></header>
    <div class="cards">${order.map(i => {
      const c = p.cards[i], d = decided[`${p.id}:${i}`];
      return `<article class="card ${c.flagged ? "flagged" : ""} ${d ? "signed" : ""}" data-i="${i}">
        <div class="ch"><span class="pill ${c.kind[0]}">${c.kind[1]}</span><span class="conf">Confidence: ${c.conf}</span></div>
        <h3>${c.title}</h3>
        <p class="why"><b>Why:</b> ${c.why}</p>
        ${c.dose ? `<div class="dose">${c.dose.map(x => `<span>${x}</span>`).join("")}</div>` : ""}
        <p class="ev">Evidence: ${c.ev.map(e => `<code>${e}</code>`).join(" ")}</p>
        ${c.unc ? `<p class="unc">${c.unc}</p>` : ""}
        <div class="critic ${c.critic[0]}">${c.critic[1]}</div>
        <div class="act">${d ? `<span class="stamp">✓ ${d.decision} · signed by Dr. Demo${d.reason !== "—" ? ` · “${d.reason}”` : ""}</span>` : `<button data-d="approve" class="btn">Approve</button><button data-d="modify" class="btn ghost">Modify</button><button data-d="reject" class="btn ghost">Reject</button>`}</div>
      </article>`;
    }).join("")}</div>
    <div class="row" style="margin-top:16px"><a class="btn ghost" href="#patient/${p.id}">← Patient record</a><a class="btn ghost" href="#report/${p.id}">Tumour-board report</a></div>`;
  $("#v-cards").querySelectorAll(".card").forEach(card => card.onclick = e => {
    const d = e.target.dataset?.d; if (!d) return;
    const i = +card.dataset.i;
    if (d === "approve") return sign(p, i, "Approved", "—");
    const dlg = $("#reason"); $("#rtext").value = ""; dlg.showModal();
    dlg.onclose = () => { const r = $("#rtext").value.trim(); if (dlg.returnValue === "ok" && r) sign(p, i, d === "modify" ? "Modified" : "Rejected", r); };
  });
}
async function sha(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}
async function sign(p, i, decision, reason) {
  const prev = log.length ? log[log.length - 1].hash : "0".repeat(64);
  const entry = { t: new Date().toLocaleTimeString(), pid: p.id, card: p.cards[i].title, decision, reason };
  entry.hash = await sha(prev + JSON.stringify(entry));
  log.push(entry); decided[`${p.id}:${i}`] = { decision, reason };
  const row = document.createElement("div"); row.className = "tr";
  row.innerHTML = `<span class="mono"></span><span></span><span></span><span></span><span class="mono"></span>`;
  [entry.t, `${p.name} · ${entry.card}`, decision, reason, entry.hash.slice(0, 16) + "…"].forEach((txt, k) => row.children[k].textContent = txt);
  $("#auditT").append(row); $("#auditEmpty").hidden = true;
  refreshCounts(); renderCards(p);
}

// ---------- report ----------
function renderReport(p) {
  const cats = recistCats(p.recist), last = p.recist[p.recist.length - 1];
  const signed = p.cards.map((c, i) => [c, decided[`${p.id}:${i}`]]).filter(x => x[1]);
  $("#v-report").innerHTML = `
    <header class="vh"><h1>Tumour-board pre-read · ${p.name}</h1><p>One page for the board, ready to print. Built from signed decisions only.</p></header>
    <div class="panel report">
      <div class="rp-head"><div><b>${p.name}</b> · ${p.id} · ${p.age} y ${p.sex === "F" ? "woman" : "man"} · NSCLC ${p.histology.toLowerCase()}, stage ${p.stage}</div><div class="muted">Prepared ${fmt(window.AS_OF)} · OncoAgent</div></div>
      <p><b>Summary.</b> ${p.question}</p>
      <p><b>Response.</b> Latest sum of target lesions ${last.sum} mm on ${fmt(last.date)}: ${cats[cats.length - 1] === "BL" ? "baseline measurement" : "RECIST " + cats[cats.length - 1]}.</p>
      <p><b>Molecular.</b> ${p.variants.map(v => `${v.gene} ${v.alt}${v.vaf != null ? ` (VAF ${v.vaf}%, ${v.sample})` : ` (${v.sample})`}`).join("; ")}. PD-L1 TPS ${p.pdl1}%.</p>
      <p><b>Medicines.</b> ${p.meds.map(m => m.name + (m.tag ? ` (${m.tag})` : "")).join("; ")}.</p>
      <p><b>Body and kidney.</b> BSA ${bsa(p).toFixed(2)} m² (Mosteller) · CrCl ${crcl(p).toFixed(1)} mL/min (Cockcroft–Gault).</p>
      <p><b>Signed plan.</b></p>
      ${signed.length ? `<ul>${signed.map(([c, d]) => `<li><b>${d.decision}:</b> ${c.title}${d.reason !== "—" ? ` · reason: ${d.reason}` : ""}</li>`).join("")}</ul>` : `<p class="muted">No signed decisions yet. <a class="ul" href="#cards/${p.id}">Review the cards</a> to complete the plan.</p>`}
      <p><b>Evidence.</b> CIViC, ClinicalTrials.gov, curated knowledge pack v2026-11, drug labels.</p>
      <p class="muted">Decision support only. The treating oncologist decides.</p>
      <button class="btn" onclick="window.print()">Print / save PDF</button>
    </div>`;
}

// ---------- how it works ----------
function renderHow() {
  const rows = [["Sentinel", "RECIST 1.1 response and red flags", "code"], ["Genomic-interpreter", "Driver and resistance calls", "CIViC"], ["Test-advisor", "Missing guideline biomarkers", "code"], ["Guideline", "Ranked options from a versioned knowledge pack", "curated knowledge base"], ["Pharmacology-safety", "Drug–drug interactions", "label rules"], ["Trial-matcher", "Recruiting trials", "ClinicalTrials.gov API v2"], ["Dose-optimizer", "Mosteller BSA, Cockcroft–Gault CrCl, Calvert carboplatin", "unit-tested calculators"], ["Synthesis", "Tumour-board pre-read and cards, citing only given evidence", "Claude (language model)"], ["Safety-critic", "Flags invented trials, model-written doses, wrong-line drugs", "code"]];
  $("#v-how").innerHTML = `
    <header class="vh"><h1>How it works</h1><p>Seven specialist agents and a safety-critic are plain, testable code. One language model writes the text, and it may cite only evidence the other agents found.</p></header>
    <div class="panel"><div class="pipe">
      <div class="pnode"><small>Input</small><b>Patient record</b><span>reports · labs · NGS</span></div><i>→</i>
      <div class="pnode"><small>Agents 1–7</small><b>Specialist code</b><span>CIViC · ClinicalTrials.gov · calculators</span></div><i>→</i>
      <div class="pnode"><small>Store</small><b>Evidence registry</b><span>pt: kb: civic: trial: calc:</span></div><i>→</i>
      <div class="pnode hl"><small>Agent 8</small><b>Synthesis · Claude</b><span>cites registry IDs only</span></div><i>→</i>
      <div class="pnode warn"><small>Agent 9</small><b>Safety-critic</b><span>checks every claim</span></div><i>→</i>
      <div class="pnode"><small>Doctor</small><b>Approve · modify · reject</b><span>signed, hash-chained</span></div>
    </div></div>
    <div class="grid2" style="margin-top:16px">
      <div class="table"><div class="tr th how"><span>#</span><span>Agent</span><span>Job</span><span>Built with</span></div>${rows.map((r, i) => `<div class="tr how"><span class="mono">${i + 1}</span><b>${r[0]}</b><span>${r[1]}</span><span class="muted">${r[2]}</span></div>`).join("")}</div>
      <div class="stack">
        <div class="panel"><h3>The model writes language, never numbers</h3><p class="muted" style="margin-top:6px">Doses come from calculators, trial IDs from the registry, evidence from cited sources. Anything else is flagged by the safety-critic.</p></div>
        <div class="panel"><h3>De-identified by design</h3><p class="muted" style="margin-top:6px">The model sees a pseudonymous ID and an age band, never a name or address.</p></div>
        <div class="panel"><h3>Every decision is signed</h3><p class="muted" style="margin-top:6px">Approvals, changes and rejections go into a SHA-256 chained audit log. Changing one entry breaks every hash after it.</p></div>
        <div class="panel"><h3>Stack</h3><p class="muted" style="margin-top:6px">Next.js · TypeScript · PostgreSQL · Claude API · CIViC · ClinicalTrials.gov API v2 · Vercel</p></div>
      </div>
    </div>`;
}

// ---------- 3D structure (Mol*, MIT licence; coordinates from RCSB PDB, bundled in assets/pdb) ----------
let molLib = null;
function loadMolstar() {
  if (window.molstar) return Promise.resolve(window.molstar);
  if (molLib) return molLib;
  const base = "https://cdn.jsdelivr.net/npm/molstar@4.18.0/build/viewer/";
  molLib = new Promise((res, rej) => {
    const l = document.createElement("link"); l.rel = "stylesheet"; l.href = base + "molstar.css"; document.head.append(l);
    const s = document.createElement("script"); s.src = base + "molstar.js"; s.onload = () => res(window.molstar); s.onerror = () => { molLib = null; rej(); }; document.head.append(s);
  });
  return molLib;
}
async function loadMol(p) {
  const box = $("#mol"); box.innerHTML = `<span class="muted">Loading ${p.structure.pdb}…</span>`;
  try {
    const m = await loadMolstar();
    box.innerHTML = ""; box.classList.add("live");
    const v = await m.Viewer.create(box, { layoutIsExpanded: false, layoutShowControls: false, layoutShowRemoteState: false, layoutShowSequence: false, layoutShowLog: false, layoutShowLeftPanel: false, viewportShowExpand: false, viewportShowSelectionMode: false, viewportShowAnimation: false, viewportShowSettings: false, viewportShowControls: false, collapseLeftPanel: true, pdbProvider: "rcsb" });
    await v.loadStructureFromUrl(`assets/pdb/${p.structure.pdb}.cif`, "mmcif");
    v.plugin.canvas3d?.setProps({ renderer: { backgroundColor: 0x07110c } });
  } catch { box.innerHTML = `<span class="muted">The 3D viewer could not load. Check the connection and try again.</span>`; }
}

refreshCounts();
route();
