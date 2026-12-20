# Calculateur d'apprivoisement (« notre Dododex »)

Recherche du 14/11/2026, puis spec (plus bas). Décisions de Dylan du 14/11/2026 :

- **Placement** : une page « Apprivoiser » à part (un onglet de plus dans la navigation), avec un
  sélecteur d'espèce.
- **Espèces sans données** (65 sur 178) : à remplir à la main depuis le wiki d'ARK.
- **Première version** : le noyau (nourriture, durée, narcotiques, efficacité, niveaux bonus, mise KO).
  Ni minuteur d'apprivoisement, ni recettes de kibble.

La spec attend l'approbation de Dylan ; la décision (D-41) ira au cahier des charges à ce moment.

## Ce que fait un calculateur d'apprivoisement

Dododex (le site de référence) refuse les accès automatiques (403) : sa mise en page et ses textes
n'ont pas été lus, et ne seront pas copiés. Le périmètre vient du calculateur d'ARK Smart Breeding
(ASB, MIT, notre source de données) :

- **Entrées** : espèce, niveau sauvage, réglages du serveur (vitesse d'apprivoisement, consommation
  de nourriture, usure du torpeur), nourriture donnée, Elixir sanguin (affinité × 0,7).
- **Sorties** : nombre de chaque nourriture, durée totale, torpeur à compenser (baies narcotiques,
  champignons acerbes, narcotiques, biotoxines), efficacité d'apprivoisement, niveaux bonus,
  nourriture à faire tomber, temps avant le réveil.
- **Mise KO** : nombre de coups par arme (massue, fronde, arc, arbalète, fléchettes, harpon, aiguillon
  électrique) avec `boneDamageAdjusters` par espèce (présent pour 163 des 178 espèces du catalogue).
- **Apprivoisement passif** : il se calcule avec les multiplicateurs « éveillé » (`wakeAffinityMult`,
  `wakeFoodDeplMult`) pour les espèces `nonViolent`.

## Données (ASB, MIT)

| Source | Contenu |
|---|---|
| `values.json` + `ASA-values.json` | par espèce : `taming` (`violent`, `nonViolent`, `tamingIneffectiveness`, `affinityNeeded0`, `affinityIncreasePL`, `torporDepletionPS0`, `foodConsumptionBase`, `foodConsumptionMult`…), `boneDamageAdjusters`, `immobilizedBy` |
| `tamingFoodData.json` | 160 espèces, clé = **nom** de l'espèce : liste `eats` et `specialFoodValues` (`a` affinité, `f` nourriture, `q` quantité). Clé `default` = valeurs de base de 31 nourritures |
| `kibbles.json` | recettes des 6 qualités de kibble |
| `Taming.cs` | les formules (à porter en TypeScript, en gardant l'en-tête « ported from ASB, MIT ») |

`build-species.mjs` copie déjà le bloc `taming` mais le retire du fichier final : à conserver, en
fichier séparé pour ne pas alourdir le fichier de la bibliothèque (~500 Ko).

Règles de calcul à garder : multiplicateur imposé par le jeu ×4, cas de la Mantis (3 min par prise),
usure du torpeur exponentielle `ps0 + (niveau-1)^0,8004 / (22,3967 / ps0)`, efficacité
`1 / (1 + inefficacité × nourriture/affinité)`, niveaux bonus `⌊niveau × efficacité / 2⌋`.

## Couverture sur le catalogue (181 espèces, mesure du 06/12/2026)

- **113 calculables** : paramètres et nourritures connus.
- **52 sans liste de nourriture** dans ASB, avec des paramètres parfois suspects (ex. Acrocanthosaurus :
  inefficacité à 0) : Acrocanthosaurus, Carcharodontosaurus, Deinosuchus, Bison, Cat, Parrot,
  Gigantoraptor, Megachelon, Lumina, Dreadnoughtus, toutes les X- (X-Megalodon…), les Drakelings…
  Il faut une autre source, ou afficher « données manquantes ».
- **16 à méthode spéciale** (ni `violent` ni `nonViolent`) : Wyverns (œuf), Deinonychus, Elderclaw,
  Kirayli, Magmasaur, Malwyn, Ossidon, Rock Drake, Scorpion, Solwyn, Tidepup (Large). À afficher avec
  une explication, jamais avec des chiffres calculés.
### Mise à jour du 14/12/2026 : étapes d'apprivoisement et Dragontopia (D-42, en attente de Dylan)

« Dragontopia » est l'extension payante d'ASA (carte `Dragontopia_WP`, sortie le 10/12/2026, patch
101.8), pas un site ni une source de données : elle n'a ni licence ni fichier à reprendre. Elle compte
11 créatures : Umbra, Lumina et Gargantar (sorties avant la carte, déjà dans ASB) et 8 nouvelles
(Khoron, Nanuqo, Pyraxus, Qilin, Silvanor, Vitryon, Xeranox, Zuffin), **absentes d'ASB** (branche
`dev` d'ASB toujours en ASA-values 97.0.1 au 14/12/2026).

- **Source ajoutée** : le wiki d'ARK (ark.wiki.gg, CC BY-NC-SA 4.0, `robots.txt` :
  `use=reference, ai-train=no`). Lu par l'API MediaWiki en 3 requêtes groupées (pages des
  créatures et des œufs), pas de collecte en masse. Les étapes sont écrites avec nos mots, page
  citée et date de lecture sur chaque fiche, partagées sous la même licence (mentions légales).
