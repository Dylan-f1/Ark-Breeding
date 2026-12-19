import { Link } from "react-router";
import { StarIcon, nameOf } from "~/components/library/species-table";
import { speciesLinks } from "./actions";
import { useLineAnalysis, type SpeciesPlayer } from "./use-species-player";

// EF-18, choice 3 B + A of 19/12/2026: the tribe's creatures of the species on its page, the count
// by sex with a link to the filtered library, then the three closest to perfect with the gold score
// of the library (same reading, analyseLine). Signed-in players only (8 B).

const SEX = {
  female: { sign: "♀", name: "femelle" },
  male: { sign: "♂", name: "mâle" },
  unknown: { sign: "?", name: "sexe inconnu" },
} as const;

/** Link inside a sentence, still a 40 px touch target. */
const TEXT_LINK = "inline-flex min-h-10 items-center underline underline-offset-2";

export function MySpeciesLine({ speciesId, label, noGender, player }: { speciesId: string; label: string; noGender: boolean; player: SpeciesPlayer }) {
  const { line, tribe } = player;
  const links = speciesLinks(speciesId);
  const analysis = useLineAnalysis(player, speciesId);

  if (!line.length)
    return (
      <p className="text-sm">
        Pas encore de {label} dans la tribu « {tribe.name} ».{" "}
        <Link to={links.add} className={TEXT_LINK}>
          Ajouter à la main
        </Link>{" "}
        ·{" "}
        <Link to="/bibliotheque" className={TEXT_LINK}>
          Importer des exports
        </Link>
      </p>
    );

  const females = line.filter((c) => c.sex === "female").length;
  const males = line.filter((c) => c.sex === "male").length;
  const top = analysis?.sorted.slice(0, 3) ?? [];

  return (
    <section aria-labelledby="mes-dinos" className="space-y-2 text-sm">
      <h2 id="mes-dinos" className="text-xl leading-tight font-semibold [font-stretch:65%]">
        Mes {label}
      </h2>
      <p>
        <b className="tabular-nums">{line.length.toLocaleString("fr-FR")}</b> dans la tribu « {tribe.name} »
        {!noGender && (
          <>
            {" "}
            ({females} <span aria-hidden>♀</span>
            <span className="sr-only">{females > 1 ? "femelles" : "femelle"}</span>, {males} <span aria-hidden>♂</span>
            <span className="sr-only">{males > 1 ? "mâles" : "mâle"}</span>)
          </>
        )}{" "}
        ·{" "}
        <Link to={links.library} className={TEXT_LINK}>
          Voir dans la bibliothèque
        </Link>
      </p>
      {/* room kept for the three rows while the species file loads: nothing below moves */}
      <div style={{ minHeight: `${Math.min(line.length, 3) * 2.75}rem` }}>
      {top.length > 0 && analysis && (
        <ol aria-label="Les plus proches du parfait" className="divide-y border-y">
          {top.map((c) => {
            const rank = analysis.rankOf(c);
            const sex = SEX[c.sex];
            return (
              <li key={c.id} className="flex min-h-11 items-center gap-2 py-1">
                {rank ? <StarIcon className="size-3.5 text-gold" /> : <span aria-hidden className="w-3.5 shrink-0" />}
                <Link to={`/creature/${c.id}`} title={nameOf(c)} className="block min-w-0 truncate leading-10 font-semibold underline-offset-2 hover:underline">
                  {nameOf(c)}
                </Link>
                <span className="shrink-0 text-muted-foreground">
                  <span aria-hidden>{sex.sign}</span>
                  <span className="sr-only">{sex.name}</span> niv. {c.level}
                </span>
                {line.length > 1 && (
                  <span className="ml-auto shrink-0 font-semibold text-gold tabular-nums">
                    {rank === "perfect" ? (
                      "Parfait"
                    ) : (
                      <>
                        {analysis.stars.get(c.id) ?? 0}/{analysis.stats.length}
                        <span className="sr-only"> meilleures stats de la lignée</span>
                      </>
                    )}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      )}
      </div>
    </section>
  );
}
