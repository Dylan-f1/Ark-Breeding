# Audit qualité : performance, accessibilité, référencement

Date : 18/12/2026. Branche `fix/ENF-01-qualite`. Exigences visées : ENF-01, ENF-03, ENF-05, RSE-01,
RSE-02, O-02. Le design (D-35) n'a pas été touché : aucune couleur, police ni mise en page n'a changé.

## Méthode et limites

Fait :

- lecture du code de `apps/web` (routes, coquille, composants de la saisie, du plan d'élevage, de
  l'apprivoisement, des listes), de `apps/api/wrangler.jsonc`, de `public/_headers` et de
  `react-router.config.ts` ;
- `npm run build`, puis mesure du poids brut et compressé (gzip niveau 9) de chaque fichier produit et,
  page par page, de ce que le navigateur télécharge : HTML, fichier `.data`, JS et CSS préchargés,
  police latine (script jetable dans le dossier temporaire, hors dépôt) ;
- calcul des rapports de contraste WCAG des variables CSS de `app.css`, y compris les couleurs
  mélangées par une opacité (`text-primary/50`, `ring/50`) ;
- lecture du HTML pré-rendu pour vérifier titres, descriptions, canoniques, Open Graph et JSON-LD.

**Non mesuré** (ni navigateur, ni Lighthouse, ni serveur, comme demandé) :

- le LCP réel en 4G et le score Lighthouse (ENF-01, ENF-05 : seuil de 95) ; les poids ci-dessous sont des
  poids de fichiers, pas des temps ;
- l'EcoIndex (RSE-01) ;
- la navigation au clavier de bout en bout, le piège à focus des boîtes de dialogue, les lecteurs d'écran :
  jugés d'après le code (composants Radix pour les menus, boîtes de dialogue et listes) ;
- les captures à 375 / 768 / 1440 px ;
- les contrastes de texte posé sur les dessins de créatures (aucun texte n'y est posé).

Un des builds a échoué une fois sans que j'aie relevé le message d'erreur ; relancé tel quel, il a réussi, et
les builds suivants aussi. Cause non identifiée (le disque était presque plein au début du travail : 99 %).

Autres limites : `/mentions-legales` reçoit maintenant son propre HTML pré-rendu (au lieu de la coquille de
repli commune) ; son hydratation n'a pas été testée dans un navigateur. Le HTML produit a été relu, pas exécuté.
Le nouveau repère `<header>`, l'annonce des changements de page et les anneaux de focus ajoutés n'ont pas été
vus à l'écran.

## Poids mesurés des pages publiques (build du 18/12/2026, après corrections)

Ko, brut / gzip. Chaque page charge : HTML, `.data` (données de la page, pour la navigation interne),
`entry.client` (React, React Router, Radix, zod), `app` (composants et calculs partagés), le CSS, le
chargeur de route, la police latine.

| Page | HTML | `.data` | JS + CSS | Police | Total brut | Total gzip |
| --- | --- | --- | --- | --- | --- | --- |
| `/` (accueil, coquille avant le démarrage de l'app) | 2,7 / 1,2 | — | 940,1 / 264,5 | 96,6 / 96,6 | 1 039 | 362 |
| `/especes` | 106,9 / 10,5 | 11,3 / 3,4 | 942,7 / 266,0 | 96,6 / 96,6 | 1 158 | 377 |
| `/especes/rex` (fiche type) | 20,4 / 5,7 | 1,4 / 0,7 | 945,6 / 266,6 | 96,6 / 96,6 | 1 064 | 370 |
| `/apprivoiser` | 152,5 / 35,2 | 107,1 / 27,7 | 945,0 / 267,0 | 96,6 / 96,6 | 1 301 | 427 |
| `/mentions-legales` | 5,6 / 2,2 | — | 946,5 / 267,4 | 96,6 / 96,6 | 1 049 | 366 |

« JS + CSS » additionne le chargeur (`manifest`), `entry.client`, `root`, `app`, le CSS et le chargeur de la route.
Chaque ligne = HTML + `.data` + JS/CSS + police (valeurs brut / gzip).

- **Transféré (gzip) : 0,36 à 0,43 Mo par page, dessins exclus.** RSE-01 (1 Mo hors aperçu 3D) est tenu sur ce
  critère. Lu sur le poids décompressé, toutes les pages dépassent 1 Mo (1,04 à 1,30 Mo) : voir « À valider »,
  point 5. Les dessins de créatures ne sont pas dans ces totaux : voir ci-dessous et le point 7.
- Gros morceaux : `entry.client` 624 Ko brut / 194 Ko gzip (React, React DOM, React Router, Radix, zod),
  `app` 239 / 56, CSS 68 / 12, police latine 97 (déjà compressée, WOFF2). La police latine étendue
  (66 Ko) ne part que si une page affiche un caractère qui n'est pas dans la latine.
- **Données d'espèces : bien isolées.** `species-data` (493 Ko brut / 41 Ko gzip) est un chunk à part,
  chargé à la demande : jamais préchargé par une page publique, absent de `entry.client`. Il ne part que
  pour la bibliothèque, l'ajout, le plan d'élevage, la fiche d'une créature et les minuteurs. Les pages
  publiques reçoivent seulement leurs données pré-calculées (fiche : 1,4 Ko ; Apprivoiser : 107 Ko).
- **Dessins des créatures (EF-22) : le plus gros poids des pages publiques, hors des totaux ci-dessus.**
  626 PNG, 34,9 Mo dans `public/creatures` ; une espèce en télécharge deux (dessin + masque, des PNG non
  compressibles : environ 110 Ko en moyenne, 108 Ko pour le Rex, plus 10 Ko de `manifest.json`).
  - `/especes/rex` : environ 118 Ko de dessins.
  - `/apprivoiser` : environ 118 Ko pour l'espèce affichée, plus 110 Ko par espèce récente ou résultat de recherche
    quand la liste est ouverte (au plus 8 résultats avec images).
  - `/especes` : une vignette par espèce, chargée quand elle arrive à 200 px de l'écran
    (`app/routes/species-list.tsx:75`). **Estimation, non mesurée** (grille de 2 colonnes à 375 px, 8 colonnes à
    1 440 px, tuiles d'environ 145 à 170 px de large, une vingtaine de lignes de 8 tuiles à parcourir en tout pour 179 espèces) :
    environ 9 tuiles, soit 1 Mo, au premier écran d'un téléphone ; environ 45 à 50 tuiles, soit 5 Mo, au premier
    écran d'un ordinateur à 1 440 px ; jusqu'à 20 Mo en descendant toute la liste. Cela dépasse largement 1 Mo.
    Le premier écran n'est pas le LCP (le texte l'est), mais le poids est réel : point 7.
- Le HTML d'Apprivoiser (152 Ko) contient les données une fois en clair, et le `.data` les répète : c'est
  le fonctionnement de React Router, utile à la navigation interne.

## Performance (ENF-01, RSE-01)

| Constat | Fichier:ligne | Impact | Correction | Statut |
| --- | --- | --- | --- | --- |
| La police Saira n'était découverte qu'après lecture du CSS | `app/root.tsx:21` | Un aller-retour de plus avant le premier texte (LCP). Le `font-display: swap` existait déjà (`app/app.css:16`) | `links()` du root : préchargement de `saira-latin.woff2` seule (`crossorigin`, nécessaire pour une police) | Corrigé |
| Polices et dessins sans règle de cache : Cloudflare les redemande à chaque visite (`max-age=0`, revalidation) | `public/_headers` | Requêtes inutiles au retour d'un joueur ; les dessins ont 40 à 100 Ko | `Cache-Control: public, max-age=604800` sur `/fonts/*` et `max-age=86400` sur `/creatures/*` (pas `immutable` : noms non hachés). Règles ajoutées sous la règle existante de `/assets/*`, sans toucher aux en-têtes de sécurité du même fichier | Corrigé (cache seul, à signaler à l'autre ouvrier : même fichier) |
| Fichiers JS hachés déjà en cache d'un an | `public/_headers:9` | — | Déjà correct | Sans objet |
| Découpage par route | `app/routes.ts`, build | Chaque route a son chunk (0,6 à 15 Ko) ; `vendor` est fondu dans `entry.client` (groupe `vendor` de `vite.config.ts`) | Rien à changer : les totaux gzip sont à 40 % du seuil | Laissé (raison : marge suffisante) |
| `entry.client` : 624 Ko brut dont zod, Radix entier | `vite.config.ts:25` | Premier téléchargement de 194 Ko gzip, pas bloquant pour RSE-01 | Une analyse du contenu du paquet (zod côté navigateur, imports Radix) serait la prochaine piste ; elle demande un outil de visualisation, non installé ici | Laissé (raison : hors périmètre, pas de nouvel outil) |
| Données d'espèces envoyées en entier au navigateur | `app/lib/species.ts:40` | Chargement à la demande, 41 Ko gzip, seulement sur les pages connectées | Déjà bien fait (D-41 : l'apprivoisement ne charge que le catalogue et ses valeurs, 107 Ko) | Sans objet |
| Images | tout `app/` | Aucune balise `<img>` : les créatures sont des `<canvas>` à `aspect-square` (pas de décalage de mise en page) ; poids des dessins : voir ci-dessus | Rien sur les dimensions ; poids des vignettes : « À valider », point 7 | À valider (point 7) |
| Requêtes en cascade : `/api/auth/me` puis `/api/tribes` (coquille), puis `/api/tribes/current` sur Apprivoiser | `app/routes/site-layout.tsx:10`, `app/routes/public-layout.tsx:16`, `app/routes/taming.tsx:114` | Un joueur connecté attend deux ou trois allers-retours sur les pages publiques ; les taux de la tribu s'affichent un peu après la page. La 2e requête dépend de la 1re (elle n'a de sens que connecté) | Les fusionner demande un point d'API (zone de l'authentification, laissée à l'autre ouvrier) | Laissé (raison : touche l'API) |
| Le bouton du compte de la coquille publique change après le chargement (« Mon élevage » → menu du compte) | `app/routes/public-layout.tsx:36` | Léger décalage visuel pour un joueur connecté | Réserver la place demande un choix d'affichage | À valider (point 6) |
| Cache HTTP des pages pré-rendues | `wrangler.jsonc` | Cloudflare gère ETag et revalidation : une page change dès le déploiement suivant | Rien | Sans objet |

