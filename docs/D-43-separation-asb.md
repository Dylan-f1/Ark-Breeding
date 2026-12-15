# D-43 (proposition) · Se séparer d'ARK Smart Breeding

Statut : **brouillon, à valider par Dylan**. Rien n'est changé dans le code ni dans le cahier des
charges tant que la PR du CDC (v1.26) n'est pas validée.

Demande de Dylan, 15/12/2026 : « je voulais recopier ASB mais maintenant qu'on est allé plus loin,
on peut s'en séparer et faire la nôtre ». Portée choisie : **tout, données comprises**.

## 1. Ce qu'on prend à ASB aujourd'hui

### Données (`packages/core/data/`, régénérées par `npm run build:species`)

| Fichier | Contenu | Volume | Où c'est dans le jeu | Change à chaque patch ? |
| --- | --- | --- | --- | --- |
| `species-asa.json` → `fullStatsRaw` | 12 stats × (base, gain sauvage, gain domestique, bonus d'apprivoisement additif et multiplicatif) | 788 variantes | composant de stats de chaque créature (`DinoCharacterStatusComponent_BP_*`) | parfois (rééquilibrages, nouvelles créatures) |
| `species-asa.json` → `tamedBaseHealthMultiplier`, `skipWildLevelStats`, `displayedStats`, `noGender`, `variants` | réglages de la créature | 788 | blueprint de la créature | rarement |
| `species-asa.json` → `breeding` | gestation ou incubation, maturation, délai entre accouplements | 788 | blueprint de la créature | rarement |
| `species-asa.json` → `colorRegions` | noms des 6 régions de couleur | 788 | blueprint de la créature | rarement |
| `species-asa.json` → `colors` | 227 teintes (identifiant, nom, couleur) | 227 | table des couleurs du jeu | à chaque ajout de teintes |
| `taming-asa.json` | apprivoisement : violent ou non, affinité, consommation de nourriture, torpeur | 740 | blueprint de la créature | parfois |
| `taming-asa.json` → nourritures | 31 listes de nourriture par défaut et listes propres aux espèces | — | **ASB les mesure ou les recoupe en partie** (valeurs « non confirmées ») | parfois |

### Code porté depuis le C# d'ASB (`packages/core/src/`)

- `extraction.ts` : extraction des niveaux (Extraction.cs), structure gardée exprès pour comparer.
- `stat-value.ts` : calcul de la valeur d'une stat, niveau sauvage avant apprivoisement.
- `taming.ts` : calculateur d'apprivoisement (D-41).
- `breeding.ts` : héritage et probabilités de mutation (Ark.cs).
- `colors.ts` : identifiants et gamma des couleurs (ArkColors).
- `corrections.ts` (D-40) : nos corrections, déjà indépendantes d'ASB.

Les **formules** sont celles du jeu : ASB les a retrouvées, il ne les a pas inventées. Les réécrire
à notre façon ne pose pas de problème de licence (MIT de toute façon), seulement de justesse.

### Hors ASB, mais une autre dépendance

- Images des créatures : `arkutils/species-images` (D-27, MIT). Ce chantier ne les touche pas.

## 2. Ce que « faire la nôtre » change concrètement

1. **Interface et fonctions** : plus rien n'est gardé « parce qu'ASB l'a ». Aucun changement de CDC.
   Déjà largement fait (D-35, plan « Sans mutations », minuteurs, tribus).
2. **Calcul** : extracteur, valeurs de stats, apprivoisement et héritage réécrits à notre façon, avec
   nos propres tests. Il faut une autre preuve de justesse que « identique à ASB ».
3. **Données** : on lit nous-mêmes les valeurs dans le jeu, à chaque patch.

Le niveau 3 a un coût qui ne s'arrête jamais : **à chaque patch d'ASA, quelqu'un relance
l'extraction des données, vérifie et publie**. Aujourd'hui, c'est le travail de l'auteur d'ASB.
Pour un développeur seul (R-02), c'est le point à peser avant de valider.

## 3. D'où tirer les données nous-mêmes (à vérifier, rien n'est tranché)

| Source | Ce qu'elle donnerait | À vérifier avant de choisir |
| --- | --- | --- |
| **Kit de développement officiel d'ASA** (outil de mods de Studio Wildcard, sous Windows) | Les blueprints des créatures, dont `DinoCharacterStatusComponent_BP_*` (piste indiquée par le wiki d'ASB). Un script de l'éditeur pourrait tout exporter en JSON | Les conditions d'utilisation du kit autorisent-elles à publier des valeurs sur un site tiers ? Taille du téléchargement, place sur le disque. **Installation à faire par Dylan, avec son accord.** |
| **Lecture des fichiers du jeu installé** (outils libres de lecture des archives Unreal) | Les mêmes valeurs, sans l'éditeur | Les conditions d'utilisation d'ASA (EULA) le permettent-elles ? Outil externe à installer : **accord de Dylan**. Risque juridique à ajouter à côté de R-03 et R-08. |
| **Wiki d'ARK** (`ark.wiki.gg`, module de données) et autres bases tirées du jeu | Stats de base, parfois l'élevage | Licence du wiki (partage dans les mêmes conditions ?) ; couvre-t-il l'apprivoisement et les nourritures ? Ce serait remplacer une source par une autre, pas « la nôtre ». |
| **Relevés en jeu** (jumelles Tek, exports, comme pour D-40) | Contrôle de justesse | Ne remplace pas une source : trop long pour 788 variantes. Sert de preuve. |

