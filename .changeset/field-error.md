---
"@shivaedev/test-story": minor
---

### Added

- `@shivaedev/test-story`: The screen driver's `fieldError({ label })` reads the error a native field shows: the visible text its `aria-errormessage` names while it is invalid, otherwise its accessible description. A kit that found the field's error through its label's `for` attribute can delete that lookup.