- **Données** : `packages/core/src/taming-methods.ts` (types dans `taming.ts`, chargé par
  `taming-data`). Une méthode écrite à la main passe avant les valeurs d'ASB (`tamingDisplay`) :
  ASB classe Umbra, Lumina, Gargantar en « apprivoisement éveillé », ce qui donnerait de faux
  chiffres une fois leur nourriture ajoutée.
- **Reproduction** : rien d'ajouté. Le wiki ne donne pour les œufs de Dragontopia que le temps de
  péremption, pas d'incubation ni de maturation ; Dododex refuse les accès automatiques. Les 8
  nouvelles créatures n'entrent ni dans la bibliothèque ni dans l'extracteur (pas de `fullStatsRaw`
  d'ASB : les reconstruire du wiki casserait ENF-07). Elles apparaissent seulement sur
  `/apprivoiser`, avec la mention « pas encore dans ARK Smart Breeding ».
- **Couverture après** (181 espèces du catalogue + 8 hors catalogue) : 113 calculables, 22 avec
  étapes (Wyverns ×4, Rock Drake, Magmasaure, Deinonychus, Elderclaw, Ossidon, Tidepup ×2, Malwyn,
  Solwyn, Drakelings ×4, Dreadmare, Pyromane, Umbra, Lumina, Gargantar), 2 marquées « ne s'apprivoise pas »
  (Kirayli et Pulmonoscorpius Monarch, à retirer du catalogue si Dylan le décide), 2 à méthode spéciale sans étapes
  (Astral Mammoth et Astral Rock Drake, en attente de D-39), 42 sans données ; plus 8 créatures de
  Dragontopia avec étapes seulement. Les étapes des 11 créatures de Dragontopia ont été confirmées
  en jeu par Dylan (D-46, 20/12/2026) : plus de mention « à confirmer en jeu ».
- **Pas fait** : Reaper et Bloodstalker (cités en exemple) ne sont pas dans le catalogue. ASB les a,
  mais sous des étiquettes que `catalog.ts` écarte (« Bog » pour le Bloodstalker de Genesis,
  « Male, Tamed » pour le Reaper King) : les ajouter change la bibliothèque, c'est à décider avec
  Dylan (D-23) avant d'écrire leurs étapes. Les 30 espèces passives calculables gardent leur
  calcul sans étapes.

### Mise à jour du 17/12/2026 : une seule croquette (D-44, demande de Dylan)

La liste des nourritures ne garde qu'**une croquette** par espèce : le palier le plus bas qui donne la
pleine affinité (`preferredKibble` et `displayedTamingFoods` dans `packages/core/src/taming.ts`).
Paliers, du plus bas au plus haut : Basic, Simple, Regular, Superior, Exceptional, Extraordinary ; une
espèce a 400 d'affinité sur ceux qu'elle accepte pleinement et 16 sur ceux du dessous. Rex, Giganotosaurus
et Quetzal : Exceptional ; Raptor : Simple ; Argentavis : Superior ; Dodo : Basic. Retirés de la liste :
les autres paliers, la croquette générique « Kibble » et toutes les « Augmented ». La croquette gardée
est une nourriture comme les autres (même tri), sans groupe ni mention « à confirmer en jeu » ; l'écart
de durée avec le wiki d'ASE (614 s contre 384 s) est laissé de côté.

**Algues d'Archelon (18/12/2026, « les algues on les traite », demande de Dylan)** : c'était la dernière nourriture que les
données d'ASB marquent non confirmée (champ `u` de `Archelon Algae (ASA)`). Elle est désormais traitée
comme toutes les autres : même tri (la plus efficace d'abord, à égalité la plus rapide), elle peut être
« la plus efficace » ou « le plus rapide », et ni la liste ni la fiche n'affichent plus « à confirmer en
jeu » ni « Efficacité et niveaux bonus : à confirmer » à cause d'elle. La notion `unconfirmed` est
retirée de `food-results.tsx` (`FoodRow`, `foodRows`) et de `panels.tsx` (`rankRows`, `FoodDetail`,
`FoodPanel`). Le calcul des quantités et des durées n'a pas changé ; le champ `u` reste dans les données
et le type `TamingFood`, simplement ignoré. Les « à confirmer » qui restent concernent d'autres sujets :
les étapes des méthodes spéciales (`taming-methods.ts`) et l'efficacité des espèces sans paramètres
fiables (`hasTrustedEffectiveness`). Les dégâts des armes ne sont plus « à confirmer » depuis le
19/12/2026 : le joueur saisit ceux de son arme (voir plus bas).

- Une nourriture propre à un jeu existe (`Archelon Algae (ASA)`) : reprendre la règle d'ASB pour
  masquer celles qui n'existent pas dans le jeu choisi.

### Mise à jour du 19/12/2026 : niveau final, dégâts des armes, curseur retiré (demande de Dylan)

Demande : « la barre en dessous des niveaux dans apprivoiser on la supprime, il faut aussi qu'il dise
quel niveau le dino doit ressortir, et pour la mise KO les armes ont un pourcentage donc il faut que ça
calcule ».

- **Curseur de niveau retiré** (`rail.tsx`) : restent le champ Niveau et les boutons − / +.
- **Niveau une fois apprivoisée** : `tamedLevel(niveau, efficacité)` = niveau sauvage +
  `bonusLevels(niveau, efficacité)` = ⌊niveau × efficacité / 2⌋ (même règle qu'avant pour les niveaux
  bonus, désormais une fonction partagée). Un niveau 150 à 100 % ressort niveau 225 (+75). Aucune
  nourriture réelle n'atteint exactement 100 % (l'inefficacité est > 0) : un Rex 150 ressort niveau
  224 avec la croquette exceptionnelle (98,7 %), 220 avec le mouton cru (94,5 %), 191 avec la viande
  crue (55,2 %), taux officiels. `FoodResult.tamedLevel` porte la valeur ; la fiche de la nourriture choisie affiche
  « Une fois apprivoisée — Niveau N » en grand, avec « +B niveaux bonus » à côté, et change avec la
  nourriture. Rien quand l'efficacité n'est pas fiable (`hasTrustedEffectiveness`), rien pour les
  créatures à étapes (D-42).
- **Dégâts des armes** : chaque arme de la mise KO a un champ « Dégâts … % » (100 par défaut, de 1 à
  1 000, virgule acceptée, ramené dans les bornes en quittant le champ). `knockoutCounts(espèce,
  niveau, zone, dégâts)` : coups = ⌈torpeur totale ÷ (torpeur par coup × zone × % / 100)⌉. À 100 % le
  résultat est identique à avant (testé), à 200 % c'est la moitié arrondie au-dessus, cumulable avec
  « viser la zone la plus sensible ». Les valeurs différentes de 100 voyagent dans l'adresse
  (`degats=dart:150,crossbow:187.3`) et restent quand on change d'espèce (elles décrivent l'arme du
  joueur, pas la créature).
