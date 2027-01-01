---
"@shivaedev/sql": patch
---

### Fixed

- `@shivaedev/sql`: A model that writes `details: jsonb(Details)` or `json(Details)` sends the plain value to a client, where it sent PostgreSQL's wrapper around it. The long form, `Model.Field` with the schema four times, is not needed.
