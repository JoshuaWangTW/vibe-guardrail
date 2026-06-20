import { extname } from "node:path";
import { scanners, type ScannerDefinition } from "../../../../config/scanners.config";
import type { RawFinding, SetupWarning } from "../../../../packages/shared/src/index";
import { getChangedFiles } from "./git";
import { parseScannerOutput } from "./normalizers";
import { runScanner } from "./runner";

export interface AnalysisResult {
  changedFiles: string[];
  findings: RawFinding[];
  warnings: SetupWarning[];
}

export async function analyzeProject(
  projectPath: string,
  scannerConfig: ScannerDefinition[] = scanners
): Promise<AnalysisResult> {
  const changedFiles = await getChangedFiles(projectPath);
  const selected = selectScanners(scannerConfig, changedFiles);
  const findings: RawFinding[] = [];
  const warnings: SetupWarning[] = [];

  for (const scanner of selected) {
    const run = await runScanner(scanner, projectPath);
    if (run.warning) warnings.push(run.warning);
    try {
      findings.push(...parseScannerOutput(scanner, run.stdout));
    } catch (error) {
      warnings.push({
        scanner: scanner.id,
        layer: scanner.layer,
        message: `${scanner.id} 的 JSON 輸出無法解析：${error instanceof Error ? error.message : String(error)}`
      });
    }
  }

  return { changedFiles, findings, warnings };
}

export function selectScanners(config: ScannerDefinition[], files: string[]): ScannerDefinition[] {
  const extensions = new Set(files.map((file) => extname(file).toLowerCase()));
  return config.filter((scanner) => {
    if (!scanner.fileExtensions?.length) return true;
    return scanner.fileExtensions.some((extension) => extensions.has(extension));
  });
}
