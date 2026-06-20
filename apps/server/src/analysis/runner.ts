import { spawn } from "node:child_process";
import type { ScannerDefinition } from "../../../../config/scanners.config";
import type { SetupWarning } from "../../../../packages/shared/src/index";

export interface ScannerRun {
  scanner: ScannerDefinition;
  stdout: string;
  stderr: string;
  exitCode: number | null;
  warning: SetupWarning | null;
}

export async function spawnText(command: string, args: string[], cwd: string) {
  return new Promise<{ ok: boolean; stdout: string; stderr: string; code: number | null }>((resolve) => {
    const child = spawn(command, args, { cwd, shell: false });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => (stdout += String(chunk)));
    child.stderr.on("data", (chunk) => (stderr += String(chunk)));
    child.on("error", (error) => resolve({ ok: false, stdout, stderr: error.message, code: null }));
    child.on("close", (code) => resolve({ ok: code === 0, stdout, stderr, code }));
  });
}

export async function runScanner(scanner: ScannerDefinition, projectPath: string): Promise<ScannerRun> {
  const result = await spawnText(scanner.command, scanner.args, projectPath);
  const missing = result.code === null && /ENOENT|not found|spawn/i.test(result.stderr);
  const warning =
    missing || (!result.stdout.trim() && result.code !== 0)
      ? {
          scanner: scanner.id,
          layer: scanner.layer,
          message: missing
            ? `找不到 ${scanner.id}，已略過。請安裝後重跑。`
            : `${scanner.id} 執行失敗：${result.stderr || `exit ${result.code}`}`
        }
      : null;
  return { scanner, stdout: result.stdout, stderr: result.stderr, exitCode: result.code, warning };
}
