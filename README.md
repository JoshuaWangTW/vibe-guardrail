# VIBE-GUARDRAIL

**繁中**：VIBE-GUARDRAIL 是給「會判斷產品與邏輯、但不讀程式碼」的人用的本地 sidecar 驗證工具。它觀察 AI coding agent 正在修改的專案，執行 lint / SAST / review 檢查，並把工程師才看得懂的 findings 翻成繁體中文風險卡，讓使用者可以做 go / no-go 決策。

**English**: VIBE-GUARDRAIL is a local sidecar verifier for non-coders who use AI coding agents. It watches a project, runs lint / SAST / review checks, and translates engineer-facing findings into Traditional Chinese risk cards so the user can make go / no-go decisions.

## 設計目的 / Design Purpose

**繁中**：AI 已經很會寫 code，真正的瓶頸是非工程師無法驗證 code 是否安全、合理、可上線。VIBE-GUARDRAIL 不重造 coding agent，也不重造 Ruff、Biome、Semgrep、Codacy、CodeRabbit 這些工具。它只補中間缺的那層：把技術檢查結果整理成「決策、假設、風險、上線檢查」。

**English**: AI can already generate code. The real bottleneck is verification: non-engineers cannot judge whether the generated code is safe, logical, or launch-ready. VIBE-GUARDRAIL does not rebuild coding agents or scanners. It adds the missing layer between existing tools and non-coder decisions: decisions, assumptions, risks, and launch checks.

## 核心邏輯 / Core Logic

```text
AI coding agent writes code
        ↓
VIBE-GUARDRAIL watches the project
        ↓
L1 lint: Ruff / Biome
L2 SAST: Semgrep / Bandit
L3 review: adversarial review
        ↓
Raw findings stay internal
        ↓
Traditional Chinese risk cards
        ↓
User resolves risks and runs launch checklist
```

**繁中**：系統的驗證單位不是程式碼行數，而是使用者能理解的工作單位：這個選擇有什麼後果、這個假設錯了會怎樣、這個風險會造成什麼真實損失。

**English**: The verification unit is not a line of code. It is a user-understandable work item: what a decision means, what happens if an assumption is wrong, and what real-world damage a risk can cause.

## 已實作功能 / Implemented Features

- **繁中**：本地 Hono server + Vite React UI，無 telemetry。
- **English**: Local Hono server + Vite React UI, no telemetry.
- **繁中**：SQLite 本地保存 session、cards、gates。
- **English**: SQLite persistence for sessions, cards, and gates.
- **繁中**：Ruff / Biome / Semgrep / Bandit subprocess scanner orchestration。
- **English**: Subprocess orchestration for Ruff / Biome / Semgrep / Bandit.
- **繁中**：scanner JSON normalizer，統一成 `RawFinding`。
- **English**: Scanner JSON normalizers that emit a shared `RawFinding` shape.
- **繁中**：繁體中文 RiskCard，raw finding 不直接給使用者看。
- **English**: Traditional Chinese RiskCards; raw scanner findings are never shown directly.
- **繁中**：Constitution -> Specify -> Plan -> Tasks -> Implement 治理文件。
- **English**: Governance artifacts: Constitution -> Specify -> Plan -> Tasks -> Implement.
- **繁中**：對抗式 review gate，可用 LLM provider 或本地 fallback。
- **English**: Adversarial review gate with optional LLM provider or local fallback.
- **繁中**：即時監看模式，檔案變更後自動重新分析。
- **English**: Watch mode that re-analyzes after file changes.
- **繁中**：GitHub Actions CI。
- **English**: GitHub Actions CI.

## 不做什麼 / Non-Goals

- **繁中**：不取代 Claude Code、Cursor、Codex 或任何 coding agent。
- **English**: It does not replace Claude Code, Cursor, Codex, or any coding agent.
- **繁中**：不保證「安全上線」。高風險、金錢、個資場景仍需真人 code review。
- **English**: It does not certify production safety. Money, PII, and high-risk systems still require human code review.
- **繁中**：不強制使用雲端 LLM。沒有 API key 時會走本地 fallback。
- **English**: It does not require a cloud LLM. Without API keys, it uses local fallback logic.
- **繁中**：不硬綁 Codacy / Semgrep MCP。MCP 是 optional boundary。
- **English**: It does not hard-wire Codacy / Semgrep MCP. MCP is an optional integration boundary.

## 安裝 / Installation

```bash
pnpm install
```

需要 Node 24+。  
Requires Node 24+.

## 啟動 / Run Locally

開兩個 terminal。  
Open two terminals.

```bash
pnpm dev:server
```

```bash
pnpm dev:web
```

打開：  
Open:

```text
http://127.0.0.1:5173
```

## 使用流程 / Usage Flow

1. **繁中**：在 UI 輸入要檢查的專案路徑。
   **English**: Enter the target project path in the UI.
2. **繁中**：如果專案涉及金錢、個資、登入、付款或高風險場景，勾選 high-stakes。
   **English**: If the project involves money, PII, auth, payments, or high-risk behavior, enable high-stakes mode.
3. **繁中**：按「建立工作階段」。
   **English**: Click “Create session”.
4. **繁中**：按「建立治理文件」，產生 `.vibe-guardrail/` artifacts。
   **English**: Click “Create governance artifacts” to generate `.vibe-guardrail/`.
5. **繁中**：按「立即分析」，執行 scanner 並產生風險卡。
   **English**: Click “Analyze now” to run scanners and create risk cards.
6. **繁中**：按「對抗式 review」，讓第二層 review 找 production 風險。
   **English**: Click “Adversarial review” to search for production risks.
7. **繁中**：按「開始即時監看」，讓檔案變更後自動重新分析。
   **English**: Click “Start watch” to re-analyze automatically after file changes.

## Scanner 設定 / Scanner Config

Scanner mapping lives here:

```text
config/scanners.config.ts
```

Default layers:

- L1: Ruff for Python, Biome for JS / TS
- L2: Semgrep and Bandit
- L3: adversarial review

**繁中**：如果 scanner binary 不存在，系統會產生 setup warning，而不是假裝通過。  
**English**: If a scanner binary is missing, the system reports a setup warning instead of pretending the check passed.

## LLM 設定 / LLM Configuration

本地 fallback 不需要 API key。  
Local fallback needs no API key.

Optional providers:

```bash
VIBE_TRANSLATION_PROVIDER=openai
OPENAI_API_KEY=...
```

```bash
VIBE_ADVERSARIAL_PROVIDER=anthropic
ANTHROPIC_API_KEY=...
```

**繁中**：翻譯與對抗式 review 可以使用不同 provider。  
**English**: Translation and adversarial review can use different providers.

## MCP Guardrails

Example config:

```text
config/mcp.guardrails.example.json
```

**繁中**：核心產品不依賴 MCP。若使用者的 IDE 或 coding agent 支援 Codacy Guardrails / Semgrep MCP，可以把 findings 導入同一套 RiskCard pipeline。  
**English**: The core product does not depend on MCP. If the user’s IDE or coding agent supports Codacy Guardrails / Semgrep MCP, those findings can feed into the same RiskCard pipeline.

## 驗證 / Verification

```bash
pnpm test
pnpm typecheck
pnpm build:web
```

## Skill Usage

重啟 Codex 後可呼叫：  
After restarting Codex, call:

```text
用 $vibe-guardrail 幫我檢查這個專案
```

```text
Use $vibe-guardrail to extend the scanner pipeline or risk-card UI.
```
