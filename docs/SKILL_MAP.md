# Skill Map

## Initial canonical Skills

| Skill | Trigger | Non-trigger | Inputs | Primary output | Human gate |
|---|---|---|---|---|---|
| edm-orchestrator | Resume/start a campaign stage or inspect project task state | Domain authoring or broad project planning | Current Task, Handoff, manifest | next-stage instruction/state update | Any stage transition requiring approval |
| edm-context-strategy | Clarify a campaign, define audience/offer/message, or create creative directions | Copy polishing, design, HTML | request, brand/product/customer context, relevant memory | brief, strategy, creative directions | Brief; then strategy/direction |
| edm-creative-design | Translate approved strategy into email-specific visual/module decisions | Web UI design or copy-only edits | approved strategy/directions, brand system | design brief | Content/design approval |
| edm-copy-layout | Write or revise layout-bounded campaign content | Change audience/offer/angle; code | approved strategy/design, brand voice | content + plain text | Content/design approval |
| edm-email-engineering | Build/compile/preview an approved email | Strategy/copy ideation or sending | approved design/content, component contracts | source + HTML + preview metadata | Pre-launch code gate |
| shopify-messaging-adapter | Produce or validate Shopify Messaging HTML/Liquid | Theme, Flow, notification, or Order Printer Liquid | compiled HTML, context type, supported-variable snapshot | HTML Liquid + adapter report | Pre-launch code gate |
| edm-quality-gate | Review a stage or final campaign package | Silent editing or creative generation | artifacts, snapshots, validators | QA report | Owner resolves blockers |

## Boundary decisions

- Brief and message strategy are separate contracts but one initial Skill to avoid premature routing overhead.
- Creative directions belong with strategy; the selected direction becomes design input.
- Copy and layout share one Skill because length and hierarchy are mutually constrained.
- Engineering and Shopify adaptation remain separate because general email compatibility and Messaging-variable legality fail differently.
- Four QA domains are one aggregation Skill with specialized references/reviewers, not four Skills in MVP.
- Memory is a protocol until real retrieval and promotion cases justify a curator Skill.

## Split criteria

Split a Skill only if at least one is observed in evals: trigger precision falls below the agreed threshold; unrelated references load repeatedly; one owner cannot satisfy a clear output contract; revisions repeatedly cross human gates; or platform tooling creates a stable independent workflow. File size alone is not sufficient.
