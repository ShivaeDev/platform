---
"@shivaedev/test-story": patch
---

### Fixed

- `outcomes` no longer lets an expected `{}`, or another object without fields such as a `URL` or a regular expression, match any value, and an expected object no longer matches a list. A row that turns red was proving nothing: expect the value that is really there.
