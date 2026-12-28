import { Fragment } from "react";
import { Link } from "react-router";
import asbLicense from "@ark-breeding/core/data/ASB-LICENSE.txt?raw";
import { PageHeader, Panel } from "~/components/layout/page";
import { publicMeta } from "~/lib/meta";
import { SITE_NAME } from "~/lib/site";
import type { Route } from "./+types/legal";

/** D-50: the wiki pages the stats of these creatures come from (packages/core/src/own-species.ts). */
const DRAGONTOPIA_WIKI_PAGES = ["Khoron", "Nanuqo", "Pyraxus", "Qilin", "Silvanor", "Xeranox", "Zuffin"];

export function meta({}: Route.MetaArgs) {
  return publicMeta({
    title: `Mentions légales et crédits — ${SITE_NAME}`,
    description:
      "Site de fans non officiel pour ARK Survival Ascended : éditeur, hébergement, données personnelles et crédits des sources utilisées (ARK Smart Breeding, wiki d'ARK, polices).",
    path: "/mentions-legales",
  });
}

export default function Legal() {
  return (
    // D-35, point 36: each section in a panel
    <article className="grid items-start gap-6 lg:grid-cols-2 2xl:grid-cols-3">
      <PageHeader title="Mentions légales et crédits" className="col-span-full" />

      <Panel title="Site non officiel" bodyClassName="space-y-2">
        <p>
          {SITE_NAME} est un site de fans, sans lien avec Studio Wildcard ni Snail Games. ARK: Survival
          Ascended et ARK: Survival Evolved sont des marques de leurs propriétaires respectifs.
        </p>
      </Panel>

      <Panel title="Éditeur et hébergement" bodyClassName="space-y-2">
        <p>
          Projet personnel open source :{" "}
          <a className="underline underline-offset-2" href="https://github.com/Dylan-f1/Ark-Breeding" rel="noreferrer" target="_blank">
            github.com/Dylan-f1/Ark-Breeding
          </a>
          .
        </p>
        <p>Hébergement : Cloudflare, Inc., 101 Townsend St, San Francisco, CA 94107, États-Unis.</p>
      </Panel>

      <Panel title="Données personnelles" bodyClassName="space-y-2">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            À la connexion avec Discord, on enregistre uniquement ton identifiant, ton pseudo et ton avatar
            Discord. Jamais ton email.
          </li>
          <li>Un seul cookie, strictement nécessaire : ta session de connexion, valable 30 jours.</li>
          <li>Aucun traceur, aucune publicité, aucun cookie de mesure d'audience.</li>
          <li>Tes créatures sont visibles par toi et par les membres de ta tribu, personne d'autre.</li>
          <li>
            Tu peux supprimer ton compte à tout moment depuis la page{" "}
            <Link to="/compte" className="underline underline-offset-2">
              Mon compte
            </Link>
            : l'effacement est immédiat.
          </li>
        </ul>
      </Panel>

      <Panel title="Crédits" className="col-span-full" bodyClassName="space-y-2 [&>p]:max-w-[80ch]">
        <p>
          Les valeurs de stats des créatures et l'algorithme d'extraction des niveaux sont repris d'
          <a className="underline underline-offset-2" href="https://github.com/cadon/ARKStatsExtractor" rel="noreferrer" target="_blank">
            ARK Smart Breeding
          </a>
          , distribué sous la licence MIT ci-dessous.
        </p>
        <p>
          Le calculateur d'apprivoisement reprend aussi d'ASB ses valeurs (nourritures, affinités, torpeur) et ses formules, que
          nous avons contrôlées sur les tableaux du{" "}
          <a className="underline underline-offset-2" href="https://ark.wiki.gg" rel="noreferrer" target="_blank">
            wiki d'ARK
          </a>
          . La licence ci-dessous les couvre. Exceptions, pour deux espèces dont ASB ne liste pas les nourritures : celles
          du Paléoctopus viennent de wikily.gg (voir plus bas) ; celles du Bison sont notre hypothèse, à confirmer en jeu,
          avec les valeurs qu'ASB donne à ces nourritures (la liste de ses herbivores à croquette supérieure, Mammouth et
          Rhinocéros laineux).
        </p>
        <p>
          Les étapes d'apprivoisement des créatures qui ne se mettent pas KO (œufs à voler, mini-jeux, offrandes, boss à
          battre, créatures de Dragontopia…) et la mise KO à la main du Paléoctopus sont écrites avec nos mots d'après les pages du{" "}
          <a className="underline underline-offset-2" href="https://ark.wiki.gg" rel="noreferrer" target="_blank">
            wiki d'ARK
          </a>{" "}
          (contributeurs d'ark.wiki.gg), citées sous chaque fiche. Le contenu du wiki est publié sous licence{" "}
          <a className="underline underline-offset-2" href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.fr" rel="noreferrer" target="_blank">
            Creative Commons BY-NC-SA 4.0
          </a>{" "}
          ; ces étapes sont partagées sous la même licence, sans usage commercial.
        </p>
        <p>
          Les valeurs de stats de 7 créatures de Dragontopia qu'ASB n'a pas encore viennent des tableaux de stats du wiki
          d'ARK, pages{" "}
          {DRAGONTOPIA_WIKI_PAGES.map((name, i) => (
            <Fragment key={name}>
              {i > 0 && (i === DRAGONTOPIA_WIKI_PAGES.length - 1 ? " et " : ", ")}
              <a className="underline underline-offset-2" href={`https://ark.wiki.gg/wiki/${name}`} rel="noreferrer" target="_blank">
                {name}
              </a>
            </Fragment>
          ))}
          , lues le 20/12/2026 (licence Creative Commons BY-NC-SA 4.0, mêmes conditions que ci-dessus). Celles du Vitryon
          sont mesurées sur des exports du jeu et contrôlées sur sa page du wiki. Un relevé en jeu passe avant le wiki.
        </p>
                <pre className="overflow-x-auto border bg-card p-4 text-xs whitespace-pre-wrap">{asbLicense}</pre>
        <p>
          Les images des créatures, coloriées région par région comme dans ASB, viennent de{" "}
          <a className="underline underline-offset-2" href="https://github.com/arkutils/species-images" rel="noreferrer" target="_blank">
            arkutils/species-images
          </a>{" "}
          (contributeurs d'arkutils, licence MIT). Ce sont des rendus du jeu : les créatures d'ARK restent la propriété de
          Studio Wildcard. Elles sont hébergées avec le site, avec leur licence (/creatures/LICENSE.txt).
        </p>
        <p>
          Les dessins de 8 créatures de Dragontopia qu'ASB n'a pas encore (Khoron, Nanuqo, Pyraxus, Qilin,
          Silvanor, Vitryon, Xeranox, Zuffin) sont les images des dossiers de ces créatures dans ARK: Survival Ascended, ©
          Studio Wildcard. Nous les avons récupérées sur{" "}
          <a className="underline underline-offset-2" href="https://ark.wiki.gg" rel="noreferrer" target="_blank">
            ark.wiki.gg
          </a>{" "}
          et recadrées, sans autre retouche. Elles sont retirées sur simple demande de Studio Wildcard.
        </p>
        <p>
          Les icônes d'objets du calculateur d'apprivoisement (nourritures, narcotiques, biotoxine) sont des images d'ARK:
          Survival Ascended, © Studio Wildcard. Nous les avons récupérées sur{" "}
          <a className="underline underline-offset-2" href="https://ark.wiki.gg" rel="noreferrer" target="_blank">
            ark.wiki.gg
          </a>{" "}
          et réduites, sans autre retouche. Elles sont retirées sur simple demande de Studio Wildcard.
        </p>
        <p>
          Les temps d'élevage et les températures d'œuf de 8 créatures de Dragontopia, ainsi que les quantités de
          nourriture du Paléoctopus dont nos valeurs sont déduites, viennent de{" "}
          <a className="underline underline-offset-2" href="https://wikily.gg" rel="noreferrer" target="_blank">
            wikily.gg
          </a>
          , lu le 28/12/2026. Ils n'ont pas été relevés en jeu.
        </p>
        <p>
          La police{" "}
          <a className="underline underline-offset-2" href="https://github.com/Omnibus-Type/Saira" rel="noreferrer" target="_blank">
            Saira
          </a>{" "}
          (Omnibus-Type) est distribuée sous la licence SIL Open Font License 1.1 et hébergée avec le site, avec sa licence
          (/fonts/OFL.txt).
        </p>
      </Panel>
    </article>
  );
}
