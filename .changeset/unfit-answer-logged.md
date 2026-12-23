---
"@shivaedev/server": patch
---

### Fixed

- `@shivaedev/server`: a call whose answer does not fit its schema, such as an invalid date, is logged as `RPC defect` with the operation and the field, never the value. Before, the person saw a failed page and the log said nothing.
