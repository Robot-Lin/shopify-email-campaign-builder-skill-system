# Session Handoff

## Read first

1. `planning/CURRENT_TASK.yaml`
2. `planning/PROJECT_STATUS.md`
3. `docs/ARCHITECTURE.md`
4. Only the references named by the Current Task

## What happened

Phase 0 established a source-verified reference matrix, MVP boundary, three architecture options, the recommended typed-artifact architecture, logical Skill boundaries, adapter/subagent/hook/memory/eval policies, data-contract drafts, and an atomic roadmap. No business Skill, component, email, adapter, hook, API integration, or production action was created.

## Key decisions

- Canonical platform-neutral Skills with generated/light adapters.
- Thin orchestrator; domain judgment stays in bounded Skills.
- Seven initial logical Skills; memory remains a protocol.
- Human approval gates and one primary writer per atomic task.
- MJML is first to evaluate, not yet selected.
- Third-party repositories are references only; nothing was installed or copied.

## Next task

Execute only P1-001 from `planning/CURRENT_TASK.yaml`. Reverify current Claude Code and Codex official adapter paths before writing. Stop after the operating contract and minimal adapter guidance are verified; do not begin state schemas, hooks, validators, or business Skills.

## Risks to carry forward

- Shopify Messaging docs and platform adapter formats are version-sensitive.
- General Shopify Theme Liquid validation does not prove Messaging-context legality.
- React Email's default template-variable guidance conflicts with direct Liquid authoring.
- Community email Skills contain useful heuristics but some absolute compatibility claims are not independently proven.
