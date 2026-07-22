---
name: invalid-skill
description: Validate fixture artifacts. Use when testing an intentionally incomplete trigger boundary.
---

# Invalid Skill Fixture

## Purpose

Trigger a non-trigger validation failure.

## Required inputs

- Fixture request.

## Existing context files

None.

## Workflow

1. Return a fixture result.

## Decision points

Stop on invalid input.

## Output contract

Return a fixture result.

## Validation

Run the project validator.

## Failure handling

Return a blocking issue.

## Human approval point

None.

## Memory capture

Capture none.

## Definition of done

The fixture fails for the expected reason.

## Related skills

None.

## Version and changelog

Version: 0.1.0

## Reference provenance

None.
