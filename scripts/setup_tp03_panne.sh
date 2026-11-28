#!/usr/bin/env bash
# Script pedagogique TP03 — Cree un scenario d'incident reproductible
# (1 commit defectueux + 1 modification non commitee) sur une branche de test.
set -euo pipefail

BRANCH="lab/tp03-incident"
git switch -c "$BRANCH" 2>/dev/null || git switch "$BRANCH"

# 1. Commit defectueux : inverse le seuil d'alerte a 250 ms (casse les tests)
sed -i 's/LATENCY_ALERT_THRESHOLD_MS = 25;/LATENCY_ALERT_THRESHOLD_MS = 250;/' src/js/metrics.js
git add src/js/metrics.js
git commit -m "chore(lab): modification accidentelle du seuil de latence"

# 2. Modification non indexee dans le Working Tree
printf "\n/* Note temporaire non commitee TP03 */\n" >> src/css/style.css

echo "[TP03] Scenario d'incident pret sur la branche '$BRANCH'."
echo "Lancez 'git status', 'git log --oneline -n 3' et 'npm test' pour diagnostiquer."
