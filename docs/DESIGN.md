# Design

Doc design du site : concept, références, typo, palette, signature. Les décisions datées vont au
cahier des charges (§ Décisions) ; ce fichier dit ce qui est en place et ce qui est proposé.

## Où on en est (14/12/2026)

**Direction C appliquée au vrai site** (branche `feature/refonte-design`), page clé : la Bibliothèque.

- Thème global (`app/app.css`) : palette C en un seul thème sombre (`<html class="dark">`), jetons
  `clean` / `mut` / `gold` / `panel-2`, rayon 0,2 rem ; sélection, barres de défilement et
  placeholder aux couleurs de la palette ; contour des champs à 3:1.
- Police **Saira** hébergée (`public/fonts`, latin + latin étendu, 164 Ko, OFL), créditée dans les
  mentions légales.
- Boutons en contour : `default` = contour cyan, `outline` = contour discret.
- Coquille commune `components/layout/app-shell.tsx` (pages connectées et publiques) : onglets
  latéraux à partir de 1024 px, icônes seules de 768 à 1023 px, barre d'onglets en bas en dessous.
  Nom affiché (20/12/2026, D-45) : « Way of Ark », lu dans `SITE_NAME` (`lib/site.ts`) ; le sigle de
  la barre en icônes seules passe de « AB » à « WA ».
  Les pages publiques (pré-générées) demandent au navigateur si le joueur est connecté, puis
  affichent les mêmes onglets et le même menu de compte (`components/layout/account-menu.tsx`).
- Plusieurs serveurs (D-37) : le menu de compte affiche la tribu ouverte et son serveur (barre
  latérale à partir de 1024 px, barre du haut sur mobile) ; chaque tribu de la liste montre son
  serveur ; la création d'une tribu propose les serveurs partagés.
- Bibliothèque :
  - titre étroit, compteurs à partir de 768 px ;
  - espèces en panneaux à coins coupés, avec « Plus proche du parfait » en tête ;
  - tableau serré, case et nom fixés au défilement, nom en en-tête de ligne ;
  - étoile dorée avec score ;
  - case teintée pour toutes les meilleures (D-38, le fond sur les égalités majoritaires est revenu) ;
    pas de marque pour un dino seul ;
  - couleurs en colonne ;
  - plus de liste des espèces sans dino en bas de page (D-36) : filtre Espèce et « Ajouter à la main ».
