// Taming steps for the creatures that are not knocked out and fed (D-42). Written by hand, in our
// own words, from the ARK wiki (ark.wiki.gg, CC BY-NC-SA 4.0): the text of these steps is shared
// under the same licence. No number here comes from ASB, and none is computed: the few quantities
// quoted are the wiki's, on the page given in `sources`.
//
// Own entry point (through `taming-data.ts`): the library never loads these texts.
import type { SpeciesPicture } from "./catalog";
import type { TamingMethod, TamingMethodSource } from "./taming";

const CONSULTED = "2026-12-14";
/** The sheets completed from the wiki since. */
const CONSULTED_UPDATE = "2026-12-28";
/** The elemental dragons given nothing but their offering (confirmed by Dylan, 28/12/2026). */
const TABLET_ONLY_NOTE = "Aucune nourriture : il lui faut seulement sa tablette (l'offrande).";
const wiki = (title: string): TamingMethodSource => ({
  title: title.replace(/_/g, " "),
  url: `https://ark.wiki.gg/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`,
});

/**
 * D-48: the creature's dossier picture in ARK (ark.wiki.gg, ASA_<Name>_Doss.png, © Studio Wildcard),
 * cropped by us and hosted in apps/web/public/creatures. No colour mask: shown as it is.
 */
const dossier = (name: string, width: number, height: number): SpeciesPicture => ({ file: `${name}_ASA.webp`, width, height });

const WYVERN_STEPS = [
  "Une Wyvern adulte ne s'apprivoise pas : il faut voler un œuf fécondé dans un nid de Wyverns sauvages.",
  "Pars léger (pas d'armure de valeur, pas de compagnon d'épaule) sur une monture rapide et sacrifiable, un Ptéranodon monté en vitesse par exemple. À plusieurs, l'un attire les Wyverns pendant que l'autre ramasse les œufs.",
  "Prends l'œuf au plus haut niveau : le bébé aura le niveau du parent qui l'a pondu, sans niveau bonus. Les petits œufs servent à faire des croquettes extraordinaires.",
  "Couve l'œuf au chaud, entre 80 et 90 °C (torches, feux de camp, ou beaucoup de climatiseurs pour stabiliser).",
  "Le bébé ne mange pas de viande avant d'être adulte : nourris-le au lait de Wyverne (sur une Wyverne alpha tuée, ou sur une femelle sauvage endormie) ou au lait de Bison de Ragnarok.",
];
const WYVERN_WATCH = [
  "Deux types de Wyverns différents ne se reproduisent pas entre eux ; les bébés nés chez toi demandent toujours du lait.",
];

const wyvern = (id: string, name: string): TamingMethod => ({
  id,
  name,
  kind: "egg",
  summary: "Œuf à voler dans un nid, puis bébé à élever au lait.",
  steps: WYVERN_STEPS,
  watchOut: WYVERN_WATCH,
  toConfirm: false,
  sources: [wiki("Wyvern")],
  consulted: CONSULTED,
});

const drakeling = (id: string, season: string): TamingMethod => ({
  id,
  name: `Drakeling (${season})`,
  kind: "passive",
  summary: "Créature payante (Fantastic Tames) : elle se pose sur ton épaule et te donne des tâches.",
  steps: [
    "Le Drakeling est attiré par le feu : tiens une torche allumée, à pied. Il se pose sur ton épaule.",
    "Il te demande de récolter, de fabriquer ou de tuer : fais-le jusqu'à remplir sa jauge (un gros objet fabriqué la remplit plus vite qu'une flèche).",
    "Jauge pleine, donne-lui la nourriture placée dans la dernière case de ta barre d'accès rapide (croquettes exceptionnelles conseillées).",
    "Recommence avec la tâche suivante, qui peut changer, jusqu'à la fin de l'apprivoisement.",
  ],
  items: ["Exceptional Kibble"],
  watchOut: ["Monter sur une créature met l'apprivoisement en pause : il ne vient pas si tu es monté."],
  toConfirm: false,
  sources: [wiki("Drakeling")],
  consulted: CONSULTED,
});

