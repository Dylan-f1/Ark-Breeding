import {
  SEX_LABELS,
  STAT_DISPLAY_ORDER,
  STAT_NAMES_FR,
  STATS_COUNT,
  Stat,
  chosenLevels,
  extractCreature,
  isPercentageStat,
  statChoices,
  type CreatureInput,
  type CreatureKind,
  type ExtractionIssue,
  type PreparedSpecies,
} from "@ark-breeding/core";
import { useMemo, useState } from "react";
import { Link, redirect, useLocation, useNavigate } from "react-router";
import { toast } from "sonner";
import { Button } from "~/components/ui/button";
import { PageHeader, Panel } from "~/components/layout/page";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "~/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "~/components/ui/table";
import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group";
import { ExtractionChoices, useExtractionChoices } from "~/components/library/extraction-choices";
import { SpeciesPicker } from "~/components/library/species-picker";
import { ApiError, fetchTribes, saveCreatures } from "~/lib/api";
import { linkParentsInLibrary, mutationSummary } from "~/lib/parents";
import { useSpeciesData } from "~/lib/species";
import { cn } from "~/lib/utils";
import { privateMeta } from "~/lib/meta";
import { SITE_NAME } from "~/lib/site";
import type { Route } from "./+types/library-add";

export function meta({}: Route.MetaArgs) {
  return privateMeta(`Ajouter une créature — ${SITE_NAME}`);
}

export async function clientLoader() {
  try {
    return { tribe: (await fetchTribes()).current };
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) throw redirect("/connexion");
    throw e;
  }
}

const percent = (x: number) => `${(x * 100).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`;

const KIND_LABELS: Record<CreatureKind, string> = { wild: "Sauvage", tamed: "Apprivoisé", bred: "Élevé" };

const ISSUE_MESSAGES: Record<ExtractionIssue, string> = {
  "total-level": "Le niveau ne correspond pas aux stats : vérifie le niveau et la torpeur.",
  "taming-effectiveness": "L'efficacité d'apprivoisement indiquée ne colle pas : laisse-la vide si tu ne la connais pas.",
  "no-result": "Aucune combinaison de niveaux ne colle : vérifie les valeurs signalées.",
  "max-wild-level": "Ce niveau dépasse le niveau sauvage maximum du serveur (réglages de la tribu).",
};

