# Exécution Python locale

Le client lit cinq ressources embarquées dans `python/0.29.5/` (voir
`scripts/assets.mjs`). Aucune donnée de profil ne part vers le moteur.
Chaque appel crée une iframe `srcdoc` avec `sandbox="allow-scripts"`,
sans origine commune. Son contenu fixe est autorisé par empreinte SHA-256.
Le code Python et les entrées sont des données clonées, jamais interpolées
dans le HTML ou le JavaScript. Un canal MessageChannel privé, à usage
unique, limite les réponses à deux chaînes bornées. L'application n'écoute
aucune commande de ce contexte et ne doit jamais exécuter ses sorties.

L'iframe crée un Worker blob dédié sans DOM. La CSP héritée interdit les
connexions, y compris vers l'origine de l'application, et les scripts
externes. Le chargement WASM reste autorisé. Les URL en offline.invalid
sont des identifiants internes que le chargeur résout en mémoire.
Le module js de Pyodide reçoit un objet sans prototype ni propriétés.
Cette précaution seule ne constitue aucune garantie. La frontière repose
sur l'origine opaque, les restrictions du navigateur et l'absence de pont
natif dans le Worker. Ne jamais donner de capacité Tauri à une iframe ni
ouvrir une commande générique d'évaluation. Les oracles restent consultables
et les résultats manipulables localement. Aucune protection anti-triche.

Chaque correction repart avec son propre système de fichiers en mémoire.
Le Worker est terminé à sa réponse. En cas d'arrêt ou dépassement du délai,
le parent détruit son document propriétaire et ferme le canal. Délai de
chargement initial des ressources 30 s, puis 3 s par défaut incluant le
démarrage de l'interpréteur, 10 s maximum. Limites en unités UTF-16 de
32 768 pour le code, 16 384 pour stdin (256 lignes de 1 024 maximum),
8 000 pour stdout et stderr combinés plus diagnostic de dépassement.
Un programme hostile peut saturer mémoire ou processeur avant son arrêt.
Aucun quota mémoire dur ni protection contre une faille du navigateur.

## Vérification

Exécuter `node scripts/assets.mjs && node scripts/runner.mjs` après
installation de Chromium pour Playwright. Le test démarre Vite sur la
boucle locale et vérifie aussi les droits d'un Worker instrumenté en
remplaçant son seul programme par une sonde JavaScript. Le rejet CSP
de la requête XHR locale est attendu. Refaire ces contrôles sur chaque
WebView cible avant diffusion. En cas de CSP incompatible, le moteur
ne doit pas être déplacé dans le contexte principal. Un changement de
`packages/runner/frame.js`, même d'espaces, exige de mettre à jour les
empreintes des CSP et du test.

Références : [Pyodide](https://pyodide.org/en/stable/usage/api/js-api.html),
[Worker CSP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/worker-src).
