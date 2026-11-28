import {
  LATENCY_ALERT_THRESHOLD_MS,
  computeAvailability,
  computeAverageLatency,
  filterHosts,
  formatLatency,
  getCriticalAlerts,
} from "./metrics.js";

let allHosts = [];
let currentFiltered = [];
let activeView = "overview";
let selectedHost = null;

const dom = {
  viewTitle: document.getElementById("view-title"),
  sla: document.getElementById("kpi-sla"),
  slaTag: document.getElementById("kpi-sla-tag"),
  slaBar: document.getElementById("kpi-sla-bar"),
  sidebarSlaVal: document.getElementById("sidebar-sla-val"),
  sidebarSlaBar: document.getElementById("sidebar-sla-bar"),
  up: document.getElementById("kpi-up"),
  upBar: document.getElementById("kpi-up-bar"),
  latency: document.getElementById("kpi-latency"),
  latBar: document.getElementById("kpi-lat-bar"),
  alerts: document.getElementById("kpi-alerts"),
  alertsTag: document.getElementById("kpi-alerts-tag"),
  alertsBar: document.getElementById("kpi-alerts-bar"),
  navHostTotal: document.getElementById("nav-host-total"),
  navAlertCount: document.getElementById("nav-alert-count"),
  incidentBanner: document.getElementById("incident-banner"),
  incidentHeadline: document.getElementById("incident-headline"),
  incidentDetail: document.getElementById("incident-detail"),
  lastSync: document.getElementById("last-sync"),
  hostCount: document.getElementById("host-count"),
  statusFilter: document.getElementById("status-filter"),
  vlanFilter: document.getElementById("vlan-filter"),
  searchInput: document.getElementById("search-input"),
  sortSelect: document.getElementById("sort-select"),
  refreshBtn: document.getElementById("refresh-btn"),
  exportBtn: document.getElementById("export-btn"),
  themeBtn: document.getElementById("theme-btn"),
  themeLabel: document.getElementById("theme-label"),
  showAlertsBtn: document.getElementById("btn-show-alerts"),
  tbody: document.getElementById("hosts-tbody"),
  latencyChart: document.getElementById("latency-chart-wrap"),
  donutChart: document.getElementById("donut-chart-wrap"),
  vlanBreakdown: document.getElementById("vlan-breakdown"),
  topologyWrap: document.getElementById("topology-wrap"),
  alertsList: document.getElementById("alerts-list"),
  kpiSection: document.getElementById("kpi-section"),
  chartsSection: document.getElementById("charts-section"),
  topologySection: document.getElementById("topology-section"),
  alertsSection: document.getElementById("alerts-section"),
  inventorySection: document.getElementById("inventory-section"),
  drawer: document.getElementById("host-drawer"),
  drawerBackdrop: document.getElementById("drawer-backdrop"),
  dwClose: document.getElementById("dw-close"),
  dwStatus: document.getElementById("dw-status"),
  dwId: document.getElementById("dw-id"),
  dwRole: document.getElementById("dw-role"),
  dwIp: document.getElementById("dw-ip"),
  dwVlan: document.getElementById("dw-vlan"),
  dwLat: document.getElementById("dw-lat"),
  dwUp: document.getElementById("dw-up"),
  dwSparkline: document.getElementById("dw-sparkline"),
  dwCli: document.getElementById("dw-cli"),
  dwPingBtn: document.getElementById("dw-ping-btn"),
  dwPingOut: document.getElementById("dw-ping-out"),
};

const VIEW_TITLES = {
  overview: "Vue d'ensemble NOC",
  inventory: "Parc & Inventaire IP",
  topology: "Topologie logique VLAN",
  alerts: "Centre d'Alertes & Incidents",
};

