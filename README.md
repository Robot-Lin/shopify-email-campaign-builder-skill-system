# Shopify Email Campaign Builder Skill System

A portable Agent Skills system that turns an ambiguous Shopify EDM request into approved strategy, email-specific creative direction, layout-bounded copy, compatible HTML/Liquid, QA evidence, and reusable campaign learning.

## Current status

Phase 1 establishes the project operating system. No production campaign can be sent, published, or connected to credentials. Canonical business Skills begin in Phase 2.

Read in this order when resuming work:

1. `planning/CURRENT_TASK.yaml`
2. `planning/PROJECT_STATUS.md`
3. `planning/HANDOFF.md`
4. `docs/PROJECT_OPERATING_RULES.md`
5. Only the inputs named by Current Task

## Validate

Requires Node.js 20 or newer and no installed packages:

```text
node scripts/validate-project.mjs --all
```

The command runs positive/negative validator fixtures, then validates project JSON, JSONL, YAML contracts, state synchronization, provenance records, the canonical Skill template, and any real Skills under `skills/`.

`npm run validate` is provided as a convenience where npm is healthy, but the direct Node command is canonical.

## Architecture boundaries

- `skills/`: platform-neutral business Skill source.
- `adapters/claude-code/` and `adapters/codex/`: optional discovery and platform integration only.
- `schemas/`: typed artifact and state contracts.
- `fixtures/` and `evals/`: deterministic checks and behavioral eval cases.
- `campaigns/`: complete campaign packages, not only final HTML.
- `memory/`: raw, candidate, proven, deprecated, and technical evidence with promotion gates.

See `docs/ARCHITECTURE.md`, `docs/SKILL_MAP.md`, and `docs/DATA_CONTRACTS.md` for the design baseline.

## Safety boundary

This repository never treats drafting or building as authorization to:

- send or publish a campaign;
- access or store production credentials;
- mutate a Shopify store;
- promote one campaign result into a proven global pattern;
- install unaudited third-party Skills or dependencies.

Human approval remains required at every defined campaign gate.
