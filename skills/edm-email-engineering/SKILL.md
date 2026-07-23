---
name: edm-email-engineering
description: Compile approved Shopify email Content and Design into deterministic MJML, HTML, Shopify Messaging Liquid HTML, preview HTML, and a hashed build manifest. Use when Gate 3 is approved and the user requests email code, compatibility validation, or Shopify Code Your Own preparation. Do not use when changing strategy, design, copy, unsupported Liquid context, sending, publishing, or accessing production credentials.
---

# EDM Email Engineering

## Purpose

Turn approved, source-locked campaign artifacts into reproducible email code without changing their meaning.

## Required inputs

- Current Task authorizing Phase 6.
- Approved `email-content.yaml` and approved Design Brief with semantic SHA-256 locks.
- Exact upstream Strategy, Direction, Brand, Offer, and Asset Context files.
- Approved engineering asset URLs and CTA destination mapping.
- A currently verified Shopify Messaging Liquid profile for the exact campaign context.

## Existing context files

- Read `references/build-contract.md` before building or diagnosing drift.
- Read `references/shopify-messaging-liquid.md` for Liquid mapping, required variables, or context questions.
- Read `references/compatibility-baseline.md` for CSS, size, client, accessibility, or preview decisions.
- Read provenance only when changing a platform rule; do not load unrelated marketing knowledge.

## Workflow

1. Validate the request schema, relative paths, campaign identity, Gate 3 approval, semantic hashes, and exact Liquid context.
2. Render the approved archetype through controlled email components. Preserve module order, visible copy, CTA, Alt Text, destinations, and image-off meaning.
3. Insert opaque typed sentinels, compile with pinned MJML 5.4.0 in strict non-minified mode with includes disabled, and prove sentinel-count parity.
4. Replace sentinels only after compilation with expressions from the context allowlist; create preview-safe substitutions separately.
5. Run deterministic QA for required Liquid, size, links, images, Alt Text, table structure, mobile baseline, Outlook fallback, and risky primitives.
6. Write `email.mjml`, `email.html`, `email.html.liquid`, `email.preview.html`, and a hash-bound build manifest. Stop at Gate 4.

## Decision points

- Missing approval, hash drift, campaign mismatch, or upstream conflict: stop; require an upstream correction rather than rewriting content.
- Unknown archetype, asset, destination, or Liquid context: stop with an exact engineering error.
- Disallowed Liquid, broken sentinel parity, unsafe element, non-HTTPS campaign link, missing Alt, or output over 500 KB: block the build.
- Gmail-size warning or client-specific uncertainty: record a warning and require human/live-client verification.

## Output contract

Success writes the four code artifacts and `build-manifest.json` conforming to `schemas/email-build-manifest.schema.json`. It never writes to Shopify, sends a test, publishes a campaign, or modifies approved upstream artifacts.

## Validation

`node scripts/build-email.mjs --request <build-request.yaml>`

`node scripts/validate-email-build.mjs --request <build-request.yaml> --manifest <build-manifest.json>`

`node scripts/test-email-engineering.mjs`

`node scripts/validate-project.mjs --all`

## Failure handling

Leave upstream artifacts untouched, identify the exact failed gate, preserve the previous valid build, and do not guess a Liquid variable or silently downgrade a required module.

## Human approval point

Gate 4: an authorized human inspects the rendered preview, sends platform test emails manually, verifies the current Shopify editor context, and approves production use. The Skill cannot send or publish.

## Memory capture

Record compiler issues, client-specific defects, fixes, and exceptions as raw records or candidate learnings only. Static checks and one campaign never establish a Proven Pattern.

## Definition of done

- Approved content and design hashes resolve with no drift.
- Strict MJML compile and sentinel parity pass.
- Final Liquid uses only the selected Shopify Messaging context and includes required variables exactly once.
- Code, preview, hashes, warnings, and deterministic checks are complete.
- No upstream rewrite, production credential, send, or publish action occurred.

## Related skills

Upstream: `edm-copy-layout`. Downstream: `edm-email-quality-gate` consumes the build and does not mutate it.

## Version and changelog

Version: 0.1.0

- 0.1.0: Add pinned MJML build, opaque post-compile Liquid injection, controlled promotional-hero component, preview, manifest, and deterministic engineering gates.

## Reference provenance

Rules are an original synthesis. Shopify documentation defines Messaging variables and limits; Can I Email informs risk classification but does not prove a specific inbox render; MJML documentation defines compiler behavior.