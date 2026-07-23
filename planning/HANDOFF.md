# Session Handoff

## Read first

1. `planning/CURRENT_TASK.yaml`
2. `planning/PROJECT_STATUS.md`
3. `skills/edm-email-quality-gate/SKILL.md`
4. `evals/quality/reviews/codex-forward-eval.yaml`
5. `fixtures/quality/scenarios/clean/output/qa-report.yaml`

## What happened

Phase 7 delivered a read-only final-prelaunch Quality Gate. It reconstructs Strategy, Copy, Design, and Engineering truth from locked artifacts; requires complete source-bound reviewer evidence; separates local QA, typed external evidence, and human approval; and blocks source/output tampering. Four release scenarios and twenty security/evidence probes pass. No Shopify mutation, credentials, upload, send, or publish occurred.

## Key decisions

- A versioned `QA_PROFILE_CHECKS` registry defines required checks independently of execution results.
- Production QA is isolated to `campaigns/<campaign-id>/`; calibration remains under `fixtures/quality/`.
- Cross-field reviewer criteria enforce required evidence roles and minimum evidence counts.
- Shopify editor and representative-client results require typed hash-bound evidence; campaign-owner approval remains a separate pending human gate.
- Static preview HTML supports bounded local Design inspection but never claims live-client certification.

## Next task

Paused. Do not start Phase 8 until the user explicitly resumes. The next roadmap candidate is P8-001 Campaign Package initialization/versioning.

## Risks to carry forward

- Preserve native-agent versus calibration/simulation provenance.
- Do not weaken campaign-package path boundaries or physical alias checks.
- External evidence cannot be replaced by request self-reporting.
- No single campaign QA result may become a Proven Pattern automatically.