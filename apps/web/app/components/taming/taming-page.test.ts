import { KNOCKOUT_WEAPONS } from "@ark-breeding/core";
import { createElement, type FunctionComponent } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { beforeAll, describe, expect, it } from "vitest";
import Taming, { loader } from "~/routes/taming";

type Data = Awaited<ReturnType<typeof loader>>;

let data: Data;
beforeAll(async () => {
  data = await loader();
});

/**
 * The page as first rendered for one species, at level 150 and official rates: the link is only read
 * in the browser, so the species is the only one handed to the page.
 */
function render(label: string): string {
  const species = data.species.filter((s) => s.label === label);
  expect(species, label).toHaveLength(1);
  const Page = Taming as unknown as FunctionComponent<{ loaderData: Data }>;
  return renderToStaticMarkup(createElement(MemoryRouter, null, createElement(Page, { loaderData: { ...data, species } })));
}

const text = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&#x27;/g, "'");
/** The inventory slot of a food, found by its French name. */
const slot = (html: string, name: string) =>
  [...html.matchAll(/<label\b[^>]*>.*?<\/label>/g)].map((m) => m[0]).find((l) => l.includes(`aria-label="${name} :`)) ?? "";

const WEAPON_WORDS = [...KNOCKOUT_WEAPONS.map((w) => w.label.replace(/'/g, "&#x27;")), "Dégâts", "Fléchette", "Arbalète", "carreaux", "Massue"];

describe("EF-29 page « Apprivoiser » : Paléoctopus", () => {
  it("knocks it out by hand: 25 bio toxins at level 150, steps, traps and source, no weapon", () => {
    const html = render("Palaeoctopus");
    expect(html).toContain("Mise KO : à la main");
    expect(text(html)).toContain("25 biotoxines au minimum");
    // said right under the title, before the bio toxins: no tranquilliser works
    expect(text(html)).toMatch(/Mise KO : à la main\s*Les fléchettes et les flèches tranquillisantes ne marchent pas sur lui/);
    // in the knock-out panel itself, not only in the anti-wake slot above it
    expect(html.slice(html.indexOf("Mise KO : à la main"))).toContain('src="/items/bio-toxin.webp"');
    expect(html).toContain("À éviter");
    expect(html).toContain('href="https://ark.wiki.gg/wiki/Palaeoctopus"');
    expect(text(html)).toContain("lu le 28/12/2026");
    for (const word of WEAPON_WORDS) expect(html, word).not.toContain(word);
  });

  it("computes its foods, to confirm in game, and says they are not ASB's", () => {
    const html = render("Palaeoctopus");
    expect(html).toContain("Quantités à confirmer en jeu");
    // one slot per food: the 11 of wikily.gg, with the single kibble of D-44
    expect(html.match(/name="nourriture"/g)).toHaveLength(11);
    expect(html).not.toContain("<select");
    expect(text(html)).toContain("viennent de wikily.gg");
  });

  it("never says that nothing is needed next to its 25 bio toxins", () => {
    const html = text(render("Palaeoctopus"));
    expect(html).toContain("Une fois endormie");
    expect(html).not.toContain("aucun de ces objets n'est nécessaire");
  });
});

describe("EF-29 page « Apprivoiser » : grille des nourritures", () => {
  it("shows the picture next to the name, or the name in its place, never a broken image", () => {
    const html = render("Palaeoctopus");
    const meat = slot(html, "Viande crue");
    expect(meat).toContain('<img src="/items/raw-meat.webp" alt="" width="48" height="48" loading="lazy"');
    expect(text(meat)).toContain("Viande crue");
    const fish = slot(html, "Poisson cuit");
    expect(fish).not.toContain("<img");
    // written once, where the picture would be
    expect(text(fish).match(/Poisson cuit/g)).toHaveLength(1);
  });

  it("checks the first food, the most effective, and marks it with a tick", () => {
    const html = render("Rex");
    expect(html.match(/checked=""/g)).toHaveLength(1);
    const first = [...html.matchAll(/<label\b[^>]*>.*?<\/label>/g)].map((m) => m[0]).find((l) => l.includes('name="nourriture"'))!;
    expect(first).toContain('checked=""');
    expect(first).toContain("lucide-check");
  });

  it("keeps the weapons and the usual footer for the other species", () => {
    const html = render("Rex");
    for (const w of KNOCKOUT_WEAPONS) expect(html, w.id).toContain(w.label.replace(/'/g, "&#x27;"));
    expect(html).not.toContain("à la main");
    expect(html).not.toContain("Quantités à confirmer en jeu");
    expect(html).not.toContain("wikily");
  });
});

describe("EF-29 page « Apprivoiser » : Bison", () => {
  it("computes its foods, to confirm in game, with its own provenance and the usual weapons", () => {
    const html = render("Bison");
    expect(html).toContain("Quantités à confirmer en jeu");
    expect(html.match(/name="nourriture"/g)).toHaveLength(6);
    expect(text(html)).toContain("herbivores à croquette supérieure (Mammouth, Rhinocéros laineux)");
    expect(html).not.toContain("wikily");
    expect(html).not.toContain("à la main");
    for (const w of KNOCKOUT_WEAPONS) expect(html, w.id).toContain(w.label.replace(/'/g, "&#x27;"));
  });
});

describe("EF-29 page « Apprivoiser » : point faible et zones protégées", () => {
  /** The weapon slots, one per weapon, in the order shown. */
  const slots = (html: string) => [...html.matchAll(/<li><div class="h-full[^"]*">(.*?)<\/div><\/li>/g)].map((m) => m[1]!);
  const pairs = (slot: string) => [...slot.matchAll(/<dt[^>]*>(.*?)<\/dt><dd[^>]*>(.*?)<\/dd>/g)].map((m) => [text(m[1]!), m[2]!]);

  it("gives the Rex two numbers per weapon, body then head, each with its label, and no checkbox to aim", () => {
    const html = render("Rex");
    expect(slots(html)).toHaveLength(KNOCKOUT_WEAPONS.length);
    for (const slot of slots(html)) expect(pairs(slot).map(([label]) => label)).toEqual(["Corps", "Tête ×1,5"]);
    const club = pairs(slots(html).find((s) => s.includes("Massue"))!);
    expect(club.map(([, count]) => count.replace(/\s/g, ""))).toEqual(["1541", "1028"]);
    expect(html).not.toContain("Viser la zone");
    expect(html).not.toContain("Ne vise pas");
  });

  it("warns about a protected head, with the percentage of the data", () => {
    expect(text(render("Triceratops"))).toMatch(/Ne vise pas la tête : elle ne prend que 15\s%\s?de la torpeur\./);
    expect(text(render("Pachy"))).toMatch(/Ne vise pas la tête : elle ne prend que 12,5\s%\s?de la torpeur\./);
    expect(text(render("Stegosaurus"))).toMatch(/Ne vise pas le dos : il ne prend que 70\s%\s?de la torpeur\./);
  });

  it("keeps a single number, without a label, for a species with no weak point", () => {
    const bare = data.species.find((s) => s.data?.violent && !s.knockout && !Object.values(s.data.boneDamageAdjusters ?? {}).some((m) => m > 1))!;
    const html = render(bare.label);
    expect(slots(html)).toHaveLength(KNOCKOUT_WEAPONS.length);
    expect(html).not.toContain("<dl");
    expect(html).not.toContain("Corps");
  });
});

describe("EF-29 page « Apprivoiser » : Drathorak", () => {
  it("shows the boss with its tribute table above the numbered steps, and no food nor breeding", () => {
    const html = render("Drathorak");
    expect(html).toContain("Boss à battre");
    expect(html).toContain("<caption");
    expect(html.match(/<th scope="row"/g)).toHaveLength(3);
    for (const chance of ["25 %", "50 %", "75 %"]) expect(text(html)).toContain(chance);
    expect(text(html)).toContain("En solo, la chance est de 100 %.");
    expect(html.indexOf("<table")).toBeLessThan(html.indexOf("<ol"));
    expect(html).toContain("À éviter");
    expect(text(html)).toContain("On ne sait pas encore si elle se reproduit.");
    expect(text(html)).toContain("lu le 28/12/2026");
    expect(text(html)).toContain("À confirmer en jeu");
    expect(html).not.toContain("Incubation et maturation");
    expect(html).not.toContain('name="nourriture"');
    expect(html).not.toContain("À lui donner");
  });
});

describe("EF-29 page « Apprivoiser » : bande « À lui donner »", () => {
  it("gives a tablet dragon its note alone, no item and no weapon", () => {
    const html = render("Nanuqo");
    expect(html).toContain("À lui donner");
    expect(text(html)).toContain("Aucune nourriture : il lui faut seulement sa tablette (l'offrande).");
    expect(html).not.toContain("<li class=\"flex min-h-11");
    expect(html).not.toContain("/items/");
    // above the steps
    expect(html.indexOf("À lui donner")).toBeLessThan(html.indexOf("<ol"));
  });

  it("lists the Qilin's four foods in French, then the note", () => {
    const html = render("Qilin");
    const items = [...html.matchAll(/<li class="flex min-h-11[^"]*">(.*?)<\/li>/g)].map((m) => text(m[1]!));
    expect(items).toEqual(["Rocarotte", "Légumes", "Baies", "Algues d'Archelon"]);
    expect(text(html)).toContain("Plusieurs, selon le niveau et le multiplicateur d'apprivoisement du serveur.");
  });

  it("shows nothing for a method with neither item nor note", () => {
    const bare = data.species.find((s) => s.method && !s.method.items && !s.method.itemsNote)!;
    expect(render(bare.label)).not.toContain("À lui donner");
  });
});
