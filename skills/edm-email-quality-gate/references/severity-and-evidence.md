# Severity and evidence

Use `blocking` when a contract, source lock, truth constraint, accessibility requirement, platform requirement, or essential meaning fails. Use `warning` for material client or performance risk without a violated invariant. Use `advisory` only for optional optimization.

Evidence must identify a locked source path, a resolvable locator, and a concrete observation. Generic approval language and unsupported preference are not evidence. A failed criterion needs one typed issue bound to that criterion's evidence IDs. A reviewer cannot waive a deterministic blocker.

Each rubric declares allowed severities. The reviewer selects the severity supported by observed impact; broad criteria are not forced to one severity. Missing external evidence is a verification gap that keeps Gate 4 pending. Failed typed external evidence is blocking. Gmail clipping above 102,400 bytes is a warning under the current profile; the Shopify hard limit and disallowed Messaging Liquid are blockers.