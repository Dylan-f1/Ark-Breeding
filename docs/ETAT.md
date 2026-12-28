# État du projet

Mis à jour le 28/12/2026. Le journal des décisions est le cahier des charges (§ Décisions,
`CAHIER-DES-CHARGES.md`) ; ce fichier dit où on en est.

## Reprendre ici

- **Mise KO au point faible et mélange de nourritures, 28/12/2026 : D-53 (CDC v1.34), mise en ligne demandée par Dylan le même jour.**
  Branches `docs/D-53-ko-melange` puis `feature/EF-29-ko-tete-melange`. Page de choix : https://claude.ai/artifact/GmmC3TFryZFeFx3hjz9hpN
  (choix de Dylan : 1 A, 2 A, 3 A).
  - Mise KO : corps et point faible côte à côte, plus de case à cocher ; avertissement pour une tête, un dos ou un tronc protégé
    (le dos et le tronc sont un ajout de Claude au choix 2 A, annoncé à Dylan).
  - Mélange : nombre réglable de la nourriture choisie, une seconde complète. Bison niveau 150 : 8 croquettes + 81 légumes, 2 h 27, 61 %, niveau 195.
  - Données : `build-species.mjs` oubliait `boneDamageAdjusters` d'ASA (48 espèces sur 85 fausses). `immobilizedBy` manque aussi dans
    `applyOverrides`, pas corrigé : à regarder si le site s'en sert un jour.
  - Sur téléphone, au-delà de 3 chiffres le second nombre passe dessous.
  - Types, build et tests passent (core 296, web 57, api 46).
  - **Attendu de Dylan** : 10 images dans `Downloads/icones-ark` (Basic, Simple, Regular et Superior Kibble, Vegetables, Mejoberry, Berries,
    Archelon Algae, Sweet Vegetable Cake, Ascerbic Mushroom). Aucune source libre trouvée, le wiki bloque les accès automatiques.

