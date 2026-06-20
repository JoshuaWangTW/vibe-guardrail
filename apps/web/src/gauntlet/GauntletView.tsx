import type { Session } from "../../../../packages/shared/src/index";

export function GauntletView({ session }: { session: Session }) {
  const highOpen = session.cards.some((card) => card.kind === "RISK" && card.severity === "HIGH" && card.resolution !== "FIXED");
  const blocked = session.gates.some((gate) => gate.verdict === "BLOCK");
  const checklist = [
    { label: "所有決策都已選定", pass: !session.cards.some((card) => card.kind === "DECISION" && card.status !== "RESOLVED") },
    { label: "所有假設都已確認或更正", pass: !session.cards.some((card) => card.kind === "ASSUMPTION" && card.status === "UNCONFIRMED") },
    { label: "所有高風險項目都已修正", pass: !highOpen },
    { label: "L2 SAST 沒有阻擋項", pass: !blocked },
    { label: "行為測試與小範圍試上線計畫已完成", pass: false }
  ];

  return (
    <div className="gauntlet">
      {session.highStakes ? (
        <p className="notice">此專案涉及金錢/個資/高風險場景。通過此檢查不代表可安全上線；上線前仍需要一位會讀程式碼的人實際審查一次。</p>
      ) : null}
      {checklist.map((item) => (
        <div className="checkline" key={item.label}>
          <span>{item.pass ? "通過" : "未通過"}</span>
          <p>{item.label}</p>
        </div>
      ))}
    </div>
  );
}
