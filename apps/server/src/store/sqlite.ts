import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { SessionSchema, type Session } from "../../../../packages/shared/src/index";

export class SessionStore {
  private db: any;

  constructor(path = "data/vibe-guardrail.sqlite") {
    mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        projectPath TEXT NOT NULL,
        cardsJson TEXT NOT NULL,
        gatesJson TEXT NOT NULL,
        closureLevel TEXT NOT NULL,
        highStakes INTEGER NOT NULL,
        updatedAt TEXT NOT NULL
      )
    `);
  }

  get(id: string): Session | null {
    const row = this.db.prepare("SELECT * FROM sessions WHERE id = ?").get(id);
    if (!row) return null;
    return SessionSchema.parse({
      id: row.id,
      projectPath: row.projectPath,
      cards: JSON.parse(row.cardsJson),
      gates: JSON.parse(row.gatesJson),
      closureLevel: row.closureLevel,
      highStakes: Boolean(row.highStakes)
    });
  }

  upsert(session: Session): Session {
    SessionSchema.parse(session);
    this.db
      .prepare(
        `INSERT INTO sessions (id, projectPath, cardsJson, gatesJson, closureLevel, highStakes, updatedAt)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           projectPath = excluded.projectPath,
           cardsJson = excluded.cardsJson,
           gatesJson = excluded.gatesJson,
           closureLevel = excluded.closureLevel,
           highStakes = excluded.highStakes,
           updatedAt = excluded.updatedAt`
      )
      .run(
        session.id,
        session.projectPath,
        JSON.stringify(session.cards),
        JSON.stringify(session.gates),
        session.closureLevel,
        session.highStakes ? 1 : 0,
        new Date().toISOString()
      );
    return session;
  }

  create(projectPath: string, highStakes = false): Session {
    return this.upsert({
      id: crypto.randomUUID(),
      projectPath,
      cards: [],
      gates: [],
      closureLevel: "IN_PROGRESS",
      highStakes
    });
  }
}
