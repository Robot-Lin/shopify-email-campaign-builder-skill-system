# Skill Map

## Initial canonical Skills

| Skill | Trigger | Non-trigger | Inputs | Primary output | Human gate |
|---|---|---|---|---|---|
| edm-orchestrator | Resume/start a campaign stage or inspect project task state | Domain authoring or broad project planning | Current Task, Handoff, manifest | next-stage instruction/state update | Any approved stage transition |
| edm-context-strategy | Phase 2: clarify a campaign and produce a gated Brief; Phase 3 will add approved-Brief strategy | Copy polishing, design, HTML, sending | request plus brand/product/customer/offer context | Phase 2: Campaign Brief only | Campaign Brief approval |
| edm-creative-design | Translate approved strategy into email-specific visual/module decisions | Web UI design or copy-only edits | approved strategy/directions, brand system | design brief | Content/design approval |
| edm-copy-layout | Write or revise layout-bounded campaign content | Change audience/offer/angle; code | approved strategy/design, brand voice | content plus plain text | Content/design approval |
| edm-email-engineering | Build/compile/preview an approved email | Strategy/copy ideation or sending | approved design/content, component contracts | source plus HTML and preview metadata | Pre-launch code gate |
| shopify-messaging-adapter | Produce or validate Shopify Messaging HTML/Liquid | Theme, Flow, notification, or Order Printer Liquid | compiled HTML, context type, supported-variable snapshot | HTML Liquid plus adapter report | Pre-launch code gate |
| edm-quality-gate | Review a stage or final campaign package | Silent editing or creative generation | artifacts, snapshots, validators | QA report | Owner resolves blockers |

## Boundary decisions

- Brief and Message Strategy are separate contracts but one staged Skill to avoid premature routing overhead.
- Phase 2 implements only Brief; Phase 3 must require an approved Brief before adding strategy and creative directions.
- Copy and layout share one Skill because length and hierarchy are mutually constrained.
- Engineering and Shopify adaptation remain separate because general compatibility and Messaging-variable legality fail differently.
- Four QA domains are one aggregation Skill with specialized references/reviewers, not four Skills in MVP.
- Memory is a protocol until real retrieval and promotion cases justify a curator Skill.

## Split criteria

Split a Skill only if evals show degraded trigger precision, repeated unrelated reference loading, ownership-contract failure, revisions crossing human gates, or stable independent platform tooling. File size alone is insufficient.
