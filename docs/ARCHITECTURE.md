# Architecture Options and Recommendation

## Options

| Criterion | A. One campaign super-Skill | B. Many micro-Skills per artifact | C. Thin orchestrator + bounded Skills + typed artifacts |
|---|---:|---:|---:|
| Implementation complexity | Low initially, high after growth | High immediately | Medium |
| Campaign quality | Inconsistent; domain drift inside one context | Can be strong but handoffs fragment | Strong; explicit gates and shared contracts |
| Claude/Codex portability | Superficially easy | Adapter and trigger sprawl | Strong; canonical core, thin adapters |
| Maintainability | Poor; large SKILL.md and broad trigger | Poor-to-medium; overlap and routing cost | Strong; bounded ownership and validators |
| Extensibility | Changes create regressions everywhere | Easy to add but hard to coordinate | Controlled additions through contracts |
| Token efficiency | Poor on every run | Good per Skill, costly routing | Good through progressive disclosure |
| Auditability | Weak | Medium | Strong |

Recommendation: Option C.

## Recommended logical architecture

```text
request + project state
        |
        v
thin orchestrator (stage, gate, routing, scope)
        |
        v
typed campaign artifacts + issues + decisions
        |
        +--> context & strategy
        +--> creative design
        +--> copy & layout
        +--> email engineering
        +--> Shopify adapter
        +--> quality gate
        |
        v
campaign package + candidate memory
```

The orchestrator owns state transitions, not marketing judgment. Each artifact has one primary writer. Downstream Skills may report conflicts but may not silently rewrite approved upstream fields.

## Module boundaries

- `edm-orchestrator`: reads current task and manifest, selects the next allowed stage, enforces one atomic task, checks approval state, and updates handoff. It does not choose audience, angle, design, or code.
- `edm-context-strategy`: creates `brief.yaml`, then only after approval creates `strategy.yaml` and `creative-directions.yaml`. This is one initial Skill with two explicit gates; split only if evals show trigger or context failure.
- `edm-creative-design`: selects an email-specific archetype, first-screen logic, modules, density, mobile/image-off/dark-mode behavior, and produces `design-brief.yaml`. It cannot change the strategy.
- `edm-copy-layout`: fills layout-bounded subject, preview, module copy, CTA, alt text, footer copy, and plain text. It cannot change audience, offer, or core claim.
- `edm-email-engineering`: converts approved content/design into controlled source and HTML, runs compiler and structural checks. Framework-specific material lives in references/scripts.
- `shopify-messaging-adapter`: applies only verified Messaging variables and required elements, protects Liquid tokens, and produces `.html.liquid`. It is not a general Shopify Liquid Skill.
- `edm-quality-gate`: aggregates deterministic checks and reviewer rubrics into blocking/warning/advisory results. It never rewrites artifacts while reviewing.
- Campaign Memory is a shared protocol in MVP. A separate curator Skill is deferred until enough campaigns exist to evaluate retrieval and promotion behavior.

## Platform adapters

Canonical source lives under `skills/`. Adapters must be generated or synchronized, never manually forked.

- Claude Code adapter: project discovery/config, optional custom agents, command hooks, and minimal `CLAUDE.md` routing. Reverify current `.claude/skills`, `.claude/agents`, and hook schema before implementation.
- Codex adapter: expose canonical Skills through the current repo-scoped discovery location, minimal `AGENTS.md`, optional custom agents, hooks, sandbox/approval notes, and worktree guidance. Current verified discovery path is `.agents/skills`; do not also maintain independent business copies.
- Platform-neutral contracts: relative paths, YAML/JSON/Markdown artifacts, commands invoked through repository scripts, no home-directory paths, no mandatory platform-only tool.
- Minimal cross-platform validation: positive trigger, negative trigger, context lookup, one artifact contract, and one refusal/approval case on each platform after every adapter change.

## Subagent policy

Use subagents for read-heavy bounded research or independent review after a primary writer produces an artifact. Do not use them for ceremony or concurrent edits to the same files. Default roles are Researcher, Architecture Critic, Strategy Reviewer, Design Reviewer, Shopify/Liquid Reviewer, Email QA Reviewer, and later Memory Curator.

Every result must use:

```yaml
task:
scope:
sources_or_files_reviewed: []
findings: []
blocking_issues: []
non_blocking_issues: []
recommendations: []
confidence: low | medium | high
unresolved_questions: []
```

## Hook policy

Hooks enforce deterministic policy; they do not make marketing decisions.

- Start: verify project state and point to Current Task/Handoff; do not load all campaigns.
- Prompt: detect secrets and absence of a single task; prefer warning before blocking while the operating contract is young.
- Pre-tool: block production sending, credential writes, and out-of-scope paths.
- Post-write: route changed file types to YAML/schema, Skill, Liquid, MJML/HTML, link, size, or snapshot validation.
- Subagent stop: validate the result envelope.
- Stop: verify task DoD, recorded validation, status/handoff updates, and no unauthorized memory promotion. Bound retries; after local verification and blocking review pass, close immediately.

Codex and Claude hook event/config details differ and must live in their adapters. Hook scripts should share canonical validators where possible.

## Memory strategy

- Campaign evidence remains in the campaign package.
- Shared memory entries are append-only records with source campaigns, context, exceptions, confidence, status, verifier, and approval.
- `raw -> candidate` may be suggested by an agent; `candidate -> proven` always requires explicit human approval and supporting repetition, technical verification, or a declared authoritative source.
- Retrieval ranks contextual similarity before performance. A past winner is evidence, not a template to copy.

## Eval strategy

Each Skill begins with eval cases before implementation. Capture prompt, trace, artifacts, deterministic checks, rubric checks, score, platform, model/config, and version.

Required suites: positive trigger, negative trigger, missing context, upstream conflict, regression, Claude/Codex smoke, and adversarial cases. Must-pass dimensions are process compliance, output contract, Shopify validity, compatibility, and memory accuracy; strategy/design quality use calibrated rubrics. Efficiency is tracked but cannot excuse a quality or safety failure.

## Framework decision

Status: provisional, not locked.

1. Evaluate MJML first because it directly compiles to table-oriented HTML, has active maintenance, and exposes template-token controls.
2. Keep React Email as fallback/alternative for stronger React composition and preview/plain-text tooling; require a deliberate Liquid post-render strategy.
3. Keep Maizzle as a later alternative when build-pipeline control justifies Tailwind/PostHTML complexity.
4. Controlled table HTML is an escape hatch for components that fail compiler/client fixtures, not the default authoring mode.

The engineering framework is selected only after a spike verifies Liquid preservation, output size, Outlook/mobile fixtures, source readability, local preview, dependency cost, and deterministic rebuilds.