- Déclinaison à toutes les pages (14/12/2026, branche `feature/D-35-declinaison-design`), ce qui
  était déjà tranché par D-35 :
  - pièces communes dans `components/layout/page.tsx` : `PageHeader` (lien de retour, titre étroit
    `text-4xl` à 62 %, ligne grise, actions à droite, comme la Bibliothèque), `Panel` (coins coupés,
    bandeau `panel-2` à filet cyan, filet rouge pour les zones sensibles), `Gauge` (jauge plate) ;
  - les cartes shadcn (arrondies, ombrées) sont remplacées par `Panel` sur la fiche d'un dino, le plan
    d'élevage, les minuteurs, la tribu, l'ajout à la main, la fiche espèce, l'accueil, la connexion,
    l'invitation et le compte ; titres étroits aussi sur la liste des espèces, les mentions légales
    et la page d'erreur ; pied de page sur toute la largeur, comme le contenu ;
  - plan d'élevage : la case des valeurs transmissibles suit D-28 exactement comme la Bibliothèque,
    avec le même calcul (`lineBests` / `bestMark` dans `packages/core/src/breeding.ts`, testé) : vert
    si la valeur transmise est la meilleure sans mutation de la lignée, même quand une mutation la
    dépasse ; ambre si c'est la meilleure grâce à une mutation (corrigé le 14/12/2026 : le vert
    disparaissait dès qu'une mutation dépassait la meilleure valeur propre) ;
  - noms longs : titres et noms passent à la ligne au lieu de déborder ; dino sans nom affiché « Sans nom ».
  - **Pleine largeur (décision de Dylan, 14/12/2026 : « prends tout l'écran »)** : aucune page n'est
    bornée en largeur ; le contenu occupe toute la place à côté de la barre latérale, à toutes les
    tailles d'écran. Plus de `max-w-*`, `container` ou `mx-auto` sur la coquille ni sur les pages ; les
    pages remplissent la place par des grilles (mentions légales en 2 à 3 colonnes, minuteurs jusqu'à
    4 colonnes, couples du plan d'élevage sur 2 colonnes en très grand écran, saisie des stats sur
    2 colonnes). Seule exception : un paragraphe de texte courant peut garder une ligne lisible
    (`max-w-[80ch]` sur les paragraphes des crédits), pas sa page ni son panneau.
  - **Champs bornés, pas les pages (14/12/2026)** : sur grand écran, un champ seul ne s'étire plus sur
    toute la largeur. La page Tribu passe en deux colonnes dès 1280 px (tribu, invitation, membres et
    zone sensible à gauche, réglages du serveur à droite) ; nom de la tribu, lien d'invitation,
    confirmation de suppression et nom du serveur à publier en `max-w-xl` / `max-w-2xl`, recherche de
    serveur et confirmation de suppression du compte en `max-w-md`, Game.ini en `max-w-[100ch]` ; ajout à
    la main : espèce en `max-w-xl` dès 1280 px, nom et sexe sur 4 colonnes ; parents de la fiche en
    `max-w-xl` ; filtres de la bibliothèque sur 4 colonnes dès 1536 px. Les panneaux restent pleine
    largeur. Contrôle : aucun champ de plus de 700 px de 360 à 2560 px.
  - Passes du 14/12/2026 (Impeccable réduit au détecteur, 0 défaut, plus une revue des captures, pas
    une critique notée ; mobile-native ; web-design-guidelines) : en-têtes du
    tableau des stats de la fiche abrégés sous 640 px (Sauv., Mut., Dom., lus en entier) pour que les
    5 colonnes tiennent à 360 px ; Game.ini à 16 px sur téléphone (pas de zoom iOS) ; minuteur terminé
    à 85 % d'opacité au lieu de 70 % (texte gris à 3,7:1, sous le seuil AA) ; jauge des minuteurs
    nommée d'après le minuteur ; `autocomplete="off"` sur les noms (tribu, serveur, minuteur).
  - Vérifié à 375, 768 et 1440 px sur 16 adresses (données de Batdark copiées en local) : aucun
    défilement horizontal, console sans erreur hors le 404 attendu d'une invitation inexistante.
- **Mise en page de chaque page : choisie par Dylan le 15/12/2026** sur la page de choix
  `/choix-declinaison` (37 points, retours envoyés par « Envoyer à Claude »), appliquée le jour même ;
  la page de choix est supprimée. Ce qui est retenu :
  - plan d'élevage : en-tête en panneau à bandeau (couples retenus sur possibles), interrupteur
    « Sans mutations » à deux états, stats à améliorer en en-têtes de colonne cliquables avec la
    meilleure valeur de la lignée dessous, couple en panneau à coins coupés, « 3/6 » doré au lieu du
    score (score au survol, étoile sur le 1er), valeurs en cases teintées D-28 avec points **et
    valeur en jeu du bébé** (demande de Dylan), niveau du bébé et probabilités en phrases « 1 sur N »,
    « Accoupler » en icône (détail au survol), plafond de 20 mutations en pastille « 20/20 » sur le
    nom, stat mutée des deux côtés en réserve dans la phrase du niveau, états vides en panneau avec le
    compte et le lien d'ajout ;
  - fiche d'un dino : rendu du dino à côté du nom, tableau Stat / Valeur / Points (teintés D-28) /
    Meilleur de la lignée (M×n gardé à côté des points, points domestiques au survol), compteurs
    « n / 20 » avec « Corriger », colonne d'identité à gauche (couleurs, mutations, fixe dès 1024 px),
    arbre réduit aux parents et grands-parents avec « Voir 5 générations » ;
  - minuteurs : liste d'abord, formulaire derrière « + Nouveau minuteur », minuteur fini annoncé en
    doré (« Fini … ») à sa place, sans opacité réduite ;
  - tribu : gros bouton « Copier le lien d'invitation » en tête, onglets Membres / Serveur / Zone
    sensible (flèches du clavier), réglages du serveur en trois étapes (serveur partagé ou officiel,
    Game.ini, vérifier et enregistrer ou publier) ;
  - ajout à la main : identité à gauche, tableau d'inventaire à droite (En jeu, Sauvage, Domestique) ;
  - espèces : vignettes dessinées seulement quand elles approchent de l'écran (IntersectionObserver),
    dessin de l'espèce dans l'en-tête de la fiche (un seul bouton, « Ajouter à mon élevage »), stats
    de base en barres du gain sauvage (stats en pourcentage listées à part, gain domestique gardé dans
    le texte) ; fiche espèce remplacée le 19/12/2026 (voir « Fiche espèce » plus bas) ;
  - accueil : titre « De l'apprivoisement au dino parfait » (choisi par Dylan), aligné à gauche, trois
    portes numérotées (Bibliothèque, Apprivoiser, Espèces ; pas de nombre d'espèces : il chargerait
    toutes les données d'ASB sur l'accueil), arguments en liste à filets ;
  - connexion en deux colonnes, suppression du compte repliée, mentions légales en panneaux,
    chargement en panneaux vides (`LoadingPanels`, sans animation), 404 en panneau avec Bibliothèque
    et Espèces.
- **Couleurs des dinos sur les pages publiques** (choix de Dylan du 15/12/2026, page `/choix-couleurs`
  supprimée) : plus de vert, ardoise et sable pour tout le monde. Chaque région prend une des couleurs
  qu'ASB liste pour l'espèce à l'état sauvage, tirée au hasard une fois par visite (un rechargement
  tire à nouveau) ; la fiche d'une espèce montre donc le même tirage que sa vignette, et Apprivoiser
  aussi. Données : `packages/core/data/wild-colors-asa.json` (palette utilisée et couleurs par région,
  par nom d'espèce, 13 Ko compressé), produit par `build:species`. Pendant le pré-rendu et
  l'hydratation, tirage 0 (même rendu que la page statique), puis le tirage de la visite
  (`useSyncExternalStore`). Une espèce sans couleurs sauvages dans ASB garde l'ancien trio. Nom
  accessible du dessin : le nom de l'espèce. Les dinos de la bibliothèque gardent leurs couleurs.
- **Envoi des retours d'une page de choix** (14/12/2026) : bouton principal « Envoyer à Claude »
  (contour cyan, sans animation), « Copier mes retours » gardé en secours. En dev seulement, le plugin
  Vite `apps/web/vite-plugins/retours.ts` (`apply: "serve"`, absent du build et du Worker) reçoit
  `POST /__retours/<page>` (JSON `{ page, envoyeLe, retours: [{ point, titre, choix, commentaire }] }`,
  200 Ko max) et écrit `.retours/<page>.json` à la racine du dépôt (fichier temporaire puis renommage)
  plus un historique `<page>-<horodatage>.json` ; `.retours/` est ignoré par git. Tous les points
  partent, un point sans choix vaut « Actuel ». Hors du serveur de dev, le message propose la copie.
  Toute future page de choix réutilise le plugin en postant sous son propre nom.
- Finition (validée par Dylan le 01/11/2026 sur ordinateur et téléphone) :
  - critique Impeccable traitée : import en bouton principal une fois la bibliothèque remplie, avec
    à côté la copie du chemin de DinoExports (D-38)
    (zone de dépôt complète seulement quand elle est vide), lien « Aller au contenu », en-têtes
    abrégés lus en entier par les lecteurs d'écran ;
  - break-ui : nom vide affiché « Sans nom », colonne du nom bornée (le nom passe à la ligne, les
    stats restent visibles sur téléphone), noms longs de la liste des meilleures coupés avec le nom
    complet au survol, serveur et tribu complets au survol ;
  - mobile-native : `viewport-fit=cover`, `theme-color`, pas de flash au toucher, contrôles sans
    délai ni sélection au appui long, barre de sélection et notifications au-dessus de la barre
    d'onglets ;
  - maquette `/refonte` retirée.

Avant ce passage :

Le site tourne sur le thème shadcn par défaut, polices système (RSE-01, RSE-03 : aucune requête
vers un tiers). Première refonte lancée : trois directions appliquées à la page Bibliothèque, avec
des variantes de composants à combiner. Maquette : `/refonte` (non liée au menu, branche
`feature/refonte-design`). **Dylan choisit** ; rien n'est retenu tant qu'il n'a pas tranché.

Pourquoi la Bibliothèque : c'est la page où on passe le plus de temps (tableaux de stats, meilleures
valeurs, mutations), et la plus dense. Si une direction tient là, elle tient partout.

