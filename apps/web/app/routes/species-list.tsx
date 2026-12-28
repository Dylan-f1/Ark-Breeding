import { buildPublicCatalog, type SpeciesPicture } from "@ark-breeding/core";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { PageHeader } from "~/components/layout/page";
import { TamingCreature } from "~/components/taming/creature";
import { PANEL_CUT } from "~/components/taming/panel";
import { cn } from "~/lib/utils";
import { publicMeta } from "~/lib/meta";
import { SITE_NAME } from "~/lib/site";
import type { Route } from "./+types/species-list";

const DESCRIPTION =
  "Toutes les créatures d'ARK Survival Ascended que l'on peut apprivoiser : stats de base, temps d'incubation et de maturation.";

export function meta({}: Route.MetaArgs) {
  return publicMeta({
    title: `Espèces d'ARK Survival Ascended : stats et élevage — ${SITE_NAME}`,
    description: DESCRIPTION,
    path: "/especes",
  });
}

// EF-18: built once, at compile time (pre-rendered page, ENF-05). D-46: with the creatures ASB has
// no values for yet, marked as such.
export async function loader() {
  const [{ ASA_SPECIES }, { TAMING_METHODS }] = await Promise.all([
    import("@ark-breeding/core/species-data"),
    import("@ark-breeding/core/taming-methods"),
  ]);
  return {
    species: buildPublicCatalog(ASA_SPECIES, TAMING_METHODS).map(({ label, slug, name, pending, image }) => ({
      label,
      slug,
      name,
      dlc: pending?.dlc ?? null,
      // a boss: nothing says its stats or breeding are coming
      boss: !!pending?.breedingUnknown,
      image,
    })),
  };
}

export default function SpeciesList({ loaderData }: Route.ComponentProps) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLocaleLowerCase("fr");
  const shown = loaderData.species.filter((s) => !q || s.label.toLocaleLowerCase("fr").includes(q));
  return (
    <div className="space-y-6">
      <PageHeader title="Espèces d'ARK Survival Ascended" subtitle={DESCRIPTION} />
      <div className="max-w-sm space-y-1">
        <Label htmlFor="recherche-espece">Rechercher une espèce</Label>
        <Input
          id="recherche-espece"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rex, Wyvern…"
        />
      </div>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {shown.length} espèce{shown.length > 1 ? "s" : ""}
      </p>
      {/* D-35, point 27: the drawing of each species (D-27), drawn only once its tile is on screen */}
      <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 2xl:grid-cols-10">
        {shown.map((s) => (
          <li key={s.slug}>
            <Link
              to={`/especes/${s.slug}`}
              className={cn("block border bg-card p-1.5 text-center text-sm hover:border-primary hover:bg-panel-2 focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/50 focus-visible:outline-none", PANEL_CUT)}
            >
              {s.image ? <DossierPicture name={s.name} image={s.image} /> : <LazyCreature name={s.name} />}
              <span className="block break-words">{s.label}</span>
              {/* D-46: the creature is out; it is the stats and breeding times that are not on the site yet */}
              {s.dlc && <span className="block text-xs text-muted-foreground">{s.dlc} · {s.boss ? "boss" : "stats à venir"}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * D-48: the dossier drawing of a creature with no colour mask, as it is (no tint, no filter), in the
 * square of the other tiles: contained, so nothing of the creature is cut; the stone behind it is part
 * of the picture, the muted band around it is the tile's.
 */
function DossierPicture({ name, image }: { name: string; image: SpeciesPicture }) {
  return (
    <span className="relative mx-auto block aspect-square w-full bg-muted">
      <img
        src={`/creatures/${encodeURIComponent(image.file)}`}
        width={image.width}
        height={image.height}
        alt={`Dessin du dossier de ${name} dans ARK`}
        loading="lazy"
        decoding="async"
        className="absolute inset-0 size-full object-contain"
      />
    </span>
  );
}

/** The species drawing, tinted only when its tile comes near the screen: 181 canvases at once froze the page. */
function LazyCreature({ name }: { name: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(([e]) => e?.isIntersecting && setSeen(true), { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  return (
    <span ref={ref} className="relative mx-auto block aspect-square w-full">
      {seen && <TamingCreature name={name} className="size-full" />}
    </span>
  );
}
