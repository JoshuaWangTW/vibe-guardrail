import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import assert from "node:assert/strict";
import type { ScannerDefinition } from "../../../../config/scanners.config";
import { analyzeProject } from "./engine";
import { parseScannerOutput } from "./normalizers";
import { runScanner } from "./runner";

test("normalizes semgrep secrets and injection findings", () => {
  const scanner: ScannerDefinition = {
    id: "semgrep",
    layer: "L2",
    command: "semgrep",
    args: [],
    parser: "semgrep"
  };
  const findings = parseScannerOutput(
    scanner,
    JSON.stringify({
      results: [
        {
          check_id: "generic.secrets.security.detected-api-key",
          path: "app.ts",
          start: { line: 3 },
          extra: { severity: "ERROR", message: "Possible secret token" }
        },
        {
          check_id: "javascript.sql-injection",
          path: "db.ts",
          start: { line: 8 },
          extra: { severity: "WARNING", message: "SQL injection risk" }
        }
      ]
    })
  );
  assert.equal(findings.length, 2);
  assert.equal(findings[0].category, "secret");
  assert.equal(findings[0].severity, "HIGH");
  assert.equal(findings[1].category, "security");
  assert.equal(findings[1].severity, "HIGH");
});

test("missing scanner becomes setup warning", async () => {
  const run = await runScanner(
    { id: "missing", layer: "L2", command: "__missing_vibe_guardrail_scanner__", args: [], parser: "semgrep" },
    process.cwd()
  );
  assert.equal(run.warning?.scanner, "missing");
  assert.equal(run.warning?.layer, "L2");
});

test("analysis engine runs subprocess scanners and returns normalized findings", async () => {
  const root = await mkdtemp(join(tmpdir(), "vibe-guardrail-"));
  await writeFile(join(root, "app.py"), "print('x')\n");
  await writeFile(join(root, "db.ts"), "export const q = 'select * from users'\n");
  const fakeScanner = join(root, "fake-scanner.mjs");
  await writeFile(
    fakeScanner,
    `
const id = process.argv[2];
if (id === "ruff") {
  console.log(JSON.stringify([{ code: "F401", message: "unused import", filename: "app.py", location: { row: 1 } }]));
} else {
  console.log(JSON.stringify({ results: [
    { check_id: "generic.secrets.security.detected-api-key", path: "app.py", start: { line: 1 }, extra: { severity: "ERROR", message: "Possible password secret" } },
    { check_id: "javascript.sql-injection", path: "db.ts", start: { line: 1 }, extra: { severity: "WARNING", message: "SQL injection risk" } }
  ] }));
}
`
  );
  const config: ScannerDefinition[] = [
    { id: "ruff", layer: "L1", command: process.execPath, args: [fakeScanner, "ruff"], parser: "ruff", fileExtensions: [".py"] },
    { id: "semgrep", layer: "L2", command: process.execPath, args: [fakeScanner, "semgrep"], parser: "semgrep" }
  ];
  const result = await analyzeProject(root, config);
  assert.equal(result.warnings.length, 0);
  assert.equal(result.findings.length, 3);
  assert.equal(result.findings.filter((finding) => finding.severity === "HIGH").length, 2);
});
