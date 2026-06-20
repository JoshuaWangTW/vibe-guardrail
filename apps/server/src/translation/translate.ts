import type { RawFinding, RiskCard, Severity } from "../../../../packages/shared/src/index";
import type { LLMProvider } from "../llm/provider";

export function riskCardsFromFindings(findings: RawFinding[], provider?: LLMProvider): Promise<RiskCard[]> {
  return Promise.all(findings.map((finding, index) => translateFinding(finding, index + 1, provider)));
}

export async function translateFinding(finding: RawFinding, index: number, provider?: LLMProvider): Promise<RiskCard> {
  if (provider) {
    const translated = parseTranslation(await provider.complete({
      system:
        "You translate static-analysis findings into plain Traditional Chinese for a non-programmer. Return only JSON.",
      user: JSON.stringify(finding)
    }));
    if (translated) return toCard(finding, index, translated);
  }
  return toCard(finding, index, localTranslate(finding));
}

function toCard(
  finding: RawFinding,
  index: number,
  translated: { findingPlain: string; consequencePlain: string; severity: Severity; autoFixable: boolean }
): RiskCard {
  return {
    id: `R-${String(index).padStart(3, "0")}`,
    kind: "RISK",
    source: finding.tool === "ruff" || finding.tool === "biome" ? "lint" : "sast",
    rule: finding.ruleId,
    findingPlain: translated.findingPlain,
    consequencePlain: translated.consequencePlain,
    severity: translated.severity,
    autoFixable: translated.autoFixable,
    resolution: "OPEN",
    note: null,
    createdAt: new Date().toISOString()
  };
}

export function localTranslate(finding: RawFinding) {
  const text = `${finding.ruleId} ${finding.message} ${finding.category}`.toLowerCase();
  if (text.includes("secret") || text.includes("token") || text.includes("password")) {
    return {
      findingPlain: `有敏感資料疑似被放進專案檔案：${finding.file}:${finding.line}`,
      consequencePlain: "如果這被送上 GitHub 或部署出去，別人可能拿到金鑰、密碼或存取權限。",
      severity: "HIGH" as const,
      autoFixable: false
    };
  }
  if (text.includes("sql") || text.includes("injection")) {
    return {
      findingPlain: `使用者輸入可能沒有先檢查就進入查詢流程：${finding.file}:${finding.line}`,
      consequencePlain: "有心人可能利用這個漏洞讀取、竄改或刪除資料。",
      severity: "HIGH" as const,
      autoFixable: false
    };
  }
  if (finding.category === "style") {
    return {
      findingPlain: `程式格式或基本寫法有問題：${finding.file}:${finding.line}`,
      consequencePlain: "通常不會直接造成資安事故，但會讓後續維護和自動檢查更容易出錯。",
      severity: finding.severity,
      autoFixable: true
    };
  }
  return {
    findingPlain: `檢查工具發現一個需要確認的問題：${finding.file}:${finding.line}`,
    consequencePlain: "這可能造成錯誤行為、維護成本上升，或在特定情境下變成安全風險。",
    severity: finding.severity,
    autoFixable: false
  };
}

export function parseTranslation(raw: string) {
  const stripped = raw.replace(/^```(?:json)?/i, "").replace(/```$/i, "").trim();
  try {
    const payload = JSON.parse(stripped);
    if (
      typeof payload.findingPlain === "string" &&
      typeof payload.consequencePlain === "string" &&
      ["HIGH", "MED", "LOW"].includes(payload.severity) &&
      typeof payload.autoFixable === "boolean"
    ) {
      return payload as {
        findingPlain: string;
        consequencePlain: string;
        severity: Severity;
        autoFixable: boolean;
      };
    }
  } catch {
    return null;
  }
  return null;
}
