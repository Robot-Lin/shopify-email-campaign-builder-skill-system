# Skill Map

## Initial canonical Skills

| Skill | Trigger | Non-trigger | Inputs | Primary output | Human gate |
|---|---|---|---|---|---|
| edm-orchestrator | Resume/start a campaign stage or inspect project task state | Domain authoring or broad planning | Current Task, Handoff, manifest | next-stage instruction/state update | Any approved stage transition |
| edm-context-strategy | Clarify a campaign into a Brief, or convert an approved Brief into Message Strategy and distinct directions | Final copy, visual design, HTML, QA, sending | request, referenced Context, approved Brief for Strategy | Brief; then Strategy plus Creative Directions | Brief approval; Strategy approval and direction selection |
| edm-creative-design | Translate approved Strategy and selected direction into email-specific hierarchy, modules, resilience, and accessibility decisions | Web UI, final copy, HTML, or asset generation | approved Strategy/direction, Brand Context | Design Brief or Design Stage Issue | Content/design approval |
| edm-copy-layout | Write layout-bounded Subject, Preview, modules, CTA, Alt, Footer, and Plain Text | Change audience/Offer/Claims/design; HTML/Liquid; sending | approved Strategy/direction/Design, Brand Context | Email Content or Content Stage Issue | Content/design approval |
| edm-email-engineering | Build/compile/preview an approved email | Strategy/copy ideation or sending | approved Design/Content, component contracts | source plus HTML and preview metadata | Pre-launch code gate |
| shopify-messaging-adapter | Produce or validate Shopify Messaging HTML/Liquid | Theme, Flow, Notification, or Order Printer Liquid | compiled HTML, Messaging context, variable snapshot | HTML Liquid plus adapter report | Pre-launch code gate |
| edm-quality-gate | Review a stage or final campaign package | Silent editing or creative generation | artifacts, snapshots, validators | QA report | Owner resolves blockers |

## Boundary decisions

- Brief and Strategy are separate contracts in one staged Skill because they share Context but have distinct human gates.
- Creative directions belong to Strategy; selected direction becomes Design input, but final design choices remain Phase 4.
- Copy and layout share one Skill because length and hierarchy are mutually constrained.
- Engineering and Shopify adaptation remain separate because email compatibility and Messaging-variable legality fail differently.
- Four QA domains remain one aggregation Skill with specialized references/reviewers.
- Memory stays a protocol until Phase 8 implements retrieval and promotion workflows.

## Split criteria

Split a Skill only if evals show degraded trigger precision, repeated unrelated reference loading, ownership-contract failure, revisions crossing human gates, or stable independent platform tooling. File size alone is insufficient.
