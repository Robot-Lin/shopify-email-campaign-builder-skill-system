# Campaign Brief field semantics

The Brief is a decision boundary, not a copy deck. It records what the campaign must accomplish and what is known before persuasion strategy begins.

## Critical fields

- Scenario: one of promotion, launch, restock, product education, comparison, or other.
- Goal: one measurable business outcome; it must not contain several competing goals joined together.
- Primary action: the one user action the email should advance.
- Audience and customer state: who receives it and what is already true about them.
- Awareness stage: evidence-backed when possible; otherwise `unknown`.
- Product and offer references: point to versioned context rather than copying mutable truth.
- Reason to send now: a factual timing rationale. A requested countdown is not evidence.
- Motivation, objections, and proof: inputs to later strategy, not final messaging.
- Prohibited claims and constraints: hard boundaries for every downstream stage.

## Status transitions

`needs-input` means at least one critical unknown remains. `blocked` means inputs conflict or requested action exceeds authority. `needs-approval` means validation passes and a human decision is pending. `approved` requires an approver identity and timestamp.

Never infer approval from silence, task continuation, or a request to move faster.
