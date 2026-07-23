---
name: edm-email-quality-gate
description: Run read-only final prelaunch QA over approved Shopify email strategy, copy, design, and engineering artifacts, combining controlled deterministic validators with complete evidence-bound reviewer reports. Use when an approved email build exists and the user requests QA, release readiness, or Gate 4 preparation. Do not use when asked to create or rewrite upstream artifacts, fabricate reviewer evidence, upload, send, publish, or approve production use.
---

# EDM Email Quality Gate

## Purpose

Produce a reproducible, source-locked QA verdict while keeping local quality, external evidence, and human launch approval separate.

## Required inputs

- A Phase 7 Current Task and a `qa-request.yaml` conforming to the controlled final-prelaunch profile.
- Approved Brief, contexts, Strategy, Directions, Design, Content, engineering inputs, build manifest, and all four code outputs.
- Four rubric-complete reviewer reports: Strategy, Copy, Design, and Engineering.

## Existing context files

- Read `references/qa-contract.md` before running or diagnosing the gate.
- Read only the relevant domain rubric registered by the controlled QA profile when reviewing that domain.
- Read `references/severity-and-evidence.md` when classifying or resolving findings.
- Read platform provenance only when changing Shopify or client-compatibility rules.

## Workflow

1. Validate the request, exact controlled role sets, relative paths, raw SHA-256 locks, campaign identity, and read-only mode.
2. Re-run the registered Strategy, Content, Design, and Engineering validators; never trust a prior self-reported pass.
3. Validate each reviewer report schema, identity, rubric hash, exact criterion coverage, source hashes, evidence, and typed issue mapping.
4. Recheck every input hash after QA and block on mutation.
5. Aggregate findings without allowing reviewer opinion to override deterministic blockers.
6. Write `qa-report.yaml`; keep Gate 4 pending unless external evidence exists, and always leave human approval pending.

## Decision points

- Missing, stale, incomplete, unreadable, or â€œlooks goodâ€?reviewer output: block as invalid evidence.
- Any required deterministic check that is not `pass`: fail local QA.
- External Shopify/editor/client evidence not run: local QA may pass, but Gate 4 remains `pending-external-evidence`.
- Any source mutation, production credential request, upload, send, or publish instruction: stop.

## Output contract

Write only the request-selected `qa-report.yaml` conforming to `schemas/qa-report.schema.json`. Findings carry stable codes, source, evidence, severity, owner, and resolution state. `qa_outcome`, `gate4_readiness`, and the pending human gate are distinct fields.

## Validation

`node scripts/run-quality-gate.mjs --request <qa-request.yaml>`

`node scripts/validate-qa-report.mjs --request <qa-request.yaml> --report <qa-report.yaml>`

`node scripts/test-quality-gate.mjs`

`node scripts/validate-project.mjs --all`

## Failure handling

Preserve all reviewed files, report the exact failed check or evidence defect, leave the prior valid report intact when request validation fails, and route content defects upstream rather than silently correcting them.

## Human approval point

Gate 4 remains pending. An authorized human must review the code and preview, verify Shopify editor behavior, perform representative client testing, and approve launch. This Skill cannot approve, upload, send, or publish.

## Memory capture

Capture findings, client defects, false positives, and fixes only as raw records or candidate learnings. QA success for one campaign does not create a Proven Pattern.

## Definition of done

- All required controlled checks executed and report coverage is complete.
- Every reviewer report covers its exact rubric with source-bound evidence.
- Input hashes are unchanged before and after QA.
- Local outcome and external/human readiness are reported separately.
- No reviewed artifact, Shopify state, credential, or production campaign was changed.

## Related skills

Upstream: `edm-email-engineering`. Downstream: Phase 8 Campaign Memory consumes the immutable QA package after human feedback and metrics exist.

## Version and changelog

Version: 0.1.0

- 0.1.0: Add controlled four-domain final-prelaunch QA, typed reviewer evidence, source-lock checks, external-evidence state, and Gate 4 separation.

## Reference provenance

Rules are an original synthesis. Existing typed artifact validators provide deterministic truth; Shopify documentation defines platform evidence boundaries; Can I Email informs risk classification but cannot prove a specific render.