## Fiche espèce (19/12/2026)

Choix de Dylan du 19/12/2026 sur la page `/choix-fiche-espece` (supprimée après le choix), appliqués
le jour même à `/especes/<slug>` (EF-18), composants dans `apps/web/app/components/species/`. Les 8 points :

1. **A, dessin en grand** : le dessin aux couleurs sauvages prend la moitié de la largeur (dès
   640 px, carré, 512 px au plus), le nom et la ligne grise à côté ; plus de bouton ni de lien de
   retour en tête (les actions sont au point 2, la liste des espèces au point 7).
2. **C, menu de jeu** : liste à filets sous le titre, l'action à gauche, son état à droite (« 12
   dinos », « 2 en cours », « 2 dinos minimum »), une flèche cyan ; lignes de 44 px. Ordre :
   apprivoiser, mes dinos, plan d'élevage, minuteurs, ajouter. Plan et minuteurs absents pour une
   espèce qui ne se reproduit pas. Les minuteurs n'ont pas de filtre par espèce : le lien ouvre la page.
3. **B + A** : bloc « Mes <espèce> » sous les actions : le nombre dans la tribu avec ♀ / ♂ et
   « Voir dans la bibliothèque » (`/bibliotheque?espece=<id>`), puis les 3 plus proches du parfait,
   étoile et score dorés (« 4/6 », « Parfait ») calculés par `analyseLine` comme dans la
   bibliothèque, avec les réglages de la tribu. Le fichier des espèces n'est chargé que si le
   joueur a des dinos de l'espèce.
