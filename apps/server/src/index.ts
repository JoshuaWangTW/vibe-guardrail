import { serve } from "@hono/node-server";
import { createNodeWebSocket } from "@hono/node-ws";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { analyzeProject } from "./analysis/engine";
import { gateFromCards, compileGoLive } from "./gauntlet/compile";
import { initGovernance, inspectGovernance } from "./governance/artifacts";
import { providerFromEnv } from "./llm/provider";
import { runAdversarialReview } from "./review/adversarial";
import { SessionStore } from "./store/sqlite";
import { riskCardsFromFindings } from "./translation/translate";
import { watchProject } from "./ingestion/watch";

const app = new Hono();
const store = new SessionStore(process.env.VIBE_GUARDRAIL_DB ?? "data/vibe-guardrail.sqlite");
const { injectWebSocket, upgradeWebSocket } = createNodeWebSocket({ app });
const sockets = new Set<WebSocket>();
const watchers = new Map<string, () => unknown>();

app.use("*", cors());

app.get("/api/health", (c) => c.json({ ok: true, name: "vibe-guardrail" }));

app.post("/api/sessions", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const projectPath = String(body.projectPath ?? "").trim();
  if (!projectPath) return c.json({ error: "projectPath is required" }, 400);
  const session = store.create(projectPath, Boolean(body.highStakes));
  broadcast({ type: "session", session });
  return c.json(session);
});

app.get("/api/sessions/:id", (c) => {
  const session = store.get(c.req.param("id"));
  if (!session) return c.json({ error: "not found" }, 404);
  return c.json(session);
});

app.post("/api/sessions/:id/analyze", async (c) => {
  const session = store.get(c.req.param("id"));
  if (!session) return c.json({ error: "not found" }, 404);

  const response = await analyzeSession(session.id);
  broadcast({ type: "analysis", ...response });
  return c.json(response);
});

app.post("/api/sessions/:id/adversarial-review", async (c) => {
  const session = store.get(c.req.param("id"));
  if (!session) return c.json({ error: "not found" }, 404);
  const reviewCards = await runAdversarialReview(session.projectPath, providerFromEnv("adversarial") ?? undefined);
  const baseCards = session.cards.filter((card) => card.kind !== "RISK" || card.source !== "adversarial_review");
  const cards = [...baseCards, ...reviewCards];
  const gate = gateFromCards(cards.filter((card) => card.kind === "RISK"), false);
  const next = store.upsert({
    ...session,
    cards,
    gates: [gate],
    closureLevel: gate.verdict === "BLOCK" ? "REJECTED" : "IN_PROGRESS"
  });
  const response = { session: next, reviewCards, goLive: compileGoLive(next) };
  broadcast({ type: "adversarial-review", ...response });
  return c.json(response);
});

app.get("/api/sessions/:id/governance", async (c) => {
  const session = store.get(c.req.param("id"));
  if (!session) return c.json({ error: "not found" }, 404);
  return c.json(await inspectGovernance(session.projectPath));
});

app.post("/api/sessions/:id/governance/init", async (c) => {
  const session = store.get(c.req.param("id"));
  if (!session) return c.json({ error: "not found" }, 404);
  const governance = await initGovernance(session.projectPath);
  broadcast({ type: "governance", sessionId: session.id, governance });
  return c.json(governance);
});

app.post("/api/sessions/:id/watch/start", (c) => {
  const session = store.get(c.req.param("id"));
  if (!session) return c.json({ error: "not found" }, 404);
  if (!watchers.has(session.id)) {
    watchers.set(session.id, watchProject(session.projectPath, () => {
      analyzeSession(session.id)
        .then((response) => broadcast({ type: "analysis", watched: true, ...response }))
        .catch((error) => broadcast({ type: "watch-error", sessionId: session.id, error: String(error) }));
    }));
  }
  return c.json({ watching: true });
});

app.post("/api/sessions/:id/watch/stop", (c) => {
  const stop = watchers.get(c.req.param("id"));
  if (stop) stop();
  watchers.delete(c.req.param("id"));
  return c.json({ watching: false });
});

app.get("/api/sessions/:id/gauntlet", (c) => {
  const session = store.get(c.req.param("id"));
  if (!session) return c.json({ error: "not found" }, 404);
  return c.json(compileGoLive(session));
});

app.get(
  "/ws",
  upgradeWebSocket(() => ({
    onOpen: (_event, ws) => sockets.add(ws.raw as WebSocket),
    onClose: (_event, ws) => sockets.delete(ws.raw as WebSocket),
    onMessage: () => {}
  }))
);

function broadcast(payload: unknown) {
  const text = JSON.stringify(payload);
  for (const socket of sockets) {
    if (socket.readyState === WebSocket.OPEN) socket.send(text);
  }
}

async function analyzeSession(id: string) {
  const session = store.get(id);
  if (!session) throw new Error("session not found");
  const analysis = await analyzeProject(session.projectPath);
  const cards = await riskCardsFromFindings(analysis.findings, providerFromEnv("translation") ?? undefined);
  const l2Missing = analysis.warnings.some((warning) => warning.layer === "L2");
  const gate = gateFromCards(cards, l2Missing);
  const next = store.upsert({
    ...session,
    cards,
    gates: [gate],
    closureLevel: gate.verdict === "BLOCK" ? "REJECTED" : "IN_PROGRESS"
  });
  return { session: next, analysis, goLive: compileGoLive(next) };
}

const port = Number(process.env.PORT ?? 8787);
const server = serve({ fetch: app.fetch, port }, () => {
  console.log(`VIBE-GUARDRAIL server on http://127.0.0.1:${port}`);
});
injectWebSocket(server);
