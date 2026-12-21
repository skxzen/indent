# Indent 1.0.0 — rapport de développement local

Le dossier initial comportait AGENTS.md, PROMPT.md et des skills, sans historique Git. Le nom MASTER_PROMPT_INDENT.md était absent. Le document lu et appliqué est PROMPT.md, titré « MASTER PROMPT — INDENT 1.0 ». Initialisation locale de main, sans commit, dépôt distant, publication ni changement des instructions fournies.

## Livrables

| Suivi | Résultat et preuve |
| --- | --- |
| I1 | Profil local, aucun compte, service applicatif, CDN ou télémétrie. Réseau coupé pendant le parcours Chromium. Aucune publication GitHub. |
| L1 | apps/web/main.tsx, packages/ui et packages/runner. Apprentissage, saisie Monaco, exécution Pyodide, correction, arrêt et reprise. apps/desktop/src-tauri et packages/storage pour SQLite et IndexedDB. |
| L2 | content/python.json contient 40 leçons de quatre exercices et dix projets. 26 choix simples, 14 multiples, 40 prédictions, 7 remises en ordre, 21 textes à trous, 12 débogages et 50 écritures libres, projets compris. Français et anglais. |
| L3 | packages/core, packages/ui/Reports.tsx et Settings.tsx. XP, série, objectifs, défi, révisions, succès, statistiques, export, restauration, packs et mises à jour. content/community.json et scripts/sign.mjs. |
| L4 | scripts/runner.mjs, solutions.mjs, e2e.mjs, packs.mjs et journey.mjs. Tests embarqués dans le cœur et le code Rust. Captures locales sous .ui-review. |
| L5 | apps/web/dist, apps/desktop/src-tauri/target/release/bundle/macos/Indent.app et bundle/dmg. Archives prêtes dans artifacts avec SHA256SUMS. Workflows check.yml et desktop.yml préparés. README bilingue, CHANGELOG, licences, notices, guides DESKTOP, SECURITY et CONTRIBUTING. |

## Vérifications réellement effectuées

Machine macOS ARM64, Node 26.13.0, pnpm 11.25.0, Rust stable natif dans apps/desktop. Aucune installation globale de skill. Dépendances du produit locales au workspace, Chromium Playwright pour les tests. Les commandes partent de la racine sauf mention contraire.

| Commande ou contrôle | Résultat |
| --- | --- |
| pnpm install --frozen-lockfile | Réussi, sept projets workspace racine incluse. |
| pnpm typecheck et pnpm lint | Réussis. TypeScript strict et ESLint sur les packages et entrées d’interface. |
| pnpm test | 5 tests réussis. XP, dates civiles et changements d’heure, révision, prérequis, import invalide, intégrité, retour arrière et stabilité du défi. |
| pnpm validate | 50 étapes, 170 activités. Schémas et contraintes, IDs et références, réponses et contre-exemples, pack communautaire. |
| pnpm solutions | 273 cas Chromium réussis. 50 exemples, 40 prédictions, 7 programmes réordonnés, 164 cas exécutables et 12 programmes à réparer rejetés. Exécution de référence effectuée avant ajout des métadonnées de difficulté et d’objectif. Les programmes et oracles sont inchangés. Concurrence réduite ensuite dans le script pour limiter la charge WASM. |
| pnpm runner | Réussi sur Chromium. Entrées, sortie Unicode, exceptions, arrêt, délai, reprise, FS éphémère, restrictions JS, messages et sonde réseau/stockage. Voir SECURITY.md. |
| pnpm dev et pnpm build | Serveur testé sur 127.0.0.1:5173, production compilée. Avertissements de taille de chunks et directives use client des bibliothèques. Monaco est chargé à la demande et précaché. |
| pnpm journey | Les 170 activités et les 10 modules ont été parcourus dans Chromium après coupure réseau. 3 200 XP après rechargement. Ce parcours a démarré avant les derniers ajustements du défi et des brouillons. Le scénario court et les tests unitaires ont été rejoués après ces changements. |
| pnpm e2e | Réussi hors ligne sur la compilation Web finale. Choix de l’objectif, erreur et indice, réponse persistée, clavier, trois leçons, sept types, solution alternative, Playground, réglages, FR/EN, sauvegarde, pack, restauration, révision le lendemain, import invalide, annulation et reset. Aucune erreur de console détectée. |
| Vite preview et Playwright sous /indent/ | Sur 360 px, rechargement hors connexion, ouverture de Monaco puis exécution de Hello, Python! réussis. |
| node scripts/packs.mjs | Refus de la signature après altération, installation, rechargement et retour arrière avec 10 XP conservés. Réponse HTTP de test interceptée, clé éphémère. Aucun téléchargement de release publique. |
| cargo test --release --locked et cargo check --release --locked dans apps/desktop/src-tauri | 3 tests réussis et contrôle réussi. SQLite, migration, réouverture, conflits et hôtes de mise à jour. |
| bash apps/desktop/smoke/test.sh | Deux contrôles WKWebView sur profil de test séparé. Entrée, résultat 42, contrôle du pont JS, délai et reprise avec 123. Le binaire intermédiaire de contrôle a ensuite été remplacé par le produit. |
| CI=true pnpm desktop | Deux compilations de bundles réussies. Le premier bundle a été ouvert sur Mac, Monaco chargé et Hello, Python! observé dans la console du Playground. Recompilation après les derniers ajustements de progression et de restauration. Le test local peut avoir ajouté quelques secondes au temps actif, aucun exercice n’a été validé dans le profil natif. |
| hdiutil verify, unzip -tq et shasum -a 256 -c SHA256SUMS | DMG, archive Web et empreintes valides. file identifie ARM64. codesign indique une signature ad hoc du linker, sans identité de distribution. |

