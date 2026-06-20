import { useEffect, useMemo, useState } from "react";
import type { GovernanceStatus, Session } from "../../../packages/shared/src/index";
import { VerificationMap } from "./map/VerificationMap";

const apiBase = import.meta.env.VITE_API_URL ?? "http://127.0.0.1:8787";

export default function App() {
  const [projectPath, setProjectPath] = useState("");
  const [highStakes, setHighStakes] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [governance, setGovernance] = useState<GovernanceStatus | null>(null);
  const [watching, setWatching] = useState(false);
  const [message, setMessage] = useState("尚未建立檢查工作階段。");
  const sessionId = useMemo(() => session?.id ?? "", [session]);

  useEffect(() => {
    const socket = new WebSocket(apiBase.replace(/^http/, "ws") + "/ws");
    socket.onmessage = (event) => {
      const payload = JSON.parse(event.data);
      if (payload.session) setSession(payload.session);
      if (payload.governance) setGovernance(payload.governance);
      if (payload.watched) setMessage("監看到檔案變更，已重新分析。");
    };
    return () => socket.close();
  }, []);

  async function createSession() {
    setMessage("建立中...");
    const response = await fetch(`${apiBase}/api/sessions`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ projectPath, highStakes })
    });
    if (!response.ok) {
      setMessage("建立失敗，請確認專案路徑。");
      return;
    }
    const next = await response.json();
    setSession(next);
    setGovernance(null);
    setWatching(false);
    setMessage("已建立，請開始分析。");
  }

  async function analyze() {
    if (!sessionId) return;
    setMessage("分析中...");
    const response = await fetch(`${apiBase}/api/sessions/${sessionId}/analyze`, { method: "POST" });
    if (!response.ok) {
      setMessage("分析失敗。請確認 server 有權限讀取該專案。");
      return;
    }
    const payload = await response.json();
    setSession(payload.session);
    setMessage(`分析完成：找到 ${payload.analysis.findings.length} 個問題，${payload.analysis.warnings.length} 個設定提醒。`);
  }

  async function initGovernance() {
    if (!sessionId) return;
    const response = await fetch(`${apiBase}/api/sessions/${sessionId}/governance/init`, { method: "POST" });
    setGovernance(await response.json());
    setMessage("已建立 Constitution / Specify / Plan / Tasks / Implement 治理文件。");
  }

  async function adversarialReview() {
    if (!sessionId) return;
    setMessage("對抗式 review 中...");
    const response = await fetch(`${apiBase}/api/sessions/${sessionId}/adversarial-review`, { method: "POST" });
    const payload = await response.json();
    setSession(payload.session);
    setMessage(`對抗式 review 完成：新增 ${payload.reviewCards.length} 張風險卡。`);
  }

  async function toggleWatch() {
    if (!sessionId) return;
    const next = !watching;
    await fetch(`${apiBase}/api/sessions/${sessionId}/watch/${next ? "start" : "stop"}`, { method: "POST" });
    setWatching(next);
    setMessage(next ? "已開始即時監看：檔案變更後會自動分析。" : "已停止即時監看。");
  }

  return (
    <main className="app">
      <section className="toolbar">
        <div>
          <h1>VIBE-GUARDRAIL</h1>
          <p>本地 sidecar 驗證工具，把檢查結果翻成你能決策的風險卡。</p>
        </div>
        <div className="controls">
          <input
            value={projectPath}
            onChange={(event) => setProjectPath(event.target.value)}
            placeholder="輸入要檢查的專案路徑"
          />
          <label className="check">
            <input type="checkbox" checked={highStakes} onChange={(event) => setHighStakes(event.target.checked)} />
            涉及金錢 / 個資 / 高風險
          </label>
          <button onClick={createSession} disabled={!projectPath.trim()}>
            建立工作階段
          </button>
          <button onClick={analyze} disabled={!sessionId}>
            立即分析
          </button>
          <button onClick={initGovernance} disabled={!sessionId}>
            建立治理文件
          </button>
          <button onClick={adversarialReview} disabled={!sessionId}>
            對抗式 review
          </button>
          <button onClick={toggleWatch} disabled={!sessionId}>
            {watching ? "停止即時監看" : "開始即時監看"}
          </button>
        </div>
      </section>

      <p className="status">{message}</p>
      {session ? (
        <VerificationMap session={session} governance={governance} watching={watching} />
      ) : (
        <div className="empty">先建立工作階段，工具會在這裡顯示決策、假設與風險。</div>
      )}
    </main>
  );
}
