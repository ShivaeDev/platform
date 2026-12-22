---
"@shivaedev/identity": minor
---

### Added

- `authTestDatabase` has `omitRoleColumn`. It removes the role column, so a story can start from a database that did not store roles yet.

### Fixed

- A failed account role seed and a failed sign-in policy check now reach the application's log. Both lines carry the redacted reason, the request id and the trace of the sign-in. Before, writing the line failed and nobody saw it.
