import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import { initGovernance, inspectGovernance } from "./artifacts";

test("creates Spec Kit style governance artifacts", async () => {
  const root = await mkdtemp(join(tmpdir(), "vibe-governance-"));
  const before = await inspectGovernance(root);
  assert.equal(before.ready, false);
  assert.equal(before.missing.length, 5);

  const after = await initGovernance(root);
  assert.equal(after.ready, true);
  assert.equal(after.artifacts.length, 5);
});
