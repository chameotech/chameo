import "dotenv/config";
import express from "express";
import { createClient } from "@supabase/supabase-js";
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";
import { resolve } from "node:path";
import { existsSync } from "node:fs";
import { scenarioSchema, simulate } from "./engine.js";
import type { Run, StreamEvent } from "../src/types.js";
const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "40kb" }));
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://prod.spline.design https://cdn.spline.design; connect-src 'self' https://prod.spline.design https://cdn.spline.design; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; font-src 'self' data:; frame-ancestors 'none'",
  );
  next();
});
const configured = () =>
  Boolean(
    process.env.OPENROUTER_API_KEY &&
      process.env.OPENROUTER_MODEL &&
      process.env.LIVE_ACCESS_CODE,
  );
const db =
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
    ? createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY,
        { auth: { persistSession: false } },
      )
    : null;
const sessions = new Map<string, { active: boolean; last: number }>();
let liveActive = 0;
const hash = (t: string) => createHash("sha256").update(t).digest("hex");
function session(req: express.Request, res: express.Response) {
  let token = req.headers.cookie?.match(
    /(?:^|;\s*)chameo_session=([a-f0-9]{64})(?:;|$)/,
  )?.[1];
  if (!token) {
    token = randomBytes(32).toString("hex");
    res.cookie("chameo_session", token, {
      httpOnly: true,
      sameSite: "strict",
      secure: process.env.NODE_ENV === "production",
      maxAge: 30 * 86400000,
    });
  }
  return hash(token);
}
function authorized(req: express.Request) {
  const code = process.env.LIVE_ACCESS_CODE;
  const provided = req.header("X-Chameo-Access") || "";
  return (
    !!code &&
    timingSafeEqual(Buffer.from(hash(code)), Buffer.from(hash(provided)))
  );
}
app.get("/api/health", (_req, res) =>
  res.json({
    liveConfigured: configured(),
    storageConfigured: !!db,
    model: configured() ? process.env.OPENROUTER_MODEL : null,
  }),
);
app.get("/api/history", async (req, res) => {
  const owner = session(req, res);
  if (!db) return res.json({ runs: [], persisted: false });
  try {
    const { data, error } = await db
      .from("simulation_runs")
      .select("payload")
      .eq("owner_hash", owner)
      .order("created_at", { ascending: false })
      .limit(25);
    if (error) throw error;
    res.json({ runs: data.map((x) => x.payload), persisted: true });
  } catch {
    res.status(503).json({ error: "History storage is unavailable." });
  }
});
app.post("/api/simulate", async (req, res) => {
  const parsed = scenarioSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues
        .map((i) => i.path.join(".") + ": " + i.message)
        .join("; "),
    });
    return;
  }
  const s = parsed.data,
    owner = session(req, res);
  if (s.mode === "live" && (!configured() || !authorized(req))) {
    res.status(403).json({
      error:
        "Live mode requires configured server credentials and a valid access code.",
    });
    return;
  }
  const now = Date.now();
  for (const [k, v] of sessions)
    if (!v.active && now - v.last > 3600000) sessions.delete(k);
  const state = sessions.get(owner);
  if (
    state?.active ||
    (state && now - state.last < 1500) ||
    (s.mode === "live" && liveActive >= 2)
  ) {
    res.status(429).json({
      error:
        "A simulation is already running or the server is busy. Try again shortly.",
    });
    return;
  }
  sessions.set(owner, { active: true, last: now });
  if (s.mode === "live") liveActive++;
  const controller = new AbortController();
  res.on("close", () => controller.abort());
  res.setHeader("Content-Type", "application/x-ndjson");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();
  const emit = (event: StreamEvent) => {
    if (!res.destroyed) res.write(JSON.stringify(event) + "\n");
  };
  const timeout = setTimeout(() => controller.abort(), 180000);
  try {
    const run = await simulate(
      s,
      (t) => emit({ type: "turn", turn: t }),
      controller.signal,
    );
    let persisted = false;
    if (db) {
      try {
        const { error } = await db.from("simulation_runs").insert({
          id: run.id,
          owner_hash: owner,
          created_at: run.createdAt,
          payload: run,
        });
        persisted = !error;
      } catch {
        /* local fallback handled by frontend */
      }
    }
    emit({ type: "complete", run, persisted });
  } catch (e) {
    emit({
      type: "error",
      message:
        e instanceof Error
          ? e.name === "AbortError"
            ? "Simulation stopped or timed out."
            : e.message
          : "Simulation failed.",
    });
  } finally {
    clearTimeout(timeout);
    sessions.set(owner, { active: false, last: Date.now() });
    if (s.mode === "live") liveActive--;
    res.end();
  }
});
if (existsSync(resolve("dist"))) {
  app.use(express.static(resolve("dist")));
  app.get(/^(?!\/api).*/, (_req, res) =>
    res.sendFile(resolve("dist/index.html")),
  );
}
app.use(
  (
    _err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => res.status(400).json({ error: "Invalid request." }),
);
app.listen(Number(process.env.PORT || 8787), "0.0.0.0", () =>
  console.log("Chameo server listening"),
);
