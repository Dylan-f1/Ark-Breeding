// Blocks shared by the two panels written from the ARK wiki: a creature tamed another way (D-42)
// and a creature knocked out by hand (EF-29).
import type { TamingMethodSource } from "@ark-breeding/core";
import { PANEL_CUT } from "~/components/taming/panel";
import { cn } from "~/lib/utils";

export const day = (iso: string) => iso.split("-").reverse().join("/");

export function Steps({ steps }: { steps: string[] }) {
  if (steps.length === 0) return null;
  return (
    <ol className="space-y-3">
      {steps.map((step, i) => (
        <li key={i} className="grid grid-cols-[2.25rem_minmax(0,1fr)] gap-3">
          <span aria-hidden="true" className={cn("grid size-9 place-items-center border border-primary text-lg font-semibold text-primary tabular-nums", PANEL_CUT)}>
            {i + 1}
          </span>
          <span className="pt-1.5">{step}</span>
        </li>
      ))}
    </ol>
  );
}

export function WatchOut({ traps }: { traps: string[] | undefined }) {
  if (!traps?.length) return null;
  return (
    <div className="space-y-1">
      <h3 className="text-lg font-semibold">À éviter</h3>
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {traps.map((w) => (
          <li key={w}>{w}</li>
        ))}
      </ul>
    </div>
  );
}

/** The pages read, the day they were read and the wiki's licence. */
export function WikiCredit({ sources, consulted }: { sources: TamingMethodSource[]; consulted: string }) {
  return (
    <p>
      Écrit avec nos mots d'après le wiki d'ARK (
      {sources.map((src, i) => (
        <span key={src.url}>
          {i > 0 && ", "}
          <a href={src.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            {src.title}
            <span className="sr-only"> (nouvel onglet)</span>
          </a>
        </span>
      ))}
      ), lu le {day(consulted)}, licence CC BY-NC-SA 4.0.
    </p>
  );
}
