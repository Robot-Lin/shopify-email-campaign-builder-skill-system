# ADR-0001: Canonical Skills with Typed Artifacts

- Status: accepted for MVP architecture
- Date: 2026-07-22

## Decision

Use one canonical platform-neutral Skill source, a thin orchestrator, bounded domain Skills, typed campaign artifacts, explicit human gates, and generated Claude Code/Codex adapters. Start with seven logical Skills; keep memory as a protocol. Evaluate MJML first but do not lock the engineering framework until the spike passes.

## Why

This preserves strategy/design/code alignment while keeping triggers, context, platform details, and validation separable. It also makes partial revisions and regression tests observable.

## Rejected alternatives

- One super-Skill: simpler initially but too broad to trigger, review, and evolve safely.
- One Skill per small artifact/action: creates routing ambiguity, excessive handoffs, and duplicated context.
- Separate Claude and Codex business implementations: guarantees drift.

## Consequences

- Schemas and project operating rules must exist before business implementation.
- Downstream conflicts become explicit issues.
- Adapter and framework decisions require cross-platform and token-preservation evals.
- The system accepts more up-front discipline in exchange for repeatable quality and auditability.
