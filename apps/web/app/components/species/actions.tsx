import { Link } from "react-router";
import type { SpeciesPlayer } from "./use-species-player";

// EF-18, choices of 19/12/2026: the actions as a menu of the game (2 C), list with filets, state on
// the right, an arrow; a visitor only sees what needs no account, then one sentence to sign in (8 B).

const plural = (n: number, word: string) => `${n.toLocaleString("fr-FR")} ${word}${n > 1 ? "s" : ""}`;

/** Addresses of the pages reached from a species page, filtered on the species. */
export function speciesLinks(speciesId: string) {
  const id = encodeURIComponent(speciesId);
  return {
    taming: `/apprivoiser?espece=${id}`,
    library: `/bibliotheque?espece=${id}`,
    lineage: `/lignee/${id}`,
    // the timers page has no species filter: it opens whole
    timers: "/minuteurs",
    add: `/bibliotheque/ajouter?espece=${id}`,
  };
}

interface Action {
  label: string;
  to: string;
  /** Number or state, on the right. */
  info?: string;
}

/**
 * `tamingOnly`: a creature with no stat or breeding data yet (D-46) offers the taming page and nothing
 * else, with no sentence about signing in: nothing a player account would add.
 */
export function SpeciesActions(props: {
  speciesId: string;
  label: string;
  breeds: boolean;
  player: SpeciesPlayer | null;
  tamingOnly?: boolean;
  /** D-47: false for a species that breeds but whose breeding times are not measured yet (default: `breeds`). */
  timers?: boolean;
}) {
  const { speciesId, label, breeds, player, tamingOnly = false, timers = breeds } = props;
  const links = speciesLinks(speciesId);
  const actions: Action[] = [{ label: `Apprivoiser un ${label}`, to: links.taming }];
  if (player && !tamingOnly) {
    const count = player.line.length;
    actions.push({ label: `Mes ${label}`, to: links.library, info: plural(count, "dino") });
    if (breeds) actions.push({ label: "Plan d'élevage", to: links.lineage, info: count < 2 ? "2 dinos minimum" : undefined });
    if (breeds && timers) {
      actions.push({
        label: "Minuteurs",
        to: links.timers,
        info: player.runningTimers ? `${player.runningTimers} en cours` : undefined,
      });
    }
    actions.push({ label: "Ajouter à mon élevage", to: links.add });
  }

  return (
    <div className="space-y-3">
      <ul className="divide-y border-y">
        {actions.map((a) => (
          <li key={a.to}>
            <Link
              to={a.to}
              className="flex min-h-11 items-center gap-3 px-1 py-2 hover:bg-accent focus-visible:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <span className="min-w-0 font-semibold [overflow-wrap:anywhere]">{a.label}</span>
              {/* part of the link's name: "Mes Rex, 12 dinos" */}
              {a.info && <span className="ml-auto shrink-0 text-sm text-muted-foreground">{a.info}</span>}
              <span aria-hidden className={a.info ? "text-primary" : "ml-auto text-primary"}>
                →
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {!player && !tamingOnly && (
        <p className="text-sm text-muted-foreground">
          <Link to="/connexion" className="inline-flex min-h-10 items-center text-foreground underline underline-offset-2">
            Connecte-toi avec Discord
          </Link>{" "}
          pour ajouter des {label}, voir les tiens, leur plan d'élevage et tes minuteurs.
        </p>
      )}
    </div>
  );
}
