/* ===========================================================================
 * ICARUS COMPANION — application logic
 * Three tools, one dataset (data.js):
 *   1. Tech Tree + Resource Calculator
 *   2. Mission Prep guide
 *   3. Base / Farm planner
 * No framework, no build step. Open index.html or serve the folder.
 * =========================================================================== */

const D = ICARUS_DATA;
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

/* ---------- shared helpers ---------- */

// Is this id a raw resource (terminates recursion)?
const isRaw = (id) => !!D.resources[id];
const item = (id) => D.craftables[id] || D.resources[id] || { name: id, recipe: {} };
const displayName = (id) => item(id).name || id;

/* Recursively expand a craftable into raw-resource totals.
 * Returns { raw: {resId: qty}, steps: [{id, qty, station}] } where steps is the
 * ordered intermediate craft list (deepest dependency first). */
function expand(id, qty = 1, acc = null, seen = new Set()) {
  acc = acc || { raw: {}, intermediate: {} };
  const node = D.craftables[id];

  if (!node || isRaw(id)) {
    acc.raw[id] = (acc.raw[id] || 0) + qty;
    return acc;
  }
  if (seen.has(id)) {
    // cycle guard — treat as raw so a bad data loop can't hang the page
    acc.raw[id] = (acc.raw[id] || 0) + qty;
    return acc;
  }
  seen.add(id);

  const out = node.output || 1;
  const crafts = Math.ceil(qty / out);            // how many times we run the recipe
  acc.intermediate[id] = (acc.intermediate[id] || 0) + crafts * out;

  for (const [ingId, ingQty] of Object.entries(node.recipe || {})) {
    expand(ingId, ingQty * crafts, acc, new Set(seen));
  }
  return acc;
}

/* =========================================================================
 * TOOL 1 — TECH TREE
 * ========================================================================= */
function renderTechTree() {
  const host = $("#techtree");
  const byTier = {};
  for (const [id, c] of Object.entries(D.craftables)) {
    (byTier[c.tier] ??= []).push({ id, ...c });
  }
  const tiers = Object.keys(byTier).map(Number).sort((a, b) => a - b);

  host.innerHTML = tiers.map((t) => `
    <div class="tier">
      <h3>Tier ${t}</h3>
      <div class="tier-grid">
        ${byTier[t].sort((a,b)=>a.name.localeCompare(b.name)).map((c) => `
          <button class="node" data-id="${c.id}" title="${c.desc || ""}">
            <span class="node-name">${c.name}</span>
            ${c.requires?.length
              ? `<span class="node-req">needs: ${c.requires.map(displayName).join(", ")}</span>`
              : `<span class="node-req base">no prereqs</span>`}
            ${c.station ? `<span class="node-station">@ ${displayName(c.station)}</span>` : ""}
          </button>
        `).join("")}
      </div>
    </div>
  `).join("");

  $$(".node", host).forEach((b) =>
    b.addEventListener("click", () => loadIntoCalc(b.dataset.id))
  );
}

/* Show the full unlock chain (path of prerequisites) for an item. */
function unlockPath(id, seen = new Set()) {
  const c = D.craftables[id];
  if (!c || seen.has(id)) return [];
  seen.add(id);
  const reqs = (c.requires || []).flatMap((r) => unlockPath(r, seen));
  return [...reqs, id];
}

/* =========================================================================
 * TOOL 1b — RESOURCE CALCULATOR
 * ========================================================================= */
let calcCart = {};  // { craftableId: qty }

