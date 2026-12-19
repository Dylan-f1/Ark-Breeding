# Audit de sécurité

- **Date** : 18/12/2026
- **Branche** : `fix/ENF-02-securite` (base : `5900419`)
- **Exigences visées** : ENF-02, EF-01, EF-04, EF-17, EF-20, EF-23 à EF-26, EF-28, risque R-05

## Méthode

1. Lecture complète du code de l'API (`apps/api/src` : connexion Discord, sessions, routes,
   tribus, comptes, schéma et migrations D1) et des schémas zod de `packages/core`.
2. Recherche dans le front (`apps/web/app`) : `dangerouslySetInnerHTML`, `innerHTML`, `eval`,
   liens `target="_blank"`, origines externes (images, polices, `fetch`), formulaires.
3. Build du front puis lecture du HTML pré-rendu : scripts inline et attributs `style`, pour
   savoir ce qu'une Content-Security-Policy peut interdire sans casser le site.
4. Historique Git : `git log --all -p` filtré sur des motifs de secrets (`SECRET=`, clés privées,
   jetons GitHub, OpenAI, AWS), et liste de tous les fichiers ajoutés un jour (`.dev.vars`,
   `.env`, `.pem`…).
5. `npm audit --omit=dev`, puis `npm audit`.
6. Workflow GitHub Actions (`.github/workflows/deploy.yml`).

Non fait : aucun test dans un navigateur (pas de serveur lancé), aucun test contre la base
(les tests e2e demandent `npm run dev`), aucun appel à Cloudflare.

## Constats

Gravité : critique, élevée, moyenne, faible, information. Les numéros de ligne renvoient au code
**avant** correction, sauf mention contraire.

Aucun constat critique ni élevé dans le code du site. Les deux seules alertes critiques ou
élevées de `npm audit` portent sur des outils de développement ou sur du rendu serveur que le site
n'utilise pas (S-11, S-12).