4. **A** : panneau « Élevage » avec les mêmes lignes, la source sous le titre (« Valeurs
   officielles », ou « Réglages de la tribu « X » (serveur Y) », suivi de « multiplicateurs
   d'élevage officiels (x1) » quand c'est le cas) ; durées par `breedingTimes()` de
   `packages/core/src/timers.ts`, comme les minuteurs ; seules les valeurs d'élevage de l'espèce
   partent dans la page, les réglages de la tribu s'appliquent dans le navigateur.
5. **C** : plus de panneau « Régions de couleur » ; les régions en légende sous le dessin
   (« Régions de couleur : 0 Body · 1 Spine · … », noms d'ASB, en anglais comme avant).
6. **C** : stats repliées dans un `<details>` natif à l'allure d'un bandeau de panneau (titre
   étroit, filet cyan, « Afficher / Masquer », chevron), tableau Stat / Base / + Sauv. / + Dom.
   dedans ; le tableau est dans le HTML pré-rendu. Les barres du gain sauvage sont retirées.
7. **B + lien vers toutes les espèces** (commentaire de Dylan : « au milieu toutes les espèces ») :
   en bas, espèce précédente à gauche et suivante à droite avec leur petit dessin, « Toutes les
   espèces » au milieu.
8. **B** : le visiteur ne voit que « Apprivoiser un <espèce> » et une phrase « Connecte-toi avec
   Discord pour… » ; pas de bloc « Mes … ». Connecté sans dino : « Pas encore de … », « Ajouter à
   la main » et « Importer des exports ».

La page pré-rendue est celle du visiteur (titre, dessin, élevage officiel, couleurs, stats
repliées, navigation). Connecté, la bibliothèque (`/api/creatures`, 401 pour un visiteur) et les
minuteurs arrivent dans le navigateur, une fois en arrivant sur les fiches (passer à l'espèce
voisine ne recharge rien) ; la place des 3 plus proches du parfait est gardée pendant leur calcul.
Les blocs du joueur peuvent encore pousser le panneau Élevage vers le bas, surtout sur tablette et
téléphone où le dessin est petit ou au-dessus : non vérifié dans un navigateur.

Adaptation : à partir de 1024 px, Élevage et Stats de base sont côte à côte pour occuper la largeur
(règle « pleine largeur ») ; empilés en dessous.

### Fiche d'une créature sans données (20/12/2026, D-46)

Les 8 créatures de Dragontopia absentes d'ASB (Khoron, Nanuqo, Pyraxus, Qilin, Silvanor, Vitryon,
Xeranox, Zuffin) ont une fiche `/especes/<slug>`, pré-rendue et dans le sitemap, et une tuile dans la
liste. Liste dédiée aux pages publiques : `buildPublicCatalog(ASA_SPECIES, TAMING_METHODS)`
(`packages/core/src/catalog.ts`) = catalogue + méthodes `notInAsb`, champ `data: null` et `pending`
(extension, date) pour celles-ci. La bibliothèque, l'extracteur, l'ajout à la main, les minuteurs et
le plan gardent `buildCatalog`. Si ASB publie l'espèce (même identifiant ou même nom), elle redevient
une fiche normale, sans doublon (testé) ; l'entrée `notInAsb` est alors à retirer de
`taming-methods.ts` (le test de `taming.test.ts` le rappelle).

