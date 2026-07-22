# Data Contracts

Status: Phase 2 establishes the Brief and reusable context records. Later-stage sections remain design contracts until their phases implement schemas.

## Campaign artifact envelope

Every campaign YAML artifact contains `schema_version`, `campaign_id`, `artifact_id`, `artifact_type`, `version`, `status`, creation/update timestamps, `created_by`, `source_artifacts`, `approval`, and `issues`. Status values used by the Brief are `needs-input`, `needs-approval`, `approved`, and `blocked`; later versioned artifacts may also become `superseded`.

The Phase 2 Brief Issue contract has `id`, `severity`, `code`, `field`, and `message`. Later phases may extend a common Issue schema with evidence, resolution, and lifecycle fields without weakening these required fields. Conflicts create Issues rather than silent upstream mutation.

## Reusable context records

Brand, product, customer-insight, and offer contexts are reusable source records, not campaign artifacts. They do not use campaign approval state. Each has a stable domain ID, version, source references, and explicit unknowns. Campaign artifacts point to those IDs and list the exact source-record versions in `source_artifacts`.

Phase 2 context contracts are `schemas/brand-context.schema.json`, `schemas/product-context.schema.json`, `schemas/customer-insight.schema.json`, and `schemas/offer-context.schema.json`.

Product claims are records with a claim ID, statement, evidence references, and verification status. Offer chronology is a deterministic cross-field invariant: when both timestamps exist, `starts_at` must be earlier than `ends_at`.

## Campaign manifest

Tracks current stage, allowed next stages, artifact versions, approvals, open blockers, task ID, and package checksums. It is orchestration state, not campaign strategy.

## Brief

The authoritative Phase 2 schema is `schemas/campaign-brief.schema.json`. Required domain fields are scenario, one business goal, one primary action, audience, customer state, awareness, context references, reason-to-send-now, motivation, objections, proof, must-include, prohibited claims, constraints, critical unknowns, and assumptions.

Gate invariants: `needs-input` requires critical unknowns and pending approval; `needs-approval` requires no critical unknowns and pending approval; `approved` requires approved state, a nonblank approver, and timestamp; `blocked` requires at least one blocking Issue and permits pending approval or a human rejection carrying nonblank actor and timestamp. A blocking Issue forces `blocked`. Schema and cross-field rules are both enforced by `scripts/validate-brief-artifact.mjs`.

## Strategy

Required fields: single core message, campaign angle, awareness stage, primary motivation/barrier, primary and supporting value propositions, offer sequence, proof, risk reversal, primary CTA, argument order, claim/evidence map, and non-goals. It references an approved Brief version.

## Creative directions

Contains two or three materially distinct directions. Each has concept, archetype, message emphasis, first-screen idea, module logic, imagery role, brand fit, risks, and reason it differs. Reworded versions of the same Hero layout are invalid.

## Design brief

Required fields: selected direction, archetype, hierarchy, modules, density, image/text ratio, typography role, spacing rhythm, CTA hierarchy, desktop/mobile behavior, dark-mode posture, image-off fallback, accessibility requirements, anti-template decisions, and component needs.

## Content

Contains subject candidates and selected subject, preview text, module IDs matching the design brief, eyebrow/headline/support/benefits/proof/objection/CTA fields as applicable, alt text, footer copy, plain text, claim references, and length budgets. It cannot introduce a new offer or claim without an upstream Issue.

## Source and compiled files

- Source: framework file plus a build manifest containing compiler/version/options/input checksums.
- HTML: deterministic compiled output with a build report.
- Shopify Liquid: adapted output with Messaging context, supported-variable snapshot date/source, token inventory before/after, required-element check, and size.

## QA report

QA produces `pass`, `pass-with-warnings`, or `fail`, grouped into blocking, warning, and advisory findings across strategy, copy, design, and engineering. Only blocking failures prevent approval. Warnings need an explicit disposition. Advisory automated re-review never causes unbounded retries.

## Decisions

`decisions.jsonl` is append-only. Each record includes timestamp, decision ID, artifact/version, decision, alternatives, rationale, evidence, actor, approval, and reversibility. Rejection rationale is retained.

## Memory entry

Memory records carry ID, type, statement, source campaigns, evidence, applicable context, exceptions, confidence, lifecycle status, creation/verification dates, and approver. Promotion never overwrites source evidence. Deprecated entries remain addressable.
