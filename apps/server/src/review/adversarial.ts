import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { RiskCard, Severity } from "../../../../packages/shared/src/index";
import { getChangedFiles } from "../analysis/git";
import type { LLMProvider } from "../llm/provider";
import { extractJson } from "../translation/translate";

interface ReviewProblem {
  problem: string;
  severity: Severity;
  consequencePlain: string;
  autoFixable: boolean;
}

export async function runAdversarialReview(projectPath: string, provider?: LLMProvider): Promise<RiskCard[]> {
  const context = await unitContext(projectPath);
  const problems = provider ? parseProblems(await askReviewer(provider, context)) : heuristicReview(context);
  return problems.map((problem, index) => ({
    id: `R-ADV-${String(index + 1).padStart(3, "0")}`,
    kind: "RISK",
    source: "adversarial_review",
    findingPlain: problem.problem,
    consequencePlain: problem.consequencePlain,
    severity: problem.severity,
    autoFixable: problem.autoFixable,
    resolution: "OPEN",
    note: null,
    createdAt: new Date().toISOString()
  }));
}

async function unitContext(projectPath: string): Promise<string> {
  const files = (await getChangedFiles(projectPath)).slice(0, 20);
  const chunks = await Promise.all(
    files.map(async (file) => {
      try {
        return `--- ${file} ---\n${(await readFile(join(projectPath, file), "utf8")).slice(0, 5000)}`;
      } catch {
        return "";
      }
    })
  );
  return chunks.filter(Boolean).join("\n\n").slice(0, 30000);
}

async function askReviewer(provider: LLMProvider, context: string): Promise<string> {
  return provider.complete({
    system:
      "You are a hostile senior reviewer. Find production security, cost, data-integrity, and edge-case problems. Output ONLY JSON array: [{\"problem\",\"severity\",\"consequencePlain\",\"autoFixable\"}]. Use Traditional Chinese for problem and consequencePlain.",
    user: context || "No changed files were readable."
  });
}

function parseProblems(raw: string): ReviewProblem[] {
  try {
    const payload = JSON.parse(extractJson(raw));
    if (!Array.isArray(payload)) return [];
    return payload.flatMap((item) => {
      if (
        typeof item?.problem === "string" &&
        ["HIGH", "MED", "LOW"].includes(item.severity) &&
        typeof item?.consequencePlain === "string" &&
        typeof item?.autoFixable === "boolean"
      ) {
        return [item as ReviewProblem];
      }
      return [];
    });
  } catch {
    return [];
  }
}

function heuristicReview(context: string): ReviewProblem[] {
  const text = context.toLowerCase();
  const problems: ReviewProblem[] = [];
  if (/select\s+.*(\$\{|req\.|request\.|\+\s*\w+)/i.test(context) || text.includes("sql injection")) {
    problems.push({
      problem: "對抗式檢查發現查詢流程可能混入未驗證的使用者輸入。",
      severity: "HIGH",
      consequencePlain: "攻擊者可能讀取、竄改或刪除資料。",
      autoFixable: false
    });
  }
  if (/while\s*\(\s*true\s*\)|setinterval\s*\(|for\s*\(\s*;\s*;\s*\)/i.test(context)) {
    problems.push({
      problem: "對抗式檢查發現可能沒有停止條件的背景工作或迴圈。",
      severity: "HIGH",
      consequencePlain: "如果裡面呼叫付費 API 或資料庫，成本和流量可能失控。",
      autoFixable: false
    });
  }
  if (/password|secret|token|api[_-]?key/i.test(context) && !/hash|env|process\.env/i.test(context)) {
    problems.push({
      problem: "對抗式檢查發現密碼或金鑰處理看起來不夠安全。",
      severity: "HIGH",
      consequencePlain: "敏感資料可能被記錄、外洩，或被未授權的人使用。",
      autoFixable: false
    });
  }
  return problems;
}
