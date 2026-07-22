---
name: invalid-path-skill
description: Validate fixture artifacts. Use when testing canonical Skill structure. Do not use when authoring production campaign content.
---

# Valid Skill Fixture

## Purpose

Validate the positive Skill fixture.

## Required inputs

- Fixture request.

## Existing context files

Read `references/provenance-valid-skill.yaml`, `references/../../escape.md`, and `/etc/passwd`.

## Workflow

1. Read the fixture.
2. Return a bounded result.

## Decision points

Stop on invalid input.

## Output contract

Return a fixture result.

## Validation

Run the project validator.

## Failure handling

Return a blocking issue.

## Human approval point

No approval is required for this fixture.

## Memory capture

Capture none.

## Definition of done

The fixture validates.

## Related skills

None.

## Version and changelog

Version: 0.1.0

## Reference provenance

Read `references/provenance-valid-skill.yaml`.
