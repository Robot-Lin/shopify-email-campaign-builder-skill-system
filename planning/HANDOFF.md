# Session Handoff

## Read first

1. `planning/CURRENT_TASK.yaml`
2. `planning/PROJECT_STATUS.md`
3. `docs/DATA_CONTRACTS.md`
4. `skills/edm-context-strategy/SKILL.md`
5. `evals/brief/results/`

## What happened

Phase 2 delivered authoritative Campaign Brief and reusable context schemas, a Brief-only canonical `edm-context-strategy` Skill, real bundle validation, eight positive/adversarial fixtures, generated Codex and Claude Code adapters with drift checks, and honest platform eval records. Three rounds of independent review found and drove remediation of gate, reference, chronology, claim-evidence, adapter, documentation, and rejection-provenance defects. No Strategy, creative, copy, design, HTML, Liquid, send, publish, credential, or production work occurred.

## Key decisions

- `DEC-0004`: reusable contexts are versioned source records, while Campaign Brief is a gated campaign artifact; generated adapters copy only the canonical Skill and are hash/drift checked.
- Brief approval and rejection states require evidence, and blocking Issues cannot coexist with a downstream-ready status.
- Platform eval records distinguish actual agent evaluation, package simulation, and unavailable native runtime execution.

## Next task

Create a bounded Phase 3 completion batch for P3-001 through P3-004. Extend the existing Skill only after defining strategy and claim/evidence contracts. Require an approved Brief and preserve all Phase 2 decisions.

## Risks to carry forward

- Claude Code CLI is not installed locally; do not claim native Claude behavior without a later runtime.
- The local npm launcher remains broken; use direct Node commands.
- The Skill name includes strategy, but version 0.1.0 intentionally implements only Brief; Phase 3 must update trigger, workflow, changelog, and evals atomically.
