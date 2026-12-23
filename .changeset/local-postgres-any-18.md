---
"@shivaedev/local-postgres": patch
---

### Changed

- Local setup accepts every PostgreSQL 18, so the container or server you have keeps working after an update of this package. It used to accept 18.6 only. `PostgresVersionMismatch.expectedVersion` is now `"18"`.
- A new `development-postgres` container runs PostgreSQL 18.7.