## Revue et outils

Ponytail a guidé le choix du profil transactionnel unique et des API de plateforme. brief-to-done a servi au suivi I1 et L1–L5. token-optimizer a orienté les explorations parallèles du runner, du contenu et du natif. ui-design-review a servi pour l’écran pilote du parcours et la revue finale. ponytail-review a guidé la revue des écritures, de la sécurité et des tests avec un profil individuel local. Les skills de création de jeux, de présentation ou d’animation vidéo ne convenaient pas à cette application. Inspection native via Computer Use et tests Web via Playwright. Pas de dépôt distant à manipuler via MCP GitHub.

Écrans inspectés à 1440×900 et 390×844, contrôle intermédiaire à 1024×768 et test à 360 px. Parcours, leçon, éditeur, Playground, révision, succès, statistiques, options et thème clair. Les règles issues du pilote sont une grille à colonnes réductibles, des textes libres de revenir à la ligne, une protection du contraste sur le paysage et des commandes mobiles agrandies. Correction du chemin de police, du contraste mobile, de la taille du sélecteur et de la bordure active. Rapport de l’audit du parcours dans .ui-review/final/report.md après défilement à 0, 50 et 100 % avec réduction des animations. Aucun S1 ou S2. Quatre S3, dont trois écarts de 2 à 4 px et un passage sous la barre fixe en cours de défilement. La suite du défilement rend le texte accessible. Pas d’audit exhaustif avec lecteur d’écran ou appareil tactile physique.

Corrections vérifiées pendant l’intégration. Le précache des ressources statiques tient compte du serveur qui renvoie Vary Origin. L’exécution au clavier lit directement la valeur de Monaco. Le test de parcours colle le texte multiligne via un événement de presse-papiers pour éviter l’indentation automatique d’une saisie simulée. La restauration attend l’écriture avant de remplacer le profil affiché.

Documentation consultée pour [Vite](https://vite.dev/guide/), [React](https://react.dev/versions), [HashRouter](https://reactrouter.com/api/declarative-routers/HashRouter), [Monaco](https://github.com/microsoft/monaco-editor), [Tauri](https://v2.tauri.app/plugin/updater/), [Pyodide](https://pyodide.org/en/stable/usage/api/js-api.html), [Cache](https://developer.mozilla.org/en-US/docs/Web/API/Cache/match) et [Web Crypto](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/verify). L’URL d’archive Pyodide 0.29.5 a renvoyé 404. La référence stable est plus récente que la version épinglée. Les tests fonctionnels portent sur la version installée.

## Limites de diffusion

- Le DMG est un build local sans certificat Developer ID, notarisation Apple ni signature updater de diffusion. Le dépôt ne fournit aucune clé publique de production. Les canaux signés doivent être configurés puis testés avec les clés du mainteneur avant publication. Voir DESKTOP.md et CONTRIBUTING.md.
- macOS Intel, Windows, Linux, Safari et Firefox hors WebView restent non vérifiés. Les workflows GitHub Actions ont été écrits sans être déclenchés. La première commande sur chaque hôte cible après installation est pnpm desktop. Refaire les tests d’isolation sur chaque WebView. Aucune garantie de quota mémoire dur.
- Pas de test réseau contre GitHub Releases ou Pages, de mise à jour binaire réelle ni de mise à niveau d’une PWA déjà déployée. L’installation via le menu système du navigateur n’a pas été vérifiée. Le cache local et son usage sans réseau ont été validés. Les notices embarquées sont à revoir pour chaque plateforme de distribution.
- Validation pédagogique par schémas, exemples, sorties observées et parcours automatique. Les jeux de tests ne démontrent pas la correction universelle ni le recours à une structure Python précise. Aucun audit humain complet de la traduction ni essai avec un groupe de débutants.
