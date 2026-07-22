# Phase 0 Research Baseline

Verified: 2026-07-22. This document separates verified facts, architectural inferences, and hypotheses that still require an eval.

## First-principles problem statement

The product is a decision-and-production pipeline, not an email automation platform. Its job is to reduce five coupled failure modes:

1. An underspecified request reaches production before audience, state, offer, objection, proof, and primary action are resolved.
2. Strategy, copy, design, and code optimize different messages.
3. Generic web-layout habits produce an email that is visually plausible but weak in inbox, mobile, image-off, and Outlook conditions.
4. Framework compilation or platform adaptation damages Liquid, required footer elements, links, accessibility, or client compatibility.
5. Decisions and results disappear after delivery, so later campaigns repeat avoidable mistakes.

The minimum useful system therefore needs gated typed artifacts, local revision, deterministic validation, and evidence-aware memory. It does not need sending, flow orchestration, customer scoring, or a SaaS UI.

## Highest-priority operator pain

| Priority | Pain | Why it is MVP-critical | System response |
|---|---|---|---|
| P0 | Vague input and missing commercial logic | Every downstream artifact otherwise becomes polished guesswork | Brief gate with explicit unknowns and approval |
| P0 | Message/design/copy drift | Produces attractive emails that do not advance one customer action | Immutable approved fields plus conflict issues |
| P0 | Slow path from approved idea to safe Shopify code | Manual translation introduces client and Liquid defects | Controlled component/compiler pipeline and Shopify adapter |
| P0 | Weak mobile, image-off, and accessibility behavior | Directly damages comprehension and conversion | Design contract plus automated and rubric QA |
| P0 | Review is subjective and late | Defects are discovered only at paste/send time | Stage-specific quality gates and severity levels |
| P1 | Revisions overwrite rationale | Teams cannot learn why a direction changed | Append-only decisions and version metadata |
| P1 | Past wins are copied without context | A one-off result becomes a false universal rule | Raw/candidate/proven evidence states |
| P2 | Simple lifecycle sequence advice | Valuable after single-campaign quality is stable | Later scenario expansion; no flow creation |

## Verified facts

- The open Agent Skills specification requires a `SKILL.md` and supports optional `scripts/`, `references/`, and `assets/`; it recommends progressive disclosure and a concise main file.
- Codex currently discovers repository skills under `.agents/skills`, and treats `AGENTS.md`, memories, skills, MCP, subagents, and hooks as distinct layers.
- Claude Code currently supports project skills, custom subagents, scoped tools/permissions, memory, worktree isolation, and lifecycle hooks. Its configuration shape is not interchangeable with Codex.
- Shopify Messaging custom-coded emails accept HTML/Liquid only from the supported Messaging variable set. A custom-coded email requires `unsubscribe_link` or `unsubscribe_url`; `open_tracking` is required when open tracking is enabled. Shopify documents 50 KB for a Custom Liquid section and 500 KB for a complete custom-coded Liquid email.
- Shopify warns that Gmail may clip messages beyond about 102 KB, critical text must not exist only in images, image alt text is needed, and text contrast should be at least 4.5:1.
- MJML 5.4.0 exposes template-token controls including `templateSyntax`, `sanitizeStyles`, and `juicePreserveTags`; these features make it a plausible compiler candidate, not proof of Shopify Liquid safety.
- React Email provides component rendering, preview, HTML/plain-text output, and accessibility guidance. Its current Skill discourages raw mustache tokens in JSX, which conflicts with direct Shopify Liquid authoring unless an explicit post-render adapter is introduced.
- OpenAI's recommended Skill eval unit is prompt -> captured trace and artifacts -> checks -> score, covering outcome, process, style, and efficiency.

## Reasonable inferences

- Typed artifacts are the best coordination boundary because they make approvals, local edits, regression tests, and cross-platform behavior observable.
- Brief and message strategy should remain separate artifacts but can initially live in one context-and-strategy Skill. Their decision boundary matters more than their directory count.
- Design and layout copy are too coupled to run independently, but final copy must not mutate approved audience, offer, or message strategy.
- Campaign Memory should begin as a schema and retrieval protocol, not a separate autonomous Skill.
- A thin orchestrator is necessary; a super-Skill containing domain knowledge would create trigger ambiguity and context bloat.
- MJML is the strongest first framework to evaluate for this Shopify-centered MVP because final output is HTML and its compiler behavior is inspectable. React Email is the leading fallback if Liquid injection and dependency costs are acceptable. Maizzle remains an alternative for teams that need more build-pipeline control.

## Hypotheses to validate

- MJML can preserve all supported Shopify Messaging Liquid constructs before and after compile/minify without semantic changes.
- A small controlled component set can cover the first four campaign archetypes without collapsing into Hero + three features + CTA.
- A merged context-and-strategy Skill will remain reliably triggered and will not blur the Brief approval gate.
- Visual quality can be scored consistently enough with a rubric plus rendered desktop/mobile snapshots to catch AI-template sameness.
- The same canonical Skill source can be exposed to Claude Code and Codex through generated adapters without duplicated business instructions.

## Phase 0 conclusion

Proceed with a canonical, platform-neutral Skill source and typed campaign package. Build the operating contract and validators before the first business Skill. Treat all framework, hook, and platform path details as versioned adapter knowledge and reverify them immediately before implementation.
