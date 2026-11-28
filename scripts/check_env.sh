#!/usr/bin/env bash
set -euo pipefail

echo "============================================================"
echo "  BTS CIEL IR — Verification environnement Codespaces / Git"
echo "============================================================"
echo "OS        : $(uname -srm)"
echo "Repertoire: $(pwd)"
echo "Git       : $(git --version 2>/dev/null || echo 'ABSENT')"
echo "Node.js   : $(node --version 2>/dev/null || echo 'ABSENT')"
echo "npm       : $(npm --version 2>/dev/null || echo 'ABSENT')"
echo "GitHub CLI: $(gh --version 2>/dev/null | head -n 1 || echo 'ABSENT')"
echo "------------------------------------------------------------"
echo "git user.name  : $(git config user.name || echo '[NON CONFIGURE]')"
echo "git user.email : $(git config user.email || echo '[NON CONFIGURE]')"
if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  echo "Branche active : $(git branch --show-current)"
  echo "Dernier commit : $(git log -1 --oneline 2>/dev/null || echo 'aucun commit')"
fi
echo "============================================================"