## Accessibilité (RSE-02, WCAG 2.1 AA)

Déjà en place (vérifié dans le code) : `lang="fr"` (`app/root.tsx`), lien « Aller au contenu » vers
`<main id="contenu">` (`app/components/layout/app-shell.tsx`), une navigation nommée, un pied de page, un `h1` par
page, un titre de page unique par route, tous les champs de la saisie et du plan d'élevage avec `Label`
(`library-add.tsx:175-338`), erreur de stat reliée par `aria-describedby` et `aria-invalid`
(`library-add.tsx:263`), zone `aria-live` des niveaux trouvés (`library-add.tsx:295`), boutons-icônes
nommés (`lineage.tsx` « Accoupler… », menus d'actions de la bibliothèque et de la tribu), interrupteur
`role="switch"` et boutons `aria-pressed` du plan d'élevage, arbre généalogique en listes avec liens
(utilisable au clavier), menus et boîtes de dialogue en Radix (focus piégé, rendu au déclencheur, Échap),
dessin de créature avec nom accessible (`ark-image.tsx:167`), pas d'animation décorative.

| Constat | Fichier:ligne | Impact | Correction | Statut |
| --- | --- | --- | --- | --- |
| Changer de page dans l'application n'est annoncé à aucun lecteur d'écran (le navigateur ne recharge pas) | `app/components/layout/route-announcer.tsx`, monté dans `app/root.tsx` | Un utilisateur de lecteur d'écran ne sait pas que la page a changé (WCAG 4.1.3) | `RouteAnnouncer` : zone `role="status"` invisible qui lit le nouveau titre après chaque changement d'adresse (pas à l'arrivée). Montée une seule fois dans le root, pour que le passage d'une mise en page à l'autre (Bibliothèque → Espèces) soit annoncé aussi | Corrigé |
| **Focus clavier invisible** sur les éléments à coins coupés (`clip-path` de `PANEL_CUT`, qui rogne tout ce qui est dessiné hors de la boîte) : les trois portes de l'accueil (l'anneau de focus prévu était un halo extérieur, rogné), les tuiles de la liste des espèces (aucun style de focus), les cases des parents sur la fiche d'une créature | `app/routes/home.tsx:64`, `app/routes/species-list.tsx:56`, `app/routes/creature.tsx:375` | Un utilisateur du clavier ne voit pas où il est : WCAG 2.4.7 (AA) | `focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/50` : l'anneau déjà prévu par le design (3,3:1), tracé à l'intérieur. Il n'apparaît qu'au clavier : rien ne change à la souris ni au toucher. Les autres éléments à coins coupés ne sont pas interactifs | Corrigé (à regarder à l'écran) |
| Le bandeau de gauche (logo, onglets, compte) était un `<aside>` : repère « complémentaire » au lieu de l'en-tête du site | `app/components/layout/app-shell.tsx:52` | Les lecteurs d'écran n'avaient pas de repère « bandeau » | `<header>` (même rendu : aucune classe ne dépend de la balise) | Corrigé |
| Bouton de fermeture des boîtes de dialogue nommé « Close » (anglais) | `app/components/ui/dialog.tsx:74` (et `:112`) | Nom accessible en anglais dans une interface française (WCAG 3.1.2) | « Fermer » | Corrigé |
| Bouton de fermeture des notifications nommé « Close toast » (valeur par défaut de sonner) | `app/root.tsx:51` | Idem | `toastOptions.closeButtonAriaLabel = "Fermer la notification"` ; `containerAriaLabel="Notifications"` fixé explicitement (sonner y ajoute le raccourci « alt+T ») | Corrigé |
| Le champ de recherche du sélecteur d'espèce (saisie) n'avait qu'un `placeholder` pour nom | `app/components/library/species-picker.tsx:30` | Nom accessible fragile | `aria-label="Rechercher une espèce"` | Corrigé |
| Le nombre de couples retenus du plan d'élevage change quand on coche une stat, sans annonce | `app/routes/lineage.tsx:258` | Un lecteur d'écran n'apprend pas que la liste a changé | `role="status"` sur la phrase du compte | Corrigé |
| Symboles ♂ / ♀ lus à voix haute (« signe mâle ») dans l'arbre généalogique, alors que « Mère : » et « Père : » sont déjà dits | `app/components/library/pedigree-tree.tsx:35` | Bruit pour le lecteur d'écran | `aria-hidden` sur le symbole | Corrigé |
| Contrastes du thème | `app/app.css:118-156` | Voir le tableau ci-dessous : tous les textes du thème passent AA | — | Sans objet |
| Texte d'aide (placeholder) de l'espèce sur Apprivoiser : `text-primary/50` | `app/components/taming/species-picker.tsx:150` | 3,0 à 3,4:1, sous 4,5:1. N'apparaît que lorsque la liste est ouverte (il répète le nom de l'espèce choisie) | Changer la couleur change l'apparence | À valider (point 1) |
| Interrupteur « Sans mutations » : nommé par une phrase qui contient déjà l'état (« activé » / « désactivé »), donc annoncé deux fois (« activé, interrupteur, activé ») | `app/routes/lineage.tsx:274-285` | Redondance mineure | Réécrire le libellé change le texte à l'écran | Laissé (raison : texte visible, choisi par Dylan) |
| `aria-controls` du sélecteur d'espèce d'Apprivoiser pointe vers une liste absente tant qu'elle est fermée | `app/components/taming/species-picker.tsx:127` | Sans conséquence relevée (la liste existe dès l'ouverture) | — | Laissé (raison : conforme à l'usage courant) |
| Bouton de fermeture des boîtes de dialogue : cible de 16 px | `app/components/ui/dialog.tsx:71` | WCAG 2.1 AA n'impose pas de taille (la cible minimale est un critère AAA, 2.5.5, et du 2.2 AA) | Agrandir la zone de clic change l'apparence | Laissé (raison : hors seuil AA 2.1) |
| Palette claire des notifications : `theme="system"` | `app/components/ui/sonner.tsx:15` | Sur un système en thème clair, les notifications colorées (succès, erreur) peuvent s'afficher en clair alors que le site est sombre seulement (D-35) | Forcer `theme="dark"` change l'apparence sur ces postes | À valider (point 4) |

### Contrastes du thème (rapports calculés, seuil 4,5:1 pour le texte, 3:1 pour les composants)

| Paire | Rapport |
| --- | --- |
| Texte `foreground` sur fond / carte / bandeau `panel-2` | 13,6 / 12,0 / 10,5 |
| `muted-foreground` sur fond / carte / `panel-2` / `accent` | 6,95 / 6,16 / 5,35 / **4,67** (le plus bas) |
| `primary` (cyan) sur fond / carte / `panel-2` | 9,7 / 8,6 / 7,5 |
| Texte sur bouton plein (`primary-foreground` sur `primary`) | 9,2 |
| `destructive` sur fond / carte / `panel-2` | 6,4 / 5,7 / 4,9 |
| `clean` (vert), `mut` (ambre), `gold` sur carte | 7,45 / 7,43 / 9,1 |
| Contour des champs (`input`) sur fond / carte (seuil 3:1) | 3,48 / 3,09 |
| Anneau de focus (`ring/50`) sur carte / fond (seuil 3:1) | 3,26 / 3,39 |
| **`placeholder:text-primary/50` sur fond / carte / `panel-2`** | **3,39 / 3,26 / 3,04** (sous le seuil, point 1 ; le champ est sur la carte : 3,26) |

Les bordures décoratives (`border`, 1,5 à 1,7:1) ne portent pas d'information seule : hors du critère 1.4.11.

## Référencement (ENF-05, O-02)

Déjà en place : `<html lang="fr">`, pré-rendu de la liste des espèces, de chaque fiche (179 espèces) et
d'Apprivoiser, titres et descriptions uniques sur ces pages, canoniques sur les pages publiques,
`sitemap.xml` et `robots.txt` produits au build.

| Constat | Fichier:ligne | Impact | Correction | Statut |
| --- | --- | --- | --- | --- |
| Adresse du site codée en dur à deux endroits (`site.ts` et `react-router.config.ts`) | `app/lib/site.ts`, `react-router.config.ts` | Le passage à `https://wayofark.com` demandait deux modifications | Une seule constante, `DEFAULT_SITE_URL`, dans `app/lib/site-url.ts` (fichier sans `import.meta`, lu par le build et par l'application). **Adresse actuelle gardée** : `https://ark-breeding.df-dev.workers.dev`. Pour basculer : changer cette constante, ou renseigner la variable `SITE_URL` du dépôt GitHub (le workflow la passe en `VITE_SITE_URL`, `.github/workflows/deploy.yml:23`) | Corrigé |
| La page d'accueil et les mentions légales n'étaient pas pré-rendues : le HTML reçu était la coquille « Chargement… », sans titre ni description | `react-router.config.ts` | Robots sans JavaScript, aperçus de liens (Discord, réseaux) : aucun titre | (a) `/mentions-legales` est maintenant pré-rendue : son HTML contient titre, description, canonique et Open Graph (le corps reste le chargement, la page se remplit dans le navigateur, car elle est sous la mise en page qui interroge le compte) ; (b) un titre et une description par défaut au niveau du root (`app/root.tsx:27`) : tout HTML sans page propre, dont celui de l'accueil, a désormais un titre et une description | Corrigé (accueil : voir point 2) |
| Pas de `og:url`, `og:site_name`, `og:locale`, ni de carte Twitter ; Open Graph absent de l'accueil, d'Apprivoiser, de la liste des espèces et des mentions légales | `app/lib/meta.ts` (nouveau) | Aperçus de lien incomplets | `publicMeta()` produit titre, description, canonique, `og:*`, `twitter:*` ; utilisée par l'accueil, la liste, la fiche, Apprivoiser et les mentions légales | Corrigé |
| Pas de données structurées | `app/lib/meta.ts`, `species-detail.tsx`, `taming.tsx`, `home.tsx` | Pas de fil d'Ariane ni de description de l'outil pour les moteurs | JSON-LD : `BreadcrumbList` (Accueil > Espèces > l'espèce) sur chaque fiche pré-rendue ; `WebApplication` sur Apprivoiser (gratuit, en français) ; `WebSite` sur l'accueil (celui-ci n'apparaît qu'après le démarrage de l'application, l'accueil n'étant pas pré-rendu, point 2) | Corrigé |
| Pages privées sans `noindex` | `app/routes/{library,library-add,lineage,creature,timers,tribe,account,join,login}.tsx` | Une page privée pouvait être indexée par son adresse (lien partagé) | `privateMeta()` : titre + `<meta name="robots" content="noindex">` | Corrigé (voir point 3 : lien entre `Disallow` et `noindex`) |
| `robots.txt` ne couvrait pas `/minuteurs` ni `/connexion` | `app/lib/seo.ts` (`PRIVATE_PATHS`) | Ces deux pages privées restaient explorables | Ajoutées. Un test vérifie que **toute route de `routes.ts` est soit publique, soit interdite** | Corrigé |
| Sitemap et `robots.txt` écrits en texte brut dans la configuration, sans test | `react-router.config.ts` | Rien ne signalait un oubli (c'est ainsi que `/minuteurs` était absent) | Fonctions pures `buildSitemap` / `buildRobots` / `prerenderPaths` dans `app/lib/seo.ts`, 12 tests dans `seo.test.ts` : sitemap = pages pré-rendues + accueil, une adresse par espèce, aucune page privée, titres uniques, canoniques égales à l'adresse du site, sortie de build identique aux fonctions | Corrigé |
| Aucune image Open Graph | — | Les aperçus de lien n'ont pas d'image | Il n'existe pas d'image du site (seulement `favicon.ico`) | À valider (point 3 bis) |
| 404 : le Worker répond par la coquille avec un code 200 (`not_found_handling: "single-page-application"`) | `apps/api/wrangler.jsonc:10` | Les adresses inexistantes ne sont pas des erreurs 404 pour les moteurs (« soft 404 ») | Changer cela touche le Worker | Laissé (raison : hors périmètre, zone de l'autre ouvrier) |
| Pas de `lastmod` dans le sitemap | `app/lib/seo.ts` | Faible : les moteurs s'en passent | Une date de build changerait à chaque déploiement sans que les pages changent | Laissé |

## À valider par Dylan

**1. Contraste du texte d'aide de la recherche d'espèce sur Apprivoiser** (`taming/species-picker.tsx:150`, 3,0 à 3,4:1, seuil 4,5:1).
Ce texte répète le nom de l'espèce choisie quand on ouvre la liste.
- A. `placeholder:text-primary/70` : 4,96:1 mesuré sur la carte (le champ est posé sur `bg-card`), même teinte cyan,
  un peu plus nette (recommandé). À 60 %, 4,02:1 ne suffit pas.
- B. `placeholder:text-muted-foreground` : 6,2:1 sur la carte, gris au lieu du cyan atténué.
- C. Supprimer le texte d'aide et laisser le champ vide à l'ouverture (le nom de l'espèce reste visible avant le clic).

**2. Page d'accueil non pré-rendue.** Elle n'est pas pré-rendue volontairement : pré-rendre `/` ferait de `index.html` la page d'accueil,
et le Worker sert `index.html` pour toute adresse inconnue : toutes les pages privées démarreraient avec la canonique de l'accueil.
Aujourd'hui son HTML porte un titre et une description par défaut (corrigé), et Google, qui exécute le JavaScript, lit le contenu complet.
Options :
- A. Ne rien changer (état actuel).
- B. Mettre l'accueil sous la mise en page publique (celle de `/especes`) pour la pré-rendre : le bouton du compte en bas de la barre
  deviendrait « Mon élevage » pour un visiteur, au lieu de « Se connecter ».
- C. Pré-rendre `/` et faire servir une page de repli distincte par le Worker : modifie la configuration du Worker.

**3. `Disallow` du `robots.txt` et `noindex` se contredisent.** Un robot qui n'a pas le droit d'ouvrir `/bibliotheque` ne lira jamais son
`noindex` : il peut garder l'adresse (sans contenu) si elle est liée de l'extérieur, ce qui concerne surtout les liens d'invitation
`/rejoindre/<code>` partagés sur Discord. Options :
- A. Garder tel quel : aucune page privée n'est explorée, un `noindex` reste en secours (état actuel, recommandé tant qu'aucun lien privé n'est
  indexé).
- B. Retirer `Disallow` des pages privées pour que le `noindex` soit lu : les robots téléchargent la coquille vide, rien de plus.
- C. Envoyer `X-Robots-Tag: noindex` depuis `_headers` pour ces adresses : demande de toucher le fichier des en-têtes de sécurité.

**3 bis. Image des aperçus de lien (`og:image`).** Rien n'existe. Un visuel de 1200 × 630 px doit venir d'un choix de direction artistique.
Options : A. une carte sobre aux couleurs de la console (fond bleu-ardoise, titre en Saira étroite, un dessin de créature de l'espèce
pour les fiches) ; B. le dessin du Rex colorié sur fond uni ; C. pas d'image.

**4. Notifications en thème clair** (`ui/sonner.tsx:15`). Options : A. `theme="dark"` (cohérent avec D-35) ; B. garder `system` ;
C. ne pas utiliser les couleurs « riches » des notifications. Non testé dans un navigateur : à regarder sur un poste en thème clair.

**5. Lecture de RSE-01.** « Chaque page pèse 1 Mo maximum » : mesuré en transfert, toutes les pages sont à 0,36 – 0,43 Mo. Mesuré
décompressé, Apprivoiser fait 1,30 Mo et les autres 1,04 – 1,14 Mo. À préciser dans le cahier des charges (seule la PR de Dylan
peut le faire) ; sinon, la réduction passe par l'analyse du paquet `entry.client` (point « Performance »).

**7. Poids des dessins de créatures sur la liste des espèces** (point « Dessins » des poids mesurés : environ 1 Mo au premier écran d'un téléphone,
environ 5 Mo sur ordinateur à 1 440 px, estimation). RSE-01 exclut l'aperçu 3D : dire si les vignettes de la liste comptent comme cet aperçu
ou non. Options (aucune appliquée, elles touchent l'affichage ou demandent un outil) :
- A. Garder, en l'assumant : les dessins ne bloquent pas le texte (LCP), et sont en cache 1 jour (règle ajoutée).
- B. Créer une fois des vignettes pré-coloriées de 160 px en WebP (quelques Ko chacune) avec un script de build : ce serait le plus efficace,
  mais les couleurs tirées au hasard à chaque visite (choix de Dylan du 15/12/2026) ne seraient plus celles de la vignette ; il faut aussi un
  outil d'image, non installé ici.
- C. Ne charger les dessins qu'au-delà du premier écran, ou seulement à partir de 768 px de large : la liste de téléphone reste en texte.
- D. Réduire la marge de chargement (200 px) pour ne charger que ce qui est vraiment visible.

**6. Décalage du bouton du compte** sur les pages publiques pour un joueur connecté : A. laisser ; B. réserver la largeur du bouton avec un
emplacement vide de la même taille ; C. afficher le menu du compte dès que le cookie de session est présent (demande un indicateur lisible
côté navigateur : zone de l'authentification).

## Vérifications

- `npm run typecheck` : passe (api, web, core).
- `npm test` : web 12 tests, core 129 tests, tous passent.
- `npm run build` : passe ; sitemap de 183 adresses, `robots.txt` à 9 interdictions.
- `package-lock.json` : déjà modifié avant ce travail (quatre `dev: true` devenus `devOptional: true` sur `@types/react`,
  `@types/react-dom`, `csstype`, `typescript`, aucune version changée). Je n'y ai pas touché ; `git checkout package-lock.json`
  le rétablit si Dylan ne le veut pas.
- `vitest` n'est pas déclaré dans `apps/web/package.json` : la commande `test` du site utilise celui du workspace `core`
  (déjà installé et remonté à la racine). Aucune dépendance ajoutée, mais à déclarer si Dylan préfère.

## Fichiers modifiés ou ajoutés

Ajoutés : `apps/web/app/lib/site-url.ts`, `seo.ts`, `seo.test.ts`, `meta.ts`, `apps/web/app/components/layout/route-announcer.tsx`,
`apps/web/vitest.config.ts`, ce rapport.

Modifiés : `apps/web/react-router.config.ts`, `package.json`, `public/_headers` (cache seul), `app/root.tsx`,
`app/lib/site.ts`, `app/components/layout/app-shell.tsx`, `app/components/library/pedigree-tree.tsx`,
`app/components/library/species-picker.tsx`, `app/components/ui/dialog.tsx`, et les routes `home`, `legal`, `species-list`,
`species-detail`, `taming` (méta publiques), `library`, `library-add`, `lineage`, `creature`, `timers`, `tribe`, `account`, `join`, `login`
(méta privées).
