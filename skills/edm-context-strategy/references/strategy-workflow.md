# Message Strategy workflow

Strategy converts an approved Brief into a bounded persuasion plan. It does not write subject lines, module copy, or visual design.

## Locked inputs

Goal, primary action, audience, customer state, awareness, motivation, objections, proof, reason-to-send, Context references, must-include items, prohibitions, and constraints are immutable. A change requires a new Brief version.

## Structured persuasion plan

Select one controlled `framing_id`, `angle_id`, primary barrier, primary `value_id`, `sequence_id`, `risk_reversal_id`, CTA intent, and argument order. The barrier points to an exact Brief objection. Supporting values reinforce rather than create parallel campaigns.

Every persuasion object carries `assertion_refs`; argument steps carry `claim_refs`. These IDs resolve to the Strategy `claim_map`, whose statements must exactly match a verified Product Claim or statement-level Offer Assertion atom at the declared source version. Each controlled semantic ID requires evidence tags; Strategy Claim tags must be supported by that exact source Claim/Assertion, including source-field identity. Claim-bearing free prose is deliberately absent: a new assertion first needs an upstream Claim and evidence.

Exactly one adopted Claim has role `primary`. Every adopted Claim must be used. Risk reversal selects how verified limitations or terms are clarified; it never invents a guarantee.

## Gate integrity

Strategy creation follows Brief approval. Approved or rejected Strategy carries a human actor and timestamp within the artifact creation/update interval; rejected Strategy also carries an Issue. A needs-approval or approved artifact cannot contain blocking Issues. If complete content cannot be produced without invention, emit a Stage Issue rather than filling required fields with placeholders.
