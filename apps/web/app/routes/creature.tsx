import {
  MUTATION_LIMIT,
  SEX_LABELS,
  STAT_DISPLAY_ORDER,
  STAT_NAMES_FR,
  chosenLevels,
  createParentResolver,
  withMutatedLevels,
  extractCreature,
  type PreparedSpecies,
  type ServerSettings,
  type ParentCandidate,
  isPercentageStat,
  buildPedigree,
  pedigreeGenerations,
  type ArkColor,
  type Creature,
  type UpdateCreatureRequest,
} from "@ark-breeding/core";
import { ArrowLeft, Pencil, TriangleAlert } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, redirect, useRevalidator } from "react-router";
import { toast } from "sonner";
import { ArkCreatureImage } from "~/components/colors/ark-image";
import { RegionSwatches } from "~/components/colors/swatches";
import { regionColors } from "~/components/colors/regions";
import { ExtractionChoices, useExtractionChoices } from "~/components/library/extraction-choices";
import { PedigreeTree } from "~/components/library/pedigree-tree";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Panel, PageTitle } from "~/components/layout/page";
import { PANEL_CUT } from "~/components/taming/panel";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "~/components/ui/table";
import { ApiError, fetchLibrary, saveRecomputedLevels, updateCreature } from "~/lib/api";
import { analyseLine, stackLabel, stackTitle, wildPoints } from "~/components/library/species-table";
import { creatureMutations, describeMutation, libraryMutations, linkParents, parentCandidates, type MutationInfo } from "~/lib/parents";
import { useSpeciesData } from "~/lib/species";
import { cn } from "~/lib/utils";
import { privateMeta } from "~/lib/meta";
import { SITE_NAME } from "~/lib/site";
import type { Route } from "./+types/creature";

export function meta({ data }: Route.MetaArgs) {
  return privateMeta(`${data?.creature.name ?? "Créature"} — ${SITE_NAME}`);
}

export async function clientLoader({ params }: Route.ClientLoaderArgs) {
  try {
    const library = await fetchLibrary();
    const creature = library.creatures.find((c) => c.id === params.id);
    if (!creature) throw new Response("Créature introuvable", { status: 404 });
    return { ...library, creature };
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) throw redirect("/connexion");
    throw e;
  }
}

const NONE = "none";
const KIND_LABELS = { wild: "Sauvage", tamed: "Apprivoisé", bred: "Élevé" } as const;
const percent = (x: number) => `${(x * 100).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`;
const formatValue = (v: number, s: number) =>
  isPercentageStat(s) ? percent(v) : v.toLocaleString("fr-FR", { maximumFractionDigits: 1 });