Depuis le 20/12/2026 (D-47), le Vitryon a nos propres valeurs (`packages/core/src/own-species.ts`) et une
fiche complète ; les 7 autres ont suivi avec les valeurs du wiki d'ARK (D-50). Plus aucune fiche « stats à venir », le code
de D-46 reste pour une prochaine créature. Une espèce sans temps d'élevage relevés
(`breedingTimesUnknown`) a une fiche et entre dans le plan d'élevage, mais pas dans les minuteurs ; son
panneau Élevage dit que les temps ne sont pas encore relevés en jeu. Plus aucune espèce dans ce cas depuis le 28/12/2026 (D-51).

- **Fiche** : le dessin du dossier de la créature dans ARK (D-48, plus bas) ; à défaut, la patte
  grise des tuiles (coins coupés, tirée dans le HTML pré-rendu), légende « Pas encore de dessin pour
  cette créature » ; nom, ligne « Extension
  Dragontopia (sortie le 10/12/2026) » ; une seule action,
  « Apprivoiser un X » (`/apprivoiser?espece=<id>`), connecté ou non, sans phrase de connexion.
  Panneau « Stats et élevage pas encore publiés » à la place d'Élevage et des stats de base : les
  valeurs ne sont pas encore disponibles, elles arriveront avec une prochaine mise à jour des
  données. Ni Mes dinos, ni plan, ni minuteurs, ni ajout, ni régions de couleur ; aucune valeur
  inventée. Précédente / Toutes les espèces / Suivante comme les autres, dans l'ordre alphabétique.
- **Liste** : tuile comme les autres, avec la ligne « Dragontopia · stats à venir » en petit sous le
  nom. Corrigé le 20/12/2026 : « Dragontopia · à venir » laissait croire que la créature n'était pas
  sortie (l'extension l'est depuis le 10/12/2026) ; ce qui manque, ce sont les stats et le temps
  d'élevage, comme le dit l'encadré de la fiche.
- **SEO** : titre « X (Dragontopia) : apprivoisement dans ARK Survival Ascended », description qui
  annonce « Stats et élevage pas encore publiés » ; fil d'Ariane comme les autres fiches.
- Les étapes d'apprivoisement (CC BY-NC-SA) restent sur `/apprivoiser`, qui ne renvoie pas encore vers
  ces fiches (son lien « fiche de l'espèce » parle d'incubation et de maturation).
- **Images (20/12/2026, D-48)** : les 8 créatures ont chacune le dessin de leur dossier dans ARK
  (ark.wiki.gg, `ASA_<Nom>_Doss.png`, © Studio Wildcard) : une créature façon vitrail sur un fond de
  pierre grise, recadrée par nous, en WebP (≈ 640 px de large, 40 à 67 Ko), dans
  `apps/web/public/creatures/<Nom>_ASA.webp`. Pas de masque `_m` : aucun coloriage par région, ni
  filtre ni teinte, l'image telle quelle (le fond de pierre en fait partie). La donnée est un champ
  `image { file, width, height }` de chaque méthode `notInAsb` (`taming-methods.ts`), repris par
  `buildPublicCatalog` (`PublicSpeciesEntry.image`, null sinon) ; sans image, repli sur la patte grise.
  Fiche : `<img>` avec `width`/`height` (pas de saut de mise en page), liseré aux coins coupés des
  tuiles (ni ombre ni arrondi), `alt` « Dessin du dossier de X dans ARK », légende « Dessin du dossier
  de la créature dans ARK, © Studio Wildcard. ». Liste : la même image dans le carré de la tuile,
  `object-contain` (rien n'est coupé ; les images ne sont pas carrées, une bande grise de la tuile
  reste au-dessus et en dessous), `loading="lazy"`. Crédit dans les mentions légales. La page
  `/apprivoiser` n'affiche pas ces images (patte grise).
