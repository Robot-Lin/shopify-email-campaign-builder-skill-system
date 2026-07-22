# Target File Structure

```text
/
|-- AGENTS.md                       # Phase 1: concise Codex rules
|-- CLAUDE.md                       # Phase 1: concise Claude rules
|-- README.md                       # Phase 1: user entry point
|-- docs/
|   |-- PHASE_0_RESEARCH.md
|   |-- ARCHITECTURE.md
|   |-- SCOPE.md
|   |-- SKILL_MAP.md
|   |-- DATA_CONTRACTS.md
|   |-- REFERENCE_MATRIX.yaml
|   |-- FILE_STRUCTURE.md
|   `-- decisions/
|-- planning/
|   |-- ROADMAP.md
|   |-- BACKLOG.yaml
|   |-- CURRENT_TASK.yaml
|   |-- PROJECT_STATUS.md
|   `-- HANDOFF.md
|-- sessions/
|-- skills/                         # canonical business Skills only
|-- adapters/
|   |-- claude-code/
|   `-- codex/
|-- subagents/                      # canonical role prompts/contracts
|-- hooks/                          # shared deterministic hook scripts/policy
|-- scripts/                        # project-level validators/build helpers
|-- references/                     # shared, provenance-tracked knowledge
|-- components/                     # controlled email component sources
|-- schemas/
|-- evals/
|-- fixtures/
|-- campaigns/
`-- memory/
    |-- raw-records/
    |-- candidates/
    |-- proven-patterns/
    |-- anti-patterns/
    |-- technical-fixes/
    `-- index/
```

Directories are created now as empty boundaries. Files inside them are added only by their own atomic tasks. Generated adapter material must clearly identify its canonical source and must not be edited independently.