| # | Gravité | Constat | Où | Scénario d'attaque | Correction | Statut |
| --- | --- | --- | --- | --- | --- | --- |
| S-01 | Moyenne (défense en profondeur) | La protection CSRF repose sur le seul cookie `SameSite=Lax`. L'API lit le JSON sans regarder le `Content-Type`, donc un `POST` « simple » (`text/plain`, sans pré-vérification CORS) est accepté. Seule une origine du même site peut s'en servir, puisque le cookie Lax n'est pas envoyé depuis un autre site. Aujourd'hui, ce serait un autre Worker sous `df-dev.workers.dev`, demain un sous-domaine du futur domaine. `PUT`, `PATCH` et `DELETE` déclenchent toujours une pré-vérification CORS, à laquelle l'API ne répond pas : ils ne sont pas exposés. | `apps/api/src/validation.ts:9`, `apps/api/src/index.ts:18` | Le propriétaire d'une tribu ouvre une page d'un site voisin. Cette page poste `{"userId":"<attaquant>"}` en `text/plain` sur `POST /api/tribes/current/transfer`, et la tribu passe à l'attaquant s'il en est membre (EF-24). Variantes : `POST /api/tribes/join` (adhésion forcée), `POST /api/creatures/delete`. | Middleware `csrfProtection` sur toute l'API : pour POST, PUT, PATCH, DELETE, `Sec-Fetch-Site` doit valoir `same-origin`. Sans cet en-tête, `Origin` doit être l'origine de l'API. Sans aucun des deux (curl, tests e2e), la requête passe : un client hors navigateur n'a pas le cookie d'un joueur. Refus : 403 `cross_site_request`. | Corrigé : `apps/api/src/security.ts`, tests `apps/api/test/security.test.ts` |
| S-02 | Moyenne | Pas d'en-têtes de sécurité sur les réponses de l'API : `_headers` ne couvre pas `/api/*`, où le Worker répond en premier. Pas de HSTS, ni sur l'API ni sur les pages. | `apps/web/public/_headers:1-5`, `apps/api/wrangler.jsonc:14` | Premier accès en `http://` sur un réseau hostile (wifi public) : la page peut être interceptée avant la redirection HTTPS. Une réponse JSON peut être affichée dans un cadre ou interprétée selon un type deviné. | `secureHeaders` de Hono (intégré, aucune dépendance) sur l'API : `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, CSP `default-src 'none'; frame-ancestors 'none'`, `Cross-Origin-Resource-Policy: same-origin`, HSTS 1 an **sans** `includeSubDomains`. `Cache-Control: no-store` sur les réponses de l'API qui n'en ont pas. HSTS (1 an, sans sous-domaines) et `Permissions-Policy` ajoutés à `_headers`. | Corrigé, testé (en-têtes de l'API) |
| S-03 | Moyenne | La Content-Security-Policy des pages se limite à `frame-ancestors 'none'`. | `apps/web/public/_headers:5` | Si une faille XSS apparaît un jour, rien ne bloque un `<script src="https://evil…">`, un `<base href>` détourné ou un `<object>`. | Imposé dès maintenant, sans risque de casse : `object-src 'none'; base-uri 'self'` en plus de `frame-ancestors 'none'`. Politique complète en **Report-Only** (voir « À valider »). Le HTML pré-rendu contient des scripts inline (contexte et démarrage de React Router) et des attributs `style`, d'où `'unsafe-inline'` pour les scripts et les styles. Une CSP stricte `script-src 'self'` empêcherait l'hydratation, et des empreintes par page ne tiennent pas dans un `_headers` statique. | Partiellement corrigé, le reste attend Dylan |
| S-04 | Moyenne | Hono 4.13.13 est touché par 5 avis, dont GHSA-h7mg-cq63-vhpq : le routeur peut sauter un middleware générique pour certaines routes et pour un chemin contenant un saut de ligne encodé. Le site utilise exactement ce motif (`.use(requireUser)` dans les sous-applications, middlewares globaux). | `apps/api/package.json:21` | Un chemin forgé saute `sessionMiddleware` ou `requireUser`. Les routes lisent `c.get("user")!` : le résultat est une erreur 500, pas un accès aux données. En revanche, les nouveaux middlewares (S-01, S-08) pourraient être sautés eux aussi. | Mise à jour de correctif dans la même version majeure : `npm install hono@^4.13.16 -w @ark-breeding/api`. | **Laissé** : les installations npm sont refusées par les permissions de cette session. Commande à lancer par Dylan (modifie `package-lock.json`). L'avis n'a pas pu être lu (accès web refusé), donc je n'ai pas tenté de contournement par un autre routeur. Un test de non-régression envoie 5 chemins avec un saut de ligne encodé (`%0A`, `%0D`, `%E2%80%A8`) : tous répondent 401 ou 404 sans session. C'est un signe rassurant, pas une preuve. |
| S-05 | Moyenne | Aucune limitation du nombre de requêtes, et aucun plafond par joueur : tribus, serveurs partagés, minuteurs et créatures se créent sans limite. | `apps/api/src/routes/tribes.ts:78`, `servers.ts:45`, `timers.ts:43`, `creatures.ts:43` | Un compte Discord jetable boucle sur `POST /api/tribes` ou `POST /api/creatures`. Il épuise les 100 000 requêtes par jour de l'offre gratuite (ENF-06) et remplit D1 : le site tombe pour tout le monde. | Au choix : une règle de limitation Cloudflare (WAF, tableau de bord, une règle offerte), le binding « Rate Limiting » des Workers (`wrangler.jsonc`), ou des plafonds par joueur (par exemple 20 tribus, 5 serveurs publiés). | **Laissé** : changement d'infrastructure ou de comportement, voir « À valider ». |
| S-06 | Moyenne | Dans le déploiement, `CLOUDFLARE_API_TOKEN` est défini pour tout le job : `npm ci` (scripts d'installation de toutes les dépendances) et le serveur de dev lancé pour les tests e2e y ont accès. | `.github/workflows/deploy.yml:19-23` | Une dépendance compromise (attaque sur la chaîne d'approvisionnement) lit la variable pendant `npm ci` et prend le contrôle du compte Cloudflare : Worker, base D1. | Le jeton et l'identifiant de compte ne sont plus donnés qu'aux deux étapes qui en ont besoin (migrations distantes, déploiement), avec `VITE_SITE_URL` pour le build. | Corrigé. Pas de test automatique possible : le prochain déploiement le vérifiera. Les tests e2e tournent en local et n'utilisaient pas le jeton (commentaire du workflow). |
| S-07 | Faible | Aucune taille maximale de corps de requête. | `apps/api/src/validation.ts:9` | Un corps JSON de plusieurs dizaines de Mo est lu et analysé en entier avant la validation zod : temps CPU et mémoire du Worker gaspillés. | `bodyLimit` de Hono (intégré) : 1 Mo, contre environ 150 Ko pour la plus grosse requête honnête (90 créatures). Au-delà, 413 `body_too_large`. | Corrigé, testé |
| S-08 | Faible | `confirmName` (suppression de tribu, EF-26) n'avait pas de longueur maximale. | `packages/core/src/creature.ts:152` | Variante de S-07. | `.max(200)`. Un nom de tribu fait 40 caractères au plus. | Corrigé, testé (`packages/core/src/creature.test.ts`) |
| S-09 | Faible | Sessions de 30 jours renouvelées sans limite, sans durée absolue. Pas de « me déconnecter partout ». Une nouvelle connexion ne ferme pas les autres sessions. | `apps/api/src/auth/session.ts:11-13` | Un cookie volé sur un poste partagé reste valable tant qu'il sert au moins une fois tous les 30 jours. Le joueur ne peut le couper qu'en supprimant son compte. | Durée absolue (par exemple 90 jours depuis la connexion) et bouton « Me déconnecter de tous les appareils ». | Laissé : comportement visible, voir « À valider » |
| S-10 | Faible | Le cookie s'appelle `session`, sans préfixe `__Host-`. | `apps/api/src/auth/session.ts:9` | Un sous-domaine du futur domaine, s'il est compromis, pourrait poser un cookie `session` pour tout le domaine (fixation de session). | Renommer en `__Host-session`. Tout le monde est déconnecté une fois. | Laissé : comportement visible, voir « À valider » |
| S-11 | Faible | react-router 7.18.4 : 2 avis « élevés » (déni de service pendant le rendu serveur, pollution de prototype dans turbo-stream). | `apps/web/package.json:22` | Le rendu serveur n'existe pas ici (`ssr: false`, pages pré-rendues au build). Seul le désérialiseur des données côté client est concerné, et elles viennent du site lui-même. | Mise à jour de correctif en 7.x. `npm audit fix` échoue (conflit `ERESOLVE` avec `@react-router/dev`), et la règle du projet garde React Router 7. | Laissé : à faire dans une PR `chore/` avec `npm install react-router@^7 @react-router/node@^7 @react-router/dev@^7 -w @ark-breeding/web` |
| S-12 | Faible | Outils de développement vulnérables (25 avis sur 28 dans `npm audit` complet ; `npm audit --omit=dev` n'en compte que 3, ceux de S-04 et S-11) : vite 8.3.4 (« critique », mais seulement si le serveur de dev est exposé sur le réseau, alors qu'il écoute sur `localhost` par défaut), cross-spawn (« critique », outillage), wrangler, miniflare, undici, ws, body-parser, qs, @hono/node-server, esbuild, fast-uri, minimatch, semver, systeminformation, @vitest/mocker, zod 3 (tiré par la CLI shadcn ; celui du site est zod 4.6.6, corrigé). | `package-lock.json` | Aucun en production : ces paquets ne sont pas envoyés au navigateur ni au Worker. | `npm audit fix` dans une PR `chore/` dédiée, puis typecheck, tests et build. | Laissé (installation refusée dans cette session) |
| S-13 | Faible | Quand un joueur supprime son compte et que sa tribu personnelle passe à un autre membre (D-16), le nom par défaut « Tribu de <pseudo> » garde son pseudo. | `apps/api/src/tribes.ts:58`, `apps/api/src/accounts.ts:30-34` | Donnée personnelle (pseudo Discord) qui reste après l'effacement demandé (EF-20, RGPD). | Renommer la tribu à la transmission (par exemple « Tribu sans nom ») ou prévenir l'héritier. | Laissé : comportement visible, voir « À valider » |
| S-14 | Faible | Actions GitHub épinglées par étiquette (`@v4`), pas par empreinte de commit. | `.github/workflows/deploy.yml:25-27` | Une étiquette déplacée chez l'éditeur de l'action exécute un autre code dans le job de déploiement. | Épingler par SHA. | Laissé : maintenance des SHA à décider par Dylan |
| S-15 | Information | `arctic` 3.7.0 et ses dépendances `@oslojs/*` sont marqués « deprecated » sur npm. | `apps/api/package.json:19` | Pas de faille connue. Pas de correctif de sécurité à attendre. | Surveiller, remplacer si une faille sort. | Laissé |
| S-16 | Information | Connexion Discord correcte : `state` aléatoire comparé au cookie, PKCE, cookies temporaires HttpOnly de 10 minutes supprimés au retour, portée `identify` seulement, adresse de retour limitée aux chemins du site (`^/[a-z0-9/_-]*$`, sans `//`). | `apps/api/src/routes/auth.ts:42-44, 52-87` | — | — | Rien à faire |
| S-17 | Information | Sessions conformes à ENF-02 : jeton aléatoire de 256 bits, stocké haché en SHA-256 ; cookie HttpOnly, Secure en HTTPS, SameSite=Lax, Path=/ ; expiration vérifiée à chaque requête ; la déconnexion supprime la session en base ; purge quotidienne des sessions expirées. | `apps/api/src/auth/session.ts` | — | — | Rien à faire |
| S-18 | Information | Isolement des tribus : chaque route passe par `getCurrentTribe`, qui relit l'appartenance à chaque requête (un membre exclu perd l'accès tout de suite, EF-23). Toutes les requêtes sur les créatures et les minuteurs filtrent par `tribeId`. Les parents choisis sont vérifiés dans la même tribu. `PUT /tribes/current` vérifie l'appartenance. Les serveurs partagés ne se modifient ou ne se retirent que par leur auteur (EF-28). | `apps/api/src/tribes.ts:48`, `routes/*.ts` | — | — | Rien à faire |
| S-19 | Information | Droits du propriétaire vérifiés pour renommer, régénérer le lien, exclure, transférer et supprimer (avec le nom saisi). Lien d'invitation : 128 bits aléatoires, valable 7 jours ; le régénérer remplace l'ancien, qui répond alors 404. | `apps/api/src/routes/tribes.ts` | — | — | Rien à faire |
| S-20 | Information | Entrées : zod borne tous les champs (noms, tableaux de stats, réglages serveur, 90 créatures par requête) et retire les champs inconnus (pas de `tribeId` ni de `createdBy` imposé par le client). Drizzle paramètre toutes les requêtes ; les fragments `sql\`…\`` (`servers.ts:52`, `accounts.ts:54`) sont paramétrés eux aussi. Aucun SQL concaténé dans le site. Le script e2e en concatène, mais avec des constantes de test. Les fichiers `.ini` et le Game.ini sont lus dans le navigateur du joueur, qui ne gêne que lui-même. | `packages/core/src/creature.ts`, `server-settings.ts`, `timers.ts` | — | — | Rien à faire |
| S-21 | Information | Suppression de compte (EF-20, D-16) : la ligne `users` est effacée, et la cascade supprime les sessions, le lien Discord, les appartenances et les messages. `createdBy` des créatures et des minuteurs passe à `NULL`, comme l'auteur des serveurs. Les tribus possédées sont transmises ou supprimées. Seul reste S-13. | `apps/api/src/accounts.ts:20-46` | — | — | Rien à faire |
| S-22 | Information | Front : aucun `dangerouslySetInnerHTML`, `innerHTML`, `eval` ni `new Function`. Tous les liens `target="_blank"` ont `rel="noreferrer"` (qui implique `noopener`) ou `rel="noopener noreferrer"`. React échappe les noms saisis par les joueurs. Les avatars viennent d'une adresse construite par le serveur (`cdn.discordapp.com`). Images des créatures et police Saira servies par le site lui-même. | `apps/web/app` | — | — | Rien à faire |
| S-23 | Information | Secrets : aucun dans le code ni dans l'historique Git. `.dev.vars` et `.env` n'ont jamais été commités. Le seul identifiant présent est `database_id` de D1 dans `wrangler.jsonc`, qui n'est pas un secret. | historique complet | — | — | Rien à faire |
| S-24 | Information | Autres points mineurs : `GET /api/tribes/invite/:code` donne le nom d'une tribu même si le lien a expiré (code de 128 bits, impossible à deviner). `GET /api/servers` montre le pseudo de l'auteur de chaque serveur à tout joueur connecté, ce que veut EF-27. `POST /api/creatures` renvoie les 10 premières erreurs zod. `GET /api/health` est public. Le plugin de dev `retours` appelle `decodeURIComponent` hors du `try` (dev seulement). | divers | — | — | Laissé |

## Corrections apportées

- `apps/api/src/security.ts` (nouveau) : `csrfProtection` (S-01), `limitBody` (S-07),
  `apiSecureHeaders` et `noStore` (S-02).
- `apps/api/src/app.ts` (nouveau) : l'application Hono, sortie de `index.ts` pour que les tests
  l'appellent sans le point d'entrée du Worker. Ordre des middlewares : en-têtes, cache, CSRF,
  taille, session. Une requête refusée (403, 413) porte donc aussi les en-têtes.
- `apps/api/src/index.ts` : ne garde que `fetch` et la tâche quotidienne.
- `apps/api/test/security.test.ts` (nouveau, 24 tests) et script `test` dans
  `apps/api/package.json`. `npm test` à la racine les lance.
- `packages/core/src/creature.ts` : `confirmName` borné (S-08) ; tests dans
  `packages/core/src/creature.test.ts` (nouveau).
- `apps/web/public/_headers` : HSTS, `Permissions-Policy`, CSP renforcée et CSP complète en
  Report-Only (S-02, S-03).
- `.github/workflows/deploy.yml` : jeton Cloudflare limité à deux étapes (S-06).

Les tests e2e (`apps/api/test/tribes.e2e.mjs`) n'ont pas été modifiés. Le `fetch` de Node
n'envoie ni `Sec-Fetch-Site` ni `Origin` (vérifié dans le code d'undici), donc le contrôle CSRF
les laisse passer. À confirmer en lançant `npm run test:e2e -w @ark-breeding/api` avec
`npm run dev`.

## À valider par Dylan

1. **CSP complète (S-03).** Elle est livrée en `Content-Security-Policy-Report-Only` : elle ne
   bloque rien, mais signale dans la console du navigateur ce qu'elle bloquerait.
   - Après le déploiement, ouvre l'accueil, la bibliothèque, une fiche espèce, « Apprivoiser »
     et la connexion Discord, console ouverte.
   - Sans message « Content-Security-Policy-Report-Only », renomme l'en-tête en
     `Content-Security-Policy` dans `_headers` (en fusionnant avec la ligne existante).
   - À surveiller : si la mesure d'audience Cloudflare (Web Analytics, RSE-03) est activée, elle
     injecte un script de `static.cloudflareinsights.com` qu'il faudra ajouter à `script-src` et
     `connect-src`.
   - Zod 4 teste `new Function` au démarrage. Il retombe sur un mode sans `eval` en cas de refus,
     mais la console peut afficher une ligne.
2. **HSTS (S-02).** Max-age d'un an, **sans** `includeSubDomains` ni `preload`. Les navigateurs
   refuseront le HTTP sur ce nom pendant un an. C'est sans effet visible tant que le site reste
   en HTTPS.
3. **Limitation des requêtes (S-05).** Choisir entre :
   - une règle de limitation Cloudflare (tableau de bord, une règle offerte, par exemple
     60 requêtes par 10 s et par IP sur `/api/*`) ;
   - le binding « Rate Limiting » des Workers dans `wrangler.jsonc` ;
   - des plafonds par joueur, qui sont un changement de comportement à inscrire au CDC.
4. **Sessions (S-09, S-10).** Durée absolue, bouton « Me déconnecter de tous les appareils »,
   cookie `__Host-session`. Ce dernier déconnecte tout le monde une fois.
5. **Tribu personnelle transmise (S-13).** Renommer « Tribu de <pseudo> » à la transmission ?
6. **Mises à jour des dépendances (S-04, S-11, S-12).** Refusées dans cette session, donc rien
   n'est installé. Par ordre de priorité :
   - `npm install hono@^4.13.16 -w @ark-breeding/api` ;
   - mise à jour de react-router 7.x ;
   - `npm audit fix` pour l'outillage.
   Ensuite, typecheck, tests et build.
7. **vitest dans `apps/api`.** Les tests de l'API utilisent le vitest déjà installé à la racine
   (celui de `packages/core`), sans le déclarer : `package-lock.json` reste inchangé et `npm ci`
   reste valable en CI. Pour le déclarer proprement : `npm install -D vitest@^4.1.11 -w @ark-breeding/api`.
8. **Actions épinglées par SHA (S-14).**
9. **Workflow de déploiement (S-06).** Le changement ne sera vérifié qu'au prochain déploiement
   sur `main`. Si les tests e2e échouaient faute du jeton (ce qui n'est pas attendu, puisqu'ils
   tournent en local), la livraison serait bloquée : il suffirait de remettre le bloc `env` au
   niveau du job.

## Vérifications du 18/12/2026

- `npm ci` : relancé parce que le worktree avait des dépendances incomplètes (`react-router`
  introuvable au build). `package-lock.json` n'a pas changé.
- `npm run typecheck` : OK (api, web, core).
- `npm test` : OK. API 24 tests, core 133 tests (8 fichiers).
- `npm audit --omit=dev` relancé après `npm ci` : 3 avis (hono, react-router ×2). `npm audit` :
  28 avis (15 moyens, 11 élevés, 2 critiques), dont 25 dans l'outillage de dev.
- `npm run build` : OK, pages pré-rendues.
- Tests e2e : non lancés (ils demandent `npm run dev`).
