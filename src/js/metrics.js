/**
 * NetPulse Web — Module de calcul des metriques de supervision reseau.
 * Fonctions pures (ESM) testees unitairement via Node.js (`npm test`).
 */

export const LATENCY_ALERT_THRESHOLD_MS = 25;

/**
 * Calcule le taux de disponibilite global (%) : hotes UP ou DEGRADED / total.
 * @param {Array<{status: string}>} hosts
 * @returns {number} Pourcentage arrondi a 1 decimale (0 si liste vide)
 */
export function computeAvailability(hosts) {
  if (!Array.isArray(hosts) || hosts.length === 0) {
    return 0;
  }
  const reachable = hosts.filter((h) => h.status === "UP" || h.status === "DEGRADED").length;
  return Number(((reachable / hosts.length) * 100).toFixed(1));
}

/**
 * Calcule la latence moyenne (ms) des hotes repondants (latencyMs numerique >= 0).
 * @param {Array<{latencyMs: number|null}>} hosts
 * @returns {number} Moyenne en ms arrondie a 1 decimale (0 si aucun hote repondant)
 */
export function computeAverageLatency(hosts) {
  if (!Array.isArray(hosts)) {
    return 0;
  }
  const values = hosts
    .map((h) => h.latencyMs)
    .filter((v) => typeof v === "number" && Number.isFinite(v) && v >= 0);
  if (values.length === 0) {
    return 0;
  }
  const sum = values.reduce((acc, v) => acc + v, 0);
  return Number((sum / values.length).toFixed(1));
}

/**
 * Filtre les equipements par statut et mot-cle (nom, IP ou VLAN).
 * @param {Array<object>} hosts
 * @param {string} statusFilter - "ALL" | "UP" | "DEGRADED" | "DOWN"
 * @param {string} query - Chaine de recherche libre
 * @returns {Array<object>}
 */
export function filterHosts(hosts, statusFilter = "ALL", query = "") {
  if (!Array.isArray(hosts)) {
    return [];
  }
  const q = String(query || "").trim().toLowerCase();
  return hosts.filter((h) => {
    const matchStatus = statusFilter === "ALL" || h.status === statusFilter;
    const matchQuery =
      q === "" ||
      String(h.id).toLowerCase().includes(q) ||
      String(h.ip).toLowerCase().includes(q) ||
      String(h.vlan).toLowerCase().includes(q) ||
      String(h.role).toLowerCase().includes(q);
    return matchStatus && matchQuery;
  });
}

/**
 * Retourne la liste des equipements en alerte critique (DOWN ou latence > seuil).
 * @param {Array<{status: string, latencyMs: number|null}>} hosts
 * @param {number} thresholdMs
 * @returns {Array<object>}
 */
export function getCriticalAlerts(hosts, thresholdMs = LATENCY_ALERT_THRESHOLD_MS) {
  if (!Array.isArray(hosts)) {
    return [];
  }
  return hosts.filter(
    (h) => h.status === "DOWN" || (typeof h.latencyMs === "number" && h.latencyMs > thresholdMs)
  );
}

/**
 * Formate une valeur de latence pour l'affichage dans le tableau Web.
 * @param {number|null} latencyMs
 * @returns {string}
 */
export function formatLatency(latencyMs) {
  if (typeof latencyMs !== "number" || !Number.isFinite(latencyMs)) {
    return "Timeout";
  }
  return `${latencyMs.toFixed(1)} ms`;
}
