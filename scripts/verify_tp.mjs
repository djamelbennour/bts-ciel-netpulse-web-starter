import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const requiredFiles = [
  "index.html",
  "package.json",
  ".gitignore",
  ".devcontainer/devcontainer.json",
  ".github/workflows/ci.yml",
  ".github/PULL_REQUEST_TEMPLATE.md",
  "src/css/style.css",
  "src/js/metrics.js",
  "src/js/dashboard.js",
  "src/data/hosts.json",
  "tests/metrics.test.mjs",
  "README.md",
];

let failed = 0;

function check(label, ok, detail = "") {
  const tag = ok ? "[OK]" : "[KO]";
  console.log(`${tag} ${label}${detail ? " — " + detail : ""}`);
  if (!ok) failed += 1;
}

console.log("=== Audit de conformite NetPulse Web (BTS CIEL IR) ===");

for (const rel of requiredFiles) {
  const p = path.join(ROOT, rel);
  check(`Presence de ${rel}`, fs.existsSync(p));
}

try {
  const dc = JSON.parse(fs.readFileSync(path.join(ROOT, ".devcontainer/devcontainer.json"), "utf8"));
  check("devcontainer.json valide (JSON + forwardPorts)", Array.isArray(dc.forwardPorts) && dc.forwardPorts.includes(8080));
} catch (err) {
  check("devcontainer.json valide", false, err.message);
}

try {
  const hosts = JSON.parse(fs.readFileSync(path.join(ROOT, "src/data/hosts.json"), "utf8"));
  check("hosts.json valide (>= 6 equipements)", Array.isArray(hosts) && hosts.length >= 6, `${hosts.length} hotes`);
} catch (err) {
  check("hosts.json valide", false, err.message);
}

try {
  execSync("npm test", { cwd: ROOT, stdio: "pipe" });
  check("Suite de tests unitaires (npm test)", true);
} catch (err) {
  check("Suite de tests unitaires (npm test)", false, "echec des tests");
}

if (failed > 0) {
  console.error(`\nResultat : ${failed} controle(s) en echec.`);
  process.exit(1);
}
console.log("\nResultat : Tous les controles sont conformes (100 %).");
