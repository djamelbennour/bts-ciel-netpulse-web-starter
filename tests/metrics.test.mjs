import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  LATENCY_ALERT_THRESHOLD_MS,
  computeAvailability,
  computeAverageLatency,
  filterHosts,
  formatLatency,
  getCriticalAlerts,
} from "../src/js/metrics.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const hostsPath = path.resolve(__dirname, "../src/data/hosts.json");
const hosts = JSON.parse(fs.readFileSync(hostsPath, "utf8"));

test("hosts.json contient 8 equipements valides", () => {
  assert.equal(Array.isArray(hosts), true);
  assert.equal(hosts.length, 8);
});

test("computeAvailability calcule 87.5 % sur l'inventaire nominal (7/8 joignables)", () => {
  assert.equal(computeAvailability(hosts), 87.5);
  assert.equal(computeAvailability([]), 0);
});

test("computeAverageLatency ignore les hotes DOWN (latencyMs=null)", () => {
  // Somme des 7 hotes repondants : 1.2 + 2.4 + 0.9 + 1.8 + 6.5 + 3.1 + 31.4 = 47.3 / 7 = 6.757 -> 6.8 ms
  assert.equal(computeAverageLatency(hosts), 6.8);
  assert.equal(computeAverageLatency([{ latencyMs: null }]), 0);
});

test("filterHosts filtre par statut et par mot-cle insensible a la casse", () => {
  const downHosts = filterHosts(hosts, "DOWN", "");
  assert.equal(downHosts.length, 1);
  assert.equal(downHosts[0].id, "AP-WIFI-03");

  const dmzHosts = filterHosts(hosts, "ALL", "dmz");
  assert.equal(dmzHosts.length, 2);
});

test("getCriticalAlerts detecte les hotes DOWN et latence > 25 ms", () => {
  assert.equal(LATENCY_ALERT_THRESHOLD_MS, 25);
  const alerts = getCriticalAlerts(hosts);
  assert.equal(alerts.length, 2);
  const ids = alerts.map((h) => h.id).sort();
  assert.deepEqual(ids, ["AP-WIFI-03", "SRV-DB-01"]);
});

test("formatLatency formate proprement les valeurs numeriques et Timeout", () => {
  assert.equal(formatLatency(1.2), "1.2 ms");
  assert.equal(formatLatency(null), "Timeout");
});
