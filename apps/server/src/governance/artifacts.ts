import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { GovernanceArtifact, GovernanceStatus } from "../../../../packages/shared/src/index";

const artifacts = [
  ["CONSTITUTION", "constitution.md", "# Constitution\n\n- UI and user-facing cards must be zh-TW.\n- Raw scanner findings stay internal.\n- HIGH risks block release until fixed or escalated.\n- High-stakes work still needs human code review.\n"],
  ["SPECIFY", "specify.md", "# Specify\n\nUser outcome:\n\nNon-goals:\n\nHigh-stakes data or money involved:\n"],
  ["PLAN", "plan.md", "# Plan\n\nApproach:\n\nDependencies:\n\nScanner coverage:\n"],
  ["TASKS", "tasks.md", "# Tasks\n\n- [ ] L1 lint passes\n- [ ] L2 SAST passes\n- [ ] Risk cards reviewed\n- [ ] Behavioral checks run\n"],
  ["IMPLEMENT", "implement.md", "# Implement\n\nChange summary:\n\nVerification:\n\nResidual risks:\n"]
] as const;

export async function inspectGovernance(projectPath: string): Promise<GovernanceStatus> {
  const root = join(projectPath, ".vibe-guardrail");
  const rows = await Promise.all(
    artifacts.map(async ([phase, file]) => {
      const path = join(root, file);
      try {
        const text = await readFile(path, "utf8");
        return artifact(phase, path, true, firstContentLine(text) || "已建立");
      } catch {
        return artifact(phase, path, false, "尚未建立");
      }
    })
  );
  return {
    root,
    artifacts: rows,
    ready: rows.every((row) => row.exists),
    missing: rows.filter((row) => !row.exists).map((row) => row.phase)
  };
}

export async function initGovernance(projectPath: string): Promise<GovernanceStatus> {
  const root = join(projectPath, ".vibe-guardrail");
  await mkdir(root, { recursive: true });
  await Promise.all(
    artifacts.map(async ([, file, template]) => {
      const path = join(root, file);
      try {
        await readFile(path, "utf8");
      } catch {
        await writeFile(path, template, "utf8");
      }
    })
  );
  return inspectGovernance(projectPath);
}

function artifact(phase: GovernanceArtifact["phase"], path: string, exists: boolean, summary: string): GovernanceArtifact {
  return { phase, path, exists, summary };
}

function firstContentLine(text: string): string {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find((line) => line && !line.startsWith("#")) ?? "";
}
