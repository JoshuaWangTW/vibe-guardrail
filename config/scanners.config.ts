import type { Category, Severity } from "../packages/shared/src/index";

export type ScannerLayer = "L1" | "L2" | "L3";
export type ScannerParser = "ruff" | "biome" | "semgrep" | "bandit";

export interface ScannerDefinition {
  id: string;
  layer: ScannerLayer;
  command: string;
  args: string[];
  parser: ScannerParser;
  fileExtensions?: string[];
}

export const scanners: ScannerDefinition[] = [
  {
    id: "ruff",
    layer: "L1",
    command: "ruff",
    args: ["check", "--output-format", "json", "."],
    parser: "ruff",
    fileExtensions: [".py"]
  },
  {
    id: "biome",
    layer: "L1",
    command: "biome",
    args: ["check", "--reporter=json", "."],
    parser: "biome",
    fileExtensions: [".js", ".jsx", ".ts", ".tsx"]
  },
  {
    id: "semgrep",
    layer: "L2",
    command: "semgrep",
    args: ["--json", "--config", "p/security-audit", "--config", "p/secrets", "."],
    parser: "semgrep"
  },
  {
    id: "bandit",
    layer: "L2",
    command: "bandit",
    args: ["-r", ".", "-f", "json"],
    parser: "bandit",
    fileExtensions: [".py"]
  }
];

export function mapSeverity(raw: string, ruleId = "", category?: Category): Severity {
  const text = `${raw} ${ruleId} ${category ?? ""}`.toLowerCase();
  if (text.includes("secret") || text.includes("injection") || text.includes("critical") || text.includes("error")) {
    return "HIGH";
  }
  if (text.includes("high")) return "HIGH";
  if (text.includes("medium") || text.includes("warning") || text.includes("warn")) return "MED";
  return "LOW";
}

export function inferCategory(tool: string, ruleId: string, message: string): Category {
  const text = `${tool} ${ruleId} ${message}`.toLowerCase();
  if (text.includes("secret") || text.includes("token") || text.includes("password")) return "secret";
  if (text.includes("dependency") || text.includes("package")) return "dependency";
  if (text.includes("sql") || text.includes("injection") || text.includes("xss") || text.includes("csrf")) {
    return "security";
  }
  if (tool === "ruff" || tool === "biome") return "style";
  return "logic";
}