function renderKpis(hosts) {
  const upCount = hosts.filter((h) => h.status === "UP").length;
  const sla = computeAvailability(hosts);
  const avgLatency = computeAverageLatency(hosts);
  const alerts = getCriticalAlerts(hosts);

  dom.sla.textContent = `${sla.toFixed(1)} %`;
  dom.slaBar.style.width = `${Math.min(100, sla)}%`;
  dom.slaTag.textContent = sla >= 95 ? "SLA Conforme" : "Sous objectif (95 %)";
  dom.slaTag.className = `delta ${sla >= 95 ? "delta--ok" : "delta--warn"}`;
  dom.sidebarSlaVal.textContent = `${sla.toFixed(1)} %`;
  dom.sidebarSlaBar.style.width = `${Math.min(100, sla)}%`;

  dom.up.textContent = `${upCount} / ${hosts.length}`;
  dom.upBar.style.width = `${hosts.length ? (upCount / hosts.length) * 100 : 0}%`;

  dom.latency.textContent = `${avgLatency.toFixed(1)} ms`;
  dom.latBar.style.width = `${Math.min(100, (avgLatency / LATENCY_ALERT_THRESHOLD_MS) * 100)}%`;

  dom.alerts.textContent = String(alerts.length);
  dom.alertsBar.style.width = `${hosts.length ? (alerts.length / hosts.length) * 100 : 0}%`;
  dom.alertsTag.textContent = alerts.length === 0 ? "Nominal" : "Action requise";
  dom.alertsTag.className = `delta ${alerts.length === 0 ? "delta--ok" : "delta--err"}`;

  dom.navHostTotal.textContent = String(hosts.length);
  dom.navAlertCount.textContent = String(alerts.length);

  if (alerts.length > 0) {
    dom.incidentBanner.hidden = false;
    dom.incidentHeadline.textContent = `${alerts.length} anomalie(s) critique(s) détectée(s) sur l'infrastructure`;
    dom.incidentDetail.textContent = alerts
      .map((a) => `${a.id} (${a.status}${typeof a.latencyMs === "number" ? ` · ${a.latencyMs} ms` : " · Timeout"})`)
      .join("   •   ");
  } else {
    dom.incidentBanner.hidden = true;
  }
}

