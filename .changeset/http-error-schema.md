---
"@shivaedev/http": minor
---

### Added

- `@shivaedev/http`: `makeReadClient` takes `errorSchema`. A status failure then carries `errorBody`, typed by that schema and decoded from the failure's bounded, redacted `bodyExcerpt`, so a caller can act on an answer such as an OAuth `invalid_grant` without parsing excerpt text. `ReadClientFailure<TError>` names the failure type.
