# Data Contracts

Status: Phase 3 establishes Campaign Brief, reusable Context, Message Strategy, Creative Directions, and Stage Issue contracts. Later-stage sections remain design contracts until implemented.

## Campaign artifact envelope

Campaign YAML artifacts carry explicit schema/version identity, source inventory, lifecycle status, Issues, and human approval evidence. Conflicts create Issues rather than silent upstream mutation. Approval is never inferred from continuation.

## Reusable context records

Brand, product, customer-insight, and offer contexts are reusable versioned sources. Product claims bind exact statements to evidence and verification status. Campaign artifacts reference exact IDs and versions.

## Brief

`schemas/campaign-brief.schema.json` establishes one goal, primary action, audience/customer state, awareness, Context references, reason-to-send, motivation, objections, proof, requirements, prohibitions, constraints, unknowns, and assumptions. `scripts/validate-brief-artifact.mjs` validates the Brief and referenced Context bundle. Only an approved Brief can enter Strategy.

## Message Strategy

`schemas/message-strategy.schema.json` requires the exact approved Brief identity and approval evidence. `locked_brief` duplicates approved decision fields so drift is detectable.

Persuasion is represented by controlled framing, angle, value, sequence, risk-reversal, and argument-purpose IDs plus Claim references. Claim-bearing free prose is excluded. Every Product claim exactly resolves to a verified Product Claim at an in-scope source/version; every Offer claim exactly matches a statement-level Offer Assertion atom with source-field identity, evidence, and semantic tags. Controlled semantic IDs require matching tags from the exact adopted assertion, never from a global Offer tag set. Claim IDs are unique, exactly one is primary, every reference resolves, and every adopted Claim is used.

## Creative Directions

`schemas/creative-directions.schema.json` produces two or three routes. Each controlled `concept_id` binds an archetype, strategic axes, first module, and lead-Claim role. This prevents cosmetic copy changes or dishonest axis labels from masquerading as distinct routes. Concept IDs are unique and every pair differs on at least three controlled fields.

Directions use only adopted Strategy Claims and known Brand voice values. Each includes controlled module order, risks, exclusions, and an action module. An approved Direction package requires an approved Strategy, selected direction, rationale, actor, chronological approval evidence, and no blocking Issue. Suggested archetype is not a Phase 4 Design Brief.

## Stage Issue

`schemas/stage-issue.schema.json` is the honest failure artifact when complete Strategy or Direction content cannot be produced. `needs-input` permits human-input or evidence resolution; `blocked` permits upstream-revision, authorization, or evidence. `scripts/validate-stage-issue.mjs` resolves every declared source against an immutable token/state/timestamp/approval/SHA-256 snapshot, checks campaign identity, and evaluates known Issue predicates against actual source state.

## Design Brief

`schemas/design-brief.schema.json` is authoritative. Design requires an approved Strategy and approved selected Direction with exact source identity and chronology. It locks audience, Offer, Claim IDs, and primary CTA intent, and the selected concept controls the archetype.

The Brief binds Brand Context references and defines an email-specific container/layout system, first-screen comprehension, three to eight ordered modules, Claim placement, visual/image roles, content density, one primary CTA location, and identical complete mobile/image-off reading orders. Each selected concept has an executable hierarchy signature; declared material decisions must be observable, and repeated equal-weight modules are rejected structurally. It explicitly records typography, contrast, touch targets, alt-text planning, dark-mode baseline, and material anti-template decisions. It contains no final copy or implementation code.

`schemas/design-stage-issue.schema.json` records missing approvals, invalid direction selection, evidence, or required dark-mode asset revision without fabricating a complete Design Brief. Source state and SHA-256 snapshots prevent stale gate claims. `scripts/validate-design-artifacts.mjs` and `scripts/validate-design-stage-issue.mjs` validate the two output paths.

## Email Content

`schemas/email-content.schema.json` binds Subject, complementary Preview, layout-bounded module copy, one primary CTA, contextual Alt Text, Footer requirements, and Plain Text to exact approved Strategy, selected Direction, Design, Brand, Offer evidence, Email Asset Contexts, Claims, and module order. Offer and Asset sources carry SHA-256 locks. The MVP uses exact controlled Claim realization for factual inbox and module copy until a separately approved paraphrase-review artifact exists. Deterministic validation checks must-include semantics, counts, budgets, Claim scope, scarcity, CTA equality, approved visual-description Alt Text, Plain-text and footer-sentinel parity, and Gate 3 state.

`schemas/content-stage-issue.schema.json` records invalid upstream gates with immutable state and content hashes rather than producing placeholder copy.

## Engineering

Engineering will preserve deterministic compiler inputs, Shopify Messaging Liquid context, token inventory, required elements, and size checks.

## QA, decisions, and memory

QA reports blocking, warning, and advisory findings; only blocking failures prevent approval. Decisions remain append-only. Memory promotion never overwrites source evidence and requires contextual evidence plus human approval.