- Non vérifié dans un navigateur (seulement le HTML pré-rendu et les tests).

## Apprivoiser : grille de nourriture, mise KO à la main, « À lui donner » (28/12/2026)

Choix de Dylan du 28/12/2026 (1 B, 2 A, 3 A), sur `/apprivoiser` (EF-29). Composants dans
`apps/web/app/components/taming/`. Vu dans le navigateur le 28/12/2026 à 1552 et 375 px (Paléoctopus, Rex, Qilin,
Vitryon ; Zuffin et Umbra sur ordinateur) : aucun débordement ni nom coupé, flèches du clavier et focus corrects.

- **Grille de nourriture** (`food-grid.tsx`), comme l'inventaire du jeu : le panneau Nourriture garde en
  tête la nourriture choisie (quantité, temps, efficacité, niveau une fois apprivoisée), puis une seule
  grille remplace la liste et le menu du téléphone, la même sur tous les écrans. Colonnes de 5,5 rem au
  moins, remplies d'après la largeur du panneau. Case : image, quantité en grand (« par N » si la
  nourriture se donne par repas), temps en petit, nom français sur 2 lignes au plus (Saira étroite ;
  entier dans le nom accessible et au survol). Éclair cyan devant le temps de la plus rapide. Ordre :
  de la plus efficace à la moins efficace.
  - Case choisie : bord cyan doublé vers l'intérieur, fond cyan léger et coche dans le coin (pas la
    couleur seule). Boutons radio natifs : les flèches du clavier changent de case ; focus en contour
    clair dessiné dans la case (les coins coupés du panneau rogneraient un contour extérieur).
  - Une espèce à valeurs non vérifiées (`foodsToConfirm`) : « Quantités à confirmer en jeu » en tête du
    panneau, filet ambre ; le pied de page dit d'où viennent les nourritures.
- **Mise KO : à la main** (Paléoctopus) : à la place du panneau des armes, même place (à droite de la
  nourriture). Icône et « 25 biotoxines au minimum » (selon le niveau, pas le multiplicateur), étapes
  numérotées, « À éviter », source et date de lecture, comme le panneau des étapes (pièces communes dans
  `steps.tsx`). Aucune arme ni nombre de coups, ni dégâts dans le lien partagé. La phrase des
  anti-réveil au-dessus ne parle que de l'après-KO, pour ne pas dire « rien à prévoir » à côté des
  biotoxines à donner.
- **Bande « À lui donner »** : au-dessus des étapes, sur fond `panel-2` à coins coupés : chaque objet
  (image et nom français) puis la note ; la note seule pour les dragons à tablette ; rien sans objet ni
  note. Aucune quantité inventée.
- **Sans image** (`item-icon.tsx`, images dans `public/items/`) : jamais d'image cassée ni de dessin de
  remplacement. Dans la grille, le nom prend la place de l'image ; dans la bande « À lui donner » et les
  anti-réveil, le nom ou le nombre restent seuls. Les images portent `alt=""` : le nom est écrit à côté.

## Boss et élevage des dragons (28/12/2026)

Avec les composants existants, sans nouvelle direction artistique.

- **Tribut d'un boss** (Drathorak, sur « Apprivoiser ») : au-dessus des étapes, sur fond `panel-2` à
  coins coupés, un vrai tableau avec légende et en-têtes, une ligne par difficulté (Gamma, Bêta,
  Alpha) et trois colonnes seulement : difficulté (niveau de joueur dessous), tribut (un objet par
  ligne), chance. La chance en solo est écrite sous le tableau. Le texte passe à la ligne dans les
  cases, pour que la page ne défile pas de côté sur un téléphone. En tête du panneau : « Boss à
  battre ».
