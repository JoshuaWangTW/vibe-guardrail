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
- M2: zh-TW risk cards via local fallback or optional Anthropic/OpenAI adapter.
- M3: sidecar watch mode and governance artifacts: Constitution -> Specify -> Plan -> Tasks -> Implement.
- M4: adversarial review gate with optional second model or local fallback checks.
- M5 boundary: optional MCP config example for Semgrep/Codacy Guardrails.

Skipped: hard dependency on Codacy/Semgrep MCP. Core stays local; MCP is optional.
