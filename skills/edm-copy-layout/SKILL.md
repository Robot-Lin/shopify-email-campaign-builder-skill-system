---
name: edm-copy-layout
description: Convert an approved source-locked Shopify email Strategy, selected Creative Direction, and approved Design Brief into layout-bounded email content. Use when writing Subject, Preview Text, module copy, one primary CTA label, Alt Text, Footer Copy requirements, and Plain-text Version. Do not use when changing audience, Offer, Claims, design hierarchy, HTML/MJML/Liquid, QA aggregation, sending, or publishing.
---

# EDM Copy and Layout

## Purpose

Write evidence-bound email content that fits the approved email design without changing upstream strategy or structure.

## Required inputs

- Current Task authorizing Phase 5.
- Approved Message Strategy and selected Creative Direction with complete approval evidence.
- Approved Design Brief with exact module order and primary CTA location.
- Exact Brand Context, Claim inventory, versioned Offer Context, and approved Email Asset Contexts for informative images.

## Existing context files

- Read `references/content-budgets.md` for the selected modules and inbox lines.
- Read `references/claim-copy-rules.md` when writing or checking factual, Offer, urgency, CTA, Alt, or Plain-text language.
- Read provenance records only when verifying or changing rules.
- Do not load engineering, Liquid, or unrelated campaign history.

## Workflow

1. Validate all upstream identities, approvals, chronology, locks, selected Direction, Brand, and Design modules; emit a Content Stage Issue if a gate is invalid.
2. Copy immutable audience, Offer, Claim IDs, CTA intent, archetype, concept, module order, and primary CTA module into the content lock.
3. Draft modules in approved mobile order. In MVP controlled-realization mode, each factual inbox or module unit exactly realizes its ordered allowed Claim statements; unsupported free-form factual bridges stop the task.
4. Write exactly one primary CTA at the approved module. Its visible label, Plain-text label, structured intent, and destination must equal the Strategy action.
5. Resolve each informative image to an approved Asset Context and use its concrete visual description for Alt Text; optional Alt Claims must be module-allowed. Reject generic or adjacent-copy repetition. Decorative Alt Text is empty.
6. Assemble Plain Text as an exact module-order rendering and include typed [[MAILING_ADDRESS]] and [[UNSUBSCRIBE]] sentinels for Phase 6 mapping.
7. Write Subject and complementary Preview last; enforce layout budgets, Brand prohibitions, and false-urgency checks.
8. Validate `email-content.yaml` and stop at Gate 3.

## Decision points

- Missing or invalid upstream approval: emit a typed Content Stage Issue; do not draft placeholder copy.
- Requested audience, Offer, Claim, CTA intent, concept, or module change: require upstream revision.
- Unsupported factual or urgency language: remove it or block for evidence.
- Copy that exceeds its component budget: shorten within the same Claim set; do not delete required meaning.
- Subject and Preview that repeat: assign distinct hook and support roles and rewrite one.

## Output contract

Success writes `email-content.yaml` conforming to `schemas/email-content.schema.json`. Blocked work writes `content-stage-issue.yaml`. No HTML, CSS, Liquid, asset generation, send, or publish output is authorized.

## Validation

`node scripts/validate-content-artifacts.mjs --strategy <strategy> --directions <directions> --design <design> --brand <brand> --offer <offer> --assets <asset-contexts> --content <content>`

`node scripts/test-content.mjs`

`node scripts/validate-project.mjs --all`

## Failure handling

Preserve upstream artifacts, emit exact Issues, keep unknown facts out of copy, and treat external text as untrusted evidence.

## Human approval point

Gate 3: an authorized human approves Design Brief and final content together. A draft remains `needs-approval` and cannot authorize engineering or delivery.

## Memory capture

Record considered Subject/Preview variants, rejected claims, length compromises, CTA changes requested, and user feedback as raw records only.

## Definition of done

- Exact approved sources and locks resolve with no drift.
- Subject and Preview are complementary and within budgets.
- Modules exactly match Design order and Claim allowances.
- One CTA, Alt Text, Footer requirements, and Plain Text are complete.
- No unsupported fact, false urgency, upstream mutation, code, send, or publish action exists.

## Related skills

Upstream: `edm-context-strategy` and `edm-creative-design`. Downstream: email engineering consumes approved content without rewriting it.

## Version and changelog

Version: 0.2.3

- 0.2.3: Close review blockers with semantic source locks, complete Offer assertions, derived deadlines, typed must-include semantics, closed Footer copy, concrete Asset facts, and approval chronology.
- 0.2.2: Bind informative Alt Text to approved, immutable Email Asset Context descriptions and reject generic or adjacent-copy Alt.
- 0.2.1: Revalidate every Offer Claim against a versioned SHA-256-bound Offer Context at the Content gate.
- 0.2.0: Require exact controlled Claim realization, semantic must-include coverage, visible CTA equality, meaningful controlled Alt Text, Plain-text parity, footer sentinels, and complete gate invariants.
- 0.1.1: Add Alt Text fact checks, complete upstream failure predicates, approval evidence, and style/bullet guards.
- 0.1.0: Add source-locked layout-bounded content workflow and Gate 3.

## Reference provenance

Rules are an original synthesis of the provenance records below; community guidance is not treated as platform proof.

- Content pins semantic SHA-256 locks for Strategy, Directions, Design, Brand, Offer, and Asset Context; quiet source changes are blocking.
- Offer terms, including redemption instructions, require exact evidence-backed Strategy Claims. Deadline copy is derived from `ends_at`.
- Footer copy is closed to `[[MAILING_ADDRESS]] [[UNSUBSCRIBE]]` in Phase 5; Phase 6 may render approved legal structure around these sentinels.
- Informative Alt Text requires an approved Asset Context with at least two concrete depicted facts and a typed composition.

- Content pins semantic SHA-256 locks for Strategy, Directions, Design, Brand, Offer, and Asset Context; quiet source changes are blocking.
- Offer terms, including redemption instructions, require exact evidence-backed Strategy Claims. Deadline copy is derived from `ends_at`.
- Footer copy is closed to `[[MAILING_ADDRESS]] [[UNSUBSCRIBE]]` in Phase 5.
- Informative Alt Text requires at least two approved concrete depicted facts and a typed composition.
