# Indent 1.0.0

Apprendre Python sur son ordinateur, en français ou en anglais. Le parcours propose 40 leçons de quatre exercices, puis un mini-projet à la fin de chacun des dix modules. Le Playground exécute du vrai Python. Aucun compte, service applicatif, suivi d’usage ou modèle d’IA.

[English](#english) · [Rapport de compilation](docs/BUILD_REPORT.md) · [Sécurité](docs/SECURITY.md) · [Distribution native](docs/DESKTOP.md) · [Contribuer](docs/CONTRIBUTING.md)

## Démarrage

Depuis un clone, utiliser Node.js 24 récent ou 26, pnpm 11.25.0 et, pour le desktop, Rust stable avec les [prérequis Tauri](https://v2.tauri.app/start/prerequisites/). Le téléchargement initial des dépendances de développement demande une connexion.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Ouvrir http://127.0.0.1:5173. Pour lancer la version desktop de développement, fermer d'abord ce serveur puis lancer la commande suivante à la racine.

```sh
(cd apps/desktop && pnpm exec tauri dev)
```

## Première session

Choisir FR ou EN en haut, puis 5, 10, 15 ou 20 minutes dans Objectif du jour. Sur petit écran, descendre sous le parcours. Commencer ouvre la première leçon. Essayer l’exemple, répondre, vérifier et continuer. Une erreur donne accès à la solution expliquée. Dans les exercices de code, remplacer les trois tirets bas ou corriger le programme. Ctrl+Entrée ou Cmd+Entrée lance le code. Dans le Playground, saisir une valeur par ligne pour simuler input().

Les brouillons et les résultats restent sur cet appareil. Utiliser Réglages pour exporter un JSON et le conserver en lieu sûr. Le fichier contient le code et les entrées en clair. Importer une sauvegarde affiche un aperçu et demande confirmation, puis déclenche un export préalable. Vérifier la réussite du téléchargement dans le navigateur. Les packs officiels présents sur la cible restent prioritaires lors d’une restauration. Les profils peuvent être transférés manuellement entre plateformes.

## Compiler et tester

```sh
pnpm exec playwright install chromium --only-shell
pnpm lint
pnpm typecheck
pnpm test
pnpm validate
pnpm build
pnpm runner
pnpm solutions
pnpm e2e
node scripts/packs.mjs
pnpm journey
(cd apps/desktop/src-tauri && cargo test --release --locked)
pnpm desktop
```

Les tests Python peuvent prendre plusieurs minutes. Ils démarrent un interpréteur isolé par cas. Les ports de test sont distincts du serveur de développement. `pnpm preview` sert la compilation Web locale. Sur macOS sans Finder interactif, utiliser `CI=true pnpm desktop`.

## Hors ligne et mises à jour

- Le bundle desktop contient Python, la bibliothèque standard, Monaco, les polices et le cours. Lancer l'application depuis le dossier de bundles. Les mises à jour du logiciel nécessitent une nouvelle compilation et un canal signé configuré.
- Le Web de production demande HTTPS ou localhost. Servir tout `apps/web/dist`, y compris les ressources WASM et le service worker. Attendre « Python et éditeur installés » dans Réglages avant de couper le réseau. Installer la PWA via le menu du navigateur si proposé. La commande de développement ne met pas le contenu en cache.
- Les mises à jour Web utilisent un cache versionné. Lorsqu’une version attend, Réglages propose de sauvegarder et recharger. Fermer les autres onglets de l’application avant de changer de version. Le navigateur peut supprimer IndexedDB et les caches. Exporter régulièrement et avant de changer d’adresse, de profil ou de navigateur.
- GitHub Actions prépare les artefacts. Aucune publication automatique. [Procédure Pages et packs](docs/CONTRIBUTING.md). Les vérifications facultatives sur GitHub sont séparées de l'apprentissage local.

## Architecture et licences

Le frontend React partagé dans `apps/web` utilise le routage par fragment et les composants de `packages/ui`. `packages/core` calcule progression et révisions et valide le contenu. `packages/storage` sérialise les écritures vers IndexedDB ou les commandes SQLite de `apps/desktop`. `packages/runner` utilise Pyodide en contexte isolé et reçoit uniquement le code et les entrées. Les packs de `content` sont déclaratifs. Les versions sont verrouillées par pnpm et Cargo.

Code original sous [AGPL-3.0-only](LICENSE). Cours et exemple par les contributeurs d’Indent sous [CC BY-SA 4.0](content/LICENSE). Illustration et icône Indent originales. [Notices des dépendances](apps/web/public/NOTICE.txt). Les instructions et les skills fournis séparément conservent leurs licences respectives.

## English

Indent teaches Python in French and English through 40 lessons and ten projects. Progress, answers and drafts stay on this device. There is no account, tracking, paid API, AI or application server.

Use Node 24 or 26, pnpm 11.25.0 and the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for desktop. Run `pnpm install --frozen-lockfile`, then `pnpm dev` for Web or `pnpm exec tauri dev` from apps/desktop. Select EN in the header, set a daily goal and start. Run Python with Ctrl/Cmd+Enter. Enter one simulated input per line. Review missed and due exercises under Review.

Run `pnpm build` then `pnpm preview` for the offline Web build. Serve the whole apps/web/dist directory over HTTPS or localhost. Wait for the offline confirmation in Settings. Browser storage can be evicted. Export your profile regularly as plain JSON and before changing origins or devices. Import it in Settings after checking the preview. No automatic sync. Desktop includes the runtime and stores the profile in SQLite. Run `pnpm desktop` for local installers. Signed distribution requires maintainer keys. The build, test and release commands above apply to both languages.

Original software is AGPL-3.0-only. Original lessons are CC BY-SA 4.0 by the Indent contributors.
