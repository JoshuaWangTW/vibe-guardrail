import type { RiskCard } from "../../../../packages/shared/src/index";

const severityLabel = {
  HIGH: "高",
  MED: "中",
  LOW: "低"
};

export function RiskCardView({ card }: { card: RiskCard }) {
  return (
    <article className={`risk risk-${card.severity.toLowerCase()}`}>
      <header>
        <strong>{card.id} 風險</strong>
        <span>嚴重度：{severityLabel[card.severity]} · {card.autoFixable ? "可自動修" : "需人工確認"}</span>
      </header>
      <p><b>發現：</b>{card.findingPlain}</p>
      <p><b>後果：</b>{card.consequencePlain}</p>
      <div className="actions">
        <button disabled={card.resolution === "FIXED"}>讓 AI 現在修掉</button>
        <button>接受並記錄原因</button>
      </div>
    </article>
  );
}
