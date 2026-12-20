import { lt } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { deleteInactiveAccounts } from "./accounts";
import { app } from "./app";
import { canonicalRedirect } from "./canonical-host";
import * as schema from "./db/schema";
import type { Bindings } from "./env";

export default {
  // D-45: the redirect to https://wayofark.com comes first, before the API and the pages.
  // The Worker runs first on every path except the static files (wrangler.jsonc `run_worker_first`):
  // /api/* goes to Hono, the pages to the static build (html_handling and the SPA fallback apply).
  fetch(request, env, ctx) {
    const redirect = canonicalRedirect(request);
    if (redirect) return redirect;
    const { pathname } = new URL(request.url);
    if (pathname === "/api" || pathname.startsWith("/api/")) return app.fetch(request, env, ctx);
    return env.ASSETS.fetch(request);
  },
  // RSE-04: daily task (wrangler.jsonc "triggers")
  async scheduled(_controller, env) {
    const db = drizzle(env.DB, { schema });
    const deleted = await deleteInactiveAccounts(db);
    if (deleted) console.log(`RSE-04 : ${deleted} compte(s) inactif(s) supprimé(s)`);
    // sessions only get deleted when their owner comes back: purge the abandoned ones
    await db.delete(schema.sessions).where(lt(schema.sessions.expiresAt, new Date()));
  },
} satisfies ExportedHandler<Bindings>;
