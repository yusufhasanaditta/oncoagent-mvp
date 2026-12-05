// Static front end: fixed fictional data, no network calls.
const views = ["overview", "queue", "case", "cards", "audit", "report"];
const crumbs = { overview: "Overview", queue: "Decision queue", case: "Patient record · P-001", cards: "Recommendations · P-001", audit: "Audit log", report: "Tumour-board report" };
function show() {
  const h = location.hash.slice(1);
  const v = views.includes(h) ? h : null;
  document.body.classList.toggle("auth", !v);
  views.forEach(n => document.getElementById("v-" + n).classList.toggle("on", n === v));
  document.querySelectorAll("[data-nav]").forEach(a => a.classList.toggle("on", a.dataset.nav === v));
  if (v) document.getElementById("crumb").textContent = crumbs[v];
  window.scrollTo(0, 0);
}
addEventListener("hashchange", show); show();

// Simulated agent run (timed animation over fixed data).
document.getElementById("run").addEventListener("click", e => {
  const btn = e.currentTarget, items = [...document.querySelectorAll("[data-a]")];
  btn.disabled = true; btn.textContent = "Running…";
  items.forEach(li => li.classList.remove("busy", "done"));
  items.forEach((li, i) => {
    setTimeout(() => li.classList.add("busy"), i * 380);
    setTimeout(() => { li.classList.remove("busy"); li.classList.add("done"); }, i * 380 + 340);
  });
  setTimeout(() => {
    btn.textContent = "Run complete · 3 cards · 0 critic flags";
    document.getElementById("toCards").classList.remove("hidden");
  }, items.length * 380 + 200);
});

// Decisions + browser-side SHA-256 chain, to show the audit idea.
const log = [];
async function sha(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}
async function sign(card, decision, reason) {
  const prev = log.length ? log[log.length - 1].hash : "0".repeat(64);
  const entry = { t: new Date().toLocaleTimeString(), card: card.querySelector("h3").textContent, decision, reason: reason || "—" };
  entry.hash = await sha(prev + JSON.stringify(entry));
  log.push(entry);
  card.classList.add("signed");
  card.querySelector(".act").innerHTML = `<span class="stamp">✓ ${decision} · signed by Dr. Demo</span>`;
  const row = document.createElement("div");
  row.className = "tr";
  row.innerHTML = `<span class="mono">${entry.t}</span><span></span><span></span><span></span><span class="mono">${entry.hash.slice(0, 16)}…</span>`;
  [entry.card, entry.decision, entry.reason].forEach((txt, i) => row.children[i + 1].textContent = txt);
  document.getElementById("auditT").append(row);
  document.getElementById("auditEmpty").hidden = true;
}
const dlg = document.getElementById("reason");
document.querySelectorAll(".card").forEach(card => card.addEventListener("click", e => {
  const d = e.target.dataset?.d; if (!d) return;
  if (d === "approve") return sign(card, "Approved");
  document.getElementById("rtext").value = "";
  dlg.showModal();
  dlg.onclose = () => {
    const r = document.getElementById("rtext").value.trim();
    if (dlg.returnValue === "ok" && r) sign(card, d === "modify" ? "Modified" : "Rejected", r);
  };
}));
