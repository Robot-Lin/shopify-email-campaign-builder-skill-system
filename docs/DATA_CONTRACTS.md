# Data Contracts Draft

Status: design draft. JSON Schema files and validators are Phase 1/2 work.

## Common envelope

Every YAML artifact contains:

```yaml
schema_version: 0.1.0
campaign_id: kebab-case-id
artifact_type: brief | strategy | creative-directions | design-brief | content | qa-report | metrics | retrospective
version: 1
status: draft | needs-input | needs-approval | approved | superseded
created_at: ISO-8601
updated_at: ISO-8601
created_by: human-or-agent-id
source_artifacts: []
approval:
  required: true
  state: pending | approved | rejected | not-required
  approved_by:
  approved_at:
issues: []
```

An issue has `id`, `severity`, `artifact`, `field`, `message`, `evidence`, `suggested_resolution`, and `status`. Downstream conflicts create issues rather than silent upstream mutation.

## Campaign manifest

Tracks current stage, allowed next stages, artifact versions, approvals, open blockers, task ID, and package checksums. It is orchestration state, not campaign strategy.

## Brief

Required fields: scenario, business goal, primary action, audience, customer state, awareness, product, offer, reason-to-send-now, motivation, objections, proof, brand requirements, must-include, prohibited claims, constraints, knowns, unknowns, and assumptions. Unknown critical fields force `needs-input`.

## Strategy

Required fields: single core message, campaign angle, awareness stage, primary motivation/barrier, primary and supporting value propositions, offer sequence, proof, risk reversal, primary CTA, argument order, claim/evidence map, and non-goals. It references an approved Brief version.

## Creative directions

Contains two or three materially distinct directions. Each has concept, archetype, message emphasis, first-screen idea, module logic, imagery role, brand fit, risks, and reason it differs. Reworded versions of the same Hero layout are invalid.

## Design brief

Required fields: selected direction, archetype, hierarchy, modules, density, image/text ratio, typography role, spacing rhythm, CTA hierarchy, desktop/mobile behavior, dark-mode posture, image-off fallback, accessibility requirements, anti-template decisions, and component needs.

## Content

Contains subject candidates and selected subject, preview text, module IDs matching the design brief, eyebrow/headline/support/benefits/proof/objection/CTA fields as applicable, alt text, footer copy, plain text, claim references, and length budgets. It cannot introduce a new offer or claim without an upstream issue.

## Source and compiled files

- Source: framework file plus a build manifest containing compiler/version/options/input checksums.
- HTML: deterministic compiled output with a build report.
- Shopify Liquid: adapted output with Messaging context, supported-variable snapshot date/source, token inventory before/after, required-element check, and size.

## QA report

```yaml
result: pass | pass-with-warnings | fail
blocking: []
warnings: []
advisories: []
checks:
  strategy: []
  copy: []
  design: []
  engineering: []
evidence:
  commands: []
  snapshots: []
  source_versions: []
known_risks: []
```

Only blocking failures prevent approval. Warnings need an explicit disposition. Advisory automated re-review never causes unbounded retries.

## Decisions

`decisions.jsonl` is append-only. Each record includes timestamp, decision ID, artifact/version, decision, alternatives, rationale, evidence, actor, approval, and reversibility. Rejection rationale is retained.

## Memory entry

```yaml
id:
type:
statement:
source_campaigns: []
evidence: []
applicable_context: {}
exceptions: []
confidence: low | medium | high
status: raw | candidate | proven | deprecated
created_at:
last_verified:
approved_by:
```

Promotion never overwrites source evidence. Deprecated entries remain addressable.
