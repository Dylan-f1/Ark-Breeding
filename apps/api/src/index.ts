import { lt } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { deleteInactiveAccounts } from "./accounts";
import { app } from "./app";
import * as schema from "./db/schema";
import type { Bindings } from "./env";

export default {
  fetch: app.fetch,
  // RSE-04: daily task (wrangler.jsonc "triggers")
  async scheduled(_controller, env) {
    const db = drizzle(env.DB, { schema });
    const deleted = await deleteInactiveAccounts(db);
    if (deleted) console.log(`RSE-04 : ${deleted} compte(s) inactif(s) supprimé(s)`);
    // sessions only get deleted when their owner comes back: purge the abandoned ones
    await db.delete(schema.sessions).where(lt(schema.sessions.expiresAt, new Date()));
  },
} satisfies ExportedHandler<Bindings>;
