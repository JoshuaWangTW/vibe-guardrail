import { inferCategory, mapSeverity, type ScannerDefinition } from "../../../../config/scanners.config";
import type { RawFinding } from "../../../../packages/shared/src/index";

export function parseScannerOutput(scanner: ScannerDefinition, stdout: string): RawFinding[] {
  if (!stdout.trim()) return [];
  const payload = JSON.parse(stdout);
  if (scanner.parser === "ruff") return parseRuff(scanner.id, payload);
  if (scanner.parser === "biome") return parseBiome(scanner.id, payload);
  if (scanner.parser === "semgrep") return parseSemgrep(scanner.id, payload);
  if (scanner.parser === "bandit") return parseBandit(scanner.id, payload);
  return [];
}

function finding(tool: string, raw: Partial<RawFinding> & Pick<RawFinding, "ruleId" | "severityRaw" | "message" | "file">): RawFinding {
  const category = raw.category ?? inferCategory(tool, raw.ruleId, raw.message);
  return {
    tool,
    ruleId: raw.ruleId,
    severityRaw: raw.severityRaw,
    severity: raw.severity ?? mapSeverity(raw.severityRaw, raw.ruleId, category),
    message: raw.message,
    file: normalizePath(raw.file),
    line: raw.line ?? 0,
    category
  };
}

function parseRuff(tool: string, payload: unknown): RawFinding[] {
  if (!Array.isArray(payload)) return [];
  return payload.map((item: any) =>
    finding(tool, {
      ruleId: String(item.code ?? "ruff"),
      severityRaw: "warning",
      message: String(item.message ?? ""),
      file: String(item.filename ?? item.file ?? ""),
      line: Number(item.location?.row ?? item.line ?? 0),
      category: "style"
    })
  );
}

function parseBiome(tool: string, payload: any): RawFinding[] {
  const diagnostics = Array.isArray(payload?.diagnostics) ? payload.diagnostics : [];
  return diagnostics.map((item: any) => {
    const message = typeof item.message === "string" ? item.message : String(item.message?.text ?? "");
    return finding(tool, {
      ruleId: String(item.category ?? item.rule ?? "biome"),
      severityRaw: String(item.severity ?? "warning"),
      message,
      file: String(item.location?.path?.file ?? item.location?.path ?? item.file ?? ""),
      line: Number(item.location?.span?.start?.line ?? item.line ?? 0),
      category: "style"
    });
  });
}

function parseSemgrep(tool: string, payload: any): RawFinding[] {
  const results = Array.isArray(payload?.results) ? payload.results : [];
  return results.map((item: any) => {
    const ruleId = String(item.check_id ?? "semgrep");
    const message = String(item.extra?.message ?? item.message ?? "");
    const category = inferCategory(tool, ruleId, message);
    return finding(tool, {
      ruleId,
      severityRaw: String(item.extra?.severity ?? "WARNING"),
      message,
      file: String(item.path ?? ""),
      line: Number(item.start?.line ?? item.line ?? 0),
      category
    });
  });
}

function parseBandit(tool: string, payload: any): RawFinding[] {
  const results = Array.isArray(payload?.results) ? payload.results : [];
  return results.map((item: any) => {
    const ruleId = String(item.test_id ?? "bandit");
    const message = String(item.issue_text ?? item.message ?? "");
    return finding(tool, {
      ruleId,
      severityRaw: String(item.issue_severity ?? "LOW"),
      message,
      file: String(item.filename ?? ""),
      line: Number(item.line_number ?? 0),
      category: inferCategory(tool, ruleId, message)
    });
  });
}

function normalizePath(path: string): string {
  return path.replaceAll("\\", "/");
}