- **Sa fiche publique** : celle d'une créature sans données, avec un panneau « Pas de stats pour
  l'instant » qui dit « On ne sait pas encore s'il se reproduit », sans promesse d'élevage ; dans la
  liste des espèces, « Dragontopia · boss ».
- **Phrase d'élevage** : dans le panneau « Élevage » des 11 dragons de Dragontopia, en tête, filet
  ambre : « Pour les accoupler, il te faut la compétence « Dragon Mating ». » Nulle part ailleurs.

## Apprivoiser : point faible à côté du corps, nombre et complément (28/12/2026)

Choix de Dylan du 28/12/2026 (1 A, 2 A, 3 A), sur `/apprivoiser` (EF-29).

- **Mise KO à deux nombres** : la case à cocher « Viser la zone la plus sensible » disparaît. Chaque
  arme montre côte à côte, à la même taille, « Corps » et le point faible (« Tête ×1,5 », en cyan).
  Sans point faible, un seul nombre sans étiquette. Os au nom inconnu : « Point faible », jamais une
  partie du corps devinée. Les armes restent sur deux colonnes : sur téléphone, les deux nombres sont
  un peu plus petits pour rester côte à côte jusqu'à 3 chiffres ; au-delà, le second passe dessous avec
  son étiquette. Zones et noms : `bodyParts` dans `packages/core/src/taming.ts`.
- **Zone protégée** : sous les armes, filet ambre, une phrase par zone (tête, dos, tronc) : « Ne vise
  pas la tête : elle ne prend que 15 % de la torpeur. »
- **Nombre et complément** : en tête du panneau Nourriture, le nom de la nourriture choisie avec
  « − 8 + / 17 » (boutons de 44 px au doigt, champ saisissable). Sous le total : « Je complète avec »
  (liste native) et « Il t'en faut », le nom à côté du nombre. Puis Temps, Efficacité, Une fois
  apprivoisée. Au total, rien ne change. « La plus efficace » et « le plus rapide » sont cachés pendant
  un mélange. Une espèce à une seule nourriture n'a pas de réglage. La grille garde les chiffres de
  chaque nourriture seule. Le lien partagé ne porte le mélange que s'il y en a un.

## Choix de Dylan (01/11/2026, D-35)

Lien de la combinaison : `/refonte?d=c&carte=2&bouton=2&stat=1&repere=1&anim=1&densite=1&couleurs=3`

- Direction **C. Console de tribu**
- Cartes des espèces : **Panneau** (coins coupés, bandeau d'en-tête, filet cyan)
- Boutons : **Contour**
- Meilleures stats : **Case teintée** (la barre de niveau en plus a été essayée après la critique, Dylan garde la case seule)
- Le plus proche du parfait : **Étoile**
- Animations : **Aucune**
- Densité : **Serrée**
- Couleurs des dinos : **Colonne à part** (régions utilisées seulement, liseré pour les couleurs sombres)

## Critique Impeccable du 01/11/2026 et corrections (P1)

Note 20/40, rapport dans `.impeccable/critique/`. Corrigé dans la maquette :

- **Signal des meilleures** : aucune marque quand l'espèce n'a qu'un dino ; pas de fond teinté quand plus de la moitié de la lignée partage la valeur (chiffre vert seul).
- **Plus proche du parfait** : étoile dorée dessinée (plus de caractère ★) avec le score écrit (« 4/6 ») ; ligne « Plus proche du parfait : nom, 4/6 » dans l'en-tête de l'espèce ; ces dinos passent en tête de leur lignée.
- **Noms identiques** : le nom est l'en-tête de sa ligne, les cases à cocher annoncent sexe et niveau, la liste des meilleures dit « 11 dinos » sur une égalité et renvoie à la ligne quand il n'y en a qu'un.
- **Tablette et mobile** : case et nom fixés à gauche quand le tableau défile ; menu en icônes seules de 768 à 1023 px ; barre d'onglets en bas sous 768 px (corrigé le 14/12/2026 d'après le code) ; compteurs retirés sur mobile ; champs à 16 px (pas de zoom sur iPhone).

Reste (P2, plus tard) : bandeau d'import en simple bouton, contour des champs à 3:1, placeholder à 4,5:1, cases de 24 px, lien d'évitement, légende du tableau.