- **Non vérifié** : le code d'ASB (`Taming.cs`, `KnockoutInfo`) n'a pas pu être relu le 19/12/2026
  (accès réseau refusé dans la session). La torpeur est appliquée proportionnellement aux dégâts pour
  les 8 armes ; chaque arme porte un drapeau `scalesWithDamage` pour retirer le pourcentage à l'une
  d'elles si le jeu ou ASB montre qu'elle ne suit pas ses dégâts (point le plus douteux : l'aiguillon
  électrique, puis le harpon, que le test du wiki ne couvre pas). Les deux fléchettes partent du même
  fusil : le joueur saisit le même pourcentage dans les deux champs.

## Validation des formules

Un script (non commité) applique les formules d'ASB à nos données et les compare aux tableaux du wiki
d'ARK (valeurs ASE, extraites par résumé, donc à prendre comme contrôle et pas comme référence
absolue) : Rex niveaux 1, 30, 60, 150 ; Triceratops niveaux 30 et 150 ; Dodo niveau 150.
Résultat : quantités identiques (8/8), narcotiques et biotoxines identiques (8/8), baies à ±1, durées
à ±1 s. Le wiki ne donne ni efficacité ni valeurs ASA : les tests unitaires partiront de ces cas,
et l'efficacité sera contrôlée sur ASB en local (écran de Dylan) si besoin.

