import { buildCatalog } from "@ark-breeding/core";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { PageHeader } from "~/components/layout/page";
import { TamingCreature } from "~/components/taming/creature";
import { PANEL_CUT } from "~/components/taming/panel";
import { cn } from "~/lib/utils";
import { publicMeta } from "~/lib/meta";
import type { Route } from "./+types/species-list";

const DESCRIPTION =
  "Toutes les créatures d'ARK Survival Ascended que l'on peut apprivoiser et élever : stats de base, temps d'incubation et de maturation.";

export function meta({}: Route.MetaArgs) {
  return publicMeta({
    title: "Espèces d'ARK Survival Ascended : stats et élevage — Ark-breeding",
    description: DESCRIPTION,
    path: "/especes",
  });
}

// EF-18: built once, at compile time (pre-rendered page, ENF-05)
export async function loader() {
  const { ASA_SPECIES } = await import("@ark-breeding/core/species-data");
  return { species: buildCatalog(ASA_SPECIES).map(({ label, slug, raw }) => ({ label, slug, name: raw.name })) };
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
              <LazyCreature name={s.name} />
              <span className="block break-words">{s.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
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
