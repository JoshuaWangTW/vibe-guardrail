import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { runAdversarialReview } from "./adversarial";

test("local adversarial fallback blocks injection and runaway loops", async () => {
  const root = await mkdtemp(join(tmpdir(), "vibe-review-"));
  await writeFile(
    join(root, "app.ts"),
    "const q = `SELECT * FROM users WHERE id = ${req.query.id}`;\nwhile (true) { callPaidApi(); }\n"
  );
  const cards = await runAdversarialReview(root);
  assert.equal(cards.length, 2);
  assert.equal(cards.every((card) => card.severity === "HIGH"), true);
});
