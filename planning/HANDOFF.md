# Session Handoff

## Read first

1. `planning/CURRENT_TASK.yaml`
2. `planning/PROJECT_STATUS.md`
3. `docs/PROJECT_OPERATING_RULES.md`
4. `docs/SKILL_AUTHORING_STANDARD.md`
5. `docs/DATA_CONTRACTS.md`

## What happened

P1-900 completed P1-003 through P1-005 as one explicitly authorized Phase 1 batch. It added the portable canonical Skill template, per-source provenance schema and verified records, a documented dependency-free YAML subset, JSON Schema execution for project contracts, Skill path/provenance security checks, 22 positive/adversarial Validator fixtures, a single validation command, and the repository README. Two independent Sub-agents reviewed Skill portability and Validator correctness; every blocking issue was remediated and retested. No EDM business Skill, email component, hook, adapter, campaign, API integration, or production action was created.

## Key decisions

- `DEC-0002`: an explicitly authorized Phase batch may replace the default atomic-session boundary; persistent authorization allows automatic transition after review and commit.
- `DEC-0003`: project YAML uses a documented deterministic subset and project schemas use a dependency-free evaluator guarded against unsupported keywords.
- Canonical Skill metadata remains the open `name`/`description` subset; platform UI and invocation controls belong in adapters.
- Each external source receives its own `references/provenance-<source-id>.yaml` record.

## Next task

Phase 2 is authorized by the user's persistent goal. After the Phase 1 commit, replace Current Task with a bounded Phase 2 completion batch covering Brief and Context only. Do not begin Message Strategy implementation beyond Phase 2's declared Brief-stage boundary.

## Risks to carry forward

- Verified risk: the local npm launcher is broken; use the canonical direct Node validation command.
- Verified constraint: canonical project YAML intentionally supports a strict subset, not arbitrary third-party YAML.
- Verified constraint: platform behavioral smoke tests cannot run until at least one real canonical Skill exists.
- Hypothesis: the merged Brief/strategy Skill boundary must be validated with positive, negative, missing-context, conflict, and adversarial evals in Phase 2.
