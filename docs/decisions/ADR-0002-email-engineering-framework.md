# ADR-0002: MJML with post-compile Shopify Liquid injection

Status: Accepted for Phase 6 MVP  
Date: 2026-07-23

## Context

The project needs deterministic, inspectable email source, responsive HTML with Outlook fallbacks, and a Shopify Messaging Liquid output without allowing compiler transforms to rewrite Liquid tokens. The same promotional fixture was exercised through MJML 5.4.0, React Email render 2.1.0, Maizzle 6.0.6 CSS inlining, and controlled table HTML.

## Decision

Use exactly pinned MJML 5.4.0 as the primary email compiler. Generate only allowlisted MJML components from typed artifacts. Represent Shopify Liquid expressions with unique opaque sentinels during MJML generation, compile in strict mode with includes disabled and minification disabled, verify the sentinel multiset, then inject variables from a versioned Shopify Messaging context profile.

Commit four artifacts for each build: `email.mjml`, `email.html`, `email.html.liquid`, and `email.preview.html`, plus a hash-bound `build-manifest.json`.

## Why

- MJML was the only tested path that produced tables, inline styles, media queries, and Outlook conditional markup without a larger React/Vue application stack.
- Post-compile injection makes Liquid preservation a small deterministic adapter problem.
- The source remains inspectable while the generated HTML carries mature email-client fallbacks.
- A controlled table renderer remains available only as an audited component-level escape hatch.

## Rejected alternatives

- React Email: strong preview ergonomics, but extra JSX/React coupling and no official Shopify Liquid preservation contract.
- Maizzle: strong raw-template support, but Vue/Vite/Tailwind/transformer complexity is disproportionate for the MVP.
- Whole-email controlled tables: maximum control but unacceptable compatibility maintenance ownership at this stage.

## Constraints

- No arbitrary Liquid enters MJML.
- No `mj-include` or unaudited custom component is allowed.
- Minification stays disabled until a dedicated rendering and token regression exists.
- Theme, Notification, Flow, and Order Printer variables are never inferred into Messaging.
- Static checks and browser preview are not represented as real-client rendering proof.
- Shopify editor validation and test-email review remain mandatory before production approval.

## Evidence

- `references/email-engineering/framework-spike.yaml`
- `references/email-engineering/compatibility-baseline.yaml`
- `references/provenance/shopify-messaging-custom-liquid.yaml`