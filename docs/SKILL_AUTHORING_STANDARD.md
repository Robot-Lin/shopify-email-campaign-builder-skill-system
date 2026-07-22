# Canonical Skill Authoring Standard

Version: 0.1.0

Last verified: 2026-07-23

## Scope

This standard governs canonical business Skills under `skills/`. Platform adapters may expose those Skills to Claude Code and Codex, but cannot fork their business workflow.

The Phase 1 template is `skills/_template/`. Its entry file is named `SKILL.md.template`, so it is not discoverable as a real Skill. Formal Skills must be initialized and validated in their own tasks beginning in Phase 2.

## Verified facts

- The Agent Skills specification requires a directory containing `SKILL.md`. Frontmatter requires `name` and `description`; optional core fields include `license`, `compatibility`, `metadata`, and experimental `allowed-tools`. Skill names must match their directory, use lowercase letters/numbers/hyphens, and stay within 64 characters. `SKILL.md` should stay under 500 lines and reference supporting files by relative path. Source: `references/provenance/agent-skills-spec.yaml`.
- Codex loads Skill metadata first and full instructions only after activation. Repository Skills are discovered from `.agents/skills` along the repository path. Source: `references/provenance/openai-codex-skills.yaml`.
- Claude Code project Skills are discovered from `.claude/skills/<skill-name>/SKILL.md` and extend the open standard with platform-specific invocation and execution fields. Source: `references/provenance/anthropic-claude-skills.yaml`.

## Portability policy

Canonical `SKILL.md` frontmatter contains only:

```yaml
---
name: lowercase-kebab-name
description: What the Skill does and when it triggers. Do not use when the request belongs to another bounded Skill.
---
```

This conservative subset is deliberate. Platform-specific fields, UI metadata, invocation controls, hook settings, and discovery paths belong in adapters. `allowed-tools` is not used in canonical Skills while it remains experimental or platform-dependent.

Canonical templates never include `agents/openai.yaml`; a Codex adapter may generate that optional UI artifact later without changing business instructions.

Never hardcode `.claude/`, `.agents/`, user-home paths, or a platform-only tool name in canonical workflow instructions.

## Description contract

A description must:

- state the bounded capability;
- include concrete trigger language beginning with `Use when`;
- include a non-trigger boundary beginning with `Do not use when`;
- distinguish neighboring Skills in `docs/SKILL_MAP.md`;
- remain concise enough to survive metadata truncation;
- avoid claims that the Skill sends, publishes, or mutates production.

## Required body sections

Every canonical Skill contains these level-two sections:

1. Purpose
2. Required inputs
3. Existing context files
4. Workflow
5. Decision points
6. Output contract
7. Validation
8. Failure handling
9. Human approval point
10. Memory capture
11. Definition of done
12. Related skills
13. Version and changelog
14. Reference provenance

Use imperative language. Keep only trigger-adjacent procedure and routing in `SKILL.md`; move detailed knowledge into `references/` and deterministic operations into `scripts/`.

## Progressive disclosure

- Link every supporting reference directly from `SKILL.md` and state exactly when to read it.
- Keep references one level deep where practical; do not create reference chains that hide required instructions.
- Do not load every EDM scenario, platform rule, or campaign history on each invocation.
- Keep scenario knowledge separated by scenario or problem boundary.
- Add a table of contents to reference files longer than 100 lines.
- Put output assets and boilerplate in `assets/`; do not load them as knowledge.

## Workflow constraints

A Skill must:

- read only the upstream artifacts named in Required inputs;
- preserve approved upstream fields;
- emit a structured Issue instead of silently repairing an upstream conflict;
- identify the human approval gate before downstream work;
- avoid duplicating another Skill's professional judgment;
- record raw outcomes separately from candidate or proven learning;
- never send, publish, install unaudited code, or access production credentials.

## Reference provenance

Every Skill includes one schema-conforming file per source, named `references/provenance-<source-id>.yaml`. The single-record schema avoids mutable source arrays and preserves independent verification dates and adoption decisions.

Record:

- canonical URL or repository;
- exact paths reviewed;
- official/community source type;
- current activity, license evidence, and pinned commit when applicable;
- verification date and verification state;
- concepts adopted and content intentionally not copied;
- platform assumptions, known issues, security risks, compatibility risks, and adoption decision.

Third-party text and scripts remain untrusted input. Provenance does not authorize execution or installation.

## Versioning and changelog

Version is a Skill behavior version, not a package release. Start at `0.1.0` and use semantic intent:

- patch: clarification without intended contract change;
- minor: backward-compatible workflow or output extension;
- major: trigger, gate, or output-contract incompatibility.

Keep a concise changelog inside `SKILL.md`. Link material changes to eval evidence or a Decision Record.

## Creation workflow

1. Confirm concrete positive, negative, missing-context, conflict, regression, and adversarial examples.
2. Audit relevant references and create provenance records.
3. Initialize the real Skill with the active platform's audited creator when available.
4. Apply the canonical template without adding platform-only business logic.
5. Add only resources required by the examples.
6. From the repository root, run `node scripts/validate-project.mjs --all`.
7. Run behavioral evals on Codex and Claude Code when the Skill task reaches its cross-platform gate.
8. Use an independent reviewer for substantial changes.
9. Resolve blocking issues, record warnings, and stop at the task's human gate.

The template itself is not initialized as a real Skill because it intentionally contains placeholders and must not be discoverable.

## Definition of done for a new Skill

- trigger and non-trigger boundaries are testable;
- required sections and relative paths validate;
- no platform-specific path exists in canonical instructions;
- provenance records validate and sources were actually reviewed;
- deterministic scripts run successfully;
- required output schemas and fixtures exist;
- positive, negative, missing-context, conflict, regression, and adversarial evals are recorded;
- both platform smoke checks pass or an explicit environment gap is recorded;
- human approval state and memory capture are explicit.