export default function CreaturePage({ loaderData }: Route.ComponentProps) {
  const { creature, creatures, tribe } = loaderData;
  const speciesData = useSpeciesData();
  const revalidator = useRevalidator();
  const species = speciesData?.byId(creature.speciesId);
  const prepared = speciesData?.prepared(
    creature.speciesId,
    tribe.settings.multipliers,
  );
  const resolve = createParentResolver(creatures);
  const sameSpecies = creatures.filter(
    (c) => c.speciesId === creature.speciesId && c.id !== creature.id,
  );
  const children = resolve.children(creature);

  async function save(patch: UpdateCreatureRequest, success: string) {
    try {
      await updateCreature(creature.id, patch);
      toast.success(success);
      await revalidator.revalidate();
    } catch {
      toast.error("La modification a échoué.");
    }
  }

  const stats = STAT_DISPLAY_ORDER.filter(
    (s) => prepared?.usesStat(s) && (creature.statValues[s] ?? 0) > 0,
  );
  // mutations read from the parents (ASA export counters are unreliable)
  const mutationInfo = speciesData
    ? creatureMutations(creature, creatures, (id) =>
        speciesData.prepared(id, tribe.settings.multipliers),
      )
    : {
        mutations: [],
        mother: creature.mutationsMother,
        father: creature.mutationsFather,
        deduced: false,
        stacks: [],
        unsure: [],
        colorRegions: [],
      };

  // D-35, point 14: is this creature the best of its line on a stat (D-28), and what is that best
  const line = useMemo(() => {
    if (!speciesData || !prepared) return undefined;
    const counters = libraryMutations(creatures, (id) =>
      speciesData.prepared(id, tribe.settings.multipliers),
    );
    return analyseLine(prepared, [creature, ...sameSpecies], counters);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [speciesData, prepared, creatures, creature, tribe.settings.multipliers]);
  const lineBest = (s: number) =>
    Math.max(0, ...[creature, ...sameSpecies].map((c) => wildPoints(c, s)));

  const colorById = useMemo(
    () => new Map((speciesData?.colors ?? []).map((c) => [c.id, c])),
    [speciesData],
  );
  const regions = species
    ? regionColors(creature.colors, species.raw.colorRegions, colorById)
    : [];
  const knownColors = creature.colors.some((id) => id > 0);
  const extra = [
    creature.tamingEffectiveness !== null
      ? `efficacité ${percent(creature.tamingEffectiveness)}`
      : null,
    creature.kind === "bred"
      ? `imprégnation ${percent(creature.imprintingBonus)}`
      : null,
    creature.neutered ? "stérilisé" : null,
  ].filter(Boolean);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link to={`/bibliotheque?espece=${creature.speciesId}`}>
            <ArrowLeft className="size-4" aria-hidden /> Bibliothèque
          </Link>
        </Button>
        {/* D-35, point 13: the creature as it looks in ARK next to its name */}
        <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
          <div className="flex min-w-0 gap-3">
            {knownColors && species && regions.length > 0 && (
              <ArkCreatureImage
                speciesName={species.raw.name}
                regions={regions}
                className="w-24 shrink-0 self-center"
              />
            )}
            <div className="min-w-0 space-y-1">
              <p className="text-sm text-muted-foreground">
                {species?.label ?? creature.speciesId}
              </p>
              <CreatureName
                name={creature.name}
                onSave={(name) => save({ name }, `Renommé en « ${name} ».`)}
              />
              <p className="text-sm">
                {SEX_SIGN[creature.sex]} niveau {creature.level} ·{" "}
                {KIND_LABELS[creature.kind]}
                {extra.length > 0 && (
                  <span className="text-muted-foreground">
                    {" "}
                    ({extra.join(", ")})
                  </span>
                )}
              </p>
            </div>
          </div>
          <Button asChild size="sm" className="ml-auto">
            <Link to={`/lignee/${creature.speciesId}`}>
              Plan d'élevage de la lignée
            </Link>
          </Button>
        </div>
      </div>

      {/* D-35, point 16: identity column on the left (render, colours, mutations), the rest on the right */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[2fr_3fr]">
        <div className="space-y-6 lg:sticky lg:top-4">
          {speciesData && species && (
            <ColorsCard
              creature={creature}
              speciesName={species.raw.name}
              regionNames={species.raw.colorRegions}
              colors={speciesData.colors}
              mutated={mutationInfo.colorRegions}
            />
          )}
          <MutationsCard
            key={`${mutationInfo.mother}/${mutationInfo.father}`}
            creature={creature}
            info={mutationInfo}
            onSave={save}
          />
        </div>

        <div className="min-w-0 space-y-6">
          {/* D-35, point 14: value, points tinted as in the Library (D-28), the line's best */}
          <Panel title="Stats" bodyClassName="overflow-x-auto px-2 sm:px-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Stat</TableHead>
                  <TableHead className="text-right">Valeur</TableHead>
                  <TableHead className="text-right">Points</TableHead>
                  <TableHead
                    className="text-right"
                    title="Meilleurs points de la lignée"
                  >
                    Meilleur
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.map((s) => {
                  const mark = line?.markOf(creature, s);
                  const unknown = (creature.levelsWild[s] ?? 0) < 0;
                  const stack = stackLabel(mutationInfo, s);
                  const dom = Math.max(0, creature.levelsDom[s] ?? 0);
                  return (
                    <TableRow key={s}>
                      <TableCell className="whitespace-normal">
                        {STAT_NAMES_FR[s]}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {formatValue(creature.statValues[s] ?? 0, s)}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "text-right tabular-nums",
                          mark === "clean" &&
                            "bg-clean/15 font-semibold text-clean",
                          mark === "mutated" &&
                            "bg-mut/15 font-semibold text-mut",
                        )}
                        title={
                          [
                            dom
                              ? `${dom} point${dom > 1 ? "s" : ""} domestique${dom > 1 ? "s" : ""} en plus`
                              : "",
                            stackTitle(mutationInfo, s),
                          ]
                            .filter(Boolean)
                            .join(" · ") || undefined
                        }
                      >
                        {unknown ? "?" : wildPoints(creature, s)}
                        {stack && (
                          <span className="ml-1 text-xs font-semibold text-mut">
                            {stack}
                          </span>
                        )}
                        {mark && (
                          <span className="sr-only">
                            {mark === "clean"
                              ? " (meilleure de la lignée sans mutation)"
                              : " (meilleure de la lignée avec mutation)"}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground tabular-nums">
                        {lineBest(s)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            {!creature.extractionUnique && (
              <p className="mt-2 text-xs text-muted-foreground">
                Plusieurs combinaisons de niveaux étaient possibles : la plus
                probable est affichée.
              </p>
            )}
          </Panel>

          {prepared &&
            !creature.extractionUnique &&
            creature.kind !== "wild" && (
              <ExtractionCard
                creature={creature}
                species={prepared}
                settings={tribe.settings}
                onSaved={async () => {
                  toast.success("Répartition des niveaux enregistrée.");
                  await revalidator.revalidate();
                }}
              />
            )}
          <ParentsCard
            creature={creature}
            candidates={sameSpecies}
            resolve={resolve}
            suggestions={
              prepared &&
              creature.kind === "bred" &&
              !resolve.mother(creature) &&
              !resolve.father(creature)
                ? parentCandidates(creature, creatures, prepared)
                : []
            }
            onSave={save}
            onLink={async (candidate) => {
              try {
                await linkParents(creature, candidate);
                toast.success("Parents enregistrés.", {
                  description: candidate.mutations.length
                    ? `Mutation : ${candidate.mutations.map(describeMutation).join(", ")}.`
                    : undefined,
                });
                await revalidator.revalidate();
              } catch {
                toast.error("La modification a échoué.");
              }
            }}
          />

          <Panel title="Arbre généalogique" bodyClassName="space-y-4">
            <FamilyTree creature={creature} creatures={creatures} />
            {children.length > 0 && (
              <p className="text-sm">
                <span className="text-muted-foreground">Descendants : </span>
                {children.map((c, i) => (
                  <span key={c.id}>
                    {i > 0 && ", "}
                    <Link
                      to={`/creature/${c.id}`}
                      className="underline-offset-2 hover:underline"
                    >
                      {c.name}
                    </Link>
                  </span>
                ))}
              </p>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}

const SEX_SIGN = { male: "♂", female: "♀", unknown: "" } as const;

/** D-35, point 17: parents and grandparents in six boxes; the five generations on demand (EF-14). */
function FamilyTree({
  creature,
  creatures,
}: {
  creature: Creature;
  creatures: Creature[];
}) {
  const [full, setFull] = useState(false);
  const rows = pedigreeGenerations(buildPedigree(creature, creatures, 5), 5);
  const label = (n: (typeof rows)[number][number]) =>
    n?.creature
      ? `${SEX_SIGN[n.creature.sex]} ${n.creature.name.trim() || "Sans nom"} · niv. ${n.creature.level}`
      : n?.name
        ? `${n.name} (absent)`
        : "Inconnu";
  const box = (n: (typeof rows)[number][number], className: string) =>
    n?.creature ? (
      <Link
        to={`/creature/${n.creature.id}`}
        className={cn(
          "block break-words underline-offset-2 hover:underline focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/50 focus-visible:outline-none",
          className,
        )}
      >
        {label(n)}
      </Link>
    ) : (
      <p className={cn("break-words text-muted-foreground", className)}>
        {label(n)}
      </p>
    );
  if (full)
    return (
      <div className="space-y-3">
        <PedigreeTree creature={creature} creatures={creatures} />
        <Button
          type="button"
          size="xs"
          variant="outline"
          onClick={() => setFull(false)}
        >
          Parents et grands-parents seulement
        </Button>
      </div>
    );
  return (
    <div className="space-y-2">
      <div className="grid max-w-2xl grid-cols-2 gap-2">
        {[0, 1].map((p) => (
          <div key={p} className="min-w-0 space-y-1">
            <p className="text-xs text-muted-foreground">
              {p ? "Père" : "Mère"}
            </p>
            {box(
              rows[1]?.[p] ?? null,
              cn("border border-primary/60 px-2 py-1 text-sm", PANEL_CUT),
            )}
            <div className="grid grid-cols-2 gap-1">
              {[0, 1].map((g) => (
                <div key={g} className="min-w-0">
                  <span className="sr-only">
                    {g ? "Grand-père" : "Grand-mère"} :{" "}
                  </span>
                  {box(
                    rows[2]?.[p * 2 + g] ?? null,
                    "border px-1.5 py-0.5 text-xs",
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <Button
        type="button"
        size="xs"
        variant="outline"
        onClick={() => setFull(true)}
      >
        Voir 5 générations
      </Button>
    </div>
  );
}

/** D-33: the creature's name, editable in place (a re-import keeps it). */
function CreatureName({ name, onSave }: { name: string; onSave(name: string): Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(name);
  if (!editing)
    return (
      <div className="flex min-w-0 items-center gap-2">
        <PageTitle className="min-w-0">{name.trim() || "Sans nom"}</PageTitle>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Renommer"
          onClick={() => {
            setText(name);
            setEditing(true);
          }}
        >
          <Pencil className="size-4" aria-hidden />
        </Button>
      </div>
    );
  const value = text.trim().slice(0, 64);
  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (value && value !== name) void onSave(value).then(() => setEditing(false));
        else setEditing(false);
      }}
    >
      <Label htmlFor="nom-creature" className="sr-only">
        Nom
      </Label>
      <Input
        id="nom-creature"
        value={text}
        maxLength={64}
        autoFocus
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
        className="h-9 w-64 text-lg font-semibold"
      />
      <Button type="submit" size="sm" disabled={!value}>
        Enregistrer
      </Button>
      <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(false)}>
        Annuler
      </Button>
    </form>
  );
}

/** EF-22 (D-27): the creature as it looks in ARK, in its colours, and the colour of each region. */
function ColorsCard({
  creature,
  speciesName,
  regionNames,
  colors,
  mutated,
}: {
  creature: Creature;
  speciesName: string;
  regionNames: readonly (string | null)[] | undefined;
  colors: readonly ArkColor[];
  /** D-32: regions whose colour comes from neither parent. */
  mutated: readonly number[];
}) {
  const colorById = useMemo(() => new Map(colors.map((c) => [c.id, c])), [colors]);
  const regions = regionColors(creature.colors, regionNames, colorById);
  if (!regions.length) return null;
  const known = creature.colors.some((id) => id > 0);
  return (
    <Panel title="Couleurs" bodyClassName="space-y-4">
        {known ? (
          <>
            <ArkCreatureImage speciesName={speciesName} regions={regions} className="mx-auto" />
            {mutated.length > 0 && (
              <p className="border-l-2 border-mut bg-mut/10 p-3 text-sm">
                Mutation de couleur d'après ses parents :{" "}
                {regions
                  .filter((r) => mutated.includes(r.index))
                  .map((r) => `région ${r.index} (${r.name})`)
                  .join(", ")}
                .
              </p>
            )}
            <RegionSwatches regions={regions} mutated={mutated} />
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Couleurs inconnues : elles viennent du fichier d'export du jeu. Importe ce dino depuis DinoExports pour les voir.
          </p>
        )}
      </Panel>
  );
}

/**
 * EF-09: an imported or typed creature whose values fit several level splits. The player checks
 * the split and confirms it: the "À vérifier" badge goes away.
 */
function ExtractionCard({
  creature,
  species,
  settings,
  onSaved,
}: {
  creature: Creature;
  species: PreparedSpecies;
  settings: ServerSettings;
  onSaved(): Promise<void>;
}) {
  const base = useMemo(
    () =>
      extractCreature({
        species,
        level: creature.level,
        statValues: creature.statValues,
        kind: creature.kind,
        imprintingBonus: creature.imprintingBonus,
        highPrecisionInputs: creature.arkId !== null,
        maxWildLevel: settings.maxWildLevel,
      }),
    [creature, species, settings.maxWildLevel],
  );
  // never confirmed: the levels saved are the most probable split, which the extraction gives again
  const choices = useExtractionChoices(base.valid ? base : null);
  const [saving, setSaving] = useState(false);
  const result = choices.result;
  if (!result?.valid) return null;

  async function confirm() {
    if (!result?.valid) return;
    setSaving(true);
    const levels = chosenLevels(result);
    try {
      await saveRecomputedLevels([
        {
          id: creature.id,
          ...levels,
          // D-26: mutations found from the parents stay
          ...withMutatedLevels(levels, creature.levelsMutated),
          tamingEffectiveness:
            result.kind === "tamed" && result.tamingEffectiveness >= 0 ? Math.min(1, result.tamingEffectiveness) : null,
          imprintingBonus: result.kind === "bred" ? result.imprintingBonus : 0,
          extractionUnique: true,
        },
      ]);
      await onSaved();
    } catch {
      toast.error("La modification a échoué.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Panel title="Niveaux à vérifier" bodyClassName="space-y-3">
        <ExtractionChoices result={result} picked={choices.picked} onPick={choices.pick} onReset={choices.reset} />
        <Button size="sm" disabled={saving} onClick={() => void confirm()}>
          {saving ? "Enregistrement…" : "Valider cette répartition"}
        </Button>
      </Panel>
  );
}

/** EF-15: mother side and father side, alert at 20. D-35, point 15: two "n / 20" counters, corrected on demand. */
function MutationsCard({
  creature,
  info,
  onSave,
}: {
  creature: Creature;
  /** Counters and mutated stats found from the parents. */
  info: MutationInfo;
  onSave(p: UpdateCreatureRequest, msg: string): Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [mother, setMother] = useState(String(info.mother));
  const [father, setFather] = useState(String(info.father));
  const ownOf = (side: "mother" | "father") =>
    info.mutations
      .filter((m) => m.side === side)
      .map((m) => `+${m.levels} ${STAT_NAMES_FR[m.stat]}`)
      .join(", ");
  const sides = [
    {
      id: "mut-mere",
      label: "Côté mère",
      value: info.mother,
      text: mother,
      set: setMother,
      own: ownOf("mother"),
    },
    {
      id: "mut-pere",
      label: "Côté père",
      value: info.father,
      text: father,
      set: setFather,
      own: ownOf("father"),
    },
  ];
  const total = info.mother + info.father;
  const changed =
    mother !== String(info.mother) || father !== String(info.father);

  return (
    <Panel title="Mutations" bodyClassName="space-y-3">
      {info.mutations.length > 0 && (
        <p className="border-l-2 border-mut bg-mut/10 p-3 text-sm">
          Mutation repérée d'après ses parents :{" "}
          {info.mutations.map(describeMutation).join(", ")}.
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        {sides.map((side) => {
          const capped = side.value >= MUTATION_LIMIT;
          return (
            <div
              key={side.id}
              className={cn(
                "min-w-0 border p-2",
                capped && "border-destructive",
                PANEL_CUT,
              )}
            >
              <p className="text-xs text-muted-foreground">{side.label}</p>
              <p
                className={cn(
                  "text-3xl font-semibold tabular-nums [font-stretch:75%]",
                  capped && "text-destructive",
                )}
              >
                {side.value}
                <span className="text-base text-muted-foreground">
                  {" "}
                  / {MUTATION_LIMIT}
                </span>
              </p>
              {side.own && (
                <p className="text-xs text-mut">nouvelle : {side.own}</p>
              )}
              {capped && (
                <p
                  role="alert"
                  className="flex items-center gap-1 text-xs text-destructive"
                >
                  <TriangleAlert className="size-3.5" aria-hidden /> limite
                  atteinte de ce côté
                </p>
              )}
            </div>
          );
        })}
      </div>
      <p className="text-sm text-muted-foreground">
        {total >= MUTATION_LIMIT
          ? `Total ${total} : ses petits ne recevront plus de mutation venant de lui.`
          : `Total ${total} : encore ${MUTATION_LIMIT - total} avant la limite pour transmettre des mutations.`}
      </p>
      {info.deduced && (
        <p className="text-xs text-muted-foreground">
          Compteurs calculés d'après ses parents : le fichier d'export indiquait{" "}
          {creature.mutationsMother} côté mère et {creature.mutationsFather}{" "}
          côté père.
        </p>
      )}
      {editing ? (
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!changed) return setEditing(false);
            void onSave(
              {
                mutationsMother: Number(mother) || 0,
                mutationsFather: Number(father) || 0,
              },
              "Compteurs de mutations enregistrés.",
            ).then(() => setEditing(false));
          }}
        >
          {sides.map((side) => (
            <div key={side.id} className="space-y-1">
              <Label htmlFor={side.id}>{side.label}</Label>
              <Input
                id={side.id}
                inputMode="numeric"
                value={side.text}
                onChange={(e) => side.set(e.target.value.replace(/\D/g, ""))}
                className="w-20 text-right tabular-nums"
              />
            </div>
          ))}
          <Button type="submit" size="sm">
            Enregistrer
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setEditing(false)}
          >
            Annuler
          </Button>
        </form>
      ) : (
        <Button
          type="button"
          size="xs"
          variant="outline"
          onClick={() => {
            setMother(String(info.mother));
            setFather(String(info.father));
            setEditing(true);
          }}
        >
          Corriger
        </Button>
      )}
    </Panel>
  );
}

function ParentsCard(props: {
  creature: Creature;
  candidates: Creature[];
  resolve: ReturnType<typeof createParentResolver<Creature>>;
  /** EF-16: pairs whose stats explain the creature's, when its parents are unknown. */
  suggestions: ParentCandidate[];
  onSave(p: UpdateCreatureRequest, msg: string): Promise<void>;
  onLink(candidate: ParentCandidate): Promise<void>;
}) {
  const { creature, candidates, resolve } = props;
  const nameOf = (id: string) => candidates.find((c) => c.id === id)?.name ?? "?";
  const parents = [
    { key: "motherId", label: "Mère", sex: "female", current: resolve.mother(creature), manual: creature.motherId, exportName: creature.motherName },
    { key: "fatherId", label: "Père", sex: "male", current: resolve.father(creature), manual: creature.fatherId, exportName: creature.fatherName },
  ] as const;

  return (
    <Panel title="Parents" bodyClassName="space-y-4">
        {props.suggestions.length > 0 && (
          <div className="space-y-2 border-l-2 border-primary bg-primary/10 p-3">
            <p className="text-sm">
              {props.suggestions.length === 1 ? "Parents probables" : "Couples possibles"} d'après ses stats :
            </p>
            <ul className="space-y-1">
              {props.suggestions.slice(0, 5).map((s) => (
                <li key={`${s.motherId}-${s.fatherId}`} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span>
                    ♀ {nameOf(s.motherId)} × ♂ {nameOf(s.fatherId)}
                    {s.mutations.length > 0 && <span className="text-muted-foreground"> · mutation {s.mutations.map(describeMutation).join(", ")}</span>}
                  </span>
                  <Button size="sm" variant="outline" onClick={() => void props.onLink(s)}>
                    Utiliser
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {parents.map((p) => {
          const options = candidates.filter((c) => c.sex === p.sex || c.sex === "unknown");
          const value = p.current?.id ?? NONE;
          return (
            <div key={p.key} className="max-w-xl space-y-1">
              <Label htmlFor={p.key}>{p.label}</Label>
              <Select
                value={value}
                onValueChange={(v) =>
                  void props.onSave({ [p.key]: v === NONE ? null : v }, `${p.label} ${v === NONE ? "retiré(e)" : "enregistré(e)"}.`)
                }
              >
                <SelectTrigger id={p.key} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>Inconnu(e)</SelectItem>
                  {options.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} (niv. {c.level})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {p.current && !p.manual && (
                <Badge variant="outline">Reconnu grâce au fichier d'export</Badge>
              )}
              {!p.current && p.exportName && (
                <p className="text-xs text-muted-foreground">
                  D'après l'export : {p.exportName}, pas encore dans la bibliothèque. Importe-le pour compléter l'arbre.
                </p>
              )}
            </div>
          );
        })}
      </Panel>
  );
}
