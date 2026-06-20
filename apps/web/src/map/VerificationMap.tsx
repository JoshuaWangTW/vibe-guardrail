import type { GovernanceStatus, Session } from "../../../../packages/shared/src/index";
import { RiskCardView } from "../cards/RiskCardView";
import { GauntletView } from "../gauntlet/GauntletView";

export function VerificationMap({
  session,
  governance,
  watching
}: {
  session: Session;
  governance: GovernanceStatus | null;
  watching: boolean;
}) {
  const risks = session.cards.filter((card) => card.kind === "RISK");
  const decisions = session.cards.filter((card) => card.kind === "DECISION");
  const assumptions = session.cards.filter((card) => card.kind === "ASSUMPTION");
  const highCount = risks.filter((card) => card.severity === "HIGH" && card.resolution === "OPEN").length;

  return (
    <section className="map">
      <div className="summary">
        <div>
          <span>專案</span>
          <strong>{session.projectPath}</strong>
        </div>
        <div>
          <span>高風險未處理</span>
          <strong className={highCount ? "dangerText" : ""}>{highCount}</strong>
        </div>
        <div>
          <span>決策 / 假設</span>
          <strong>{decisions.length} / {assumptions.length}</strong>
        </div>
        <div>
          <span>狀態</span>
          <strong>{session.closureLevel}</strong>
        </div>
        <div>
          <span>即時監看</span>
          <strong>{watching ? "開啟" : "關閉"}</strong>
        </div>
      </div>

      <div className="columns">
        <section>
          <h2>風險卡</h2>
          {risks.length ? risks.map((card) => <RiskCardView key={card.id} card={card} />) : <p className="muted">目前沒有風險卡。</p>}
        </section>
        <section>
          <h2>治理文件</h2>
          <div className="governance">
            {governance ? (
              governance.artifacts.map((artifact) => (
                <div className="checkline" key={artifact.phase}>
                  <span>{artifact.exists ? "已建立" : "缺少"}</span>
                  <p>{artifact.phase}</p>
                </div>
              ))
            ) : (
              <p className="muted">尚未檢查。按「建立治理文件」會產生 Constitution / Specify / Plan / Tasks / Implement。</p>
            )}
          </div>
          <h2>上線檢查</h2>
          <GauntletView session={session} />
        </section>
      </div>
    </section>
  );
}
