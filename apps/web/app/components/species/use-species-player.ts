import type { Creature, Timer, TribeSummary } from "@ark-breeding/core";
import { useEffect, useMemo, useState } from "react";
import { analyseLine, type LineAnalysis } from "~/components/library/species-table";
import { fetchLibrary, fetchTimers } from "~/lib/api";
import { libraryMutations } from "~/lib/parents";
import { loadSpeciesData } from "~/lib/species";

// EF-18, choice 8 B of 19/12/2026: the species page is pre-rendered for a visitor; a signed-in player
// gets the tribe's creatures and server settings in the browser, after the page is shown.

export interface SpeciesPlayer {
  tribe: TribeSummary;
  /** The whole tribe library: mutations are read from the parents, whatever their species. */
  creatures: Creature[];
  /** The tribe's creatures of this species. */
  line: Creature[];
  /** Timers of this species still running. */
  runningTimers: number;
}

interface TribeData {
  tribe: TribeSummary;
  creatures: Creature[];
  timers: Timer[];
}

/**
 * null while loading and for a visitor (the library answers 401 without a session). Asked once per
 * visit of the species pages: going to the previous or next species keeps the player's data.
 */
export function useSpeciesPlayer(speciesId: string): SpeciesPlayer | null {
  const [data, setData] = useState<TribeData | null>(null);
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const library = await fetchLibrary();
        const timers = await fetchTimers().catch(() => [] as Timer[]);
        if (active) setData({ tribe: library.tribe, creatures: library.creatures, timers });
      } catch {
        // visitor, or the API is down: the page stays as pre-rendered
      }
    })();
    return () => {
      active = false;
    };
  }, []);
  return useMemo(() => {
    if (!data) return null;
    const now = Date.now();
    return {
      tribe: data.tribe,
      creatures: data.creatures,
      line: data.creatures.filter((c) => c.speciesId === speciesId),
      runningTimers: data.timers.filter((t) => t.speciesId === speciesId && Date.parse(t.endsAt) > now).length,
    };
  }, [data, speciesId]);
}

/**
 * Same reading of the line as the library (EF-11, D-28, D-31), with the tribe's server settings.
 * The species file is only loaded when the player has creatures of this species.
 */
export function useLineAnalysis(player: SpeciesPlayer | null, speciesId: string): LineAnalysis | null {
  const [analysis, setAnalysis] = useState<LineAnalysis | null>(null);
  useEffect(() => {
    setAnalysis(null);
    if (!player?.line.length) return;
    let active = true;
    const { multipliers } = player.tribe.settings;
    void loadSpeciesData().then((data) => {
      const prepared = data.prepared(speciesId, multipliers);
      if (!active || !prepared) return;
      const mutations = libraryMutations(player.creatures, (id) => data.prepared(id, multipliers));
      setAnalysis(analyseLine(prepared, player.line, mutations));
    });
    return () => {
      active = false;
    };
  }, [player, speciesId]);
  return analysis;
}