## Le sujet

- **Qui** : joueurs d'ARK Survival Ascended en tribu, souvent sur un second écran pendant la partie.
- **Ce que la page doit faire** : voir d'un coup d'œil les meilleures stats de chaque lignée, avec
  et sans mutation, et quel dino est le plus proche du parfait.
- **Contraintes gardées** : vert = meilleure stat sans mutation, ambre = avec mutation (D-28) ;
  ★ / « Parfait » à côté du nom (D-31) ; M×n (EF-15) ; lisible en AA.

## Les trois directions proposées

### A. Carnet de terrain

- **Idée** : le carnet de l'éleveur, comme les notes d'explorateur du jeu.
- **Références** :
  - carnets Rite in the Rain (papier jaune tout-temps, grille imprimée, couverture verte) ;
  - les dossiers de créatures d'ARK (croquis à l'encre, annotations à la main) ;
  - carnets de naturalistes.
- **Palette** :
  - papier `#ECE3B5`, grille `#34452B` à 9 % ;
  - encre `#1E2B24`, couverture `#34452B` ;
  - crayon rouge `#A8302A` ;
  - vert `#2C6A33`, ambre `#8A5000`.
- **Typo** : Zilla Slab (titres, comme les en-têtes imprimés des carnets), Instrument Sans (texte et
  chiffres), Reenie Beanie (annotations au crayon, uniquement les repères).
- **Signature** : les meilleures stats entourées au crayon, le repère du meilleur dino écrit à la main.

### B. Registre d'élevage

- **Idée** : le stud-book, le registre généalogique des éleveurs de chevaux et de chiens.
- **Références** :
  - General Stud Book (Weatherbys) et certificats de pedigree ;
  - *Werner's Nomenclature of Colours* : planches de couleurs nommées, comme les couleurs d'ARK.
- **Palette** :
  - page `#F3F4F0`, encre marine `#17243A` ;
  - reliure bordeaux `#6B1E2A`, filets `#C7CCD2` ;
  - vert `#1D6847`, ambre `#975000`, or `#86651A`.
- **Typo** : Newsreader seule (tailles optiques, petites capitales pour les en-têtes de colonnes,
  chiffres alignés).
- **Signature** : la reliure sur le bord gauche, la table des espèces à points de conduite, les
  couleurs en pastilles nommées comme une planche.

### C. Console de tribu

- **Idée** : l'interface du jeu (inventaire et panneau de stats d'ASA, terminaux Tek).
- **Justification du fond sombre** : on l'utilise pendant la partie, souvent le soir.
- **Palette** : nuit `#0E1B23`, panneau `#142632`, texte `#D6E5EB`, cyan du jeu `#6CCFE0`, vert
  `#5BC88C`, ambre `#EFA43E`, or `#E7C267`. Le fond reprend le bleu-ardoise d'ASA, pas un noir néon.
- **Typo** : Saira seule, la largeur fait la hiérarchie (étroite pour les titres et repères, normale
  pour les données).
- **Signature** : barres de niveau sous les stats comme dans le jeu, coins coupés des panneaux,
  barre latérale en onglets.

## Variantes de composants (combinables avec chaque direction)

| Élément | 1 | 2 | 3 |
|---|---|---|---|
| Cartes des espèces | Sans cadre (filet) | Panneau | Fiche à onglet |
| Boutons | Plein | Contour | Étiquette (coin coupé) |
| Meilleures stats | Case teintée | Cerclée | Barre de niveau |
| Le plus proche du parfait | Étoile | Score (5/6) | Ruban sur la ligne |
| Animations | Aucune | Ouverture des espèces | Séquence d'entrée + tracé des repères |
| Couleurs des dinos | Pastilles | Bande | Colonne à part |
| Densité du tableau | Serrée | Aérée | |

Chaque direction a une combinaison conseillée (bouton dans le panneau de choix).

## Points ouverts

- Polices chargées depuis Google Fonts dans la maquette seulement ; Saira est hébergée sur le vrai site.
- A et B sont en clair, C en sombre. Le mode inverse de la direction retenue reste à dessiner.
- Icônes lucide sans retouche : à revoir avec la direction retenue.