/** "4 520,5" or "4520.5" → 4520.5; empty → null */
function parseNumber(text: string): number | null {
  const n = Number.parseFloat(text.replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

/** Stats the game shows in the inventory for this species (+ torpidity, needed for the extraction). */
function inputStats(species: PreparedSpecies): number[] {
  return STAT_DISPLAY_ORDER.filter((s) => species.usesStat(s) && (species.displaysStat(s) || s === Stat.Torpidity));
}

export default function LibraryAdd({ loaderData }: Route.ComponentProps) {
  const { settings } = loaderData.tribe;
  const speciesData = useSpeciesData();
  const navigate = useNavigate();
  const location = useLocation();
  // "Ajouter" from an empty species of the library preselects it
  const [speciesId, setSpeciesId] = useState<string | null>(() => new URLSearchParams(location.search).get("espece"));
  const [kind, setKind] = useState<CreatureKind>("tamed");
  const [level, setLevel] = useState("");
  const [values, setValues] = useState<Record<number, string>>({});
  const [imprinting, setImprinting] = useState("");
  const [te, setTe] = useState("");
  const [name, setName] = useState("");
  const [sex, setSex] = useState<"male" | "female">("female");
  const [saving, setSaving] = useState(false);

  const species = speciesId ? speciesData?.prepared(speciesId, settings.multipliers) : undefined;
  // stable between renders: the extraction below (and the player's picks, EF-09) depend on it
  const stats = useMemo(() => (species ? inputStats(species) : []), [species]);

  // EF-08: extraction runs on every keystroke (well under a millisecond)
  const extraction = useMemo(() => {
    const lvl = parseNumber(level);
    if (!species || !lvl || lvl < 1) return null;
    const statValues = Array<number>(STATS_COUNT).fill(0);
    for (const s of stats) {
      const v = parseNumber(values[s] ?? "");
      if (v === null) return null;
      statValues[s] = isPercentageStat(s) ? v / 100 : v;
    }
    const teValue = parseNumber(te);
    return {
      statValues,
      result: extractCreature({
        species,
        level: Math.trunc(lvl),
        statValues,
        kind,
        maxWildLevel: settings.maxWildLevel,
        imprintingBonus: kind === "bred" ? (parseNumber(imprinting) ?? 0) / 100 : 0,
        tamingEffectiveness:
          kind === "tamed" && teValue !== null
            ? { min: Math.max(0, teValue / 100 - 0.025), max: Math.min(1, teValue / 100 + 0.025) }
            : undefined,
      }),
    };
  }, [species, stats, level, values, kind, imprinting, te, settings.maxWildLevel]);

  // EF-09: the player may pick another split when several fit
  const choices = useExtractionChoices(extraction?.result);
  const result = choices.result;
  const levels = result?.valid ? chosenLevels(result) : null;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!species || !speciesId || !result?.valid || !levels || !extraction) return;
    const creature: CreatureInput = {
      speciesId,
      name: name.trim() || species.name,
      sex: species.raw.noGender ? "unknown" : sex,
      status: "available",
      kind: result.kind,
      level: Math.trunc(parseNumber(level)!),
      ...levels,
      statValues: extraction.statValues,
      tamingEffectiveness: result.kind === "tamed" && result.tamingEffectiveness >= 0 ? Math.min(1, result.tamingEffectiveness) : null,
      imprintingBonus: result.kind === "bred" ? result.imprintingBonus : 0,
      mutationsMother: 0,
      mutationsFather: 0,
      colors: [0, 0, 0, 0, 0, 0],
      neutered: false,
      arkId: null,
      motherArkId: null,
      fatherArkId: null,
      motherName: null,
      fatherName: null,
      extractionUnique: result.unique,
    };
    setSaving(true);
    try {
      await saveCreatures([creature]);
      const links = creature.kind === "bred" ? await linkParentsInLibrary(settings).catch(() => null) : null;
      toast.success(`${creature.name} a été ajouté à la bibliothèque.`, {
        description: links?.linked
          ? ["Ses parents ont été reconnus d'après ses stats.", mutationSummary(links)].filter(Boolean).join(" ")
          : undefined,
      });
      navigate("/bibliotheque");
    } catch {
      toast.error("L'enregistrement a échoué. Réessaie dans un instant.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <PageHeader
        back={{ to: "/bibliotheque", label: "Bibliothèque" }}
        title="Ajouter une créature"
        subtitle="Recopie les valeurs affichées dans l'inventaire du dino. Les niveaux se calculent pendant que tu tapes."
      />

      {/* D-35, point 26: identity on the left, stats on the right */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="espece">Espèce</Label>
            {speciesData ? (
              <SpeciesPicker id="espece" options={speciesData.options} value={speciesId} onChange={setSpeciesId} />
            ) : (
              <p className="text-sm text-muted-foreground" role="status">
                Chargement des espèces…
              </p>
            )}
          </div>

          <fieldset className="space-y-1">
            <legend className="text-sm font-medium">Origine</legend>
            <ToggleGroup type="single" variant="outline" value={kind} onValueChange={(v) => v && setKind(v as CreatureKind)}>
              {(Object.keys(KIND_LABELS) as CreatureKind[]).map((k) => (
                <ToggleGroupItem key={k} value={k}>
                  {KIND_LABELS[k]}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="niveau" label="Niveau" value={level} onChange={setLevel} />
            {kind === "bred" && <Field id="impregnation" label="Imprégnation (%)" value={imprinting} onChange={setImprinting} />}
            {kind === "tamed" && (
              <Field id="te" label="Efficacité d'apprivoisement (%, facultatif)" value={te} onChange={setTe} />
            )}
          </div>

          {species && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="nom" label="Nom (facultatif)" value={name} onChange={setName} inputMode="text" />
              {!species.raw.noGender && (
                <div className="space-y-1">
                  <Label htmlFor="sexe">Sexe</Label>
                  <Select value={sex} onValueChange={(v) => setSex(v as "male" | "female")}>
                    <SelectTrigger id="sexe" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="female">{SEX_LABELS.female}</SelectItem>
                      <SelectItem value="male">{SEX_LABELS.male}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          )}

        </div>

        {species ? (
          // D-35, point 25: inventory table, the levels found in their own columns
          <Panel title="Stats affichées en jeu" bodyClassName="space-y-3 overflow-x-auto px-2 sm:px-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Stat</TableHead>
                  <TableHead className="text-right">En jeu</TableHead>
                  <TableHead className="text-right">
                    <span aria-hidden className="sm:hidden">Sauv.</span>
                    <span className="sr-only sm:not-sr-only">Sauvage</span>
                  </TableHead>
                  <TableHead className="text-right">
                    <span aria-hidden className="sm:hidden">Dom.</span>
                    <span className="sr-only sm:not-sr-only">Domestique</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.map((s) => {
                  const choice = result?.valid ? result.results[s]?.[result.chosen[s]!] : undefined;
                  const failed = !!result && !result.valid && result.failedStats.includes(s);
                  const options = result?.valid ? statChoices(result, s).length : 0;
                  return (
                    <TableRow key={s}>
                      <TableCell className="whitespace-normal">
                        <Label htmlFor={`stat-${s}`} className="font-normal">
                          {STAT_NAMES_FR[s]}
                          {isPercentageStat(s) ? " (%)" : ""}
                        </Label>
                      </TableCell>
                      <TableCell className="p-1">
                        <Input
                          id={`stat-${s}`}
                          inputMode="decimal"
                          value={values[s] ?? ""}
                          onChange={(e) => setValues((v) => ({ ...v, [s]: e.target.value }))}
                          aria-invalid={failed || undefined}
                          aria-describedby={`niveaux-${s}`}
                          className="ml-auto h-8 w-28 text-right tabular-nums"
                        />
                      </TableCell>
                      <TableCell
                        id={`niveaux-${s}`}
                        className={cn("text-right tabular-nums", failed && "text-destructive")}
                        title={options > 1 ? `${options} possibilités` : undefined}
                      >
                        {failed ? (
                          "Impossible"
                        ) : choice ? (
                          choice.levelWild < 0 ? (
                            "—"
                          ) : (
                            <>
                              {choice.levelWild + choice.levelMut}
                              {options > 1 && <span className="ml-1 text-xs text-muted-foreground">({options})</span>}
                              <span className="sr-only"> niveaux sauvages</span>
                            </>
                          )
                        ) : (
                          ""
                        )}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{choice && choice.levelWild >= 0 ? choice.levelDom : ""}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            <div aria-live="polite" className="text-sm">
              {result && !result.valid && <p className="text-destructive">{result.issues.map((i) => ISSUE_MESSAGES[i]).join(" ")}</p>}
              {result?.valid && (
                <p className="text-primary">
                  Niveaux trouvés{result.unique ? "." : " — plusieurs répartitions possibles : vérifie-les ci-dessous."}
                  {result.kind === "tamed" &&
                    result.tamingEffectiveness >= 0 &&
                    ` Efficacité d'apprivoisement : ${percent(result.tamingEffectiveness)}.`}
                  {result.kind === "bred" && ` Imprégnation : ${percent(result.imprintingBonus)}.`}
                </p>
              )}
            </div>
            {result?.valid && <ExtractionChoices result={result} picked={choices.picked} onPick={choices.pick} onReset={choices.reset} />}
          </Panel>
        ) : (
          <p className="border border-dashed border-input p-6 text-center text-sm text-muted-foreground">
            Choisis l'espèce : les stats de son inventaire s'affichent ici.
          </p>
        )}
      </div>

      {/* after the stats on a phone too: the player types them first */}
      <div className="flex gap-3">
        <Button type="submit" disabled={!result?.valid || saving}>
          {saving ? "Enregistrement…" : "Ajouter à la bibliothèque"}
        </Button>
        <Button asChild variant="ghost">
          <Link to="/bibliotheque">Annuler</Link>
        </Button>
      </div>
    </form>
  );
}

function Field(props: {
  id: string;
  label: string;
  value: string;
  onChange(v: string): void;
  inputMode?: "decimal" | "text";
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={props.id}>{props.label}</Label>
      <Input
        id={props.id}
        inputMode={props.inputMode ?? "decimal"}
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
      />
    </div>
  );
}