/** Species of the catalog that ASB knows but that are tamed another way, plus the new ones. */
export const TAMING_METHODS: readonly TamingMethod[] = [
  // --- eggs and babies ---
  wyvern("Wyvern_Character_BP_Ash", "Fire Wyvern"),
  wyvern("Wyvern_Character_BP_Ice", "Ice Wyvern"),
  wyvern("Wyvern_Character_BP_Lightning", "Lightning Wyvern"),
  wyvern("Wyvern_Character_BP_Poison", "Poison Wyvern"),
  {
    id: "RockDrake_Character_BP",
    name: "Rock Drake",
    kind: "egg",
    summary: "Œuf à voler au fond d'Aberration, puis couvé au froid.",
    steps: [
      "Un Rock Drake adulte ne s'apprivoise pas : il faut voler un œuf dans les nids de la Tombe des Perdus, tout au fond du gouffre d'Aberration.",
      "Prépare la descente : combinaisons anti-radiation (prends-en de rechange), lumière chargée contre les Nameless, et une monture capable de fuir ou de battre les reines Reaper.",
      "Sur place, tue ou éloigne les Drakes proches avant de prendre l'œuf (une arbalète sert à les attirer vers ta monture), puis repars tout de suite.",
      "Couve l'œuf au froid, pas au chaud : il faut beaucoup de climatiseurs (une vingtaine au moins selon le wiki) ou des Dimétrodons.",
      "Le bébé ne mange pas de viande : nourris-le au venin de Nameless, ramassé sur les Nameless tués.",
    ],
    watchOut: [
      "Avec un œuf dans ton inventaire ou celui de ta monture, tous les Drakes proches t'attaquent, même camouflés.",
      "Beaucoup de crevasses piègent les montures : seuls quelques dinos (Reaper, Karkinos, Rock Drake, Megalania) en ressortent sans cryopode.",
      "Un Rock Drake adulte ne passe ni par une porte à dinos ni par la grande trappe.",
    ],
    toConfirm: false,
    sources: [wiki("Rock Drake")],
    consulted: CONSULTED,
  },
  {
    id: "Cherufe_Character_BP",
    name: "Magmasaur",
    kind: "egg",
    summary: "Œuf à voler dans le volcan de Genesis, puis bébé nourri au minerai.",
    steps: [
      "Un Magmasaure sauvage ne s'apprivoise pas : vole un œuf dans un nid du biome volcanique, ou fais pondre deux Magmasaures apprivoisés dans une flaque de lave.",
      "Pour ne pas te faire repérer, prends un bouillon de cactus et une armure Ghillie ; à plusieurs, l'un attire les Magmasaures loin des œufs.",
      "Couve l'œuf (environ 5 heures d'incubation d'après le wiki).",
      "Nourris le bébé à l'ambre gris ou au soufre jusqu'à l'âge adulte.",
    ],
    watchOut: ["Ses projectiles portent loin, sa brûlure tue vite de près, et il détruit même une base en métal."],
    toConfirm: false,
    sources: [wiki("Magmasaur")],
    consulted: CONSULTED,
  },
  {
    id: "Deinonychus_Character_BP",
    name: "Deinonychus",
    kind: "egg",
    summary: "Œuf à voler dans un nid de Valguero.",
    steps: [
      "Un Deinonychus sauvage ne s'apprivoise pas : vole un œuf fécondé dans un nid, sur Valguero (le Paradis, autour des falaises blanches).",
      "Choisis une monture rapide ou volante : Lymantria, Ptéranodon, Roll Rat sellé, Smilodon, ou un Yutyrannus pour les effrayer.",
      "Prends l'œuf et fuis : la meute attaque dès qu'un œuf est volé. À pied, pose un sac de couchage près des nids pour revenir vite.",
      "Couve l'œuf puis élève le bébé comme un autre.",
    ],
    watchOut: ["Allosaures et raptors rôdent près des nids."],
    toConfirm: false,
    sources: [wiki("Deinonychus")],
    consulted: CONSULTED,
  },
  {
    id: "SpiritBear_Character_BP",
    name: "Elderclaw",
    kind: "egg",
    summary: "Fantastic Tames : une graine à faire pousser, ou un bébé sauvage à recueillir.",
    steps: [
      "Un Elderclaw adulte ne s'apprivoise pas. Méthode simple : tue un parent et récupère son bébé sauvage, puis élève-le.",
      "Méthode principale : tue un Elderclaw et prends la graine dans son inventaire.",
      "Plante-la dans un grand potager, arrose et fertilise.",
      "La graine réclame une ressource à intervalles (bile d'ammonite, biotoxine, perle noire, miel, sang de sangsue ou sève) : donne-la dans les 5 minutes, sinon l'efficacité baisse.",
      "Une fois mûre, ouvre l'œuf de la plante : le bébé a le niveau du parent, plus des niveaux bonus selon tes soins. Élève-le ensuite comme un autre bébé.",
    ],
    watchOut: ["Pour imprégner un bébé sauvage, il faut un Gigantoraptor de bon niveau, sinon il perd beaucoup de niveaux."],
    toConfirm: false,
    sources: [wiki("Elderclaw")],
    consulted: CONSULTED,
  },
  // --- tamed in steps or with mini-games ---
  {
    id: "SnowMonster_Character_BP",
    name: "Ossidon",
    kind: "minigame",
    summary: "Endormi à moitié, puis monté plusieurs fois pour remplir sa boule.",
    steps: [
      "Tranquillise l'Ossidon jusqu'à 50 % de torpeur : il devient somnolent.",
      "Monte dessus (au moins 4 fois au total) et forme la boule avec le clic droit.",
      "Dans la boule, attrape les pics de glace qu'il tire et des créatures sauvages : 5 créatures d'abord, puis surtout les pics de glace.",
      "Chaque pic de glace remonte l'efficacité, qui baisse de 25 % à chaque fois que tu remontes.",
    ],
    watchOut: ["L'élixir sanguin accélère l'apprivoisement, mais seulement après le 3e mini-jeu pour garder l'efficacité."],
    toConfirm: false,
    sources: [wiki("Ossidon")],
    consulted: CONSULTED,
  },
  {
    id: "Axolotl_Small_Character_BP",
    name: "Tidepup (Small)",
    kind: "passive",
    summary: "Aucune mise KO : il vient soigner un blessé, puis tu le nourris.",
    steps: [
      "Approche-toi d'un Tidepup sauvage à pied ou sur une petite créature (Parasaure, Tricératops).",
      "Fais tomber ta vie ou celle de ta créature sous 10 % (feu de camp, seringue de prise de sang).",
      "Le Tidepup se colle au blessé et le soigne, puis s'endort un court instant.",
      "Nourris-le à ce moment : côtelette d'agneau cuite, viande crue, mouton cru ou croquettes simples.",
      "Attends la recharge, repasse sous 10 % de vie et recommence jusqu'à la fin de la jauge.",
    ],
    items: ["Cooked Lamb Chop", "Raw Meat", "Raw Mutton", "Simple Kibble"],
    toConfirm: false,
    sources: [wiki("Tidepup")],
    consulted: CONSULTED,
  },
  {
    id: "Axolotl_Large_Character_BP",
    name: "Tidepup (Large)",
    kind: "evolution",
    summary: "Le grand Tidepup ne s'apprivoise pas : un petit Tidepup apprivoisé évolue.",
    steps: [
      "Apprivoise d'abord un petit Tidepup (soins puis nourriture, voir Tidepup (Small)).",
      "Utilise ses capacités de dissipation et de bouclier de vie : chacune a une chance de faire progresser l'évolution.",
      "Compte au moins 100 minutes d'utilisation (environ deux heures en moyenne d'après le wiki), puis choisis la grande forme.",
    ],
    toConfirm: false,
    sources: [wiki("Tidepup")],
    consulted: CONSULTED,
  },
  {
    id: "DevilFox_Character_BP",
    name: "Malwyn",
    kind: "evolution",
    summary: "Ne s'apprivoise pas : un Veilwyn apprivoisé se transforme en Malwyn.",
    steps: [
      "Apprivoise un Veilwyn (créature compagnon).",
      "Récupère du vulpite corrompu.",
      "Quand la jauge « Aventure ! » du Veilwyn atteint 100 %, force-le à manger le vulpite : il disparaît puis revient en Malwyn.",
    ],
    watchOut: ["Un vulpite de qualité basse ne transmet qu'une partie des stats (25 à 75 % selon la qualité)."],
    toConfirm: false,
    sources: [wiki("Malwyn"), wiki("Solwyn")],
    consulted: CONSULTED,
  },
  {
    id: "AngelFox_Character_BP",
    name: "Solwyn",
    kind: "evolution",
    summary: "Ne s'apprivoise pas : un Veilwyn apprivoisé se transforme en Solwyn.",
    steps: [
      "Apprivoise un Veilwyn (créature compagnon).",
      "Récupère du vulpite pur sur un Solwyn sauvage (le niveau du Solwyn ne compte pas, seule la qualité du vulpite compte).",
      "Quand la jauge « Aventure ! » du Veilwyn atteint 100 %, force-le à manger le vulpite : il revient en Solwyn.",
    ],
    watchOut: [
      "Après une récolte de vulpite pur, tu ne peux plus interagir avec les Solwyns pendant une heure (réglage par défaut).",
      "Le Veilwyn garde ses niveaux : s'il a déjà tous ses niveaux, le Solwyn ne pourra plus monter.",
    ],
    toConfirm: false,
    sources: [wiki("Solwyn")],
    consulted: CONSULTED,
  },
  // --- Fantastic Tames (paid content) ---
  drakeling("ShoulderDragon_Character_BP_Autumn", "Autumn"),
  drakeling("ShoulderDragon_Character_BP_Spring", "Spring"),
  drakeling("ShoulderDragon_Character_BP_Summer", "Summer"),
  drakeling("ShoulderDragon_Character_BP_Winter", "Winter"),
  {
    id: "DarkPegasus_Character_BP",
    name: "Dreadmare",
    kind: "altar",
    summary: "Fantastic Tames : un autel pris sur un Dreadmare tué, puis des combats de nuit.",
    steps: [
      "Il faut posséder le contenu « Fantastic Tames - Dreadmare ».",
      "Rassemble des trophées de boss et de créatures (voile de Spino, cœur de Giga, griffe de raptor alpha…) ; ceux des créatures marines ne servent pas.",
      "Tue un Dreadmare : son corps contient un autel. Pose-le hors de ta base.",
      "De nuit seulement, l'autel demande un trophée. Donne le bon dans les 5 minutes : seul le Dreadmare apparaît. Sinon l'autel s'abîme et la créature du trophée vient avec lui.",
      "Tue le Dreadmare (et son renfort) avant qu'il ne disparaisse, puis recommence : le nombre de combats dépend de son niveau.",
    ],
    watchOut: [
      "L'autel se périme s'il n'est pas posé, ne passe pas d'un serveur à l'autre, et un seul peut être posé dans une zone.",
    ],
    toConfirm: false,
    sources: [wiki("Dreadmare")],
    consulted: CONSULTED,
  },
  {
    id: "FireLion_Character_BP",
    name: "Pyromane",
    kind: "minigame",
    summary: "Fantastic Tames : éteint, affaibli, puis monté pour absorber des flammes.",
    steps: [
      "Il faut posséder le contenu « Fantastic Tames » du Pyromane.",
      "Mouille-le : attire-le dans l'eau ou lance une grenade extinctrice.",
      "Frappe-le jusqu'à passer sous 50 % de vie, puis monte dessus.",
      "Une fois monté, enflamme les créatures autour, puis absorbe la flamme (Ctrl + attaque secondaire) pour faire avancer la jauge.",
    ],
    watchOut: [
      "Sur Scorched Earth, il vit dans la tranchée des Wyverns, sans eau : une Wyvern peut le porter jusqu'à l'eau la plus proche.",
      "Une femelle ne s'accouple que sous sa grande forme.",
    ],
    toConfirm: false,
    sources: [wiki("Pyromane")],
    consulted: CONSULTED,
  },
  // --- Dragontopia, already in ASB ---
  {
    id: "Umbra_Character_BP",
    name: "Umbra",
    kind: "minigame",
    summary: "Aucune mise KO : trois épreuves en vol puis un repas, cycle à répéter.",
    steps: [
      "Prends une griffe de drake et de la nourriture : croquettes extraordinaires ou côtelettes d'agneau cuites.",
      "Approche une Umbra posée et utilise la griffe de drake (environ 5 secondes pour s'accrocher).",
      "Imite ses figures (tonneau, salto arrière, demi-tour) avec les touches du mode sprint.",
      "Abats les Argentavis et Ptéranodons qui arrivent sans prendre un seul coup : chaque coup reçu fait reculer la jauge.",
      "Parcours une distance en peu de temps ; un piqué raide fait gagner le plus vite.",
      "Quand elle se calme, nourris-la dans les 20 secondes. Recommence le cycle : il en faut plus quand le niveau est haut.",
    ],
    items: ["Extraordinary Kibble", "Cooked Lamb Chop"],
    toConfirm: false,
    sources: [wiki("Umbra")],
    consulted: CONSULTED,
  },
  {
    id: "Lumina_Character_BP",
    name: "Lumina",
    kind: "minigame",
    summary: "Affaiblie à distance, elle t'emporte, puis trois épreuves en vol.",
    steps: [
      "Prépare des croquettes supérieures, sa nourriture préférée d'après le wiki. Ne l'approche pas au sol : tire de loin, avec un fusil à pompe par exemple, jusqu'à environ 20 % de vie.",
      "Affaiblie, elle crie et t'attrape : l'épreuve en vol commence.",
      "Répète la suite de touches qu'elle montre.",
      "Détruis les balises lumineuses avec son souffle.",
      "Plonge sur la distance demandée en évitant les obstacles.",
    ],
    items: ["Superior Kibble"],
    toConfirm: false,
    sources: [wiki("Lumina")],
    consulted: CONSULTED,
  },
  {
    id: "Gargantar_Character_BP",
    name: "Gargantar",
    kind: "minigame",
    summary: "Il t'avale, tu lui donnes des armures, puis tu récoltes ce qu'il demande.",
    steps: [
      "Approche-le pour qu'il devienne agressif.",
      "Laisse-le t'aspirer avec son inspiration.",
      "Donne-lui des pièces d'armure pour le calmer.",
      "Monte dessus quand la première phase est finie.",
      "Récolte les ressources que demande sa jauge d'apprivoisement, jusqu'à la fin.",
    ],
    toConfirm: false,
    sources: [wiki("Gargantar")],
    consulted: CONSULTED,
  },
  // --- cannot be tamed ---
  {
    id: "Kirayli_Character_BP",
    name: "Kirayli",
    kind: "not-tameable",
    summary: "Mouton gris unique d'Astraeos, sur son île : il ne s'apprivoise pas et ne se reproduit pas.",
    steps: [],
    toConfirm: false,
    sources: [wiki("Kirayli")],
    consulted: CONSULTED,
  },
  {
    id: "ScorpionKing_Character_BP",
    name: "Pulmonoscorpius Monarch",
    kind: "not-tameable",
    summary: "Le scorpion géant d'Astraeos (Pulmonoscorpius Monarch) ne s'apprivoise pas d'après le wiki.",
    steps: [],
    toConfirm: false,
    sources: [wiki("Pulmonoscorpius Monarch")],
    consulted: CONSULTED,
  },
  // --- Dragontopia (10/12/2026), not in ASB yet: our values instead (own-species.ts, D-47, D-50) ---
  {
    id: "DracoHydra_Character_BP",
    name: "Khoron",
    kind: "minigame",
    summary: "Dragon à deux têtes : chaque tête se met KO à part, puis une épreuve sur son dos.",
    steps: [
      "Choisis la tête à mettre KO en premier : tranquillisants pour la tête de poison, explosifs ou bouclier draconique pour la tête de pierre.",
      "Une fois la tête tombée, accroche-toi au Khoron (grappin ou griffe de drake) pour le monter.",
      "Phase pierre : pétrifie les créatures qui arrivent puis achève-les.",
      "Phase poison : mets KO l'autre tête avec ce qui lui convient et réussis son objectif (casser des dômes, par exemple) jusqu'à la fin.",
    ],
    watchOut: [
      "Il vit dans le Sanctuaire élémentaire et attaque tout ce qui entre sur son territoire.",
    ],
    toConfirm: false,
    sources: [wiki("Khoron")],
    consulted: CONSULTED,
    // D-50: still not in ASB, but in the catalog with the wiki's values (own-species.ts)
    image: dossier("Khoron", 640, 541),
  },
  {
    id: "ClassicDragon_Ice_Character_BP",
    name: "Nanuqo",
    kind: "offering",
    summary: "Tours de guet de glace à débloquer, offrande à fabriquer, puis mise KO et mini-jeu.",
    steps: [
      "Débloque 5 tours de guet du biome de glace (100 cristaux d'alchimie de glacier chacune, d'après le wiki), puis fabrique l'offrande, une tablette (polymère organique, fourrure, peaux selon la tour).",
      "Garde l'offrande sur toi et accomplis ses tâches (récolter de la fourrure, pêcher…). Les offrandes de niveau plus haut visent les dragons plus forts.",
      "Trouve un Nanuqo dans les plaines enneigées (le scanner génétique aide) et endors-le aux fléchettes tranquillisantes.",
      "Offrande en main, interagis avec le Nanuqo endormi.",
      "Mini-jeu : gèle la cible avec le givre, puis mords-la ou écrase-la, jusqu'à la fin.",
    ],
    itemsNote: TABLET_ONLY_NOTE,
    toConfirm: false,
    sources: [wiki("Nanuqo")],
    consulted: CONSULTED_UPDATE,
    // D-50: still not in ASB, but in the catalog with the wiki's values (own-species.ts)
    image: dossier("Nanuqo", 640, 514),
  },
  {
    id: "ClassicDragon_Fire_Character_BP",
    name: "Pyraxus",
    kind: "offering",
    summary: "Tours de guet à débloquer, offrande à fabriquer, puis épreuves de feu.",
    steps: [
      "Dans le biome volcanique, débloque 5 tours de guet (100 cristaux d'alchimie volcanique chacune, d'après le wiki).",
      "Fabrique l'offrande du Pyraxus, une tablette (150 lingots de métal et 250 obsidiennes, d'après le wiki).",
      "Approche un Pyraxus et utilise l'offrande pour lancer le mini-jeu.",
      "Brûle des créatures : un clic tire une boule de feu, un appui long souffle les flammes. Finis les tâches demandées.",
    ],
    itemsNote: TABLET_ONLY_NOTE,
    toConfirm: false,
    sources: [wiki("Pyraxus")],
    consulted: CONSULTED,
    // D-50: still not in ASB, but in the catalog with the wiki's values (own-species.ts)
    image: dossier("Pyraxus", 640, 536),
  },
  {
    id: "ClassicDragon_Grass_Character_BP",
    name: "Silvanor",
    kind: "offering",
    summary: "Tours de guet de la forêt à débloquer, offrande à fabriquer, puis mise KO et mini-jeu de racines en 2 minutes.",
    steps: [
      "Débloque 5 tours de guet du biome forêt (100 cristaux d'alchimie d'herbe chacune, d'après le wiki), puis fabrique l'offrande du Silvanor, une tablette.",
      "Cherche un Silvanor qui erre autour de l'Arbre ancien. En général, il faut en apprivoiser un dehors avant de pouvoir apprivoiser celui d'un nid.",
      "Piège-le pour qu'il n'esquive pas tes tirs, protège-toi (bouclier), et endors-le aux tranquillisants.",
      "Donne-lui ton offrande pour lancer le mini-jeu.",
      "Avec son souffle, pose des racines sur les créatures proches, puis déclenche son attaque ultime pour les faire éclater. Regroupe les créatures pour aller plus vite : tu as 2 minutes.",
    ],
    itemsNote: TABLET_ONLY_NOTE,
    toConfirm: false,
    sources: [wiki("Silvanor")],
    consulted: CONSULTED_UPDATE,
    // D-50: still not in ASB, but in the catalog with the wiki's values (own-species.ts)
    image: dossier("Silvanor", 640, 538),
  },
  {
    id: "ClassicDragon_Crystal_Character_BP",
    name: "Vitryon",
    kind: "offering",
    summary: "Offrande gagnée aux tours de guet, mise KO, puis mini-jeu de foudre.",
    steps: [
      "Libère des tours de guet (îles électriques, tours jaunes, 100 cristaux d'alchimie électrique chacune d'après le wiki) pour obtenir une offrande de Vitryon, une tablette.",
      "Il y a trois paliers d'offrande : Gamma jusqu'au niveau 50, Bêta de 50 à 99, Alpha pour tous les niveaux. Trouve un Vitryon dont le niveau correspond à la tienne (scanner génétique).",
      "Offrande dans la barre, endors-le aux fléchettes tranquillisantes (fusil à canon long).",
      "Utilise l'offrande sur le Vitryon endormi, puis monte. Le mini-jeu dure 180 secondes et il faut des créatures autour : accumule des cristaux sur une cible, tire-les, puis tue avec le champ électrique.",
    ],
    itemsNote: TABLET_ONLY_NOTE,
    toConfirm: false,
    sources: [wiki("Vitryon")],
    consulted: CONSULTED_UPDATE,
    // D-47: still not in ASB, but in the catalog with our own values (own-species.ts)
    image: dossier("Vitryon", 640, 568),
  },
  {
    id: "XWing_Character_BP",
    name: "Xeranox",
    kind: "minigame",
    summary: "Des créatures à lui sacrifier, puis une chasse chronométrée sur son dos.",
    steps: [
      "Amène des créatures apprivoisées solides (Rex, Brontosaure) à sacrifier.",
      "Laisse le Xeranox les tuer et les manger jusqu'à remplir sa jauge ; les grosses créatures comptent plus, il en faut souvent plusieurs.",
      "Jauge pleine, accroche-toi avec une griffe de drake pour le monter.",
      "Chasse : tue et mange les cibles marquées, dans l'ordre, avant la fin du chrono.",
    ],
    watchOut: [
      "Si le chrono s'arrête, tu es éjecté et tout est à refaire. Les cibles qui se mettent en boule ou se cachent dans leur carapace font perdre du temps.",
    ],
    toConfirm: false,
    sources: [wiki("Xeranox")],
    consulted: CONSULTED,
    // D-50: still not in ASB, but in the catalog with the wiki's values (own-species.ts)
    image: dossier("Xeranox", 640, 537),
  },
  {
    id: "DracoPorcupine_Character_BP",
    name: "Zuffin",
    kind: "passive",
    summary: "Petit dragon d'épaule : un morceau de viande, puis trois mini-jeux à répéter.",
    steps: [
      "Pose un morceau de viande (n'importe laquelle, les croquettes ne marchent pas) au sol devant lui et recule un peu pour qu'il se pose manger.",
      "Quand il a fini, prends-le sur ton épaule : trois mini-jeux s'enchaînent, toujours dans l'ordre vol, couleurs, lancer.",
      "Vol : planer avec lui (saut pour monter, accroupi pour planer).",
      "Couleurs : retiens la suite (jusqu'à 6 couleurs au niveau 150) puis mange les œufs de la bonne couleur dans les nids flottants, dans l'ordre.",
      "Lancer : lance-le sur une cible pour l'endommager. Puis nourris-le à nouveau et recommence jusqu'à 100 %.",
    ],
    items: ["Raw Meat", "Cooked Meat", "Raw Prime Meat", "Cooked Prime Meat", "Raw Mutton", "Cooked Lamb Chop"],
    itemsNote: "N'importe quelle viande, plusieurs fois selon le niveau et le multiplicateur d'apprivoisement du serveur.",
    toConfirm: false,
    sources: [wiki("Zuffin")],
    consulted: CONSULTED_UPDATE,
    // D-50: still not in ASB, but in the catalog with the wiki's values (own-species.ts)
    image: dossier("Zuffin", 628, 640),
  },
  {
    id: "Qilin_Character_BP",
    name: "Qilin",
    kind: "minigame",
    summary: "Approché à pied avec des rocarottes, puis anneaux de vent et mini-jeu de visée.",
    steps: [
      "Mets la nourriture en main (la rocarotte, sa préférée ; sinon légumes, baies ou algues d'Archelon) et approche-toi en douceur pour le monter.",
      "En l'air, passe dans les anneaux de vent qui s'allument.",
      "Pose-toi sur un grand terrain plat, loin des bords : garde le curseur dans la zone en tournant à gauche et à droite.",
      "Nourris-le quand il le demande, puis recommence vol et mini-jeu ; les tours suivants sont chronométrés.",
    ],
    items: ["Rockarrot", "Vegetables", "Berries", "Archelon Algae (ASA)"],
    itemsNote: "Plusieurs, selon le niveau et le multiplicateur d'apprivoisement du serveur.",
    toConfirm: false,
    sources: [wiki("Qilin")],
    consulted: CONSULTED_UPDATE,
    // D-50: still not in ASB, but in the catalog with the wiki's values (own-species.ts)
    image: dossier("Qilin", 640, 479),
  },
  // --- Dragontopia's final boss: not in ASB, and no value of ours (the wiki has no per-level gain) ---
  {
    id: "TitanDragon_Character_BP",
    name: "Drathorak",
    kind: "boss",
    summary: "Le boss final de Dragontopia : tu n'en obtiens un apprivoisé qu'en le battant.",
    tribute: {
      rows: [
        {
          difficulty: "Gamma",
          playerLevel: 55,
          items: ["3 cristaux d'alchimie corrompus", "25 lingots d'or", "5 écailles de Zuffin", "5 écailles de Qilin", "5 écailles de Silvanor"],
          chance: 25,
        },
        {
          difficulty: "Bêta",
          playerLevel: 70,
          items: [
            "8 cristaux d'alchimie corrompus",
            "50 lingots d'or",
            "10 écailles de Pyraxus",
            "10 écailles de Lumina",
            "10 écailles de Nanuqo",
            "10 écailles de Vitryon",
          ],
          chance: 50,
        },
        {
          difficulty: "Alpha",
          playerLevel: 95,
          items: [
            "15 cristaux d'alchimie corrompus",
            "100 lingots d'or",
            "10 écailles d'Umbra",
            "10 écailles de Xeranox",
            "5 écailles de quartz de Khoron",
            "5 écailles toxiques de Khoron",
          ],
          chance: 75,
        },
      ],
      note: "En solo, la chance est de 100 %.",
    },
    steps: [
      "Monte une armée de dragons : seules les créatures volantes entrent dans son arène.",
      "Rassemble le tribut de la difficulté voulue, puis ouvre à un terminal de boss le portail vers l'arène du Drathorak.",
      "Sers-toi de tes dragons pour casser les trois plaques de pierre qui le protègent.",
      "Les trois plaques détruites, il ne bouge plus et n'attaque plus. Frappe alors son cristal d'énergie avec l'épée Tek draconique (Draconic Tek Sword) : rien d'autre ne le blesse.",
      "À chaque victoire, tu as une chance de recevoir un Drathorak apprivoisé (tableau ci-dessus). Sinon, il faut recommencer.",
      "Celui que tu reçois se monte, avec une selle à plateforme. Il est plus faible que le boss.",
    ],
    watchOut: [
      "Des constructs de pierre gardent le cristal d'énergie.",
      "Des nuées de dragons débordent vite : n'y va pas sans une armée de dragons bien montés.",
    ],
    // the wiki page is still being written, and Dylan has not confirmed its figures in game
    toConfirm: true,
    sources: [wiki("Drathorak")],
    consulted: CONSULTED_UPDATE,
    notInAsb: { dlc: "Dragontopia", released: "2026-12-10", breedingUnknown: true },
  },
];

const byId = new Map(TAMING_METHODS.map((m) => [m.id, m]));

/** The hand-written taming steps of a species, by its catalog id. */
export const findTamingMethod = (speciesId: string): TamingMethod | undefined => byId.get(speciesId);
