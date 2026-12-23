---
"@shivaedev/form": minor
---

### Added

- `form.origins.value` holds, for each edited field, the value that the edit grew from. A newer value from the server does not move it, and it comes back with the draft after a reload. Compare it with the server's current value to refuse a save that would overwrite someone else's change.
