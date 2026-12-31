---
"@shivaedev/quality": patch
---

### Changed

- `quality lint` prints one or two sentences per rule. `quality lint --rule <id>` prints everything that the rule accepts, and the entry for a permanent exception. Twelve findings of ten rules take 61 % fewer characters.
- When a finding is Biome's own, the report ends with the command that repairs it.
- In `defineRule`, what follows a blank line in `description` is printed only when the rule is checked alone.
