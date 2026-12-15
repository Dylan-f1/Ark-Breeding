// Pages de choix (dev seulement) : « Envoyer à Claude » écrit les retours de Dylan dans
// `<racine du dépôt>/.retours/<page>.json`, que la session Claude lit pour les appliquer.
// `apply: "serve"` : absent du build de production et du Worker. Réutilisable par toute page de
// choix : le nom de la page est dans l'adresse (`POST /__retours/<page>`).
import { mkdir, rename, writeFile } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import { join, resolve } from "node:path";
import type { Plugin } from "vite";

export const RETOURS_ROUTE = "/__retours/";
const MAX_BYTES = 200 * 1024;
const PAGE = /^[a-z0-9-]{1,80}$/;
const CHOICES = new Set(["Actuel", "A", "B", "C"]);

export interface Retour {
  point: number;
  titre: string;
  choix: "Actuel" | "A" | "B" | "C";
  commentaire: string;
}
export interface RetoursPayload {
  page: string;
  envoyeLe: string;
  retours: Retour[];
}

/** Vérifie la forme du JSON reçu ; renvoie un message d'erreur, ou null si tout va bien. */
export function checkPayload(body: unknown, page: string): string | null {
  if (!body || typeof body !== "object") return "le corps doit être un objet JSON";
  const b = body as Record<string, unknown>;
  if (b.page !== page) return "« page » doit reprendre le nom de la page de l'adresse";
  if (typeof b.envoyeLe !== "string" || Number.isNaN(Date.parse(b.envoyeLe))) return "« envoyeLe » doit être une date ISO";
  if (!Array.isArray(b.retours)) return "« retours » doit être une liste";
  for (const [i, r] of b.retours.entries()) {
    if (!r || typeof r !== "object") return `retours[${i}] doit être un objet`;
    const x = r as Record<string, unknown>;
    if (!Number.isInteger(x.point) || (x.point as number) < 1) return `retours[${i}].point doit être un entier positif`;
    if (typeof x.titre !== "string") return `retours[${i}].titre doit être un texte`;
    if (typeof x.choix !== "string" || !CHOICES.has(x.choix)) return `retours[${i}].choix doit valoir Actuel, A, B ou C`;
    if (typeof x.commentaire !== "string") return `retours[${i}].commentaire doit être un texte`;
  }
  return null;
}

function send(res: ServerResponse, status: number, body: object) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}

function readBody(req: IncomingMessage): Promise<string | null> {
  return new Promise((ok, fail) => {
    const chunks: Buffer[] = [];
    let size = 0;
    let tooBig = false;
    req.on("data", (c: Buffer) => {
      size += c.length;
      if (size > MAX_BYTES) tooBig = true;
      else chunks.push(c);
    });
    req.on("end", () => ok(tooBig ? null : Buffer.concat(chunks).toString("utf8")));
    req.on("error", fail);
  });
}

/** @param dir dossier où écrire les retours (`.retours` à la racine du dépôt). */
export function retoursPlugin({ dir }: { dir: string }): Plugin {
  const root = resolve(dir);
  return {
    name: "ark-breeding:retours",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split("?")[0] ?? "";
        if (!url.startsWith(RETOURS_ROUTE)) return next();
        const page = decodeURIComponent(url.slice(RETOURS_ROUTE.length));
        if (!PAGE.test(page)) return send(res, 400, { ok: false, erreur: "nom de page invalide (a-z, 0-9, tiret)" });
        if (req.method !== "POST") return send(res, 405, { ok: false, erreur: "seul POST est accepté" });
        // un JSON seulement : un autre site ne peut pas l'envoyer sans requête préalable (CORS)
        if (!req.headers["content-type"]?.startsWith("application/json")) return send(res, 415, { ok: false, erreur: "le corps doit être en application/json" });
        const origin = req.headers.origin;
        if (origin && URL.parse(origin)?.host !== req.headers.host) return send(res, 403, { ok: false, erreur: "origine refusée" });
        try {
          const raw = await readBody(req);
          if (raw === null) return send(res, 413, { ok: false, erreur: "retours trop lourds (200 Ko maximum)" });
          let body: unknown;
          try {
            body = JSON.parse(raw);
          } catch {
            return send(res, 400, { ok: false, erreur: "JSON illisible" });
          }
          const problem = checkPayload(body, page);
          if (problem) return send(res, 400, { ok: false, erreur: problem });

          await mkdir(root, { recursive: true });
          const text = `${JSON.stringify(body, null, 2)}\n`;
          const fichier = join(root, `${page}.json`);
          const stamp = new Date().toISOString().replace(/[:.]/g, "-");
          // écriture atomique : fichier temporaire puis renommage, Claude ne lit jamais un fichier à moitié écrit
          const tmp = join(root, `.${page}.${process.pid}.${Date.now()}.tmp`);
          await writeFile(tmp, text, "utf8");
          await rename(tmp, fichier);
          await writeFile(join(root, `${page}-${stamp}.json`), text, "utf8");
          server.config.logger.info(`retours de « ${page} » reçus : ${fichier}`, { timestamp: true });
          return send(res, 200, { ok: true, fichier });
        } catch (e) {
          return send(res, 500, { ok: false, erreur: `écriture impossible : ${(e as Error).message}` });
        }
      });
    },
  };
}
