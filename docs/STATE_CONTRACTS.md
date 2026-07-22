# Project State Contracts

Version: 0.1.0
Status: approved for Phase 1 operating use

This document defines project-level state. Campaign artifacts have separate contracts in `docs/DATA_CONTRACTS.md`.

## Authority map

| Concern | Authoritative artifact | Derived or supporting artifacts |
| --- | --- | --- |
| Authorized atomic task and write boundary | `planning/CURRENT_TASK.yaml` | Handoff, Project Status |
| Queue, dependency, and portfolio status | `planning/BACKLOG.yaml` | Roadmap, Project Status |
| Human-readable current summary | `planning/PROJECT_STATUS.md` | Handoff |
| Minimum context for the next session | `planning/HANDOFF.md` | Session Log |
| Immutable record of one task session | `sessions/YYYY-MM-DD-task-id.md` | Handoff, Git history |
| Append-only operational decisions | `planning/DECISION_LOG.jsonl` | Session Log, ADRs |
| Durable architecture decisions | `docs/decisions/ADR-*.md` | Decision Log may reference an ADR |

If artifacts disagree, do not silently select the most convenient value. Stop writes, report the conflict, and repair the authoritative artifact first.

## Current Task contract

`planning/CURRENT_TASK.yaml` is the authorization gate. It must contain one task object conforming to `schemas/current-task.schema.json`.

Rules:

1. A task is atomic: one goal, bounded paths, independently verifiable outputs.
2. Only `allowed_paths` may be written. Directory entries end in `/`; file entries name an exact path.
3. `inputs` are read dependencies, not write authorization.
4. There may be at most one `in_progress` item in both Current Task and Backlog, and their IDs must match.
5. A completed Current Task remains in place until the user authorizes its replacement. A recommendation is not authorization.
6. `blocked` requires `blocking_reason`; `completed` requires `completed_at`.
7. Changing the task goal, output family, or allowed paths after work begins is a scope change and must be recorded in the Decision Log.
8. Quote YAML timestamps so parsers preserve the JSON Schema `string` type.

Lifecycle:

```text
backlog -> ready -> in_progress -> completed
                           |-----> blocked -> in_progress
                           |-----> cancelled
```

`completed` and `cancelled` are terminal for that task ID. Reopened work receives a new task ID.

## Backlog synchronization

Allowed Backlog states are `backlog`, `ready`, `in_progress`, `blocked`, `completed`, and `cancelled`.

- On authorization: confirm dependencies, replace Current Task, set the same Backlog item to `in_progress`, and set every other item to a non-active state.
- On completion: set Current Task and its Backlog item to `completed`; do not promote the recommendation to `ready` unless the user authorizes it.
- On a genuine blocker: set both artifacts to `blocked` and record the same blocking reason in Current Task, Project Status, Handoff, and Session Log.
- On cancellation: preserve the Session Log and decision history; do not reuse the task ID.

The Backlog is the authority for dependencies. The Current Task is the authority for execution scope.

## Handoff contract

`planning/HANDOFF.md` is replace-in-place and contains only the context needed to resume safely. It must use these level-two headings exactly once:

- `Read first`
- `What happened`
- `Key decisions`
- `Next task`
- `Risks to carry forward`

Requirements:

- `Read first` starts with Current Task and Project Status, then task-specific sources.
- `What happened` states the completed or blocked task and excludes raw logs.
- `Key decisions` links to Decision IDs or ADRs when one exists.
- `Next task` distinguishes a recommendation from an authorized Current Task.
- `Risks to carry forward` separates verified risks from hypotheses.

A conforming example is `fixtures/state-contracts/handoff.example.md`.

## Session Log contract

A Session Log is immutable after its completion commit except for a later corrective commit that explains why. The filename is `sessions/YYYY-MM-DD-task-id.md`, using the task ID in lowercase.

It must have a level-one title and these labels exactly once:

- `Goal`
- `Completed`
- `Modified files`
- `Validation`
- `Decisions`
- `New issues`
- `Candidate learnings`
- `Unfinished`
- `Next recommendation`
- `Git`

Each label is a list item in the form `- Label:`. Use `none` rather than omitting a label. The Git entry identifies the completion commit by hash when known, or says `this completion commit` when the log is included in that commit.

This contract applies from P1-002 onward. Earlier committed Session Logs remain grandfathered historical records and are not rewritten merely to match new labels.

A conforming example is `fixtures/state-contracts/session-log.example.md`.

## Decision Log contract

`planning/DECISION_LOG.jsonl` is append-only UTF-8 JSON Lines. Every non-empty line is one object conforming to `schemas/decision-record.schema.json`.

Use the Decision Log for choices that affect later tasks, state semantics, workflow, or artifact interpretation. Routine implementation details stay in the Session Log. Durable architecture choices also receive an ADR; the Decision Record links to it as evidence.

Rules:

- IDs are stable and sequential in the form `DEC-0001`.
- Never edit or delete a committed record to change history.
- Corrections append a new record with `supersedes` and change the earlier decision's effective meaning without mutating its line.
- `alternatives` includes rejected options and their disposition.
- `evidence` uses repository paths or canonical source URLs, not unsupported claims.
- `approval` records whether a human gate applied; it cannot imply approval that did not occur.
- `reversibility` explains rollback or migration impact.

A conforming example is `fixtures/state-contracts/decision-record.example.jsonl`.

## Update transactions

### Start an authorized task

1. Verify the user authorization and Backlog dependencies.
2. Replace Current Task with a schema-conforming `in_progress` record.
3. Set the matching Backlog item to `in_progress`; reconcile stale predecessors.
4. Confirm the write set is clean or identify pre-existing user changes.
5. Begin only the declared task.

### Complete a task

1. Run every `required_validation` check and record evidence.
2. Append material decisions; never rewrite Decision Log history.
3. Update Current Task and the matching Backlog item to `completed`.
4. Update Project Status and Handoff.
5. Create the Session Log.
6. Check changed files against `allowed_paths` and inspect the final diff.
7. Create exactly one dedicated completion commit.
8. Stop. Do not replace Current Task with the recommendation.

### Recover from a partial update

Before new writes, compare Current Task, Backlog, Project Status, Handoff, Session Log, and Git status. Repair only the minimum inconsistent state, document the repair in the current Session Log, and run validation again.

## Canonical YAML subset

Project-controlled YAML uses a deterministic subset so validation remains dependency-free and identical on Windows, macOS, and Linux.

Allowed:

- unquoted mapping keys matching letters, digits, underscore, and hyphen;
- two-space indentation;
- block mappings and sequences;
- quoted or plain scalar strings, booleans, null, integers, and decimal numbers;
- flow sequences containing scalar values.

Rejected:

- duplicate keys at any mapping depth;
- tabs, odd indentation, trailing whitespace, and inline comments;
- anchors, aliases, tags, merge keys, and document markers;
- block scalars, flow mappings, unbalanced collections, and unclosed quotes.

This is a project serialization contract, not a claim to parse arbitrary YAML. External YAML must be normalized or handled by an audited parser before entering authoritative project state.
## Validation boundary

P1-002 defines contracts and fixtures only. P1-004 will implement deterministic validation. Until then, required checks are:

- parse both JSON Schemas and every JSONL record as JSON;
- confirm schema IDs, draft version, required arrays, and `additionalProperties` policy;
- confirm example Current Task fields and Markdown labels/headings;
- confirm Current Task and Backlog active IDs/statuses match;
- confirm all changed paths are authorized.
