# Session Handoff

## Read first

1. `planning/CURRENT_TASK.yaml`
2. `planning/PROJECT_STATUS.md`
3. `docs/DATA_CONTRACTS.md`
4. `skills/edm-email-engineering/SKILL.md`
5. `evals/engineering/results/`

## What happened

Phase 6 selected MJML 5.4.0 and delivered a deterministic approved-artifact-to-Shopify-Messaging build. It generates inspectable MJML, compiler HTML, Liquid HTML, and safe preview plus a reconstructed hash manifest. Review hardening closed path traversal, forged manifest/output evidence, pre-QA overwrite, Alt/source drift, tracking-mode inconsistency, ineffective Liquid placement, unlocked URL mapping, physical junction escape, and missing semantic heading risks. No Shopify mutation, credentials, upload, send, or publish occurred.

## Key decisions

- `DEC-0008`: use exactly pinned MJML with opaque sentinels and allowlisted post-compile Messaging Liquid injection.
- Shopify adaptation remains an independently validated module inside Engineering for the MVP, not a second triggerable business Skill.
- Build Request locks Content, Design, and approved Engineering Asset Mapping by semantic SHA-256; output validation reconstructs expected bytes and the complete manifest.
- Gate 4 remains human: Shopify editor verification and representative client tests are external evidence, not static-check claims.

## Next task

Create one Phase 7 batch task `P7-900`: finalize the severity/report contract, implement deterministic four-domain QA aggregation, calibrate specialized reviewer rubrics, and run four-scenario cross-platform regression. Do not change approved artifacts or begin Campaign Memory.

## Risks to carry forward

- Treat Phase 6 static compatibility as baseline evidence only, not live-client certification.
- Preserve exact Shopify Messaging context profiles; never import Theme, Notification, Flow, or Order Printer variables.
- Native Claude Code runtime remains unavailable; preserve truthful semantic-simulation provenance.
- Consider staged atomic artifact promotion only as bounded hardening; do not broaden Phase 7 into deployment automation.