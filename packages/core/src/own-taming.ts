// Taming values ASB does not have, added on top of data/taming-asa.json (which is generated and
// never edited by hand). Today: the Palaeoctopus and the Bison (EF-29), whose food lists ASB lacks.
// Both are fed like any knocked-out creature; only the Palaeoctopus has a knock-out of its own.
// Neither list has been checked in game (`foodsToConfirm`, D-41), and each carries the sentence that
// says where it comes from (`foodsSource`, shown under the calculator).
//
// Palaeoctopus: its food values {a: affinity, f: food value} are DEDUCED from the calculator of
// wikily.gg, read on 28/12/2026 at level 150 only. The pieces and the times they give are therefore
// partly circular; the effectiveness is an independent check. The ARK wiki confirms Exceptional
// Kibble and Raw Prime Fish Meat as its preferred foods.
//
// Bison: a hypothesis, with no new value. The list is the one ASB gives its Superior Kibble
// herbivores (Mammoth, Woolly Rhino; only that kibble kept, D-44 shows one), with ASB's default
// values; the Sweet Vegetable Cake is not in that table and has the value ASB gives those two.
//
// The knock-out text is written by hand, in our own words, from the ARK wiki (ark.wiki.gg, CC BY-NC-SA
// 4.0, shared under the same licence, like taming-methods.ts).

import type { KnockoutMethod, TamingFood, TamingSpecies } from "./taming";

export interface OwnTamingFoods {
  /** Exact blueprint of the species in ASB's data. */
  blueprintPath: string;
  /** What it eats; left out when it is exactly the foods that have values of their own. */
  eats?: string[];
  /** Values of its own; the other foods of `eats` keep ASB's default values. */
  foods: Record<string, TamingFood>;
  /** Where the list comes from, in French, as the page shows it. */
  foodsSource: string;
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
    foodsSource:
      "Les nourritures de cette espèce viennent de wikily.gg (valeurs déduites de son calculateur), pas d'ARK Smart Breeding ; les formules et la torpeur viennent d'ARK Smart Breeding (licence MIT).",
  },
  {
    blueprintPath: "/Game/ASA/Dinos/Bison/Bison_Character_BP.Bison_Character_BP",
    eats: ["Superior Kibble", "Archelon Algae (ASA)", "Vegetables", "Mejoberry", "Berries", "Sweet Vegetable Cake"],
    foods: { "Sweet Vegetable Cake": { a: 20, f: 20 } },
    foodsSource:
      "ARK Smart Breeding ne liste pas les nourritures de cette espèce : ce sont celles de ses herbivores à croquette supérieure (Mammouth, Rhinocéros laineux), avec les valeurs qu'ARK Smart Breeding leur donne. Les formules et la torpeur viennent d'ARK Smart Breeding (licence MIT).",
  },
];

/** ASB's taming species, completed with our foods as long as ASB has no food list (`eats`) for them. */
export function withOwnTaming(asb: readonly TamingSpecies[], own: readonly OwnTamingFoods[] = OWN_TAMING_FOODS): TamingSpecies[] {
  const ours = new Map(own.map((s) => [s.blueprintPath, s]));
  return asb.map((s) => {
    const mine = ours.get(s.blueprintPath);
    if (!mine || s.eats?.length) return s;
    const eats = mine.eats ?? Object.keys(mine.foods);
    return { ...s, eats, specialFoodValues: mine.foods, foodsToConfirm: true, foodsSource: mine.foodsSource };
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