## 4. Migration proposée : trois étapes, ASB gardé comme témoin

ASB reste sous licence MIT : le comparer à nos résultats dans les tests ne coûte rien et repère une
régression tant que notre chaîne est jeune.

1. **Interface** : tout de suite, sans changement de CDC.
2. **Notre calcul** : réécriture de `extraction.ts`, `stat-value.ts`, `taming.ts`, `breeding.ts`,
   validée sur des relevés en jeu (exports de Dylan, jumelles Tek) et comparée à ASB dans les tests.
3. **Nos données** : script d'extraction depuis la source retenue, données comparées à celles d'ASB
   champ par champ ; chaque écart est expliqué (patch plus récent chez nous, erreur chez l'un ou
   l'autre).

### Où couper avec ASB (au choix de Dylan)

- **A. Couper tout de suite** après l'étape 3 : ASB disparaît du code, des tests et des crédits.
  Le plus net, sans filet le jour où notre extraction se trompe.
- **B. Garder ASB comme témoin dans les tests seulement** (recommandé) : ni ses données ni son code
  ne servent au site, mais les tests signalent quand nos valeurs s'écartent des siennes. Le crédit
  reste dans les mentions légales tant que le témoin existe.
- **C. Garder les données d'ASB en secours** : nos données d'abord, celles d'ASB pour une espèce
  qu'on n'a pas encore extraite. Le plus prudent, mais on ne s'est pas tout à fait séparé.

## 5. Ce que la PR du cahier des charges (v1.26) devra changer

- **D-43** : la décision, sa portée, l'option de coupure retenue.
- **ENF-04** réécrite : « 100 % des espèces ASA domesticables extraites des fichiers du jeu ; mise à
  jour au plus N jours après un patch ASA ». La licence MIT d'ASB reste jointe tant qu'on utilise
  son code ou ses données (y compris comme témoin).
- **ENF-07** : nouveau critère, par exemple « sur N relevés en jeu (exports et jumelles Tek), 100 %
  des niveaux extraits identiques au jeu », comme pour D-40.
- **R-01** : nouvelle mesure préventive et nouveau plan de repli.
- **Nouveau risque R-12** : un patch sort et personne ne relance l'extraction, les données du site
  vieillissent (probabilité élevée pour un développeur seul).
- **Nouveau risque juridique** selon la source retenue (conditions du kit ou de l'EULA).
- **§9 et §10** : charge du lot et priorité (Must, Should ou Could : à trancher par Dylan).
- **`CLAUDE.md`** : retirer la règle « le port garde la structure du C# d'ASB ».
- **Mentions légales** : crédits mis à jour selon l'option de coupure.

## 6. Réponses de Dylan (15/12/2026)

1. Coupure : **B, ASB gardé comme témoin dans les tests**, crédit maintenu dans les mentions légales.
2. Priorité : **Should** (V1).
3. Source des données : **à décider plus tard**. On commence par les étapes 1 et 2 (interface, notre
   calcul) ; la source est choisie avant l'étape 3, après lecture des conditions d'utilisation.
4. Délai après un patch : **pas de délai fixe** ; ENF-04 dira « dès que possible », sans seuil chiffré.

## 7. Suite

1. Commiter le travail D-35 en cours (PR #58) : ce chantier part de `dev` sur sa propre branche.
2. Branche `docs/D-43-separation-asb` : PR du CDC v1.26 (D-43, ENF-04, ENF-07, R-01, R-12, §10 en
   Should, règle de `CLAUDE.md`), validée par Dylan.
3. Après validation : `feature/D-43-calcul` pour l'étape 2, ASB en témoin dans les tests.
