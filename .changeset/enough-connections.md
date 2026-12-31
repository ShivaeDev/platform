---
"@shivaedev/create-app": patch
---

### Fixed

- `@shivaedev/create-app`: A new app no longer lowers PostgreSQL's `max_connections` to 50. During a busy deployment the old and the new web server and worker may open 80 together, and then pages and sign-ins fail. An app with a separate worker that set `"50"` sets `"100"` and restarts PostgreSQL once.
