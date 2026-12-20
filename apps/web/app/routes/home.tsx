import { Link } from "react-router";
import { PANEL_CUT } from "~/components/taming/panel";
import { WEBSITE_LD, publicMeta } from "~/lib/meta";
import { SITE_NAME } from "~/lib/site";
import { cn } from "~/lib/utils";
import type { Route } from "./+types/home";

export function meta({}: Route.MetaArgs) {
  return publicMeta({
    title: `${SITE_NAME} — de l'apprivoisement au dino parfait, sur ARK Survival Ascended`,
    description:
      "Extracteur de stats, bibliothèque partagée par tribu, plan d'élevage et suivi des mutations pour ARK Survival Ascended. Sur mobile comme sur PC.",
    path: "/",
    structuredData: WEBSITE_LD,
  });
}

const features = [
  {
    title: "Ajoute tes dinos en 30 secondes",
    description: "Glisse tes fichiers d'export du jeu, ou saisis les valeurs affichées en jeu.",
  },
  {
    title: "Les meilleurs couples, tout de suite",
    description: "Le plan d'élevage classe les 5 couples qui font progresser ta lignée.",
  },
  {
    title: "Une bibliothèque pour toute la tribu",
    description: "Chaque membre voit les mêmes créatures, sur téléphone comme sur PC.",
  },
  {
    title: "Généalogie et mutations",
    description: "Arbre sur 5 générations et compteurs de mutations côté mère et côté père.",
  },
];

export default function Home() {
  // D-35, point 30: the three uses of the site. No species count here: it would load all of ASB's
  // data on the home page (RSE-01) just for a number
  const doors = [
    { n: "01", to: "/bibliotheque", title: "Bibliothèque", text: "Tes dinos et ceux de ta tribu, le plan d'élevage, les minuteurs" },
    { n: "02", to: "/apprivoiser", title: "Apprivoiser", text: "Nourriture, narcotiques et mise KO, sans compte" },
    { n: "03", to: "/especes", title: "Espèces", text: "Stats et temps d'élevage" },
  ];
  return (
    <div className="space-y-10">
      <section className="space-y-6 pt-4">
        <div className="max-w-3xl space-y-3">
          {/* D-35, point 32: the title Dylan chose on 15/12/2026 */}
          <h1 className="text-4xl leading-none font-semibold text-balance [font-stretch:62%] sm:text-6xl">
            De l'apprivoisement au dino parfait
          </h1>
          <p className="text-muted-foreground">
            Sache en quelques secondes quel couple accoupler pour faire progresser ta lignée, depuis n'importe quel appareil, avec
            toute ta tribu.
          </p>
        </div>
        <ul className="grid gap-3 md:grid-cols-3">
          {doors.map((d) => (
            <li key={d.n}>
              <Link
                to={d.to}
                className={cn(
                  "block h-full border bg-card p-4 hover:border-primary hover:bg-panel-2 focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/50 focus-visible:outline-none",
                  PANEL_CUT,
                )}
              >
                <span className="block text-4xl leading-none font-semibold text-primary [font-stretch:62%]" aria-hidden>
                  {d.n}
                </span>
                <span className="mt-2 block text-xl font-semibold [font-stretch:75%]">{d.title}</span>
                <span className="block text-sm text-muted-foreground">{d.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* D-35, point 31: one line per argument, no frames */}
      <section aria-labelledby="ce-que-fait-le-site" className="max-w-4xl">
        <h2 id="ce-que-fait-le-site" className="sr-only">
          Ce que fait le site
        </h2>
        <dl className="divide-y border-y">
          {features.map((f) => (
            <div key={f.title} className="grid gap-1 py-3 md:grid-cols-[2fr_3fr] md:gap-6">
              <dt className="font-semibold">{f.title}</dt>
              <dd className="text-muted-foreground">{f.description}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