function renderLatencyChart(hosts) {
  const maxVal = Math.max(35, ...hosts.map((h) => (typeof h.latencyMs === "number" ? h.latencyMs : 0)));
  const w = 540;
  const h = 215;
  const padL = 36;
  const padR = 16;
  const padT = 18;
  const padB = 48;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const step = plotW / Math.max(1, hosts.length);
  const barW = Math.min(34, step * 0.56);
  const yOf = (v) => padT + plotH - (v / maxVal) * plotH;
  const yThresh = yOf(LATENCY_ALERT_THRESHOLD_MS);

  const gridLines = [0, 10, 20, 30]
    .filter((g) => g <= maxVal)
    .map((g) => {
      const y = yOf(g).toFixed(1);
      return `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="var(--border)" stroke-dasharray="3 3"/>
              <text x="${padL - 6}" y="${Number(y) + 3}" text-anchor="end" font-size="10" fill="var(--muted)">${g}</text>`;
    })
    .join("");

  const bars = hosts
    .map((host, i) => {
      const cx = padL + i * step + step / 2;
      const x = cx - barW / 2;
      const isDown = host.status === "DOWN" || host.latencyMs === null;
      const val = isDown ? maxVal * 0.92 : host.latencyMs;
      const y = yOf(val);
      const bh = padT + plotH - y;
      const fill = isDown
        ? "#ef4444"
        : host.latencyMs > LATENCY_ALERT_THRESHOLD_MS
        ? "#f59e0b"
        : "#2563eb";
      const label = isDown ? "DOWN" : `${host.latencyMs.toFixed(1)}`;
      return `
        <g class="chart-bar" data-host-id="${host.id}" style="cursor:pointer">
          <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="5" fill="${fill}" opacity="${isDown ? 0.35 : 0.92}" stroke="${isDown ? "#ef4444" : "none"}" stroke-dasharray="${isDown ? "4 2" : "none"}"/>
          <text x="${cx.toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="${isDown ? "#ef4444" : "var(--text)"}">${label}</text>
          <text x="${cx.toFixed(1)}" y="${padT + plotH + 15}" text-anchor="middle" font-size="9" font-weight="600" fill="var(--muted)">${host.id.replace("-0", "-")}</text>
          <text x="${cx.toFixed(1)}" y="${padT + plotH + 28}" text-anchor="middle" font-size="8.5" fill="var(--muted)">${host.ip.split(".").slice(2).join(".")}</text>
        </g>`;
    })
    .join("");

  dom.latencyChart.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Graphique de latence par équipement">
      ${gridLines}
      <line x1="${padL}" y1="${yThresh.toFixed(1)}" x2="${w - padR}" y2="${yThresh.toFixed(1)}" stroke="#dc2626" stroke-width="1.5" stroke-dasharray="5 4"/>
      <text x="${w - padR - 2}" y="${(yThresh - 4).toFixed(1)}" text-anchor="end" font-size="9.5" font-weight="700" fill="#dc2626">Seuil ${LATENCY_ALERT_THRESHOLD_MS} ms</text>
      ${bars}
    </svg>`;

  dom.latencyChart.querySelectorAll("[data-host-id]").forEach((el) => {
    el.addEventListener("click", () => {
      const found = allHosts.find((x) => x.id === el.dataset.hostId);
      if (found) openDrawer(found);
    });
  });
}

function renderHealthAndVlans(hosts) {
  const total = Math.max(1, hosts.length);
  const up = hosts.filter((h) => h.status === "UP").length;
  const deg = hosts.filter((h) => h.status === "DEGRADED").length;
  const down = hosts.filter((h) => h.status === "DOWN").length;

  const r = 48;
  const circ = 2 * Math.PI * r;
  const segs = [
    { val: up, color: "#16a34a" },
    { val: deg, color: "#d97706" },
    { val: down, color: "#dc2626" },
  ];
  let offset = 0;
  const circles = segs
    .map((s) => {
      const len = (s.val / total) * circ;
      const el = `<circle cx="65" cy="65" r="${r}" fill="none" stroke="${s.color}" stroke-width="14" stroke-dasharray="${len.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 65 65)"/>`;
      offset += len;
      return el;
    })
    .join("");

  dom.donutChart.innerHTML = `
    <svg viewBox="0 0 130 130" width="136" height="136" role="img" aria-label="Répartition des statuts">
      <circle cx="65" cy="65" r="${r}" fill="none" stroke="var(--border)" stroke-width="14"/>
      ${circles}
      <text x="65" y="61" text-anchor="middle" font-size="18" font-weight="800" fill="var(--text)">${up}/${hosts.length}</text>
      <text x="65" y="77" text-anchor="middle" font-size="9.5" font-weight="600" fill="var(--muted)">ACTIFS UP</text>
    </svg>`;

  const byVlan = {};
  hosts.forEach((h) => {
    if (!byVlan[h.vlan]) byVlan[h.vlan] = { total: 0, issues: 0 };
    byVlan[h.vlan].total += 1;
    if (h.status !== "UP") byVlan[h.vlan].issues += 1;
  });

  dom.vlanBreakdown.innerHTML = Object.entries(byVlan)
    .map(([vlan, info]) => {
      const badge = info.issues === 0
        ? `<span class="status-badge status-UP">${info.total} UP</span>`
        : `<span class="status-badge status-DEGRADED">${info.issues} alerte(s)</span>`;
      return `<div class="vlan-row"><strong>${vlan}</strong>${badge}</div>`;
    })
    .join("");
}

function renderTopology(hosts) {
  const core = hosts.find((h) => h.id === "RTR-CORE-01") || hosts[0];
  const others = hosts.filter((h) => h !== core);
  const w = 860;
  const h = 320;
  const cxCore = w / 2;
  const cyCore = 62;

  const nodes = others
    .map((host, idx) => {
      const x = 68 + (idx * (w - 136)) / Math.max(1, others.length - 1);
      const y = idx % 2 === 0 ? 195 : 258;
      const stroke = host.status === "UP" ? "#16a34a" : host.status === "DEGRADED" ? "#d97706" : "#dc2626";
      const dash = host.status === "DOWN" ? 'stroke-dasharray="5 4"' : "";
      return `
        <line x1="${cxCore}" y1="${cyCore + 24}" x2="${x.toFixed(1)}" y2="${y - 24}" stroke="${stroke}" stroke-width="2" ${dash} opacity="0.75"/>
        <g data-host-id="${host.id}" style="cursor:pointer">
          <rect x="${(x - 56).toFixed(1)}" y="${y - 26}" width="112" height="54" rx="10" fill="var(--surface)" stroke="${stroke}" stroke-width="2"/>
          <circle cx="${(x - 42).toFixed(1)}" cy="${y - 10}" r="4.5" fill="${stroke}"/>
          <text x="${(x - 32).toFixed(1)}" y="${y - 6}" font-size="10.5" font-weight="700" fill="var(--text)">${host.id}</text>
          <text x="${x.toFixed(1)}" y="${y + 8}" text-anchor="middle" font-size="9.5" fill="var(--muted)">${host.ip}</text>
          <text x="${x.toFixed(1)}" y="${y + 21}" text-anchor="middle" font-size="9" font-weight="700" fill="${stroke}">${formatLatency(host.latencyMs)}</text>
        </g>`;
    })
    .join("");

  dom.topologyWrap.innerHTML = `
    <svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Topologie logique NetPulse">
      ${nodes}
      <g data-host-id="${core ? core.id : ""}" style="cursor:pointer">
        <rect x="${cxCore - 85}" y="${cyCore - 26}" width="170" height="52" rx="12" fill="var(--navy)" stroke="#38bdf8" stroke-width="2"/>
        <text x="${cxCore}" y="${cyCore - 4}" text-anchor="middle" font-size="12" font-weight="800" fill="#ffffff">${core ? core.id : "CORE"}</text>
        <text x="${cxCore}" y="${cyCore + 13}" text-anchor="middle" font-size="10" fill="#93c5fd">${core ? core.ip + " · Cœur L3" : ""}</text>
      </g>
    </svg>`;

  dom.topologyWrap.querySelectorAll("[data-host-id]").forEach((el) => {
    el.addEventListener("click", () => {
      const found = allHosts.find((x) => x.id === el.dataset.hostId);
      if (found) openDrawer(found);
    });
  });
}

function renderAlertsView(hosts) {
  const alerts = getCriticalAlerts(hosts);
  if (alerts.length === 0) {
    dom.alertsList.innerHTML = '<div class="empty">Aucune alerte critique active : tous les équipements respectent les seuils SLA.</div>';
    return;
  }
  dom.alertsList.innerHTML = alerts
    .map((h) => {
      const isDown = h.status === "DOWN";
      const reason = isDown
        ? "Perte totale de réponse ICMP (Timeout) — Vérifier l'alimentation, le câble RJ45 et le port switch."
        : `Latence RTT mesurée à ${formatLatency(h.latencyMs)} (supérieure au seuil critique de ${LATENCY_ALERT_THRESHOLD_MS} ms).`;
      return `
        <div class="alert-card ${isDown ? "" : "alert-card--warn"}">
          <div>
            <span class="status-badge status-${h.status}">${isDown ? "CRITIQUE · DOWN" : "AVERTISSEMENT · LATENCE"}</span>
            <strong style="margin-left:.5rem;">${h.id}</strong> <span class="muted">(${h.ip} · ${h.vlan})</span>
            <p class="muted" style="margin-top:.35rem;">${reason}</p>
          </div>
          <button class="btn btn-ghost btn-inspect" data-inspect-id="${h.id}" type="button">Diagnostiquer →</button>
        </div>`;
    })
    .join("");

  dom.alertsList.querySelectorAll("[data-inspect-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const found = allHosts.find((x) => x.id === btn.dataset.inspectId);
      if (found) openDrawer(found);
    });
  });
}

function populateVlanFilter(hosts) {
  const current = dom.vlanFilter.value;
  const vlans = [...new Set(hosts.map((h) => h.vlan))].sort();
  dom.vlanFilter.innerHTML =
    '<option value="ALL">Tous les VLANs</option>' +
    vlans.map((v) => `<option value="${v}">${v}</option>`).join("");
  if (vlans.includes(current)) {
    dom.vlanFilter.value = current;
  }
}

function sortHosts(hosts, mode) {
  const copy = [...hosts];
  if (mode === "latency-desc") {
    return copy.sort((a, b) => (b.latencyMs ?? Infinity) - (a.latencyMs ?? Infinity));
  }
  if (mode === "uptime-asc") {
    return copy.sort((a, b) => a.uptimePct - b.uptimePct);
  }
  if (mode === "name-asc") {
    return copy.sort((a, b) => a.id.localeCompare(b.id));
  }
  return copy;
}

function renderTable(hosts) {
  dom.hostCount.textContent = `${hosts.length} équipement(s) affiché(s)`;
  if (hosts.length === 0) {
    dom.tbody.innerHTML = '<tr><td colspan="8" class="empty">Aucun équipement ne correspond aux critères sélectionnés.</td></tr>';
    return;
  }

  dom.tbody.innerHTML = hosts
    .map((h) => {
      const isHigh = h.status === "DOWN" || (typeof h.latencyMs === "number" && h.latencyMs > LATENCY_ALERT_THRESHOLD_MS);
      return `
        <tr data-row-id="${h.id}">
          <td><div class="host-cell"><span class="host-dot host-dot--${h.status}"></span><strong>${h.id}</strong></div></td>
          <td>${h.role}</td>
          <td><code>${h.ip}</code></td>
          <td>${h.vlan}</td>
          <td><span class="lat-pill ${isHigh ? "lat-pill--high" : ""}">${formatLatency(h.latencyMs)}</span></td>
          <td>${Number(h.uptimePct).toFixed(2)} %</td>
          <td><span class="status-badge status-${h.status}">${h.status}</span></td>
          <td class="col-action"><button class="btn btn-ghost btn-inspect" type="button">Inspecter</button></td>
        </tr>`;
    })
    .join("");

  dom.tbody.querySelectorAll("tr[data-row-id]").forEach((row) => {
    row.addEventListener("click", () => {
      const found = allHosts.find((x) => x.id === row.dataset.rowId);
      if (found) openDrawer(found);
    });
  });
}

function applyFilters() {
  let list = filterHosts(allHosts, dom.statusFilter.value, dom.searchInput.value);
  if (dom.vlanFilter.value !== "ALL") {
    list = list.filter((h) => h.vlan === dom.vlanFilter.value);
  }
  currentFiltered = sortHosts(list, dom.sortSelect.value);
  renderTable(currentFiltered);
}

function openDrawer(host) {
  selectedHost = host;
  dom.dwStatus.className = `status-badge status-${host.status}`;
  dom.dwStatus.textContent = host.status;
  dom.dwId.textContent = host.id;
  dom.dwRole.textContent = host.role;
  dom.dwIp.textContent = host.ip;
  dom.dwVlan.textContent = host.vlan;
  dom.dwLat.textContent = formatLatency(host.latencyMs);
  dom.dwUp.textContent = `${Number(host.uptimePct).toFixed(2)} %`;
  dom.dwCli.textContent = `ping -c 4 ${host.ip}\ntraceroute -n ${host.ip}`;
  dom.dwPingOut.hidden = true;

  // Sparkline 12 points autour de la latence nominale
  const pts = Array.from({ length: 12 }, (_, i) => {
    if (host.latencyMs === null) return 0;
    const jitter = ((i * 7 + host.id.length * 3) % 5 - 2) * 0.12 * host.latencyMs;
    return Math.max(0.2, host.latencyMs + jitter);
  });
  const maxP = Math.max(10, ...pts);
  const poly = pts
    .map((v, i) => `${(10 + i * 32).toFixed(1)},${(58 - (v / maxP) * 46).toFixed(1)}`)
    .join(" ");
  const col = host.status === "UP" ? "#16a34a" : host.status === "DEGRADED" ? "#d97706" : "#dc2626";
  dom.dwSparkline.innerHTML = host.latencyMs === null
    ? '<p class="muted" style="text-align:center;padding:.8rem 0;">Aucune télémétrie ICMP reçue (hôte hors ligne).</p>'
    : `<svg viewBox="0 0 375 68" width="100%"><polyline fill="none" stroke="${col}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" points="${poly}"/></svg>`;

  dom.drawerBackdrop.hidden = false;
  dom.drawer.hidden = false;
}

function closeDrawer() {
  dom.drawerBackdrop.hidden = true;
  dom.drawer.hidden = true;
  selectedHost = null;
}

function setView(view) {
  activeView = view;
  dom.viewTitle.textContent = VIEW_TITLES[view] || "NetPulse Enterprise";
  document.querySelectorAll(".nav-item").forEach((b) => {
    b.classList.toggle("active", b.dataset.view === view);
  });
  dom.kpiSection.hidden = view === "topology" || view === "alerts";
  dom.chartsSection.hidden = view !== "overview";
  dom.topologySection.hidden = view !== "topology";
  dom.alertsSection.hidden = view !== "alerts";
  dom.inventorySection.hidden = view === "topology" || view === "alerts";
}

function exportCsv() {
  const header = "id,role,ip,vlan,latencyMs,uptimePct,status";
  const rows = currentFiltered.map((h) =>
    [h.id, `"${h.role}"`, h.ip, `"${h.vlan}"`, h.latencyMs ?? "", h.uptimePct, h.status].join(",")
  );
  const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "netpulse-inventaire.csv";
  a.click();
  URL.revokeObjectURL(url);
}

async function loadHosts() {
  try {
    const response = await fetch("src/data/hosts.json", { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    allHosts = await response.json();
    populateVlanFilter(allHosts);
    renderKpis(allHosts);
    renderLatencyChart(allHosts);
    renderHealthAndVlans(allHosts);
    renderTopology(allHosts);
    renderAlertsView(allHosts);
    applyFilters();
    dom.lastSync.textContent = `Mis à jour à ${new Date().toLocaleTimeString("fr-FR")}`;
  } catch (err) {
    dom.tbody.innerHTML = `<tr><td colspan="8" class="empty">Erreur de chargement : ${err.message}</td></tr>`;
  }
}

document.querySelectorAll(".nav-item").forEach((btn) => {
  btn.addEventListener("click", () => setView(btn.dataset.view));
});

dom.showAlertsBtn.addEventListener("click", () => setView("alerts"));
dom.statusFilter.addEventListener("change", applyFilters);
dom.vlanFilter.addEventListener("change", applyFilters);
dom.searchInput.addEventListener("input", applyFilters);
dom.sortSelect.addEventListener("change", applyFilters);
dom.refreshBtn.addEventListener("click", loadHosts);
dom.exportBtn.addEventListener("click", exportCsv);
dom.dwClose.addEventListener("click", closeDrawer);
dom.drawerBackdrop.addEventListener("click", closeDrawer);

dom.dwPingBtn.addEventListener("click", () => {
  if (!selectedHost) return;
  dom.dwPingOut.hidden = false;
  if (selectedHost.latencyMs === null) {
    dom.dwPingOut.textContent =
      `PING ${selectedHost.ip} (${selectedHost.id}): 56 data bytes\n` +
      `Request timeout for icmp_seq 0\nRequest timeout for icmp_seq 1\n` +
      `--- ${selectedHost.ip} ping statistics ---\n2 packets transmitted, 0 received, 100% packet loss`;
  } else {
    const base = selectedHost.latencyMs;
    dom.dwPingOut.textContent =
      `PING ${selectedHost.ip} (${selectedHost.id}): 56 data bytes\n` +
      `64 bytes from ${selectedHost.ip}: icmp_seq=1 ttl=64 time=${base.toFixed(1)} ms\n` +
      `64 bytes from ${selectedHost.ip}: icmp_seq=2 ttl=64 time=${(base * 0.96).toFixed(1)} ms\n` +
      `--- ${selectedHost.ip} ping statistics ---\n2 packets transmitted, 2 received, 0% packet loss`;
  }
});

dom.themeBtn.addEventListener("click", () => {
  const html = document.documentElement;
  const next = html.getAttribute("data-theme") === "dark" ? "light" : "dark";
  html.setAttribute("data-theme", next);
  dom.themeLabel.textContent = next === "dark" ? "Mode Clair" : "Mode NOC Sombre";
});

setView("overview");
loadHosts();
