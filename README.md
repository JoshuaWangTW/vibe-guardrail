# VIBE-GUARDRAIL

Local sidecar verifier for non-coders using AI coding agents.

## Run

```bash
pnpm install
pnpm dev:server
pnpm dev:web
```

Open `http://127.0.0.1:5173`, create a session with a project path, then click analyze.

## Current Milestones

- M0: repo scaffold, config, server, web, local SQLite store.
- M1: subprocess scanner runner, git/file ingestion, JSON normalizers, setup warnings.
- M2-lite: zh-TW risk cards via local fallback translator, with LLM adapter interface ready.

Skipped for now: MCP hooks and full adversarial review. Add when M0-M2 stay stable.
