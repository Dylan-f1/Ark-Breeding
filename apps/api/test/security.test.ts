// ENF-02 / R-05: protections of the API that need no database (docs/AUDIT-SECURITE.md).
// The tribe rules themselves are checked against the local API by tribes.e2e.mjs.
import { describe, expect, it } from "vitest";
import { app } from "../src/app";
import { isCrossSiteWrite, MAX_BODY_BYTES } from "../src/security";

const URL_API = "https://ark.example/api/tribes";
// no cookie is sent: the database is never reached
const env = { DB: {} } as never;
const call = (path: string, init?: RequestInit) => app.request(path, init, env);
const json = (body: unknown, headers: Record<string, string> = {}): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json", ...headers },
  body: JSON.stringify(body),
});

describe("isCrossSiteWrite", () => {
  it("ne bloque jamais une lecture", () => {
    expect(isCrossSiteWrite("GET", { secFetchSite: "cross-site", origin: "https://evil.example" }, URL_API)).toBe(false);
  });
  it("laisse passer le site lui-même", () => {
    expect(isCrossSiteWrite("POST", { secFetchSite: "same-origin" }, URL_API)).toBe(false);
    expect(isCrossSiteWrite("DELETE", { origin: "https://ark.example" }, URL_API)).toBe(false);
  });
  it("bloque une écriture venue d'un autre site ou d'un sous-domaine", () => {
    expect(isCrossSiteWrite("POST", { secFetchSite: "cross-site" }, URL_API)).toBe(true);
    expect(isCrossSiteWrite("PUT", { secFetchSite: "same-site" }, URL_API)).toBe(true);
    expect(isCrossSiteWrite("PATCH", { origin: "https://evil.example" }, URL_API)).toBe(true);
    expect(isCrossSiteWrite("DELETE", { origin: "null" }, URL_API)).toBe(true);
  });
  it("Sec-Fetch-Site prime sur Origin (proxy Vite en dev : page en :5173, API en :8787)", () => {
    const devUrl = "http://localhost:8787/api/tribes";
    expect(isCrossSiteWrite("POST", { secFetchSite: "same-origin", origin: "http://localhost:5173" }, devUrl)).toBe(false);
  });
  it("laisse passer un client sans navigateur (tests e2e, curl) : il n'a pas le cookie d'un joueur", () => {
    expect(isCrossSiteWrite("POST", {}, URL_API)).toBe(false);
  });
});

describe("CSRF sur l'API", () => {
  it("Given une page d'un autre site, When elle envoie un POST, Then 403 avant toute session", async () => {
    const res = await call("/api/tribes", json({ name: "Piège" }, { "Sec-Fetch-Site": "cross-site" }));
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: "cross_site_request" });
  });
  // a POST in text/plain needs no CORS preflight: the one cross-site write a browser lets through
  it("EF-24 un POST text/plain d'un site voisin pour transférer la tribu est refusé", async () => {
    const forged = {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: '{"userId":"attaquant"}',
    };
    const fromSibling = await call("/api/tribes/current/transfer", {
      ...forged,
      headers: { ...forged.headers, "Sec-Fetch-Site": "same-site", Origin: "https://evil.df-dev.workers.dev" },
    });
    expect(fromSibling.status).toBe(403);
    // older browser without Sec-Fetch-Site: Origin decides
    const originOnly = await call("/api/tribes/current/transfer", {
      ...forged,
      headers: { ...forged.headers, Origin: "https://evil.df-dev.workers.dev" },
    });
    expect(originOnly.status).toBe(403);
  });
  it("une requête du site lui-même passe le contrôle (puis 401 faute de session)", async () => {
    const res = await call("/api/tribes", json({ name: "Ma tribu" }, { "Sec-Fetch-Site": "same-origin" }));
    expect(res.status).toBe(401);
  });
});

describe("taille des requêtes", () => {
  it("Given un corps de plus de 1 Mo, When il est envoyé, Then 413", async () => {
    const res = await call("/api/creatures", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Content-Length": String(MAX_BODY_BYTES + 1) },
      body: "x".repeat(MAX_BODY_BYTES + 1),
    });
    expect(res.status).toBe(413);
  });
});

describe("routes protégées sans session", () => {
  it.each([
    ["GET", "/api/creatures"],
    ["GET", "/api/tribes"],
    ["GET", "/api/tribes/current"],
    ["GET", "/api/timers"],
    ["GET", "/api/servers"],
    ["POST", "/api/tribes/current/invite"],
    ["DELETE", "/api/creatures/00000000-0000-0000-0000-000000000000"],
  ])("%s %s répond 401", async (method, path) => {
    const res = await call(path, { method });
    expect(res.status).toBe(401);
  });
  // Hono ≤ 4.13.15 (GHSA-h7mg-cq63-vhpq): a line terminator encoded in the path could skip middleware
  it.each(["/api/creatures%0A", "/api/creatures/%0A", "/api/tribes/current%0D", "/api/timers/%E2%80%A8", "/api/creatures/x%0Ay"])(
    "GET %s sans session ne donne jamais de données",
    async (path) => {
      const res = await call(path);
      expect([401, 404]).toContain(res.status);
    },
  );
  it("supprimer un compte sans session répond 401", async () => {
    const res = await call("/api/auth/account", { ...json({ confirm: "SUPPRIMER" }), method: "DELETE" });
    expect(res.status).toBe(401);
  });
});

describe("en-têtes des réponses de l'API", () => {
  it("chaque réponse porte les en-têtes de sécurité et n'est pas mise en cache", async () => {
    const res = await call("/api/tribes");
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("X-Frame-Options")).toBe("DENY");
    expect(res.headers.get("Strict-Transport-Security")).toBe("max-age=31536000");
    expect(res.headers.get("Content-Security-Policy")).toContain("frame-ancestors 'none'");
    expect(res.headers.get("Referrer-Policy")).toBe("no-referrer");
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });
  it("une requête refusée pour CSRF porte aussi les en-têtes", async () => {
    const res = await call("/api/tribes", json({}, { "Sec-Fetch-Site": "cross-site" }));
    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });
});
