// D-45: one address for the site, https://wayofark.com.
import { describe, expect, it } from "vitest";
import { canonicalRedirect } from "../src/canonical-host";
import worker from "../src/index";

const SECONDARY = ["www.wayofark.com", "wayofark.fr", "www.wayofark.fr", "ark-breeding.df-dev.workers.dev"];

describe("redirection vers wayofark.com", () => {
  it.each(SECONDARY)("Given l'hôte %s, When on ouvre une page, Then 301 vers wayofark.com, chemin et query gardés", (host) => {
    const res = canonicalRedirect(new Request(`https://${host}/especes/rex?sexe=f&p=2`));
    expect(res?.status).toBe(301);
    expect(res?.headers.get("Location")).toBe("https://wayofark.com/especes/rex?sexe=f&p=2");
  });

  it("la racine et l'API sont redirigées aussi", () => {
    expect(canonicalRedirect(new Request("https://wayofark.fr/"))?.headers.get("Location")).toBe("https://wayofark.com/");
    expect(canonicalRedirect(new Request("https://www.wayofark.com/api/auth/me"))?.headers.get("Location")).toBe(
      "https://wayofark.com/api/auth/me",
    );
  });

  it("HEAD reste en 301", () => {
    expect(canonicalRedirect(new Request("https://wayofark.fr/", { method: "HEAD" }))?.status).toBe(301);
  });

  it.each(["POST", "PUT", "PATCH", "DELETE"])("%s répond 308 (méthode et corps gardés)", (method) => {
    const res = canonicalRedirect(new Request("https://www.wayofark.fr/api/tribes?x=1", { method, body: method === "DELETE" ? null : "{}" }));
    expect(res?.status).toBe(308);
    expect(res?.headers.get("Location")).toBe("https://wayofark.com/api/tribes?x=1");
  });

  it("l'hôte est comparé sans tenir compte de la casse", () => {
    expect(canonicalRedirect(new Request("https://WWW.WayOfArk.com/"))?.status).toBe(301);
  });

  it.each([
    "https://wayofark.com/especes/rex",
    "http://localhost:8787/api/auth/me",
    "http://localhost:5173/",
    "http://127.0.0.1:8787/api/auth/me",
    "http://[::1]:8787/",
    "https://ark.example/api/tribes",
    "https://evil-wayofark.fr/",
  ])("pas de redirection pour %s", (url) => {
    expect(canonicalRedirect(new Request(url))).toBeNull();
  });
});

describe("Worker : la redirection passe avant l'API et les fichiers statiques", () => {
  const assets: string[] = [];
  const env = {
    DB: {},
    ASSETS: {
      fetch: async (req: Request) => {
        assets.push(new URL(req.url).pathname);
        return new Response("page");
      },
    },
  } as never;
  const ctx = {} as never;
  const fetch = (url: string, init?: RequestInit) => worker.fetch(new Request(url, init), env, ctx) as Promise<Response>;

  it("une page sur un hôte secondaire est redirigée sans toucher aux fichiers statiques", async () => {
    assets.length = 0;
    const res = await fetch("https://ark-breeding.df-dev.workers.dev/apprivoiser?espece=rex");
    expect(res.status).toBe(301);
    expect(res.headers.get("Location")).toBe("https://wayofark.com/apprivoiser?espece=rex");
    expect(assets).toEqual([]);
  });

  it("un POST de l'API sur un hôte secondaire répond 308 avant la protection CSRF", async () => {
    const res = await fetch("https://wayofark.fr/api/tribes", { method: "POST", headers: { "Sec-Fetch-Site": "cross-site" }, body: "{}" });
    expect(res.status).toBe(308);
  });

  it("sur wayofark.com, une page est servie par les fichiers statiques", async () => {
    assets.length = 0;
    const res = await fetch("https://wayofark.com/especes/rex");
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("page");
    expect(assets).toEqual(["/especes/rex"]);
  });

  it("sur localhost, l'API répond (401 sans session), pas les fichiers statiques", async () => {
    assets.length = 0;
    const res = await fetch("http://localhost:8787/api/tribes");
    expect(res.status).toBe(401);
    expect(assets).toEqual([]);
  });
});
