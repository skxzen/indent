# Indent Desktop

Prérequis de [Tauri 2](https://v2.tauri.app/start/prerequisites/), Rust stable via rustup, Node 24 ou 26 et pnpm du dépôt. Sur macOS, installer les outils Xcode et la chaîne Rust native du processeur. Sur Windows, utiliser MSVC et WebView2. Sur Linux, utiliser WebKitGTK 4.1 et un portail de fichiers XDG. Utiliser un WebView à jour.

Depuis la racine du dépôt, après installation des dépendances du workspace :

```sh
cd apps/desktop
pnpm exec tauri dev
# Après fermeture
cd src-tauri
cargo test --release --locked
cd ..
pnpm exec tauri build
```

La commande racine `pnpm desktop` compile également le Web. Les paquets sont dans `apps/desktop/src-tauri/target/release/bundle/`. Sur un Mac sans session Finder interactive, utiliser `CI=true pnpm desktop` pour éviter la personnalisation graphique du DMG. Pour l’application seule, utiliser `pnpm exec tauri build --bundles app` depuis apps/desktop.

## Données

Le fichier local `indent.sqlite` se trouve dans le dossier de données locales de l’application `org.indent.learn`. Sur macOS, ouvrir `~/Library/Application Support/org.indent.learn/`. La migration transactionnelle 001 utilise user_version, refuse les versions ultérieures et conserve les données lors des mises à jour. Une écriture remplace un seul document JSON sous condition d’égalité exacte avec le précédent. Un conflit signale une modification par une autre instance. Recharger après avoir copié tout brouillon en attente. L’export utilise un dialogue système et un fichier temporaire dans le dossier choisi. Les documents JSON et SQLite restent en clair sur la machine.

Le manifeste de permissions autorise seulement les six commandes d’Indent pour la fenêtre principale locale. Aucun plugin JS de fichiers, de shell ou de mise à jour. Le téléchargement de l’application et sa vérification restent en Rust. Le moteur SQLite est embarqué par [rusqlite](https://docs.rs/rusqlite/latest/rusqlite/). L’icône originale provient de `icon.svg`, générée avec `pnpm exec tauri icon icon.svg -o src-tauri/icons`. Seules les déclinaisons de bureau sont conservées.

## Distribution et signatures

[Guide de mise à jour Tauri](https://v2.tauri.app/plugin/updater/) et [matrice des machines GitHub](https://docs.github.com/en/actions/reference/runners/github-hosted-runners). Le workflow Desktop construit sur Apple Silicon, Intel, Windows x64 et Linux x64. Il dépose uniquement des artefacts Actions. Les builds ordinaires fonctionnent sans clé, avec mises à jour manuelles.

1. Harmoniser la version SemVer du projet, de Cargo.toml, des paquets et de tauri.conf.json. Mettre à jour Cargo.lock et les notes. Ne pas changer l’identifiant d’application.
2. Préparer hors dépôt une paire de signature dédiée au logiciel, par exemple avec `pnpm exec tauri signer generate -w ~/.tauri/indent.key`, une seule fois. Sauvegarder la clé privée hors ligne. Configurer la variable GitHub INDENT_UPDATER_PUBLIC_KEY avec le contenu du .pub et les secrets TAURI_SIGNING_PRIVATE_KEY et TAURI_SIGNING_PRIVATE_KEY_PASSWORD. Conserver cette paire pour les prochaines versions.
3. Depuis une révision de confiance, lancer manuellement Desktop avec signed activé. `node release.mjs configure` construit une surcharge de configuration locale avec la clé publique, la vérification de version signée et le manifeste dans GitHub Releases. `node release.mjs collect` prépare les noms par plateforme et leurs signatures. `node release.mjs manifest` assemble latest.json seulement après les quatre builds. La première installation du canal signé se fait manuellement.
4. Contrôler les artefacts, signatures et mises à jour sur chaque OS. Sous Linux, utiliser AppImage pour la mise à jour intégrée et gérer le DEB par le gestionnaire de paquets. Uniquement après autorisation de publication, joindre latest.json et les fichiers desktop-* décompressés, sans renommer les fichiers, à la release stable vVERSION du même dépôt. Les métadonnées intermédiaires metadata-* ne sont pas distribuées. Éviter qu’une release de cours devienne la dernière version stable du logiciel.
5. Le bouton des réglages lance le contrôle puis le téléchargement avec annulation possible. Après vérification cryptographique, une boîte système demande confirmation. Une annulation abandonne les octets. L’installation redémarre le programme ou passe la main à l’installateur Windows. Aucune action sur le profil.

La signature updater seule ne fournit ni signature Authenticode, ni signature Developer ID et notarisation Apple. Ces certificats et les étapes de confiance OS restent à fournir pour la diffusion publique. Une signature ad hoc locale macOS ne garantit pas l’ouverture après téléchargement. Le workflow ne publie rien et ne dispose pas de droits d’écriture.

## Contrôle macOS indépendant

Depuis la racine, `bash apps/desktop/smoke/test.sh` compile un exécutable de contrôle en mode release, démarre le vrai WKWebView et lit les résultats dans sa base `org.indent.smoke` distincte. Il teste la communication Tauri, le calcul avec entrée, l’absence des accès JS privilégiés testés, l’interruption par délai et le retour à un interpréteur fonctionnel. SQLite CLI et une session graphique macOS sont nécessaires. Ce test n'exerce pas toute l’interface ni le canal signé. Le binaire intermédiaire de test remplace temporairement target/release/indent. Recompiler ensuite le produit avec `pnpm desktop` avant tout usage ou distribution.
