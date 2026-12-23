---
"@shivaedev/create-app": patch
"@shivaedev/skills": minor
---

### Added

- `@shivaedev/skills`: The `worth-it` skill helps an agent decide whether a guard, a retry, an option or a test is needed at all, before it builds one or asks for one in a review. Add `"worth-it"` to `shivaedevSkills` in your `package.json` and run `shivaedev-skills sync`.

### Changed

- `@shivaedev/create-app`: A new app gets the `worth-it` skill, and its `AGENTS.md` says when a guard or a test is left out.
- `@shivaedev/skills`: The story-testing skill leaves the weighing of rare failures, strangers' input and review requests to `worth-it`.
