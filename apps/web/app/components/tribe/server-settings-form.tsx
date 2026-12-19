import {
  OFFICIAL_SERVER_SETTINGS,
  OFFICIAL_TAMING_RATES,
  STAT_DISPLAY_ORDER,
  STAT_NAMES_FR,
  isOfficialSettings,
  parseServerIni,
  serverSettingsSchema,
  settingsFingerprint,
  tamingRatesOf,
  type ServerSettings,
  type SharedServer,
  type StatMultipliers,
  type TribeDetail,
} from "@ark-breeding/core";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "~/components/ui/table";
import {
  ApiError,
  deleteServer,
  fetchServers,
  followServer,
  publishServer,
  saveServerSettings,
  updateServer,
} from "~/lib/api";
import { applySettingsToLibrary, recomputeSummary } from "~/lib/recompute";
import { cn } from "~/lib/utils";

const MULTIPLIER_COLUMNS = [
  { label: "Bonus d'apprivoisement (ajout)", ini: "DinoTamed_Add" },
  { label: "Bonus d'apprivoisement (mult.)", ini: "DinoTamed_Affinity" },
  { label: "Par niveau domestique", ini: "DinoTamed" },
  { label: "Par niveau sauvage", ini: "DinoWild" },
] as const;

const NUMBER_FIELDS = [
  { key: "babyImprintingStatScaleMultiplier", label: "Effet de l'imprégnation", ini: "BabyImprintingStatScaleMultiplier" },
  { key: "babyMatureSpeedMultiplier", label: "Vitesse de maturation", ini: "BabyMatureSpeedMultiplier" },
  { key: "babyCuddleIntervalMultiplier", label: "Intervalle des câlins", ini: "BabyCuddleIntervalMultiplier" },
  { key: "babyImprintAmountMultiplier", label: "Gain d'imprégnation", ini: "BabyImprintAmountMultiplier" },
  { key: "eggHatchSpeedMultiplier", label: "Vitesse d'éclosion", ini: "EggHatchSpeedMultiplier" },
  { key: "matingIntervalMultiplier", label: "Intervalle d'accouplement", ini: "MatingIntervalMultiplier" },
] as const;

/** D-41: taming rates, read by the taming calculator (they change no stored level). */
const TAMING_FIELDS = [
  { key: "tamingSpeed", label: "Vitesse d'apprivoisement", ini: "TamingSpeedMultiplier" },
  { key: "foodDrain", label: "Consommation de nourriture des dinos", ini: "DinoCharacterFoodDrainMultiplier" },
  { key: "wildFoodDrain", label: "Consommation de nourriture des sauvages", ini: "WildDinoCharacterFoodDrainMultiplier" },
  { key: "torporDrain", label: "Usure du torpeur des sauvages", ini: "WildDinoTorporDrainMultiplier" },
] as const;

const toText = (n: number) => String(n).replace(".", ",");
const parse = (t: string) => Number.parseFloat(t.replace(",", "."));

/**
 * EF-05 / EF-27 / EF-28: official preset, a server shared by another player, or the tribe's own
 * values (typed or pasted from the ini files, and publishable for others). Any change recomputes
 * the levels of the library.
 */