function loadIntoCalc(id, qty = 1) {
  calcCart[id] = (calcCart[id] || 0) + qty;
  renderCalc();
  switchTab("build");
  $("#calc-results")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function renderCalcPicker() {
  const sel = $("#calc-picker");
  sel.innerHTML = `<option value="">+ add an item to build…</option>` +
    Object.entries(D.craftables)
      .sort((a, b) => a[1].tier - b[1].tier || a[1].name.localeCompare(b[1].name))
      .map(([id, c]) => `<option value="${id}">T${c.tier} — ${c.name}</option>`)
      .join("");
  sel.onchange = () => { if (sel.value) { loadIntoCalc(sel.value); sel.value = ""; } };
}

function renderCalc() {
  const cartHost = $("#calc-cart");
  const resHost = $("#calc-results");

  const entries = Object.entries(calcCart);
  if (!entries.length) {
    cartHost.innerHTML = `<p class="muted">Nothing queued. Pick an item above or click a tech-tree node.</p>`;
    resHost.innerHTML = "";
    return;
  }

  cartHost.innerHTML = entries.map(([id, qty]) => `
    <div class="cart-row">
      <span>${displayName(id)}</span>
      <div class="qty">
        <button data-act="dec" data-id="${id}">−</button>
        <input type="number" min="1" value="${qty}" data-id="${id}">
        <button data-act="inc" data-id="${id}">+</button>
        <button data-act="del" data-id="${id}" class="del">✕</button>
      </div>
    </div>`).join("");

  // Aggregate raw + intermediates across the whole cart.
  const total = { raw: {}, intermediate: {} };
  for (const [id, qty] of entries) {
    const e = expand(id, qty);
    for (const [k, v] of Object.entries(e.raw)) total.raw[k] = (total.raw[k] || 0) + v;
    for (const [k, v] of Object.entries(e.intermediate)) {
      if (calcCart[k] === undefined || k !== id) // keep intermediates that aren't the cart item itself
        total.intermediate[k] = (total.intermediate[k] || 0) + v;
    }
  }

  const rawRows = Object.entries(total.raw)
    .sort((a, b) => (item(a[0]).tier || 0) - (item(b[0]).tier || 0))
    .map(([id, qty]) => `
      <tr><td>${displayName(id)}</td><td class="num">${qty}</td>
      <td class="muted small">${D.resources[id]?.note || ""}</td></tr>`).join("");

  const intRows = Object.entries(total.intermediate)
    .filter(([id]) => !calcCart[id])  // hide the top-level targets themselves
    .sort((a, b) => (item(a[0]).tier || 0) - (item(b[0]).tier || 0))
    .map(([id, qty]) => `
      <tr><td>${displayName(id)}</td><td class="num">${qty}</td>
      <td class="muted small">@ ${displayName(D.craftables[id]?.station) || "hand"}</td></tr>`).join("");

  // Stations + unlock prerequisites you must have.
  const targets = entries.map(([id]) => id);
  const prereqs = [...new Set(targets.flatMap((id) => unlockPath(id)))]
    .filter((id) => !targets.includes(id));

  resHost.innerHTML = `
    <div class="result-block">
      <h4>Raw materials to gather</h4>
      <table><thead><tr><th>Resource</th><th class="num">Qty</th><th>Source</th></tr></thead>
      <tbody>${rawRows || `<tr><td colspan="3" class="muted">—</td></tr>`}</tbody></table>
    </div>
    ${intRows ? `
    <div class="result-block">
      <h4>Intermediate crafts (in order)</h4>
      <table><thead><tr><th>Craft</th><th class="num">Qty</th><th>Where</th></tr></thead>
      <tbody>${intRows}</tbody></table>
    </div>` : ""}
    ${prereqs.length ? `
    <div class="result-block">
      <h4>Tech you must unlock first</h4>
      <p class="chips">${prereqs.map((id) => `<span class="chip">${displayName(id)}</span>`).join("")}</p>
    </div>` : ""}
  `;

  // wire cart controls
  $$("#calc-cart [data-act]").forEach((b) => b.onclick = () => {
    const id = b.dataset.id;
    if (b.dataset.act === "inc") calcCart[id]++;
    if (b.dataset.act === "dec") calcCart[id] = Math.max(1, calcCart[id] - 1);
    if (b.dataset.act === "del") delete calcCart[id];
    renderCalc();
  });
  $$("#calc-cart input[type=number]").forEach((inp) => inp.onchange = () => {
    calcCart[inp.dataset.id] = Math.max(1, parseInt(inp.value) || 1);
    renderCalc();
  });
}

/* =========================================================================
 * TOOL 2 — MISSION PREP
 * ========================================================================= */
function renderMissions() {
  const host = $("#missions");
  host.innerHTML = D.missions.map((m) => `
    <article class="mission" data-id="${m.id}">
      <header>
        <h3>${m.name}</h3>
        <span class="badge t${m.tier}">Tier ${m.tier}</span>
        <span class="badge threat-${(m.threat||'').toLowerCase()}">${m.threat || "?"} threat</span>
      </header>
      <p class="meta"><strong>Biome:</strong> ${m.biome} &nbsp;·&nbsp; <strong>Time:</strong> ${m.timeLimit}</p>

      <div class="mission-cols">
        <div>
          <h4>⚠ Hazards</h4>
          <ul>${m.hazards.map((h) => `<li>${h}</li>`).join("")}</ul>
          <h4>🎒 Recommended gear</h4>
          <ul>${m.recommendedGear.map((g) => `<li>${g}</li>`).join("")}</ul>
        </div>
        <div>
          <h4>✅ Prep checklist</h4>
          <ul class="checklist">${m.prep.map((p, i) =>
            `<li><label><input type="checkbox" data-m="${m.id}" data-i="${i}"> ${p}</label></li>`).join("")}</ul>
          <h4>🎯 Objectives</h4>
          <ol>${m.objectives.map((o) => `<li>${o}</li>`).join("")}</ol>
        </div>
      </div>
      ${m.notes ? `<p class="note">💡 ${m.notes}</p>` : ""}
    </article>
  `).join("");

  // Persist checklist state locally so prep survives a refresh.
  const KEY = "icarus-mission-checks";
  const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
  $$('input[type=checkbox]', host).forEach((cb) => {
    const k = `${cb.dataset.m}:${cb.dataset.i}`;
    cb.checked = !!saved[k];
    cb.onchange = () => {
      saved[k] = cb.checked;
      localStorage.setItem(KEY, JSON.stringify(saved));
    };
  });
}

/* =========================================================================
 * TOOL 3 — BASE / FARM PLANNER
 * Click a palette item, then paint it onto the grid. Tally totals up the
 * full resource cost (expanded to raw) + projected crop yields.
 * ========================================================================= */
const GRID_W = 16, GRID_H = 10;
let grid = [];            // grid[y][x] = craftableId | null
let activePaint = null;   // currently selected palette id, or "erase"

function paletteItems() {
  // Anything tagged structure/farm/comfort/station is placeable.
  const placeTags = ["structure", "floor", "wall", "farm", "comfort", "station"];
  return Object.entries(D.craftables)
    .filter(([, c]) => (c.tags || []).some((t) => placeTags.includes(t)))
    .map(([id, c]) => ({ id, ...c }));
}

function renderPlanner() {
  if (!grid.length) grid = Array.from({ length: GRID_H }, () => Array(GRID_W).fill(null));

  const pal = paletteItems();
  $("#planner-palette").innerHTML =
    `<button class="pal ${activePaint==="erase"?"active":""}" data-id="erase">🧽 Erase</button>` +
    pal.map((c) => `
      <button class="pal ${activePaint===c.id?"active":""}" data-id="${c.id}" title="${c.desc||""}">
        ${c.name}
      </button>`).join("");

  $$("#planner-palette .pal").forEach((b) => b.onclick = () => {
    activePaint = b.dataset.id;
    renderPlanner();
  });

  // grid
  const gridHost = $("#planner-grid");
  gridHost.style.gridTemplateColumns = `repeat(${GRID_W}, 1fr)`;
  gridHost.innerHTML = "";
  for (let y = 0; y < GRID_H; y++) {
    for (let x = 0; x < GRID_W; x++) {
      const id = grid[y][x];
      const cell = document.createElement("button");
      cell.className = "cell" + (id ? " filled" : "");
      cell.textContent = id ? short(displayName(id)) : "";
      cell.title = id ? displayName(id) : "";
      cell.onclick = () => paint(x, y);
      cell.oncontextmenu = (e) => { e.preventDefault(); grid[y][x] = null; renderPlanner(); };
      gridHost.appendChild(cell);
    }
  }

  renderPlannerTotals();
}

function paint(x, y) {
  if (!activePaint) { toast("Pick a palette item first ↑"); return; }
  grid[y][x] = activePaint === "erase" ? null : activePaint;
  renderPlanner();
}

function short(name) {
  return name.split(" ").map((w) => w[0]).join("").slice(0, 3).toUpperCase();
}

function renderPlannerTotals() {
  const counts = {};
  grid.flat().forEach((id) => { if (id) counts[id] = (counts[id] || 0) + 1; });

  const entries = Object.entries(counts);
  const totalsHost = $("#planner-totals");
  if (!entries.length) {
    totalsHost.innerHTML = `<p class="muted">Empty plot. Paint structures to see build cost.</p>`;
    return;
  }

  // build-cost across the whole layout, expanded to raw
  const total = {};
  for (const [id, n] of entries) {
    const e = expand(id, n);
    for (const [k, v] of Object.entries(e.raw)) total[k] = (total[k] || 0) + v;
  }

  const placed = entries.map(([id, n]) =>
    `<tr><td>${displayName(id)}</td><td class="num">${n}</td></tr>`).join("");
  const raw = Object.entries(total)
    .sort((a,b) => (item(a[0]).tier||0)-(item(b[0]).tier||0))
    .map(([id, v]) => `<tr><td>${displayName(id)}</td><td class="num">${v}</td></tr>`).join("");

  // farm yield estimate: count crop plots, show per-crop projection
  const plots = counts["cropPlot"] || 0;
  const farmRows = plots ? Object.entries(D.farm.crops).map(([, c]) =>
    `<tr><td>${c.name}</td><td class="num">${plots * c.yieldPer}</td>
     <td class="muted small">${c.growthDays}d · ${c.note}</td></tr>`).join("") : "";

  totalsHost.innerHTML = `
    <div class="result-block">
      <h4>Placed structures</h4>
      <table><tbody>${placed}</tbody></table>
    </div>
    <div class="result-block">
      <h4>Total build cost (raw materials)</h4>
      <table><tbody>${raw}</tbody></table>
    </div>
    ${plots ? `
    <div class="result-block">
      <h4>Farm yield — ${plots} crop plot(s), if all planted with one crop</h4>
      <table><thead><tr><th>Crop</th><th class="num">Harvest</th><th>Cycle</th></tr></thead>
      <tbody>${farmRows}</tbody></table>
    </div>` : ""}
  `;
}

/* ---------- tabs + misc ---------- */
function switchTab(name) {
  $$(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === name));
  $$(".panel").forEach((p) => p.classList.toggle("active", p.dataset.panel === name));
}

let toastTimer;
function toast(msg) {
  let el = $("#toast");
  if (!el) { el = document.createElement("div"); el.id = "toast"; document.body.appendChild(el); }
  el.textContent = msg; el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 1800);
}

/* ---------- boot ---------- */
function init() {
  $("#version").textContent = D.gameVersion;
  $$(".tab").forEach((t) => t.onclick = () => switchTab(t.dataset.tab));

  renderTechTree();
  renderCalcPicker();
  renderCalc();
  renderMissions();
  renderPlanner();

  $("#calc-clear").onclick = () => { calcCart = {}; renderCalc(); };
  $("#planner-clear").onclick = () => {
    grid = Array.from({ length: GRID_H }, () => Array(GRID_W).fill(null));
    renderPlanner();
  };
}

document.addEventListener("DOMContentLoaded", init);
