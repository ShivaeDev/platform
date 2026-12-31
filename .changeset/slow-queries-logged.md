---
"@shivaedev/create-app": minor
---

### Added

- `@shivaedev/create-app`: A new app has PostgreSQL log each query that takes over a second or waits that long for a lock, without its values. An existing app adds `log_lock_waits`, `log_min_duration_statement` and `log_parameter_max_length` to its `postgresSettings`.
