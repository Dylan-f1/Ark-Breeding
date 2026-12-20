import { ACCOUNT_DELETION_WORD } from "@ark-breeding/core";
import { useState } from "react";
import { Link, redirect, useNavigate, useRevalidator } from "react-router";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar";
import { Button } from "~/components/ui/button";
import { PageHeader, Panel } from "~/components/layout/page";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { ACCOUNT_EXPORT_URL, deleteAccount, fetchCurrentUser, fetchTribes } from "~/lib/api";
import { privateMeta } from "~/lib/meta";
import { SITE_NAME } from "~/lib/site";
import type { Route } from "./+types/account";

export function meta({}: Route.MetaArgs) {
  return privateMeta(`Mon compte — ${SITE_NAME}`);
}

export async function clientLoader() {
  const user = await fetchCurrentUser();
  if (!user) throw redirect("/connexion");
  return { user, tribes: (await fetchTribes()).tribes };
}

export default function Account({ loaderData }: Route.ComponentProps) {
  const { user, tribes } = loaderData;
  const navigate = useNavigate();
  const revalidator = useRevalidator();
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const owned = tribes.filter((t) => t.isOwner);

  // EF-20
  async function remove(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await deleteAccount();
      toast.success("Ton compte a été supprimé.");
      await revalidator.revalidate();
      navigate("/");
    } catch {
      toast.error("La suppression a échoué. Réessaie.");
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Mon compte" />

      <Panel title="Profil" className="max-w-3xl" description="Pseudo et avatar viennent de Discord et se mettent à jour à chaque connexion." bodyClassName="flex items-center gap-3">
          <Avatar className="size-10">
            {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt="" />}
            <AvatarFallback>{user.displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="font-medium break-words">{user.displayName}</p>
            <p className="text-sm text-muted-foreground">
              Membre de {tribes.length} tribu{tribes.length > 1 ? "s" : ""}
            </p>
          </div>
        </Panel>

      <Panel
        title="Exporter mes données"
        className="max-w-3xl"
        description="Un fichier JSON avec ton compte et, pour chacune de tes tribus, ses membres (pseudo seulement), les réglages du serveur, toutes les créatures et les minuteurs. Rien d'autre ne sort : ni session, ni lien d'invitation."
      >
        <Button asChild>
          {/* a plain link: the router must not catch it, the server sends the file */}
          <a href={ACCOUNT_EXPORT_URL} download>
            Exporter mes données (JSON)
          </a>
        </Button>
      </Panel>

      {/* D-35, point 35: the red zone only opens on demand */}
      {!deleting ? (
        <button
          type="button"
          aria-expanded={false}
          className="text-sm text-destructive underline underline-offset-2 hover:no-underline"
          onClick={() => setDeleting(true)}
        >
          Supprimer mon compte…
        </button>
      ) : (
      <Panel title="Supprimer mon compte" tone="danger" className="max-w-3xl" description="Effacement immédiat et définitif de ton compte, de ta session et de ton lien avec Discord.">
          <form onSubmit={remove} className="space-y-3">
            <ul className="list-disc space-y-1 pl-5 text-sm [overflow-wrap:anywhere]">
              {owned.map((t) => (
                <li key={t.id}>
                  « {t.name} » : passe au plus ancien autre membre, ou est supprimée avec sa bibliothèque si tu es seul.
                </li>
              ))}
              <li>Les créatures que tu as ajoutées aux autres tribus y restent.</li>
            </ul>
            <div className="max-w-md space-y-1">
              <Label htmlFor="confirmer-suppression">Tape « {ACCOUNT_DELETION_WORD} » pour confirmer</Label>
              <Input
                id="confirmer-suppression"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                autoComplete="off"
              />
            </div>
            <Button type="submit" variant="destructive" disabled={confirm !== ACCOUNT_DELETION_WORD || busy}>
              {busy ? "Suppression…" : "Supprimer définitivement mon compte"}
            </Button>
            <Button type="button" variant="ghost" className="ml-2" onClick={() => setDeleting(false)}>
              Annuler
            </Button>
          </form>
        </Panel>
      )}

      <p className="text-sm text-muted-foreground">
        Plus d'informations dans les{" "}
        <Link to="/mentions-legales" className="underline underline-offset-2">
          mentions légales
        </Link>
        .
      </p>
    </div>
  );
}
