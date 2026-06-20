---
name: vibe-guardrail
description: Run, maintain, and extend VIBE-GUARDRAIL, a local sidecar verifier that turns scanner findings into Traditional Chinese risk cards for non-coders using AI coding agents.
metadata:
  author: Joshua Wang
---

# VIBE-GUARDRAIL Skill

Use this skill when the user wants to run VIBE-GUARDRAIL on a project, interpret its findings, add scanner support, improve the zh-TW risk-card workflow, or prepare the tool for release.

## Constitution

- Never use Next.js.
- Keep the app local-first: no telemetry and no mandatory cloud account for core use.
- Product UI and all user-facing risk-card text must be Traditional Chinese.
- Raw scanner output is internal only; user-facing output must be translated into decision, assumption, or risk cards.
- Never say a money, PII, or high-risk project is safe to launch without a human code review notice.

## Operating Workflow

1. Confirm the target project path and whether it involves money, PII, auth, payments, or other high-stakes behavior.
2. Run the smallest useful check first:
   - `pnpm test` for scanner normalization and translation behavior.
   - `pnpm typecheck` for TypeScript safety.
   - `pnpm build:web` for UI build validation.
3. For local use, start:
   - `pnpm dev:server`
   - `pnpm dev:web`
4. In the UI, create a session with the target project path and click analyze.
5. Treat HIGH risk cards as blocking until fixed or explicitly escalated.

## Development Rules

- Add scanners in `config/scanners.config.ts`.
- Normalize scanner JSON in `apps/server/src/analysis/normalizers.ts`.
- Keep shared schemas in `packages/shared/src/index.ts`.
- Keep zh-TW card copy in the translation layer or UI components, not in raw scanner output.
- Add one focused test for non-trivial scanner or translation logic.

## Current Scope

Implemented: M0 scaffold, M1 subprocess scanner engine, M2 zh-TW risk-card translation with optional LLM adapter, basic map UI, governance artifacts, sidecar watch mode, adversarial review gate, CI.

Not hard-wired: Codacy/Semgrep MCP. Use `config/mcp.guardrails.example.json` when the user's IDE or coding agent supports MCP forwarding.
