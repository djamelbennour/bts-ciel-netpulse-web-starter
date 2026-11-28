import {
  computeAvailability,
  computeAverageLatency,
  filterHosts,
  formatLatency,
  getCriticalAlerts,
} from "./metrics.js";

let allHosts = [];

const dom = {
  sla: document.getElementById("kpi-sla"),
  up: document.getElementById("kpi-up"),
  latency: document.getElementById("kpi-latency"),
  alerts: document.getElementById("kpi-alerts"),
  lastSync: document.getElementById("last-sync"),
  hostCount: document.getElementById("host-count"),
  statusFilter: document.getElementById("status-filter"),
  searchInput: document.getElementById("search-input"),
  refreshBtn: document.getElementById("refresh-btn"),
  tbody: document.getElementById("hosts-tbody"),
};

function renderKpis(hosts) {
  const upCount = hosts.filter((h) => h.status === "UP").length;
  const sla = computeAvailability(hosts);
  const avgLatency = computeAverageLatency(hosts);
  const alerts = getCriticalAlerts(hosts);

  dom.sla.textContent = `${sla.toFixed(1)} %`;
  dom.up.textContent = `${upCount} / ${hosts.length}`;
  dom.latency.textContent = `${avgLatency.toFixed(1)} ms`;
  dom.alerts.textContent = String(alerts.length);
}

function renderTable(hosts) {
  dom.hostCount.textContent = `${hosts.length} equipement(s) affiche(s)`;
  if (hosts.length === 0) {
    dom.tbody.innerHTML = '<tr><td colspan="7" class="empty">Aucun equipement ne correspond aux filtres.</td></tr>';
    return;
  }

  dom.tbody.innerHTML = hosts
    .map(
      (h) => `
      <tr>
        <td><strong>${h.id}</strong></td>
        <td>${h.role}</td>
        <td><code>${h.ip}</code></td>
        <td>${h.vlan}</td>
        <td><code>${formatLatency(h.latencyMs)}</code></td>
        <td>${Number(h.uptimePct).toFixed(2)} %</td>
        <td><span class="status-badge status-${h.status}">${h.status}</span></td>
      </tr>`
    )
    .join("");
}

function applyFilters() {
  const filtered = filterHosts(allHosts, dom.statusFilter.value, dom.searchInput.value);
  renderTable(filtered);
}

async function loadHosts() {
  try {
    const response = await fetch("src/data/hosts.json", { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    allHosts = await response.json();
    renderKpis(allHosts);
    applyFilters();
    dom.lastSync.textContent = `Mis a jour : ${new Date().toLocaleTimeString("fr-FR")}`;
  } catch (err) {
    dom.tbody.innerHTML = `<tr><td colspan="7" class="empty">Erreur de chargement : ${err.message}</td></tr>`;
  }
}

dom.statusFilter.addEventListener("change", applyFilters);
dom.searchInput.addEventListener("input", applyFilters);
dom.refreshBtn.addEventListener("click", loadHosts);

loadHosts();
