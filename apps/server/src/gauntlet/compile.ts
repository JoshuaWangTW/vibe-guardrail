import type { Gate, RiskCard, Session } from "../../../../packages/shared/src/index";

export function gateFromCards(cards: RiskCard[], l2Missing: boolean): Gate {
  const highOpen = cards.some((card) => card.severity === "HIGH" && card.resolution !== "FIXED");
  const styleOpen = cards.some((card) => card.source === "lint" && card.resolution === "OPEN");
  const sastOpen = cards.some((card) => card.source === "sast" && card.resolution === "OPEN");
  const adversarialCards = cards.filter((card) => card.source === "adversarial_review");
  const adversarialHighOpen = adversarialCards.some((card) => card.severity === "HIGH" && card.resolution === "OPEN");
  const blockedReasons = [
    highOpen ? "仍有高風險項目未修正。" : "",
    l2Missing ? "L2 SAST 工具缺失，不能當作通過。" : "",
    sastOpen ? "仍有 SAST 風險未處理。" : "",
    adversarialHighOpen ? "對抗式 review 找到高風險問題。" : ""
  ].filter(Boolean);

  return {
    phase: "UNIT_VERIFY",
    checks: {
      l1Style: styleOpen ? "FAIL" : "PASS",
      l2Sast: l2Missing || sastOpen ? "FAIL" : "PASS",
      l3Review: "NA",
      adversarialReview: adversarialCards.length ? (adversarialHighOpen ? "FAIL" : "PASS") : "NA",
      behavioralCheckDone: "NO"
    },
    verdict: blockedReasons.length ? "BLOCK" : "PASS",
    blockedReason: blockedReasons.join(" ")
  };
}

export function compileGoLive(session: Session) {
  const risks = session.cards.filter((card): card is RiskCard => card.kind === "RISK");
  const highOpen = risks.some((card) => card.severity === "HIGH" && card.resolution !== "FIXED");
  const unresolved = session.cards.some((card) => {
    if (card.kind === "DECISION") return card.status !== "RESOLVED";
    if (card.kind === "ASSUMPTION") return !["CONFIRMED", "CORRECTED"].includes(card.status);
    return false;
  });
  const gateBlocked = session.gates.some((gate) => gate.verdict === "BLOCK");
  const verdict = highOpen || unresolved || gateBlocked || session.highStakes ? "REJECTED" : "REVIEW_READY";
  return {
    highStakesNotice: session.highStakes
      ? "此專案涉及金錢/個資/高風險場景。通過此檢查不代表可安全上線；上線前仍需要一位會讀程式碼的人實際審查一次。"
      : null,
    checklist: [
      { label: "所有決策都已選定", pass: !unresolved },
      { label: "所有高風險項目都已修正", pass: !highOpen },
      { label: "L2 SAST 沒有阻擋項", pass: !gateBlocked },
      { label: "對抗式 review 已通過或殘留風險已命名", pass: !session.gates.some((gate) => gate.checks.adversarialReview === "FAIL") },
      { label: "已完成手動行為測試", pass: false },
      { label: "已有小範圍試上線計畫", pass: false }
    ],
    verdict
  };
}