## Réglages de serveur : ce qui manque

`ServerSettings` n'a aucun des multiplicateurs d'apprivoisement : `TamingSpeedMultiplier`,
`DinoCharacterFoodDrainMultiplier`, `WildDinoCharacterFoodDrainMultiplier`,
`WildDinoTorporDrainMultiplier`. Les ajouter (valeur 1 par défaut pour les serveurs existants) change
le schéma, le collage de `Game.ini` et le formulaire de la tribu.

**Piège** : `settingsFingerprint()` hache tout l'objet des réglages. Ajouter des champs changerait
l'empreinte de toutes les tribus et relancerait, au prochain passage, le recalcul des niveaux
(EF-27) avec sa notification. Il faut limiter l'empreinte aux champs qui touchent l'extraction.

## Minuteurs

`TIMER_KINDS = birth, maturation, mating` (colonne `kind` de la table `timers`, énumération côté
code). Un minuteur « apprivoisement » ou « réveil » demande d'ajouter le type, et peut-être une
migration D1 : à vérifier dans `apps/api/src/db/schema.ts` et `drizzle/`.

## Autres points

- **Enigmasaur** (patch 97.0, 06/11/2026) : à ajouter dès qu'ASB publie ses valeurs (apprivoisement
  passif par « forme », cas particulier du calculateur).
- **Crédits** : étendre les mentions légales aux données d'apprivoisement d'ASB.
- **Pas de GitHub Project** pour ce dépôt : le journal est le cahier des charges et `docs/ETAT.md`.

---

# Spec : calculateur d'apprivoisement (V1)

## Hypothèses (à corriger maintenant, sinon je pars de là)

1. Une seule capacité (un calculateur, un seul public) : pas de découpage en modules.
2. La page est **publique** (`/apprivoiser`), dans la mise en page publique qui sait déjà si le joueur
   est connecté. Les calculs se font dans le navigateur, sans appel à l'API.
3. Les formules sont celles d'ASB (MIT), portées telles quelles, y compris le ×4 imposé par le jeu.
   Rien n'indique qu'ASA les ait changées, mais la formule d'efficacité n'est pas confirmée par le wiki.
4. Par défaut, **taux officiels** (tous les multiplicateurs à 1). Connecté, les taux de la tribu
   s'appliquent s'ils existent (voir questions ouvertes).
5. Le français est la seule langue de l'interface, comme le reste du site (le multilingue viendra avec
   la refonte).
6. La direction « Console de tribu » (D-35) s'applique ; pas de nouvelle direction artistique.

## Objectif

Un joueur devant un dino sauvage choisit l'espèce et son niveau, et lit tout ce qu'il doit préparer :
nourriture, narcotiques, durée, efficacité, coups pour le mettre KO. Public visé : les joueurs
d'ASA en tribu, souvent sur un second écran, et les visiteurs venus de Google. Réussite : en moins
de 15 secondes, du choix de l'espèce à la liste du matériel, sans compte, sur téléphone comme sur
ordinateur, avec des chiffres qui retrouvent ceux d'ARK Smart Breeding.

### Fonctionnalités et critères d'acceptation

- **F1 Choisir l'espèce et le niveau.** *Étant donné* la page, *quand* je choisis une espèce du
  catalogue et un niveau de 1 à 600, *alors* la fiche se met à jour sans recharger. Le niveau et
  l'espèce sont dans l'adresse (`?espece=rex&niveau=150`) pour partager le lien.
- **F2 Nourriture.** Pour chaque nourriture que l'espèce mange : quantité nécessaire seule, durée
  pour la manger, torpeur à compenser. Les nourritures sont classées de la plus rapide à la plus
  lente ; celle qui est préférée est marquée.
- **F3 Torpeur.** Baies narcotiques, champignons acerbes, narcotiques et biotoxines à prévoir, et
  l'usure du torpeur par seconde.
