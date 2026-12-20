import { Link, redirect, useSearchParams } from "react-router";
import { Button } from "~/components/ui/button";
import { PageHeader, Panel } from "~/components/layout/page";
import { DISCORD_LOGIN_URL, fetchCurrentUser } from "~/lib/api";
import { privateMeta } from "~/lib/meta";
import { SITE_NAME } from "~/lib/site";
import type { Route } from "./+types/login";

export function meta({}: Route.MetaArgs) {
  return privateMeta(`Connexion — ${SITE_NAME}`);
}

export async function clientLoader() {
  if (await fetchCurrentUser()) throw redirect("/bibliotheque");
  return null;
}

export default function Login() {
  const [params] = useSearchParams();
  const error = params.get("erreur");

  return (
    <div className="space-y-6">
      <PageHeader title="Connexion" subtitle="Connecte-toi pour retrouver ta bibliothèque et celle de ta tribu." />
      {/* D-35, point 33: what the account opens on the left, the button on the right */}
      <div className="grid max-w-4xl items-start gap-6 md:grid-cols-2">
        <ul className="space-y-2 border-l-2 border-primary pl-4">
          <li>Bibliothèque partagée avec ta tribu</li>
          <li>Plan d'élevage et minuteurs</li>
          <li className="text-muted-foreground">
            Sans compte :{" "}
            <Link to="/especes" className="underline underline-offset-2 hover:text-foreground">
              espèces
            </Link>{" "}
            et{" "}
            <Link to="/apprivoiser" className="underline underline-offset-2 hover:text-foreground">
              apprivoisement
            </Link>
          </li>
        </ul>
        <Panel bodyClassName="space-y-3 py-4">
          {error && (
            <p role="alert" className="text-sm text-destructive">
              La connexion avec Discord a échoué. Réessaie.
            </p>
          )}
          {/* Plain link: the API answers with a redirect to Discord, not JSON. */}
          <Button asChild className="w-full">
            <a href={DISCORD_LOGIN_URL}>Se connecter avec Discord</a>
          </Button>
          <p className="text-xs text-muted-foreground">On ne récupère que ton pseudo et ton avatar Discord, jamais ton email.</p>
        </Panel>
      </div>
    </div>
  );
}
