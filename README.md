# NetPulse Web — Projet Fil Rouge Git, GitHub & Codespaces (BTS CIEL IR)

> **Lycée Polyvalent Jean Rostand (Villepinte)** — BTS CIEL Option IR (Informatique et Réseaux)  
> Application Web de supervision d'infrastructure IP (HTML5 / CSS3 / JavaScript ES Modules + Tests Node.js).

## Démarrage rapide dans GitHub Codespaces

1. Sur la page GitHub de votre dépôt, cliquez sur **`<> Code`** → onglet **`Codespaces`** → **`Create codespace on main`**.
2. Patientez 30 à 60 s : l'environnement défini dans `.devcontainer/devcontainer.json` installe automatiquement **Node.js 20**, **Git**, **GitHub CLI (`gh`)** et les extensions VS Code.
3. Lancez l'application Web locale :
   ```bash
   npm start
   ```
   Ouvrez ensuite l'onglet **`PORTS`** (en bas de VS Code) et cliquez sur l'icône **Globe** du port **`8080`** pour prévisualiser *NetPulse Web*.
4. Exécutez la suite de tests unitaires :
   ```bash
   npm test
   ```

## Architecture du dépôt

```text
.
├── .devcontainer/devcontainer.json      # Configuration conteneur GitHub Codespaces
├── .github/
│   ├── workflows/ci.yml                 # Pipeline CI/CD (Tests + GitHub Pages)
│   ├── PULL_REQUEST_TEMPLATE.md         # Modèle de Pull Request obligatoire
│   └── ISSUE_TEMPLATE/                  # Modèles d'Issues (Bug & Feature)
├── index.html                           # Interface HTML5 de supervision
├── src/
│   ├── css/style.css                    # Feuille de style responsive
│   ├── data/hosts.json                  # Inventaire JSON des 8 équipements supervisés
│   └── js/
│       ├── metrics.js                   # Fonctions pures (SLA, latence, alertes)
│       └── dashboard.js                 # Rendu DOM et filtrage temps réel
├── tests/metrics.test.mjs               # Tests unitaires natifs Node.js (node:test)
└── scripts/
    ├── serve.mjs                        # Serveur HTTP statique port 8080 (zéro dépendance)
    ├── check_env.sh                     # Diagnostic Codespaces & Git
    ├── setup_tp03_panne.sh              # Générateur d'incident contrôlé (TP03)
    ├── setup_tp05_conflit.sh            # Générateur de conflit 2 branches (TP05)
    └── verify_tp.mjs                    # Audit automatique de conformité
```

## Règles d'hygiène Codespaces & Git (À respecter à chaque séance)

* **Quota Codespaces** : en fin de séance, **toujours arrêter votre Codespace** (`Ctrl+Shift+P` → `Codespaces: Stop Current Codespace`) après avoir fait `git push`.
* **Secrets** : ne jamais commiter de fichier `.env`, clé privée ou mot de passe (`.gitignore` actif).
* **Commits propres** : utiliser des messages explicites préfixés (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