- **Drathorak, bison, « Dragon Mating », 28/12/2026 : D-52 (CDC v1.33), mise en ligne demandée par Dylan le même jour.**
  Branches `docs/D-52-drathorak-bison` (PR #96) puis `feature/EF-29-drathorak-bison`.
  - Drathorak (boss de Dragontopia) : fiche publique et étapes avec tableau du tribut, d'après le wiki d'ARK. Hors bibliothèque,
    plan et minuteurs. Chiffres « à confirmer en jeu » (page du wiki en chantier). Reproduction : Dylan ne sait pas, la fiche le dit. Pas d'image (patte grise).
  - Bison : nourritures = celles des herbivores d'ASB à croquette supérieure, avec les valeurs d'ASB, « à confirmer en jeu ». Au niveau
    150 : 17 croquettes supérieures, 54 min.
  - « Dragon Mating » : nécessaire pour les 11 dragons de Dragontopia (Dylan), dit dans leur panneau Élevage.
  - **Bloqué** : stats et temps d'élevage du bison, faux d'après Dylan ; mêmes valeurs dans ASB (97.0.1). Il faut un export avec ses
    niveaux aux jumelles Tek, et la gestation et la maturation lues en jeu avec les réglages du serveur.
  - Types, build et tests passent (core 276, web 45, api 46). Vu à 360 et 1440 px par mesure de la page, pas en capture d'écran.

- **Paléoctopus, temps d'élevage des dragons et images des objets, 28/12/2026 : en ligne (PR #93, #94 et livraison #95, D-51).**
  Page de choix (3 points) : https://claude.ai/artifact/EQcH4FUkQQYcAGbW9j72Hh.
  - Choix de Dylan, 28/12/2026 (confirmés dans le chat) : 1 B, nourritures en grille d'images comme l'inventaire du jeu ;
    2 A, Paléoctopus avec les étapes « Mise KO : à la main » et le compte de biotoxines à la place des armes ; 3 A, bande
    « À lui donner » en haut des fiches de dragons, avec les quantités quand elles sont connues.
  - Nourriture des dragons, d'après Dylan : Qilin, des rocarottes ; Vitryon, Pyraxus, Nanuqo, Silvanor, rien à part leur
    tablette (l'offrande de nos étapes, confirmé) ; Zuffin, de la viande crue ou cuite, de choix ou mouton (« je crois »,
    le wiki dit pareil), mini-jeux dans l'ordre vol, couleurs, lancer (confirmé par Dylan). Aucune quantité fiable : « plusieurs, selon le niveau et le multiplicateur d'apprivoisement du serveur » (Dylan).
  - Paléoctopus : ASB a ses valeurs mais pas sa liste de nourriture (`eats`), d'où « Pas encore de calcul ». wikily.gg donne
    11 nourritures au niveau 150 ; affinités déduites, notre formule redonne les quantités (1 près) et les efficacités
    (0,3 point près). À afficher « à confirmer en jeu » (D-41). Mise KO à la main (wiki d'ARK) : se laisser attraper, donner une
    biotoxine à la vraie morsure, 800 de torpeur chacune, soit 25 au minimum au niveau 150. Ni fléchette ni arbalète.
  - 8 dragons : wikily.gg donne incubation (4 h 59 min 58 s), maturation (3 j 20 h 35 min 33 s ; Zuffin 1 j 1 h 1 min 30 s) et
    température d'œuf. Contrôle : identique à ASB pour Umbra, Lumina, Gargantar et Paléoctopus. Intervalle d'accouplement
    absent, à reprendre des trois témoins (hypothèse). Étapes complétées sur le wiki depuis le 14/12/2026.
  - Icônes : ark.wiki.gg (© Studio Wildcard, même régime que D-48). Le wiki bloque les requêtes automatiques depuis le
    28/12/2026 (403), à ne pas contourner : 10 images récupérées avant, les autres restent à fournir. `!/items/*` est ajouté à `run_worker_first` (ENF-06).
  - Types, build et tests passent (core 261, api 46, web 41) ; pages vues à 1552 et 375 px. Pas vu : page Minuteurs connecté.
    À 343 px utiles et niveau 600, « il manque 16 h 53 min » est rogné (déjà le cas avant).
  - Reste : 63 images manquantes sur 73 (`node apps/web/scripts/build-item-icons.mjs <dossier de PNG>`) ;
    valeurs de wikily.gg à remplacer par des relevés en jeu (conditions lues le 28/12/2026, mise en ligne décidée par Dylan, D-51).

- **Vitryon, nos propres valeurs (D-47), branche `feature/ENF-08-vitryon`, 20/12/2026.** Calculées sur 3 exports
  de Dylan (Way of Survivors, multiplicateurs officiels) et ses relevés aux jumelles Tek, fichiers dans
  `packages/core/test-data/vitryon/`. F Vitryon 2 et M Vitryon 1 : niveaux exacts, solution unique. F Vitryon 1
  (54 points en attaque) : niveaux exacts parmi les solutions proposées, pas par défaut (efficacité
  d'apprivoisement absente de l'export, même cas que Lumina et Gargantar ; précision de D-47 dans le CDC).
  Hypothèses à lever par des relevés : gain domestiqué hors attaque, base et gain sauvage de l'attaque
  (repris de Lumina/Umbra), temps d'élevage (repris de wikily.gg le 28/12/2026, D-51 : le Vitryon est dans les minuteurs).
  Les 7 autres (Khoron, Nanuqo, Pyraxus, Qilin, Silvanor, Xeranox, Zuffin) : valeurs du wiki d'ARK (D-50),
  branche `feature/ENF-08-dragons-wiki`. **Non contrôlées en jeu** : le wiki se trompe sur la mêlée domestique
  du Vitryon (0,1 au lieu de 0,12 mesuré) et sur la vie de Lumina (contre ASB). Contrôle à faire : 1 export par
  dragon + jumelles. Le code « stats à venir » (D-46) ne sert plus, gardé. Problème antérieur repéré : le HTML
  pré-rendu de /mentions-legales ne contient pas les crédits (seulement le JS).

- **Domaines wayofark.com et wayofark.fr (D-45), branche `chore/D-45-domaines`, 20/12/2026, pas encore
  commité ni déployé.** Les deux zones sont sur le compte Cloudflare du Worker, sans DNS.
  - Fait : `wrangler.jsonc` déclare 4 domaines personnalisés (wayofark.com en premier, www, .fr, www.fr),
    `workers_dev` reste actif. Le Worker redirige d'abord vers https://wayofark.com : www, .fr, www.fr et
    `*.workers.dev`, 301 pour GET et HEAD, 308 sinon, chemin et query gardés (`apps/api/src/canonical-host.ts`,
    avant l'API et les pages). localhost, 127.0.0.1, [::1] et tout hôte inconnu ne sont pas redirigés.
    `DEFAULT_SITE_URL` = https://wayofark.com (canoniques, og:url, sitemap, robots.txt).
  - `run_worker_first` passe de `["/api/*"]` à `["/*", "!/assets/*", "!/fonts/*", "!/creatures/*"]` :
    le Worker voit toutes les pages, donc il peut les rediriger, et `env.ASSETS.fetch` les sert ensuite
    (vérifié en local : `_headers` appliqué, repli SPA, `/especes/rex/` → `/especes/rex`). Les fichiers
    statiques restent servis sans le Worker : gratuits, hors quota. **Coût (ENF-06)** : chaque page vue
    compte maintenant comme une requête Worker (quota gratuit de 100 000 par jour, alerte à 80 %) ; au-delà,
    Cloudflare répond 429 au lieu de servir la page. Option moins chère si le quota devient un sujet :
    des Redirect Rules sur les zones pour www et .fr, mais elles ne couvrent pas workers.dev.
  - `wrangler dev` réécrit l'hôte des requêtes locales avec celui de la **première** route : wayofark.com
    doit rester en tête de `routes`, sinon tout le local (et les e2e de la CI) serait redirigé.
  - Connexion Discord : l'adresse de retour se déduit de la requête (`routes/auth.ts`). Après la redirection
    elle vaut https://wayofark.com/api/auth/discord/callback, rien à changer dans le code.
  - **À faire par Dylan avant la fusion dans `main`** : 1) portail Discord, OAuth2 > Redirects, ajouter
    `https://wayofark.com/api/auth/discord/callback` (garder l'ancienne le temps de la bascule) ; 2) jeton
    Cloudflare de la CI (`CLOUDFLARE_API_TOKEN`) : autorisations « Zone : Workers Routes : Modifier » et
    « Zone : DNS : Modifier » sur les deux zones, sinon `wrangler deploy` échoue sur les domaines ;
    3) variable GitHub `SITE_URL` : la supprimer ou la mettre à `https://wayofark.com` (elle remplace
    l'adresse du code dans le build) ; 4) vérifier que les deux zones sont « Active » dans Cloudflare
    (serveurs de noms du .fr changés chez le registrar) : sur une zone en attente, l'ajout du domaine
    échoue et le déploiement s'arrête après les migrations D1 ; 5) après le déploiement, Search Console :
    ajouter wayofark.com et soumettre le sitemap.
  - Effet pour les joueurs : une seule déconnexion (le cookie de session appartient à l'hôte workers.dev),
    et ce que le navigateur garde (`localStorage`) reste sur l'ancienne adresse. Tribus et créatures (D1)
    ne bougent pas.
  - Écart avec la demande : `/assets/*`, `/fonts/*` et `/creatures/*` ne sont pas redirigés sur les anciens
    hôtes (ils répondent 200), pour garder les fichiers hors quota. Passer `run_worker_first` à `true` les
    redirige aussi, au prix d'une requête Worker par fichier : choix de Dylan.

- **Livré le 15/12/2026 (PR #61, `dev` → `main`)** : déclinaison du design D-35 à toutes les pages (#58),
  export JSON EF-21 (#59), créatures astrales retirées D-39 / CDC v1.25 (#60), étapes d'apprivoisement
  et Dragontopia EF-29 / D-42 (#56, #57), audit ponytail (#55). Déploiement GitHub Actions réussi,
  **tests e2e compris** (première exécution dans `deploy.yml`).
- **Fusionné dans `dev` le 17/12/2026, pas encore en production** :
  - PR #62, couleurs des dinos sur les pages publiques : choix de Dylan sur la page `/choix-couleurs`
    (supprimée) : couleurs sauvages tirées à chaque visite (point 1 B), la fiche d'une espèce garde le
    tirage de sa vignette (point 2 A). Détail dans DESIGN.md ;
  - PR #64, CDC v1.26 : D-43 « se séparer d'ASB » (ENF-08 nouvelle en Should, R-12 à P 4 × I 3). Suite :
    `feature/D-43-calcul` (étape 2 : notre calcul, ASB en témoin dans les tests).
- **En attente (17/12/2026)** :
  - croquettes sur `/apprivoiser` (D-44, demande de Dylan du 17/12/2026) : n'afficher que le palier le
    plus bas à pleine affinité de l'espèce (Rex : exceptionnelles, Raptor : simples), sans « à confirmer ».
    Branche `feature/EF-29-croquettes` créée, rien de codé : l'ouvrier `claude -p` a été bloqué par le mode
    auto, en attente de l'accord de Dylan ; PR du CDC (D-44, modifie D-41) à faire ;
  - nom de domaine et nom du site : tranchés par D-45 (« Way of Ark », wayofark.com et wayofark.fr), voir
    le point du 20/12/2026 plus haut ;
  - audits ENF-01 / RSE-01 / RSE-02 : quota du jour de PageSpeed Insights épuisé le 17/12/2026 ; Lighthouse
    en local (`npx lighthouse`) attend l'accord de Dylan.
- **En cours (14/12/2026)** : étapes d'apprivoisement et créatures de Dragontopia sur `/apprivoiser`
  (EF-29, D-42 validé : CDC v1.24, PR #56 ; livré par #57 et #61). Branche
  `feature/EF-29-dragontopia`. Dragontopia = extension payante d'ASA sortie le 10/12/2026 (11 créatures,
  dont 8 absentes d'ASB). Nouvelle source : le wiki d'ARK (CC BY-NC-SA 4.0), étapes réécrites avec nos
  mots, page et date citées. Fait : `packages/core/src/taming-methods.ts` (32 fiches), `tamingDisplay`
  (une méthode passe avant ASB), panneau « étapes » (`MethodPanel`), groupe « Autre méthode » dans le
  sélecteur, crédits dans les mentions légales, 122 tests au total. Couverture : 113 calculables, 22 avec
  étapes + 2 « ne s'apprivoise pas », 2 spéciales (Astral, D-39), 42 sans données, + 8 de Dragontopia hors catalogue. Rien
  d'ajouté pour la reproduction (le wiki n'a pas les temps des œufs de Dragontopia). Vu à 375 et
  1440 px (Khoron, Umbra, Rock Drake, Rex). Détails : `docs/DODODEX.md`.
  Étapes des 11 créatures confirmées en jeu par Dylan (D-46, 20/12/2026), mention retirée.
  **Reste** : ajouter les 8
  créatures à la bibliothèque quand ASB publiera leurs valeurs (un test échoue alors pour le rappeler) ;
  Reaper et Bloodstalker hors catalogue (D-23, à trancher) ; Kirayli et Pulmonoscorpius Monarch
  (ni apprivoisables ni reproductibles d'après le wiki) à retirer du catalogue si Dylan le décide ; Veilwyn sans
  données ni étapes alors que Malwyn et Solwyn en dépendent. e2e passés sur un port à part (8797, copie temporaire
  du test : 8787 était pris par un autre agent), avec une relance après deux coupures de connexion inactive.
- **Nuit du 14/12/2026, sur la même branche (commité le 15/12/2026 : `ab86341`, `76a6fa5`)** : correctif D-28 du plan d'élevage (vert de la meilleure sans mutation
  gardé quand une mutation la dépasse ; calcul partagé avec la Bibliothèque dans `packages/core`, 3 tests),
  page Tribu en deux colonnes dès 1280 px et champs bornés (tribu, compte, ajout, parents de la fiche,
  filtres de la bibliothèque, publication de serveur),
  frise du point 19 de la page de choix (libellés à côté des barres, plus de texte coupé), corrections
  d'accessibilité des passes Impeccable / mobile-native / web-design-guidelines (détail dans DESIGN.md).
  Vérifié : typecheck, 88 tests (un premier passage lancé en même temps que le build a eu 3 échecs,
  repassés seuls : 88/88), build, e2e tribus 61/61, 15 adresses × 6 largeurs (360 à 2560) sans
  défilement horizontal ni erreur console (hors 404 attendu d'une invitation inexistante).
  **À trancher par Dylan** : le compteur « N / M meilleures stats de la lignée » d'un couple suit
  toujours le maximum de la lignée (mutations comprises), il peut donc annoncer moins de stats que de
  cases vertes ; le score du plan (EF-12) n'a pas été touché.
- **Déclinaison du design D-35 à toutes les pages (14/12/2026, branche `feature/D-35-declinaison-design`)** :
  - appliqué directement (déjà tranché) : panneaux à coins coupés et titres étroits partout
    (`components/layout/page.tsx` : `PageHeader`, `Panel`, `Gauge`), cartes shadcn retirées des pages,
    jauges plates, vert/ambre D-28 sur le plan d'élevage, noms longs qui passent à la ligne ;
  - **pleine largeur partout** (demande de Dylan du 14/12/2026) : largeurs maximales retirées de la
    coquille, du pied de page, de la page d'erreur et de chaque page ; vérifié à 360, 375, 768, 1440,
    1920 et 2560 px sans défilement horizontal ;
  - **choix de Dylan appliqués le 15/12/2026, page de choix supprimée** (détail dans DESIGN.md) ;
    vérifié : typecheck, 88 tests, build, pages publiques vues à l'écran (accueil, connexion, espèces,
    fiche Rex, mentions, 404) sans erreur console. **Pas vérifié** : les pages connectées (plan,
    fiche, minuteurs, tribu, ajout, compte) à l'écran, faute de session dans le navigateur de
    Claude, et le rendu téléphone. Commité le 15/12/2026 (`59f7296`).
    Ancienne page `/choix-declinaison` : 37 points, chacun avec l'actuel et 3 options, retours en `localStorage`,
    bouton « Copier mes retours » (`1 — B — commentaire`) et, en dev, « Envoyer à Claude » qui écrit
    tous les points dans `.retours/choix-declinaison.json` (plugin Vite `apps/web/vite-plugins/retours.ts`,
    serveur de dev seulement, à garder pour les futures pages de choix ; détail dans DESIGN.md). Elle reprend la page de choix du plan
    d'élevage commencée le 14/12/2026 (points 1 à 12, Rex d'exemple pour montrer les alertes) ; les
    points 13 à 37 montrent la bibliothèque, la tribu et les minuteurs du joueur connecté, sinon un
    exemple marqué comme tel ;
  - vérifié : typecheck, 85 tests, build, captures 375/768/1440 sans débordement ; e2e : 54/54 avec
    des connexions non réutilisées, mais `npm run test:e2e` tel quel coupe (ECONNRESET) après un
    `wrangler d1 execute` : le fetch de Node 24 réutilise une connexion que workerd a fermée après
    ~10 s d'inactivité (reproduit hors du test). À corriger dans le test, branche `fix/` à part.

- **Objectif en cours** : calculateur d'apprivoisement « notre Dododex » (EF-29, D-41), **en production** :
  première version le 12/12/2026 (PR #48, #49 pour le CDC v1.23, #50), refonte de la page le 13/12/2026 (PR #51 et #52). Le
  CDC v1.23 (EF-29, D-41) est sur main. Contenu livré, d'après la spec de `docs/DODODEX.md` :
  - cœur : données d'ASB (`packages/core/data/taming-asa.json`), formules (`src/taming.ts`),
    taux d'apprivoisement dans `ServerSettings` (optionnels, hors empreinte, figée par un test), lecture
    du Game.ini ; 8 cas du wiki d'ARK et couverture du catalogue (181 espèces : 113 calculables, 16 à
    méthode spéciale, 52 sans données) ;
  - page publique `/apprivoiser` (`routes/taming.tsx`, `components/taming/`) : espèce, niveau, taux
    (ceux de la tribu si connecté), élixir sanguin, apprivoisement éveillé, nourritures, mise KO. Données
    calculées au pré-rendu (79 Ko, les fichiers ASB n'arrivent pas dans le navigateur), lien partageable
    `?espece=…&niveau=…`. Dispositions choisies par Dylan le 06/12/2026 après essai de 3 variantes par
    élément : saisie en phrase (« Apprivoiser un Rex de niveau 150 »), nourritures en liste avec barre
    de durée et détail à droite, mise KO par choix de l'arme. Les cartes, le tableau et les autres
    variantes sont retirés ;
  - onglet « Apprivoiser » (sidebar et barre mobile : 5 onglets une fois connecté, à valider sur
    téléphone), formulaire des 4 taux dans la page Tribu (sans recalcul de bibliothèque quand l'empreinte
    ne change pas), crédits ASB et wiki dans les mentions légales, pré-rendu et sitemap.
  - Vérifié : typecheck, 85 tests, build (avant la refonte de la page), e2e API, page vue à l'écran à
    1440 px, 375 et 768 px sans débordement sur 7 espèces dont la plus longue, console propre.
  - Critique Impeccable du 06/12/2026 (24/40, rapport dans `.impeccable/critique/`), 3 P1 traités le
    jour même : verdict narcotiques (une phrase avec la quantité, frise apprivoisement / sommeil,
    choix entre narcotiques, baies, biotoxines et champignons acerbes, forme C choisie par Dylan),
    liste des espèces en deux groupes avec impasse utile (lien wiki), mobile (réponse remontée, liste
    sans défileur interne). Accessibilité et anti-IA passés.
  P2 traités (06/12/2026) : niveau vide ou hors 1-600 signalé (vide : pas de résultat ; au-delà de 600 : calcul à 600),
    lien complet (éveillée, élixir, arme, visée, taux saisis à la main), titres h2 20 px > h3 18 px, panneaux à coins coupés
    (`components/taming/panel.ts`) et étiquettes carrées, pas de liste quand il n'y a qu'une nourriture.
  Refonte complète de la page `/apprivoiser` (demandée et validée par Dylan le 13/12/2026, page de choix temporaire supprimée,
  anciens composants `taming-form.tsx` et `knockout.tsx` supprimés) : tableau de bord, colonne de saisie à gauche (fixe dès
  1024 px), verdict en tête (étiquette Suffisant / Trop court, une phrase, quatre cases d'objets, des 0 quand rien n'est
  nécessaire), nourriture et mise KO côte à côte dès 1280 px, menu « Nourriture » sous 1024 px, réglages (élixir, éveillée, taux)
  sur une ligne qui se déplie, espèce sans calcul en panneau avec image grisée, vignette seule. Composants : `species-picker.tsx`,
  `rail.tsx`, `panels.tsx`, `food-results.tsx` (calcul des lignes seulement), page `routes/taming.tsx`.
  - Sélecteur d'espèce à recherche (sans accent, clavier, « Derniers choisis » gardés dans le navigateur) ; images seulement pour
    les derniers choisis et les recherches de 8 résultats ou moins : 181 images teintées d'un coup bloquaient la page.
  - Nourriture triée de la plus efficace à la moins efficace, à égalité la plus rapide d'abord, croquettes (efficacité non
    confirmée) en bas ; la première est choisie par défaut et le verdict la suit.
  - Armes renommées d'après le wiki d'ARK : la « fléchette électrique » est la fléchette tranquillisante améliorée du fusil à canon
    long (442 de torpeur, le double de la fléchette tranquillisante) ; « améliorée » confirmé par Dylan le 13/12/2026. Pas d'arme
    choisie encadrée (décision de Dylan : les cases KO ne se sélectionnent pas).
  - Vu à l'écran à 1600 px et 375 px (pas de débordement), cas éveillée, sans données, « Suffisant » et « Trop court ».
  **Reste** : 5e onglet mobile à valider sur un vrai téléphone, valeurs à la main pour les 52 espèces sans données (par valeur,
  avec accord), comparaison kibble avec le jeu (614 s calculées contre 384 s au wiki d'ASE, à trancher en jeu).
- **EF-21 export JSON** (PR #59, en production par #61) : bouton « Exporter mes données (JSON) »
  dans la page Compte, route `GET /api/auth/account/export` (fichier `way-of-ark-AAAA-MM-JJ.json`, format
  `ark-breeding-export` version 1 : compte, et pour chaque tribu dont le joueur est membre ses membres (pseudo seulement),
  ses réglages serveur, toutes ses créatures et ses minuteurs ; ni session ni lien d'invitation). Une requête par tribu et
  par table (limite D1 de 100 paramètres). La page Compte prend toute la largeur. Vérifié le 14/12/2026 : typecheck, 85 tests, build, e2e
  61/61 (dont 7 pour EF-21 : 120 créatures exportées sur 120, rien de la tribu d'un autre joueur, 401 sans session).
  Pas encore vu à l'écran ni passé à l'audit anti-IA (bouton seul, style D-35 existant).
- **D-40 livré** (PR #46 et #47, en production le 15/11/2026).
- **Livré** : refonte « Console de tribu » sur main le 01/11/2026 (PR #40, avec #39) ; correctif de
  l'erreur React #418 sur les URL inconnues dans dev (PR #41).
- **Fait** :
  - petites améliorations : statuts retirés (D-30), le plus proche du parfait (D-31), mutations de
    couleur (D-32), renommer (D-33), accoupler depuis le plan (D-34) ;
  - rendu ARK + nuancier sur la fiche de chaque dino (carte « Couleurs ») ; la page de comparaison
    `/apercu-couleurs` a été retirée une fois le rendu ARK choisi (D-27) ;
  - images ASA hébergées avec le site (apps/web/public/creatures, 313 espèces, 35 Mo, licence MIT jointe ; 173/180 espèces du catalogue) ;
  - crédits des images dans les mentions légales ;
  - débordements mobiles corrigés (arbre généalogique, en-tête) ;
  - plusieurs serveurs (D-37) : une tribu par serveur, serveur affiché dans le menu et choisi à la
    création de la tribu (intégré à la refonte, testé en local avec une tribu supprimée ensuite).
- **Audit ponytail du 05/12/2026, traité le 14/12/2026** (branche `chore/audit-ponytail`, PR vers `dev`) :
  - sauvegarde limitée à 90 créatures par requête (`MAX_CREATURES_PER_SAVE`, EF-06 ; D1 refuse plus de
    100 paramètres liés) : 90 créées puis 90 réimportées passent en local, 91 refusées (400) ;
  - tests e2e lancés dans `deploy.yml` avant les migrations et le déploiement, avec `Connection: close`
    dans `call()` (sans ça l'e2e plantait en local sur `ECONNRESET`) ; passés sur GitHub Actions au
    déploiement de la PR #61 (15/12/2026) ;
  - test de ré-importation d'un dino dans `tribes.e2e.mjs` (pas de doublon, nom gardé D-33, mutations
    gardées D-26) ;
  - purge des sessions expirées dans la tâche quotidienne (vérifiée en local par `/__scheduled`) ;
  - `apps/web/public/_headers` (nosniff, Referrer-Policy, X-Frame-Options et CSP `frame-ancestors 'none'`,
    cache d'un an des `/assets/*` hachés) : servi par `wrangler dev` sur le build, pas sur `/api/*` ;
    à contrôler avec `curl -I` en production après déploiement.
- **Bloqué / en attente de Dylan** :
  - onglet de plus sur mobile (5 au lieu de 4), valeurs à saisir à la main pour les espèces sans données, comparaison avec le
    jeu (kibble : 614 s calculées contre 384 s au wiki ASE, à trancher en jeu) ;
  - cahier des charges, ce qui reste : EF-19 (infos des serveurs), EF-02 (nom de domaine), ENF-07
    (50 exports de référence), audits finaux ENF-01/RSE-01/RSE-02 (Lighthouse, EcoIndex, RGAA),
    déclinaison du design page par page ;
  - vérifier la prod et un vrai téléphone (encoche, barre d'état, notifications) ;
  - infos des serveurs pour la page « Join us » (EF-19) ;
  - refonte du design global (et avec elle : export CSV, multilingue).
- **Prochaine action** : livraison `dev` → `main` (#62, #64, #63) ; acheter wayark.fr ; accord pour l'ouvrier des croquettes (D-44) ;
  Dylan regarde les pages connectées (plan d'élevage, fiche, minuteurs, tribu, ajout, compte) sur
  ordinateur et téléphone. Tester sur un vrai
  téléphone ce que l'émulation ne montre pas (encoche, barre d'état, appui long). Idées en suspens : miniature dans la bibliothèque et image sur les
  pages espèces publiques. Sans image : Cat, Dire Polar Bear, Kirayli,
  Scorpion, Unicorn.

## Branches et livraisons

- `main` : production (déploiement automatique à chaque fusion, `.github/workflows/deploy.yml`).
  Dernière livraison : PR #61 (15/12/2026).
- `dev` : au niveau de main depuis la PR #61 (15/12/2026).
- Données de test : `npm run db:copy-prod -w @ark-breeding/api -- <pseudo>` copie les données d'un
  joueur de la prod vers la base locale (fait pour Batdark le 26/10/2026).

## Repoussé

- Email + mot de passe (EF-02) : après l'achat du nom de domaine (Resend demande un domaine).
- ASE : « bien plus tard » (Dylan, 20/10/2026).
- Export JSON/CSV et multilingue : avec la refonte du design.
- ENF-07 (comparaison avec ASB sur 50 exports) : attend des exports de Dylan.

## Design

Doc design : `docs/DESIGN.md`. Direction « Console de tribu » (D-35) en production sur la Bibliothèque
et `/apprivoiser` ; thème, panneaux et titres déclinés à toutes les pages le 14/12/2026 ; la mise en
page de chaque page choisie par Dylan le 15/12/2026 et appliquée (page de choix supprimée).
