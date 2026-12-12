# État du projet

Mis à jour le 06/12/2026. Le journal des décisions est le cahier des charges (§ Décisions,
`CAHIER-DES-CHARGES.md`) ; ce fichier dit où on en est.

## Reprendre ici

- **Objectif en cours** : calculateur d'apprivoisement « notre Dododex » (D-41 à écrire au CDC, PR
  dédiée v1.23, quand Dylan valide la spec de `docs/DODODEX.md`). Branche
  `feature/D-41-calculateur-apprivoisement` (depuis dev, rien de commité). Fait au 06/12/2026 :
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
  Choix de design de Dylan (09/12/2026, page de choix `/apprivoiser/choix` supprimée) : 1 A fiche créature avec le niveau sur
    toute la largeur (curseur, − et +) ; 2 A bascule KO / éveillée, élixir, vitesse d'apprivoisement visible ; 3 liste actuelle ;
    4 A jauge d'efficacité ; 5 B état « Suffisant / Trop court » et marge, avec les quatre objets (narcotiques, baies, biotoxines,
    champignons) ; 6 C quatre quantités affichées ; 7 A tableau de toutes les armes ; 8 C une ligne ; 9 B pas d'erreur de niveau ;
    10 B ton de joueur ; 11 A créature en filigrane. Appliqués dans `taming-form.tsx`, `food-results.tsx`, `knockout.tsx`,
    `creature.tsx`. Retiré du lien : l'arme.
  Choix téléphone de Dylan (09/12/2026, page `/apprivoiser/choix` supprimée) : formulaire = actuel sur ordinateur et C sur
    téléphone (petite image, options repliées en une ligne qui dit ce qui est actif) ; nourriture = menu « Nourriture » sur
    téléphone, liste à partir de 1024 px ; images = patte grise quand l'espèce n'a pas d'image (2 espèces calculables sur 113).
    Reste à faire sur téléphone : tester sur un vrai écran.
  Fait le 12/12/2026 : noms de nourriture en français (`apps/web/app/lib/food-names.ts`, 79 noms, non relus dans le client
  français du jeu ; un nom absent reste en anglais) ; formulaire des taux testé en tribu connectée en local (joueur de test
  supprimé ensuite) : enregistré, relu par l'API, repris par le calculateur (« Taux de la tribu »), console propre.
  CDC : EF-29 et D-41 écrits en v1.23 sur la branche `docs/D-41-cahier-des-charges` (PR dédiée, à valider par Dylan ; dossier
  de travail `../Ark-breeding-cdc`, à retirer avec `git worktree remove` après la fusion).
  **Reste** : 5e onglet mobile à valider sur un vrai téléphone, valeurs à la main pour les 52 espèces sans données (par valeur,
  avec accord), comparaison kibble avec le jeu.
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
- **À faire (audit ponytail du 05/12/2026)** : sauvegarde de 100 exports d'un coup (101 paramètres
  pour D1, limite 100 : baisser `MAX_CREATURES_PER_SAVE` à 90, branche `fix/` à part, EF-06) ;
  lancer les tests e2e dans le workflow de déploiement ; test de la ré-importation d'un dino
  existant ; purge des sessions expirées dans la tâche quotidienne ; fichier `_headers`.
- **Bloqué / en attente de Dylan** :
  - onglet de plus sur mobile (5 au lieu de 4), valeurs à saisir à la main pour les espèces sans données, comparaison avec le
    jeu (kibble : 614 s calculées contre 384 s au wiki ASE, à trancher en jeu) ;
  - cahier des charges, ce qui reste : EF-19 (infos des serveurs), EF-02 (nom de domaine), ENF-07
    (50 exports de référence), audits finaux ENF-01/RSE-01/RSE-02 (Lighthouse, EcoIndex, RGAA),
    déclinaison du design page par page ;
  - D-39 (Astral retirés du catalogue) : mis de côté localement (`git stash list`, « D-39 en attente de
    commit GPG »), à reprendre sur la branche `feature/astral-non-apprivoisables` avec
    `git stash pop --index` ;
  - vérifier la prod et un vrai téléphone (encoche, barre d'état, notifications) ;
  - infos des serveurs pour la page « Join us » (EF-19) ;
  - refonte du design global (et avec elle : export JSON/CSV, multilingue).
- **Prochaine action** : décliner la direction C aux autres pages (fiche d'un dino, plan
  d'élevage, minuteurs, tribu, espèces), une page à la fois avec Dylan. Tester sur un vrai
  téléphone ce que l'émulation ne montre pas (encoche, barre d'état, appui long). Idées en suspens : miniature dans la bibliothèque et image sur les
  pages espèces publiques. Sans image : Astral Mammoth, Astral Rock Drake, Cat, Dire Polar Bear,
  Kirayli, Scorpion, Unicorn.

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
