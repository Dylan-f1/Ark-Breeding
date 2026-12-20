import type { TribeMember } from "@ark-breeding/core";
import { Copy, Crown, MoreHorizontal, RefreshCw } from "lucide-react";
import { useState } from "react";
import { redirect, useNavigate, useRevalidator } from "react-router";
import { toast } from "sonner";
import { ServerSettingsForm } from "~/components/tribe/server-settings-form";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { PageHeader, Panel } from "~/components/layout/page";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  ApiError,
  deleteTribe,
  excludeMember,
  fetchCurrentTribe,
  fetchCurrentUser,
  leaveTribe,
  regenerateInvite,
  renameTribe,
  transferTribe,
} from "~/lib/api";
import { cn } from "~/lib/utils";
import { privateMeta } from "~/lib/meta";
import { SITE_NAME } from "~/lib/site";
import type { Route } from "./+types/tribe";

export function meta({}: Route.MetaArgs) {
  return privateMeta(`Tribu — ${SITE_NAME}`);
}

export async function clientLoader() {
  const user = await fetchCurrentUser();
  if (!user) throw redirect("/connexion");
  try {
    return { user, tribe: await fetchCurrentTribe() };
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) throw redirect("/connexion");
    throw e;
  }
}

const TABS = [
  { id: "membres", label: "Membres" },
  { id: "serveur", label: "Serveur" },
  { id: "sensible", label: "Zone sensible" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const dateFr = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

export default function Tribe({ loaderData }: Route.ComponentProps) {
  const { user, tribe } = loaderData;
  const revalidator = useRevalidator();
  const navigate = useNavigate();
  const [name, setName] = useState(tribe.name);
  const [confirmName, setConfirmName] = useState("");
  const inviteUrl = tribe.invite ? `${window.location.origin}/rejoindre/${tribe.invite.code}` : null;
  const refresh = () => void revalidator.revalidate();

  async function run(action: () => Promise<unknown>, success: string, failure: string) {
    try {
      await action();
      toast.success(success);
      refresh();
    } catch {
      toast.error(failure);
    }
  }

  const exclude = (m: TribeMember) =>
    window.confirm(`Exclure ${m.displayName} de la tribu ? Il perdra l'accès à la bibliothèque.`) &&
    run(() => excludeMember(m.userId), `${m.displayName} a été exclu.`, "L'exclusion a échoué.");

  const regenerate = () =>
    (!inviteUrl || window.confirm("L'ancien lien ne fonctionnera plus. Continuer ?")) &&
    void run(regenerateInvite, "Nouveau lien créé, valable 7 jours.", "Le lien n'a pas pu être régénéré.");
  const daysLeft = tribe.invite ? Math.max(0, Math.ceil((Date.parse(tribe.invite.expiresAt) - Date.now()) / 86_400_000)) : 0;

  const [tab, setTab] = useState<TabId>("membres");
  function onTabKey(e: React.KeyboardEvent) {
    const i = TABS.findIndex((t) => t.id === tab);
    const next = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? TABS.length - 1 : null;
    if (next === null) return;
    e.preventDefault();
    const t = TABS[(next + TABS.length) % TABS.length]!;
    setTab(t.id);
    document.getElementById(`onglet-${t.id}`)?.focus();
  }

  const transfer = (m: TribeMember) =>
    window.confirm(`Donner la tribu à ${m.displayName} ? Tu redeviendras simple membre.`) &&
    run(() => transferTribe(m.userId), `${m.displayName} est maintenant propriétaire.`, "Le transfert a échoué.");

  return (
    <div className="space-y-6">
      <PageHeader
        title={tribe.name}
        subtitle={
          <>
            {tribe.members.length} membre{tribe.members.length > 1 ? "s" : ""} · {tribe.creatureCount} créature
            {tribe.creatureCount > 1 ? "s" : ""}
            {tribe.isOwner && " · tu es propriétaire"}
          </>
        }
      />

      {/* D-35, point 23: one big button, the link is pasted in Discord (EF-04, EF-25) */}
      <div className="max-w-xl space-y-1.5">
        {inviteUrl ? (
          <>
            <Button
              type="button"
              className="h-12 w-full text-base"
              onClick={() =>
                navigator.clipboard.writeText(inviteUrl).then(
                  () => toast.success("Lien copié : colle-le dans le Discord de ta tribu."),
                  () => toast.message("Copie refusée par le navigateur. Voici le lien :", { description: inviteUrl, duration: 20_000 }),
                )
              }
            >
              <Copy aria-hidden /> Copier le lien d'invitation
            </Button>
            <p className="text-sm text-muted-foreground">
              Valable encore {daysLeft} jour{daysLeft > 1 ? "s" : ""} (jusqu'au {dateFr(tribe.invite!.expiresAt)})
              {tribe.isOwner && (
                <>
                  {" · "}
                  <button type="button" className="underline underline-offset-2 hover:text-foreground" onClick={regenerate}>
                    régénérer
                  </button>
                </>
              )}
            </p>
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              Le lien d'invitation a expiré.{!tribe.isOwner && " Demande au propriétaire d'en générer un nouveau."}
            </p>
            {tribe.isOwner && (
              <Button type="button" variant="outline" size="sm" onClick={regenerate}>
                <RefreshCw className="size-4" aria-hidden /> Générer un nouveau lien
              </Button>
            )}
          </>
        )}
      </div>

      {tribe.isOwner && (
        <form
          className="flex max-w-xl items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void run(() => renameTribe(name.trim()), "Tribu renommée.", "Le nom doit faire entre 3 et 40 caractères.");
          }}
        >
          <div className="flex-1 space-y-1">
            <Label htmlFor="nom">Nom de la tribu</Label>
            <Input id="nom" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
          </div>
          <Button type="submit" variant="outline" disabled={name.trim() === tribe.name || name.trim().length < 3}>
            Renommer
          </Button>
        </form>
      )}

      {/* D-35, point 21: tabs, the invitation stays above them */}
      <div>
        <div role="tablist" aria-label="Tribu" className="flex flex-wrap gap-1 border-b border-border" onKeyDown={onTabKey}>
          {TABS.map((t) => (
            <button
              key={t.id}
              id={`onglet-${t.id}`}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              aria-controls={`panneau-${t.id}`}
              tabIndex={tab === t.id ? 0 : -1}
              onClick={() => setTab(t.id)}
              className={cn(
                "-mb-px border-b-2 px-3 py-2 text-sm focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                tab === t.id ? "border-primary font-semibold text-primary" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div id={`panneau-${tab}`} role="tabpanel" aria-labelledby={`onglet-${tab}`} className="pt-4">
      {tab === "membres" && (
      <Panel title="Membres" className="max-w-4xl">
          <ul className="divide-y">
            {tribe.members.map((m) => (
              <li key={m.userId} className="flex items-center gap-3 py-2">
                <Avatar className="size-8">
                  {m.avatarUrl && <AvatarImage src={m.avatarUrl} alt="" />}
                  <AvatarFallback>{m.displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="font-medium break-words">
                    {m.displayName}
                    {m.userId === user.id && <span className="text-muted-foreground"> (toi)</span>}
                  </p>
                  <p className="text-xs text-muted-foreground">Depuis le {new Date(m.joinedAt).toLocaleDateString("fr-FR")}</p>
                </div>
                {m.isOwner && (
                  <Badge variant="secondary">
                    <Crown className="size-3" aria-hidden /> Propriétaire
                  </Badge>
                )}
                {tribe.isOwner && !m.isOwner && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" aria-label={`Actions pour ${m.displayName}`}>
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => void transfer(m)}>Donner la propriété</DropdownMenuItem>
                      <DropdownMenuItem variant="destructive" onSelect={() => void exclude(m)}>
                        Exclure de la tribu
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {/* EF-05 */}
      {tab === "serveur" && (
      <Panel title="Réglages du serveur" description="Les niveaux se calculent avec les multiplicateurs de ton serveur. Sur un serveur non officiel, renseigne-les sinon l'extraction échoue.">
          <ServerSettingsForm key={`${tribe.server?.id ?? ""}-${JSON.stringify(tribe.settings)}`} tribe={tribe} onSaved={refresh} />
        </Panel>
      )}

      {tab === "sensible" && (
      <Panel title="Zone sensible" tone="danger" className="max-w-3xl" bodyClassName="space-y-3">
          {tribe.isOwner ? (
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                void deleteTribe(confirmName)
                  .then(async () => {
                    toast.success(`La tribu « ${tribe.name} » a été supprimée.`);
                    await revalidator.revalidate();
                    navigate("/bibliotheque");
                  })
                  .catch(() => toast.error("La suppression a échoué."));
              }}
            >
              <Label htmlFor="confirmer" className="block [overflow-wrap:anywhere]">
                Supprimer la tribu et ses {tribe.creatureCount} créatures. Tape « {tribe.name} » pour confirmer.
              </Label>
              <div className="flex max-w-xl gap-2">
                <Input id="confirmer" value={confirmName} onChange={(e) => setConfirmName(e.target.value)} autoComplete="off" />
                <Button type="submit" variant="destructive" disabled={confirmName.trim() !== tribe.name}>
                  Supprimer
                </Button>
              </div>
              {tribe.members.length > 1 && (
                <p className="text-xs text-muted-foreground">Pour partir sans supprimer, donne d'abord la propriété à un membre.</p>
              )}
            </form>
          ) : (
            <Button
              type="button"
              variant="destructive"
              onClick={() =>
                window.confirm(`Quitter la tribu « ${tribe.name} » ?`) &&
                void leaveTribe()
                  .then(async () => {
                    toast.success("Tu as quitté la tribu.");
                    await revalidator.revalidate();
                    navigate("/bibliotheque");
                  })
                  .catch(() => toast.error("Impossible de quitter la tribu."))
              }
            >
              Quitter la tribu
            </Button>
          )}
        </Panel>
      )}
        </div>
      </div>
    </div>
  );
}
