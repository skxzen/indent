# Maintenir Indent

## Cours

Le schéma exécutable est dans `packages/core/index.ts`. Partir de `content/community.json`. Le format 1 contient un identifiant, une version majeure.mineure.correctif, les langues fr et en et des modules ordonnés. Chaque leçon définit un titre, une introduction, un exemple Python, des prérequis, un indicateur de projet et des exercices. Les prérequis ne peuvent viser que des leçons antérieures. Conserver les identifiants entre versions. Un pack communautaire a un identifiant propre de 15 caractères au plus. Les identifiants internes sont préfixés lors de l’installation et doivent tenir dans 63 caractères après cette opération.

Chaque exercice possède une difficulté de 1 à 3, un objectif, une consigne bilingue, deux indices progressifs ou plus, un corrigé expliqué, un starter, des options, une solution et des tests. Les textes localisés ont deux clés fr et en. Ne pas mettre de HTML actif ni de JavaScript. Les tests sont des données. Le Python d’un cours ne tourne que sur action de l’apprenant.

| Type | Convention |
| --- | --- |
| single, multi | Indices d’options à partir de zéro, séparés par des virgules. Ordre indifférent en choix multiple. |
| predict | Le starter est le programme à lire. La solution contient la sortie attendue. |
| order | La solution est une permutation de tous les indices. Expliciter les dépendances pour éviter les ordres ambigus. |
| gap, bug, code | Programme de référence complet. Pour gap, marquer la zone par trois tirets bas. Les cas input et out testent le comportement sur plusieurs entrées quand il varie. |

La comparaison ignore les blancs aux extrémités de la sortie complète. Un oracle fini ne démontre ni l'algorithme employé ni la correction générale. Donner des cas discriminants, tester les bornes et les erreurs. Chaque appel repart d'un système de fichiers vierge. Ne jamais utiliser un interpréteur hôte pour les soumissions. Les corrections sans code utilisent les réponses déclarées. Une leçon rapporte son bonus lorsque tous ses exercices ont été réussis.

Lancer `pnpm validate`, `pnpm build`, `pnpm solutions`, `pnpm e2e` puis `pnpm journey`. Le dernier contrôle suit tout le parcours hors ligne et vérifie le total XP. Lors d'un changement du nombre d'étapes, mettre aussi à jour ses assertions. Conserver les expressions de test en accord avec les deux langues. Le fichier communautaire de démonstration est une adaptation de la première leçon, régénérable avec `pnpm validate --example`.

## Packs officiels

Le fichier pack.json est un manifeste autonome. Son champ payload est le JSON signé, avec le numéro de moteur 1 et le cours versionné. La signature Ed25519 couvre directement tous les octets UTF-8 du contenu. L’interface vérifie la signature avec la clé publique compilée, la structure, les références, les IDs et la progression de version avant d’offrir l’installation. Le profil est écrit en une transaction avec une copie du pack précédent. Un refus, une indisponibilité réseau ou une signature invalide laisse l’installation courante intacte. Retour manuel depuis Réglages après une mise à jour. Un seul pack communautaire est installé à la fois, ses résultats sont conservés par identifiants.

1. Incrémenter la version du cours. Exécuter les contrôles ci-dessus.
2. Fournir hors du dépôt une clé privée Ed25519 PEM réservée au contenu. Exécuter `INDENT_PACK_KEY=/chemin/prive.pem node scripts/sign.mjs`. La sortie indique la clé **publique** brute en base64. Ne jamais mettre une clé privée dans une variable VITE.
3. Définir VITE_PACK_KEY et VITE_PACK_URL avant la compilation Web et desktop ou dans les variables du dépôt pour la CI. Utiliser une URL HTTPS GitHub Pages dédiée à pack.json, accessible en CORS pour les WebView. Le canal reste absent sans configuration. La vérification est manuelle. Le moteur fonctionne sans réseau.
4. Après autorisation, joindre pack.json à une release de contenu puis héberger le même fichier sur GitHub Pages. Les téléchargements directs depuis github.com peuvent échouer en CORS. Ne pas remplacer le manifeste du logiciel. Une clé de confiance différente nécessite une recompilation.
5. Le test `node scripts/packs.mjs` emploie une paire éphémère locale et intercepte l’URL de test dans Chromium. Il teste la vérification réelle, la persistance et le retour arrière, sans contacter GitHub.

## Diffusion statique

Le workflow check.yml crée un artefact Pages avec accès au dépôt en lecture seule. Après accord explicite, configurer Pages sur GitHub Actions et ajouter un job protégé utilisant actions/deploy-pages avec les droits pages:write et id-token:write. Réserver ce job aux révisions approuvées. Le dossier à diffuser est apps/web/dist et non dist-native. Le chemin de base relatif et les routes après # permettent de servir le site sous un sous-dossier. Conserver les bons types MIME pour JS et WASM. Ne jamais déposer de sauvegardes ni de clés dans le site. Vérifier en ligne le premier chargement, puis hors connexion le rechargement et une exécution réelle.

Pour le desktop, voir [DESKTOP.md](DESKTOP.md). Avant distribution, contrôler les notices de chaque cible, les licences des bibliothèques liées et les obligations de fourniture du code source. Le fichier NOTICE.txt regroupe les notices npm disponibles et l’inventaire Cargo du Mac ARM. Régénérer avec `node scripts/notices.mjs aarch64-apple-darwin` en adaptant la cible. Les licences du code et du cours sont dans les deux fichiers LICENSE.
