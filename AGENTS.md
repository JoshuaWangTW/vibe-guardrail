# AGENTS.md - VIBE-GUARDRAIL

## Constitution

- NEVER use Next.js.
- Frontend: Vite + React + TypeScript. Backend: Hono + TypeScript. Storage: local SQLite.
- Local-first, no telemetry, no mandatory cloud account for core features.
- Product UI and all user-facing card text must be Traditional Chinese (zh-TW).
- Scanners run as subprocess CLIs; orchestration is language-agnostic.
- Raw scanner findings must never reach the end user; only translated cards.
- Never report high-stakes work as safe to launch without a human code review notice.

## Build Order

Follow M0 -> M5 from the build spec. Do not advance until the current milestone is verified.

## Workflow

- One concern per change.
- Write tests for scanner normalization and translation.
- Cheapest checks first: lint, then SAST, then AI review.
