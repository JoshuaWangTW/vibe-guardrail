import test from "node:test";
import assert from "node:assert/strict";
import { extractJson, parseTranslation } from "./translate";

test("parses fenced translation JSON with surrounding text", () => {
  const parsed = parseTranslation(`
ignore this
\`\`\`json
{"findingPlain":"發現","consequencePlain":"後果","severity":"HIGH","autoFixable":false}
\`\`\`
`);
  assert.equal(parsed?.severity, "HIGH");
  assert.equal(parsed?.findingPlain, "發現");
});

test("extractJson handles arrays for review payloads", () => {
  assert.equal(extractJson("text [{\"severity\":\"HIGH\"}] tail"), "[{\"severity\":\"HIGH\"}]");
});