- **F4 Efficacité.** Efficacité d'apprivoisement en % et niveaux bonus, par nourriture.
- **F5 Mise KO.** Nombre de coups ou de projectiles par arme (massue, fronde, arc, arbalète,
  fléchette, fléchette électrique, harpon, aiguillon électrique), avec les multiplicateurs de zone
  de l'espèce, et le temps avant le réveil. Pour une espèce apprivoisée éveillée : l'indiquer
  clairement, sans compter de KO.
- **F6 Taux du serveur.** Réglables sur la page (vitesse d'apprivoisement, consommation de
  nourriture, usure du torpeur). Connecté, préremplis avec ceux de la tribu.
- **F7 Espèces sans données fiables.** Chacune affiche une explication claire, jamais de chiffres
  inventés. Les 14 à méthode spéciale (Wyverns, etc.) affichent la méthode expliquée. Les valeurs
  remplies à la main portent la mention « à confirmer en jeu » et leur source.
- **F8 Navigation.** Un onglet « Apprivoiser » dans la barre latérale et dans la barre du bas sur
  téléphone, actif sur `/apprivoiser`.

## Pile technique

Celle du projet : TypeScript, React Router 7 (`ssr:false`, pages publiques pré-rendues), Tailwind 4 +
shadcn, zod 4, vitest dans `packages/core`. Aucune nouvelle dépendance prévue.

## Commandes

```
Types      : npm run typecheck
Tests      : npm test                                (vitest, packages/core)
Build      : npm run build                           (pré-rend les pages publiques)
Données    : npm run build:species -w @ark-breeding/core   (puis le script d'apprivoisement)
Dev        : npm run dev                             (API 8787, site 5173)
E2E API    : npm run test:e2e -w @ark-breeding/api   (API lancée ; seulement si les réglages changent)
```

## Structure du projet

```
packages/core/
  scripts/build-taming.mjs     → télécharge et réduit les données d'ASB (taming, nourritures, armes)
  data/taming-asa.json         → généré, fichier à part (ne grossit pas celui de la bibliothèque)
  data/taming-manual.json      → saisi à la main : nourritures des espèces sans données, source + date
  src/taming.ts                → formules portées d'ASB (fonctions pures)
  src/taming.test.ts           → tests
  src/taming-data.ts           → chargement paresseux et fusion ASB + manuel
apps/web/app/
  routes/taming.tsx            → page /apprivoiser (mise en page publique)
  components/taming/           → sélecteur, fiche, tableau des nourritures, mise KO
  routes.ts, components/layout/app-shell.tsx    → route et onglet
  routes/legal.tsx             → crédits des données d'apprivoisement d'ASB et du wiki
apps/web/react-router.config.ts → /apprivoiser dans le pré-rendu et le sitemap
```

## Style du code

Fonctions pures dans le core, commentaires en anglais, en-tête « ported from ASB (MIT) », mêmes
conventions que `timers.ts` :

```ts
// Taming calculator (D-41). Ported from ARK Smart Breeding (MIT, cadon/ARKStatsExtractor).

/** The game multiplies every taming gain by 4, on top of the server's TamingSpeedMultiplier. */
const HARD_CODED_TAMING_MULTIPLIER = 4;

export interface TamingRates {
  tamingSpeed: number;
  foodDrain: number;
  torporDrain: number;
}

/** Food of one kind needed to tame a creature of this level; null when the species does not eat it. */
export function tameWithFood(species: TamingSpecies, level: number, food: string, rates: TamingRates): FoodResult | null {
  // ...
}
```

Textes de l'interface en français, phrases courtes, un verbe pour chaque bouton.

## Stratégie de tests

- **Unitaires (vitest, core)** : 8 cas contrôlés (Rex niveaux 1, 30, 60, 150 ; Triceratops niveaux
  30 et 150 ; Dodo niveau 150) : quantités, narcotiques et biotoxines identiques à ASB, durées à ±1 s,
  baies à ±1. Plus : taux ×5 divise les quantités, Mantis, apprivoisement éveillé, Elixir sanguin,
  niveau 1, niveau 600, nourriture inconnue.
- **Couverture des données** : chaque espèce du catalogue tombe dans une seule catégorie (calculable
  ASB, calculable manuel, méthode spéciale, sans données) ; aucune espèce sans source n'a de chiffres ;
  chaque entrée manuelle a une source et une date.