export function ServerSettingsForm({ tribe, onSaved }: { tribe: TribeDetail; onSaved(): void }) {
  const [draft, setDraft] = useState<ServerSettings>(structuredClone(tribe.settings));
  /** Set when the custom editor edits one of my shared servers instead of the tribe's settings. */
  const [editingServer, setEditingServer] = useState<{ id: string; name: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<unknown>, settings: ServerSettings, success: string) {
    setBusy(true);
    try {
      await action();
      // taming rates change no level: same fingerprint, nothing to recompute (and no D1 writes)
      const summary =
        tribe.levelsFingerprint === settingsFingerprint(settings) ? undefined : await applySettingsToLibrary(settings);
      toast.success(success, {
        description: summary && recomputeSummary(summary),
        duration: summary?.failed.length ? 15_000 : undefined,
      });
      setEditingServer(null);
      onSaved();
    } catch (e) {
      toast.error(e instanceof ApiError && e.code === "name_taken" ? "Ce nom de serveur est déjà pris." : "L'enregistrement a échoué.");
    } finally {
      setBusy(false);
    }
  }

  const valid = serverSettingsSchema.safeParse(draft).success;
  const usesOfficial = !tribe.server && isOfficialSettings(tribe.settings);
  // nothing typed or read yet: saving would only detach the tribe from its shared server (EF-27)
  const unchanged = !editingServer && JSON.stringify(draft) === JSON.stringify(tribe.settings);
  const step = (n: number, title: string, children: React.ReactNode, id?: string) => (
    <li id={id} className="grid scroll-mt-4 grid-cols-[auto_minmax(0,1fr)] gap-x-3 border-t border-border pt-3 first:border-t-0 first:pt-0">
      <span className="text-3xl leading-none font-semibold text-primary [font-stretch:62%]" aria-hidden>
        {n}
      </span>
      <div className="min-w-0 space-y-3">
        <h3 className="text-lg leading-tight font-semibold [font-stretch:75%]">
          <span className="sr-only">Étape {n} : </span>
          {title}
        </h3>
        {children}
      </div>
    </li>
  );

  // D-35, point 24: three steps, in the order a player goes through them
  return (
    <ol className="space-y-5">
      {step(
        1,
        "Choisir un serveur partagé",
        <>
          <SharedServerPicker
            tribe={tribe}
            busy={busy}
            onFollow={(s) => void run(() => followServer(s.id), s.settings, `Ta tribu suit maintenant « ${s.name} ».`)}
            onEdit={(s) => {
              setDraft(structuredClone(s.settings));
              setEditingServer({ id: s.id, name: s.name });
              document.getElementById("etape-valeurs")?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
            onRemove={(s) =>
              window.confirm(`Retirer « ${s.name} » de la liste ? Les tribus qui le suivent gardent une copie de ses réglages.`) &&
              void run(() => deleteServer(s.id), tribe.settings, `« ${s.name} » a été retiré.`)
            }
          />
          <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
            {usesOfficial ? "Ta tribu utilise les réglages officiels." : "Tu joues sur un serveur officiel ?"}
            {!usesOfficial && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => void run(() => saveServerSettings(OFFICIAL_SERVER_SETTINGS), OFFICIAL_SERVER_SETTINGS, "Réglages officiels enregistrés.")}
              >
                {busy ? "Enregistrement et recalcul…" : "Utiliser les réglages officiels"}
              </Button>
            )}
          </p>
        </>,
      )}
      {step(2, "Ou coller le Game.ini de ton serveur", <IniReader setDraft={setDraft} />)}
      {step(
        3,
        "Vérifier les valeurs lues",
        <>
          {editingServer && (
            <p className="border-l-2 border-primary bg-primary/10 p-3 text-sm">
              Tu modifies le serveur partagé <strong>« {editingServer.name} »</strong> : toutes les tribus qui le suivent
              recevront ces réglages.{" "}
              <button type="button" className="underline underline-offset-2" onClick={() => setEditingServer(null)}>
                Annuler
              </button>
            </p>
          )}
          <SettingsEditor draft={draft} setDraft={setDraft} />
          {tribe.server && !editingServer && (
            <p className="text-sm text-muted-foreground">
              Ta tribu suit « {tribe.server.name} » : enregistrer ici l'en détache, elle gardera ses propres valeurs.
            </p>
          )}
          <Button
            type="button"
            disabled={busy || !valid || unchanged}
            onClick={() =>
              editingServer
                ? void run(() => updateServer(editingServer.id, { settings: draft }), draft, `Serveur « ${editingServer.name} » mis à jour.`)
                : void run(() => saveServerSettings(draft), draft, "Réglages enregistrés.")
            }
          >
            {busy
              ? "Enregistrement et recalcul…"
              : editingServer
                ? `Enregistrer le serveur « ${editingServer.name} »`
                : "Enregistrer pour ma tribu"}
          </Button>
          {!editingServer && (
            <PublishServer
              disabled={busy || !valid}
              onPublish={(name) =>
                void run(
                  async () => {
                    const { id } = await publishServer(name, draft);
                    await followServer(id);
                  },
                  draft,
                  `« ${name} » est publié : les autres joueurs peuvent le choisir.`,
                )
              }
            />
          )}
        </>,
        "etape-valeurs",
      )}
    </ol>
  );
}

