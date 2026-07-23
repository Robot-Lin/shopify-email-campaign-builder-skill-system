# QA contract

The final-prelaunch profile has exactly 17 locked input roles, four reviewer domains, four deterministic validators, and two typed external verification states. Requests cannot provide commands or select alternate runners. Raw file hashes bind bytes; semantic validators bind cross-artifact meaning.

Check execution status (`pass`, `fail`, `not-run`, `unavailable`, `error`) is separate from finding severity (`blocking`, `warning`, `advisory`). Every required check must pass for `qa_outcome: pass`. Missing or invalid reviewer evidence is a blocker, not a clean result.

Production requests write below `campaigns/` and accept only `native-agent` reviewer reports. Calibration and generated-package simulation reports are accepted only when the request, reviewer reports, and output remain below `fixtures/quality/`.

Reviewer evidence must cite a domain-allowed locked source and a resolvable JSON path or exact HTML fragment. Cross-field conclusions require every relevant field as separate evidence; typed issues reference those evidence IDs.

External Shopify editor and representative-client states may be `passed` or `failed` only with a typed, hash-locked `qa-external-evidence` artifact. Local QA never implies launch authorization. Campaign-owner approval is represented only by the separate human gate, which always remains pending because an agent cannot approve production use.