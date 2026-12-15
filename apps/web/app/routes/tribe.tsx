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
import type { Route } from "./+types/tribe";

export function meta({}: Route.MetaArgs) {
  return [{ title: "Tribu — Ark-breeding" }];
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

      {/* Full width (D-35), but no field stretched over the whole screen: from 1280 px the tribe
          (name, invitation, members, sensitive zone) sits on the left, the server settings on the right */}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] xl:grid-rows-[auto_auto_auto_auto_1fr] xl:items-start">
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

      {/* EF-04 / EF-25 */}
      <Panel title="Inviter des joueurs" description="Partage ce lien dans le Discord de ta tribu. Il est valable 7 jours." bodyClassName="space-y-3">
          {inviteUrl ? (
            <>
              <div className="flex max-w-2xl gap-2">
                <Input readOnly value={inviteUrl} aria-label="Lien d'invitation" onFocus={(e) => e.target.select()} />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigator.clipboard.writeText(inviteUrl).then(() => toast.success("Lien copié."))}
                >
                  <Copy className="size-4" aria-hidden /> Copier
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">Expire le {dateFr(tribe.invite!.expiresAt)}.</p>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              Le lien a expiré.{!tribe.isOwner && " Demande au propriétaire d'en générer un nouveau."}
            </p>
          )}
          {tribe.isOwner && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                (!inviteUrl || window.confirm("L'ancien lien ne fonctionnera plus. Continuer ?")) &&
                void run(regenerateInvite, "Nouveau lien créé, valable 7 jours.", "Le lien n'a pas pu être régénéré.")
              }
            >
              <RefreshCw className="size-4" aria-hidden /> {inviteUrl ? "Régénérer le lien" : "Générer un nouveau lien"}
            </Button>
          )}
        </Panel>

      <Panel title="Membres">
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

      {/* EF-05 */}
      <Panel className="xl:col-start-2 xl:row-span-5 xl:row-start-1" title="Réglages du serveur" description="Les niveaux se calculent avec les multiplicateurs de ton serveur. Sur un serveur non officiel, renseigne-les sinon l'extraction échoue.">
          <ServerSettingsForm key={`${tribe.server?.id ?? ""}-${JSON.stringify(tribe.settings)}`} tribe={tribe} onSaved={refresh} />
        </Panel>

      <Panel title="Zone sensible" tone="danger" bodyClassName="space-y-3">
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
      </div>
    </div>
  );
}
