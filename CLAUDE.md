# Claude Code Project Entry

Canonical rules: `docs/PROJECT_OPERATING_RULES.md`.

## Start every session

Read, in order:

1. `planning/CURRENT_TASK.yaml`
2. `planning/PROJECT_STATUS.md`
3. `planning/HANDOFF.md`
4. `docs/PROJECT_OPERATING_RULES.md`
5. Only inputs named by the Current Task

State the current phase, authorized task or phase batch, inputs, outputs, and explicit non-goals before changing files.

## Required behavior

- Execute only the Current Task; it may cover one atomic item or an explicitly authorized bounded phase batch. Write only to allowed paths or paths explicitly added by the user's latest request.
- After a completion commit, stop unless the user has explicitly authorized a persistent multi-phase goal. Under that authorization, create the next phase Current Task and continue.
- Require human approval for campaign gates, production use, sending/publishing, credentials, unaudited installs, and Proven Pattern promotion.
- Run the Current Task's required validation. Record unavailable checks and never report them as passed.
- Before completion, update Current Task status, Project Status, Handoff, and the session log.
- After validation and blocking review pass, create one dedicated Git commit for the completed atomic task or authorized phase batch. Do not push unless asked.
- Preserve unrelated user changes and avoid destructive Git commands.
- When local verification and blocking review pass, close; advisory automated re-review must not cause unbounded retries.

## Claude Code adapter note

As verified on 2026-07-22, project Skills are exposed through `.claude/skills/`. Canonical Skills remain under `skills/`; do not create duplicate business logic during adapter work.