/** Step 2: the lines of Game.ini and GameUserSettings.ini, read into the values of step 3. */
function IniReader({ setDraft }: { setDraft: React.Dispatch<React.SetStateAction<ServerSettings>> }) {
  const [ini, setIni] = useState("");
  function readIni() {
    const { recognized } = parseServerIni(ini);
    if (!recognized.length) {
      toast.error("Aucun réglage d'élevage reconnu dans ce texte.");
      return;
    }
    // the read lines complete the values of step 3: pasting GameUserSettings.ini (taming rates)
    // then Game.ini (stat multipliers) must not bring the first file back to official values
    setDraft((d) => parseServerIni(ini, d).settings);
    toast.success(`${recognized.length} réglage(s) lu(s). Vérifie-les à l'étape 3 puis enregistre.`);
    document.getElementById("etape-valeurs")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  return (
    <div className="space-y-2">
      <Label htmlFor="ini">Colle les lignes de ton Game.ini et de ton GameUserSettings.ini</Label>
      <textarea
        id="ini"
        value={ini}
        onChange={(e) => setIni(e.target.value)}
        rows={5}
        placeholder={"PerLevelStatsMultiplier_DinoTamed[0]=0.2\nBabyImprintingStatScaleMultiplier=1.0\nOverrideOfficialDifficulty=5.0"}
        className="w-full max-w-[100ch] border bg-transparent p-3 font-mono text-base md:text-xs"
      />
      <Button type="button" variant="outline" size="sm" onClick={readIni} disabled={!ini.trim()}>
        Lire les réglages
      </Button>
      <p className="text-xs text-muted-foreground">
        Chaque lecture complète les valeurs de l'étape 3 : les réglages absents du texte n'y changent pas. Tu peux coller
        un fichier puis l'autre.
      </p>
    </div>
  );
}

function SharedServerPicker(props: {
  tribe: TribeDetail;
  busy: boolean;
  onFollow(s: SharedServer): void;
  onEdit(s: SharedServer): void;
  onRemove(s: SharedServer): void;
}) {
  const [servers, setServers] = useState<SharedServer[] | null>(null);
  const [query, setQuery] = useState("");
  useEffect(() => {
    fetchServers()
      .then(setServers)
      .catch(() => setServers([]));
  }, [props.tribe.server?.id]);

  if (!servers) return <p role="status" className="text-sm text-muted-foreground">Chargement des serveurs…</p>;
  const q = query.trim().toLocaleLowerCase("fr");
  const shown = servers.filter((s) => !q || s.name.toLocaleLowerCase("fr").includes(q));

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Les réglages publiés par l'admin d'un serveur. Si le serveur change ses réglages, ta tribu suit automatiquement.
      </p>
      <Input type="search" className="max-w-md" placeholder="Rechercher un serveur…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Rechercher un serveur" />
      {shown.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {servers.length ? "Aucun serveur ne correspond." : "Aucun serveur partagé pour l'instant. Publie le tien à l’étape 3."}
        </p>
      ) : (
        <ul className="divide-y rounded-md border">
          {shown.map((s) => {
            const current = props.tribe.server?.id === s.id;
            return (
              <li key={s.id} className={cn("flex flex-wrap items-center gap-3 p-3", current && "bg-primary/10")}>
                <div className="min-w-40 flex-1">
                  <p className="font-medium">
                    {s.name}
                    {current && <span className="text-sm font-normal text-primary"> · suivi par ta tribu</span>}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {s.isMine ? "Publié par toi" : `Publié par ${s.ownerName ?? "un ancien joueur"}`} · {s.tribeCount} tribu
                    {s.tribeCount > 1 ? "s" : ""} · niveau sauvage max {s.settings.maxWildLevel}
                  </p>
                </div>
                {!current && (
                  <Button size="sm" disabled={props.busy} onClick={() => props.onFollow(s)}>
                    Utiliser
                  </Button>
                )}
                {s.isMine && (
                  <>
                    <Button size="sm" variant="outline" disabled={props.busy} onClick={() => props.onEdit(s)}>
                      Modifier
                    </Button>
                    <Button size="sm" variant="ghost" disabled={props.busy} onClick={() => props.onRemove(s)}>
                      Retirer
                    </Button>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function PublishServer({ disabled, onPublish }: { disabled: boolean; onPublish(name: string): void }) {
  const [name, setName] = useState("");
  const valid = name.trim().length >= 3 && name.trim().length <= 60;
  return (
    <form
      className="space-y-2 rounded-md border p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) onPublish(name.trim());
      }}
    >
      <Label htmlFor="nom-serveur">Tu es admin d'un serveur ? Publie ces réglages sous son nom</Label>
      <p className="text-xs text-muted-foreground">
        Les autres joueurs le choisiront à l'étape 1 sans rien coller. Toi seul pourras le modifier.
      </p>
      <div className="flex max-w-xl gap-2">
        <Input id="nom-serveur" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="ex. Les ailes Faucheuses PvE #1" />
        <Button type="submit" variant="outline" disabled={disabled || !valid}>
          Publier
        </Button>
      </div>
    </form>
  );
}

function SettingsEditor({ draft, setDraft }: { draft: ServerSettings; setDraft: React.Dispatch<React.SetStateAction<ServerSettings>> }) {
  const valid = serverSettingsSchema.safeParse(draft).success;

  function setStat(stat: number, column: number, text: string) {
    setDraft((d) => {
      const next = structuredClone(d);
      const row: StatMultipliers = [...(next.multipliers.statMultipliers[stat] ?? [1, 1, 1, 1])];
      row[column] = parse(text);
      next.multipliers.statMultipliers[stat] = row;
      return next;
    });
  }


  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1">
          <Label htmlFor="max-wild">Niveau sauvage maximum</Label>
          <Input
            id="max-wild"
            inputMode="numeric"
            value={String(draft.maxWildLevel)}
            onChange={(e) => setDraft((d) => ({ ...d, maxWildLevel: Number.parseInt(e.target.value, 10) || 0 }))}
          />
        </div>
        {NUMBER_FIELDS.map((f) => (
          <div key={f.key} className="space-y-1">
            <Label htmlFor={f.key} title={f.ini}>
              {f.label}
            </Label>
            <Input
              id={f.key}
              inputMode="decimal"
              defaultValue={toText(draft.multipliers[f.key])}
              key={`${f.key}-${draft.multipliers[f.key]}`}
              onBlur={(e) => setDraft((d) => ({ ...d, multipliers: { ...d.multipliers, [f.key]: parse(e.target.value) } }))}
            />
          </div>
        ))}
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Apprivoisement (calculateur)</legend>
        <div className="grid gap-4 sm:grid-cols-4">
          {TAMING_FIELDS.map((f) => (
            <div key={f.key} className="space-y-1">
              <Label htmlFor={`taming-${f.key}`} title={f.ini}>
                {f.label}
              </Label>
              <Input
                id={`taming-${f.key}`}
                inputMode="decimal"
                defaultValue={toText(tamingRatesOf(draft)[f.key])}
                key={`${f.key}-${tamingRatesOf(draft)[f.key]}`}
                onBlur={(e) =>
                  setDraft((d) => ({ ...d, taming: { ...OFFICIAL_TAMING_RATES, ...d.taming, [f.key]: parse(e.target.value) } }))
                }
              />
            </div>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap gap-6 text-sm">
        {(
          [
            ["allowSpeedLeveling", "Monter la vitesse (AllowSpeedLeveling)"],
            ["allowFlyerSpeedLeveling", "Monter la vitesse des volants (AllowFlyerSpeedLeveling)"],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={draft.multipliers[key]}
              onChange={(e) => setDraft((d) => ({ ...d, multipliers: { ...d.multipliers, [key]: e.target.checked } }))}
              className="size-4 accent-(--primary)"
            />
            {label}
          </label>
        ))}
      </div>

      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Stat</TableHead>
              {MULTIPLIER_COLUMNS.map((c) => (
                <TableHead key={c.ini} className="text-right" title={`PerLevelStatsMultiplier_${c.ini}`}>
                  {c.label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {STAT_DISPLAY_ORDER.map((s) => (
              <TableRow key={s}>
                <TableCell>{STAT_NAMES_FR[s]}</TableCell>
                {MULTIPLIER_COLUMNS.map((col, i) => {
                  const value = draft.multipliers.statMultipliers[s]?.[i] ?? 1;
                  return (
                    <TableCell key={col.ini} className="text-right">
                      <Input
                        aria-label={`${STAT_NAMES_FR[s]} — ${col.label}`}
                        inputMode="decimal"
                        defaultValue={toText(value)}
                        key={`${s}-${i}-${value}`}
                        onBlur={(e) => setStat(s, i, e.target.value)}
                        className="ml-auto w-24 text-right tabular-nums"
                      />
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      {!valid && <p className="text-sm text-destructive">Une valeur est invalide (nombre positif attendu).</p>}
    </div>
  );
}
