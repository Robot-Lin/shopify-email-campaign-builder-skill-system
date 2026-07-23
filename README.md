# Shopify Email Campaign Builder Skill System

A portable Agent Skills system that turns an ambiguous Shopify EDM request into approved strategy, email-specific creative direction, layout-bounded copy, compatible HTML/Liquid, QA evidence, and reusable campaign learning.

## Current status

Phases 0-6 are complete: research/architecture, project operating contracts, Campaign Brief and Context, Message Strategy, email creative design, layout-bounded copy, and deterministic Shopify email engineering. Phase 7 Quality Gate and Phase 8 Campaign Memory remain on the roadmap.

Implemented canonical Skills:

- `edm-context-strategy`: gated Brief, Strategy, Claim evidence, and Creative Directions.
- `edm-creative-design`: source-locked email archetype, module hierarchy, mobile/image-off/accessibility decisions, and anti-template checks.
- `edm-copy-layout`: exact Claim-bound Subject, Preview, module copy, CTA, approved Asset-context Alt Text, Footer sentinels, and Plain Text.
- `edm-email-engineering`: pinned MJML build, controlled components, opaque Shopify Liquid round-trip, safe preview, hashed manifest, and static Engineering gates.

Read in this order when resuming work:

1. `planning/CURRENT_TASK.yaml`
2. `planning/PROJECT_STATUS.md`
3. `planning/HANDOFF.md`
4. `docs/PROJECT_OPERATING_RULES.md`
5. Only the inputs named by Current Task

## Validate

Requires Node.js 20 or newer. Install the exactly locked dependency set first with `npm ci`:

```text
node scripts/validate-project.mjs --all
```

The command runs positive, negative, conflict, and adversarial fixtures, including the deterministic MJML/Shopify Liquid build; then validates project JSON, JSONL, YAML contracts, state synchronization, provenance records, the canonical Skill template, and every implemented Skill under `skills/`.

Stage-specific adapter parity and Eval provenance checks are available through the scripts in `package.json`. Claude Code native execution is not claimed where unavailable; its stored results are explicitly labeled generated-package semantic simulations.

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

## License and third-party sources

The project is published for research and iterative development. Third-party repositories and official documentation are referenced with provenance in `docs/REFERENCE_MATRIX.yaml`; their content is not vendored or relicensed here. Add a project license only after the repository owner selects one explicitly.
