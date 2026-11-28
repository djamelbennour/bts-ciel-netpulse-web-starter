#!/usr/bin/env bash
# Script pedagogique TP05 — Cree 2 branches divergentes modifiant les memes lignes
# pour provoquer un vrai conflit de fusion a resoudre dans VS Code / Codespaces.
set -euo pipefail

BASE_BRANCH=$(git branch --show-current)

git switch -c feature/seuil-strict "$BASE_BRANCH"
sed -i 's/LATENCY_ALERT_THRESHOLD_MS = 25;/LATENCY_ALERT_THRESHOLD_MS = 15;/' src/js/metrics.js
sed -i 's/--blue: #1d63b8;/--blue: #0f766e;/' src/css/style.css
git add src/js/metrics.js src/css/style.css
git commit -m "feat(alertes): abaissement du seuil de latence a 15 ms et theme teal"

git switch "$BASE_BRANCH"
git switch -c hotfix/seuil-wan "$BASE_BRANCH"
sed -i 's/LATENCY_ALERT_THRESHOLD_MS = 25;/LATENCY_ALERT_THRESHOLD_MS = 20;/' src/js/metrics.js
sed -i 's/--blue: #1d63b8;/--blue: #1d4ed8;/' src/css/style.css
git add src/js/metrics.js src/css/style.css
git commit -m "fix(wan): ajustement seuil latence WAN a 20 ms et bleu contraste"

echo "[TP05] Branches 'feature/seuil-strict' et 'hotfix/seuil-wan' creees."
echo "Tentez 'git merge feature/seuil-strict' depuis 'hotfix/seuil-wan' pour declencher le conflit."
