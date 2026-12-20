import type { HealthResponse } from "@ark-breeding/core";
import { sql } from "drizzle-orm";
import { Hono } from "hono";
import { sessionMiddleware } from "./auth/session";
import type { AppEnv } from "./env";
import { auth } from "./routes/auth";
import { creatures } from "./routes/creatures";
import { servers } from "./routes/servers";
import { timers } from "./routes/timers";
import { tribes } from "./routes/tribes";
import { apiSecureHeaders, csrfProtection, limitBody, noStore } from "./security";

// Only /api/* reaches this app (index.ts sends the pages to the static build, after the D-45 redirect).
// Kept apart from index.ts so the tests can call it without the Worker entry.
export const app = new Hono<AppEnv>().basePath("/api");

// ENF-02 / R-05: headers first, so that refused requests (403, 413) carry them too
app.use(apiSecureHeaders);
app.use(noStore);
app.use(csrfProtection);
app.use(limitBody);
app.use(sessionMiddleware);

app.get("/health", async (c) => {
  let database: HealthResponse["database"] = "ok";
  try {
    await c.get("db").run(sql`select 1`);
  } catch {
    database = "error";
  }
  return c.json<HealthResponse>({ status: "ok", database });
});

app.route("/auth", auth);
app.route("/creatures", creatures);
app.route("/tribes", tribes);
app.route("/servers", servers);
app.route("/timers", timers);

app.notFound((c) => c.json({ error: "not_found" }, 404));

app.onError((err, c) => {
  console.error(err);
  return c.json({ error: "internal_error" }, 500);
});
