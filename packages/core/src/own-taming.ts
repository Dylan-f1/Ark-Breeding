// Taming values ASB does not have, added on top of data/taming-asa.json (which is generated and
// never edited by hand). Today: the Palaeoctopus (EF-29), whose food list ASB lacks. It is fed like
// any knocked-out creature; only its knock-out is its own.
//
// Its food values {a: affinity, f: food value} are DEDUCED from the calculator of wikily.gg, read on
// 28/12/2026 at level 150 only, and not checked in game (`foodsToConfirm`, D-41). The pieces and the
// times they give are therefore partly circular; the effectiveness is an independent check. The ARK
// wiki confirms Exceptional Kibble and Raw Prime Fish Meat as its preferred foods.
//
// The knock-out text is written by hand, in our own words, from the ARK wiki (ark.wiki.gg, CC BY-NC-SA
// 4.0, shared under the same licence, like taming-methods.ts).

import type { KnockoutMethod, TamingFood, TamingSpecies } from "./taming";

export interface OwnTamingFoods {
  /** Exact blueprint of the species in ASB's data. */
  blueprintPath: string;
  foods: Record<string, TamingFood>;
}

export const OWN_TAMING_FOODS: readonly OwnTamingFoods[] = [
  {
    // the base game one only, neither the Gen_Outpost nor the Alpha
    blueprintPath: "/Game/Packs/TidesOfFortune/Dinos/Paleoctopus/Palaeoctopus_Character_BP.Palaeoctopus_Character_BP",
    foods: {
      "Raw Prime Fish Meat": { a: 800, f: 10 },
      "Exceptional Kibble": { a: 600, f: 85.248001 },
      "Raw Mutton": { a: 375, f: 50 },
      "Raw Prime Meat": { a: 300, f: 50 },
      "Cooked Lamb Chop": { a: 202.5, f: 49.945 },
      "Cooked Prime Meat": { a: 150, f: 49.945 },
      "Raw Fish Meat": { a: 125, f: 5 },
      "Raw Meat": { a: 100, f: 50 },
      "Cooked Prime Fish Meat": { a: 60.3, f: 25.7 },
      "Cooked Meat": { a: 50.4, f: 25 },
      "Cooked Fish Meat": { a: 20.1, f: 12.5 },
    },
  },
];

/** ASB's taming species, completed with our foods as long as ASB has no food list (`eats`) for them. */
export function withOwnTaming(asb: readonly TamingSpecies[], own: readonly OwnTamingFoods[] = OWN_TAMING_FOODS): TamingSpecies[] {
  const ours = new Map(own.map((s) => [s.blueprintPath, s.foods]));
  return asb.map((s) => {
    const foods = ours.get(s.blueprintPath);
    if (!foods || s.eats?.length) return s;
    return { ...s, eats: Object.keys(foods), specialFoodValues: foods, foodsToConfirm: true };
  });
}

export const KNOCKOUT_METHODS: readonly KnockoutMethod[] = [
  {
    id: "Palaeoctopus_Character_BP",
    name: "Palaeoctopus",
    summary: "Les fléchettes et les flèches tranquillisantes ne marchent pas sur lui : tu l'endors avec des biotoxines ou des narcotiques, donnés à chaque vraie morsure.",
    steps: [
      "Emporte des biotoxines (on en trouve sur les Cnidaria de sa zone) et/ou des narcotiques, plus que le minimum.",
      "Vérifie qu'il est posé au fond : s'il nage, il fuit. Certains se font sur terre, s'ils sont camouflés quand tu les approches.",
      "Place la biotoxine ou le narcotique dans la case la plus à droite de ta barre d'accès rapide, puis nage droit sur lui et laisse-le t'attraper.",
      "Il fait plusieurs fausses morsures : ne donne rien. Attends la vraie (un rugissement, puis l'écran tremble) et donne aussitôt avec la touche affichée à l'écran (E par défaut sur PC), pas celle de la barre.",
      "Soigne-toi entre deux morsures (bouillons médicinaux ou Tidepup sur l'épaule) et recommence jusqu'au KO.",
      "Une fois endormi, nourris-le comme d'habitude.",
    ],
    watchOut: [
      "Son étreinte consomme ton oxygène et une morsure vient toutes les 15 à 20 secondes : plus de 8 minutes pour un niveau 150, prévois beaucoup d'oxygène.",
      "Compte environ 800 de torpeur par biotoxine. La torpeur redescend entre deux morsures et tu peux en manquer une : le minimum ne suffit pas.",
    ],
    sources: [{ title: "Palaeoctopus", url: "https://ark.wiki.gg/wiki/Palaeoctopus" }],
    consulted: "2026-12-28",
    item: { name: "Bio Toxin", torpor: 800 },
  },
];

const byId = new Map(KNOCKOUT_METHODS.map((m) => [m.id, m]));

/** The knock-out of its own of a species, by its catalog id; undefined for the usual weapons. */
export const findKnockoutMethod = (speciesId: string): KnockoutMethod | undefined => byId.get(speciesId);
