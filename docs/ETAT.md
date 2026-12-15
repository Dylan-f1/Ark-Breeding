# État du projet

Mis à jour le 14/12/2026. Le journal des décisions est le cahier des charges (§ Décisions,
`CAHIER-DES-CHARGES.md`) ; ce fichier dit où on en est.

## Reprendre ici

- **En cours (14/12/2026)** : étapes d'apprivoisement et créatures de Dragontopia sur `/apprivoiser`
  (EF-29, D-42 **en attente de validation de Dylan**, PR du CDC à part). Branche
  `feature/EF-29-dragontopia`. Dragontopia = extension payante d'ASA sortie le 10/12/2026 (11 créatures,
  dont 8 absentes d'ASB). Nouvelle source : le wiki d'ARK (CC BY-NC-SA 4.0), étapes réécrites avec nos
  mots, page et date citées. Fait : `packages/core/src/taming-methods.ts` (32 fiches), `tamingDisplay`
  (une méthode passe avant ASB), panneau « étapes » (`MethodPanel`), groupe « Autre méthode » dans le
  sélecteur, crédits dans les mentions légales, 122 tests au total. Couverture : 113 calculables, 22 avec
  étapes + 2 « ne s'apprivoise pas », 2 spéciales (Astral, D-39), 42 sans données, + 8 de Dragontopia hors catalogue. Rien
  d'ajouté pour la reproduction (le wiki n'a pas les temps des œufs de Dragontopia). Vu à 375 et
  1440 px (Khoron, Umbra, Rock Drake, Rex). Détails : `docs/DODODEX.md`.
  **Reste** : validation de D-42 par Dylan ; vérifier en jeu les étapes « à confirmer » ; ajouter les 8
  créatures à la bibliothèque quand ASB publiera leurs valeurs (un test échoue alors pour le rappeler) ;
  Reaper et Bloodstalker hors catalogue (D-23, à trancher) ; Kirayli et Pulmonoscorpius Monarch
  (ni apprivoisables ni reproductibles d'après le wiki) à retirer du catalogue si Dylan le décide ; Veilwyn sans
  données ni étapes alors que Malwyn et Solwyn en dépendent. e2e passés sur un port à part (8797, copie temporaire
  du test : 8787 était pris par un autre agent), avec une relance après deux coupures de connexion inactive.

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
- **EF-21 export JSON** (branche `feature/EF-21-export-json`, PR vers dev) : bouton « Exporter mes données (JSON) »
  dans la page Compte, route `GET /api/auth/account/export` (fichier `ark-breeding-AAAA-MM-JJ.json`, format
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
    dans `call()` (sans ça l'e2e plantait en local sur `ECONNRESET`) ; jamais encore exécuté sur GitHub
    Actions : à surveiller au prochain déploiement ;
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
  - D-39 (Astral retirés du catalogue, CDC v1.25) : branche `feature/D-39-astral`, PR à valider ;
  - vérifier la prod et un vrai téléphone (encoche, barre d'état, notifications) ;
  - infos des serveurs pour la page « Join us » (EF-19) ;
  - refonte du design global (et avec elle : export CSV, multilingue).
- **Prochaine action** : décliner la direction C aux autres pages (fiche d'un dino, plan
  d'élevage, minuteurs, tribu, espèces), une page à la fois avec Dylan. Tester sur un vrai
  téléphone ce que l'émulation ne montre pas (encoche, barre d'état, appui long). Idées en suspens : miniature dans la bibliothèque et image sur les
  pages espèces publiques. Sans image : Cat, Dire Polar Bear, Kirayli,
  Scorpion, Unicorn.

## Branches et livraisons

- `main` : production (déploiement automatique à chaque fusion, `.github/workflows/deploy.yml`).
  Dernière livraison : PR #40 (01/11/2026).
- `dev` : au niveau de main depuis la PR #37 (01/11/2026).
- Données de test : `npm run db:copy-prod -w @ark-breeding/api -- <pseudo>` copie les données d'un
  joueur de la prod vers la base locale (fait pour Batdark le 26/10/2026).

## Repoussé

- Email + mot de passe (EF-02) : après l'achat du nom de domaine (Resend demande un domaine).
- ASE : « bien plus tard » (Dylan, 20/10/2026).
- Export JSON/CSV et multilingue : avec la refonte du design.
- ENF-07 (comparaison avec ASB sur 50 exports) : attend des exports de Dylan.

## Design

Pas encore de doc design : la refonte globale est à faire. Le site garde pour l'instant le thème
shadcn par défaut. Avant la refonte, appliquer `~/.claude/studio/ANTI_IA.md` (références réelles,
2–3 directions, choix de Dylan).