- **Build** : `npm run build` réussit, `/apprivoiser` est dans le sitemap, le fichier de données est
  un chunk à part (la bibliothèque ne le charge pas).
- **Navigateur** : lecture du texte et des liens de la page (pas de captures d'écran), à 375 et
  1440 px : pas de débordement, onglet actif, espèce choisie dans l'adresse.
- **E2E API** : seulement si on ajoute des champs aux réglages de serveur (voir « Demander d'abord »).

## Limites

**Toujours** : fonctions pures dans le core ; mention ASB (MIT) et crédits mis à jour ; « à confirmer
en jeu » sur toute valeur non confirmée ; `typecheck`, tests et build avant chaque commit ; réponses
et textes en français.

**Demander d'abord** : modifier `ServerSettings` (schéma zod, collage de `Game.ini`, formulaire de la
tribu, `settingsFingerprint`) ; ajouter une dépendance ; toute migration de base ; chaque valeur
saisie à la main ; changer la barre de navigation mobile (5 onglets au lieu de 4).

**Jamais** : inventer un chiffre pour une espèce sans source ; copier la mise en page ou les textes de
Dododex (jamais lus, accès refusé) ; recalculer l'empreinte des réglages sur tous les champs (cela
relancerait le recalcul des niveaux de toutes les bibliothèques) ; commiter ou pousser sans l'accord
de Dylan ; mettre un secret dans un fichier.

## Critères de réussite

1. Les 8 cas contrôlés passent dans `npm test`.
2. Les 178 espèces du catalogue sont classées ; 0 espèce affiche un chiffre sans source.
3. La page répond sans compte, sans erreur dans la console, sans débordement à 375 px.
4. Choisir une espèce et un niveau puis lire la liste du matériel prend moins de 15 secondes.
5. Un lien `?espece=…&niveau=…` rouvre la même fiche.
6. La bibliothèque ne charge pas le fichier des données d'apprivoisement (taille du chunk de la
   bibliothèque inchangée).
7. Les mentions légales créditent ASB et le wiki.

## Questions ouvertes (à trancher avant le plan)

1. **Où vivent les taux d'apprivoisement ?** **TRANCHÉ le 15/11/2026 par Dylan : dans les stats du
   serveur (option a).** Conséquence pour le plan : champs ajoutés à `ServerSettings`, mais l'empreinte
   (`settingsFingerprint`) reste limitée aux champs d'extraction, sinon toutes les tribus seraient
   recalculées avec un bandeau. Options d'origine : (a) Dans les réglages de la tribu : une seule saisie,
   le collage de `Game.ini` les remplit, mais cela touche le schéma, le formulaire, l'empreinte et
   demande un test E2E ; (b) seulement sur la page, avec la mémoire du navigateur : aucune migration,
   mais à ressaisir sur chaque appareil. *Recommandation : (b) pour la V1, puis (a) quand les
   réglages de serveur seront repris avec la refonte.*
2. **Remplir à la main : jusqu'où ?** Le wiki donne des résultats (quantités, durées), pas les
   paramètres du calcul. Pour les 51 espèces qui ont déjà leurs paramètres dans ASB, il manque
   seulement la liste de nourriture (réalisable depuis le wiki, valeurs standard). Certains
   paramètres d'ASB y paraissent par défaut (ex. Acrocanthosaurus : inefficacité à 0, donc 100 %
   d'efficacité affichés). *Recommandation : saisir les nourritures, et ne pas afficher l'efficacité
   quand le paramètre est suspect, avec la mention « à confirmer ».*
3. **Les 14 espèces à méthode spéciale** (Wyverns par œuf, etc.) : une explication de la méthode,
   sans chiffres, est-elle suffisante pour la V1 ? *Recommandation : oui.*
4. **Vérification en jeu** : l'efficacité et les niveaux bonus ne sont validés par aucun tableau ASA.
   Peux-tu comparer deux ou trois valeurs avec ASB ou le jeu sur ton serveur (« Way of Survivors »)
   avant la livraison ?
5. **Disposition** : comme pour la refonte, je prépare deux variantes de la page (une colonne de
   cartes ou un tableau unique des nourritures) et tu choisis.

## Ordre de travail prévu (pour le plan, après approbation)

Données (script + fichier manuel) → formules et tests → chargement des données → page et onglet →
crédits, pré-rendu et sitemap → décision D-41 et état du projet. Branche à créer depuis `dev` une
fois la #42 et la PR D-39 fusionnées.
