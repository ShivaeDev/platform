---
"@shivaedev/changes": patch
---

### Fixed

- `@shivaedev/changes`: a bucket key now also refreshes the queries on the whole table, as an item key does. A raw SQL write that announced only its buckets left an open list of the whole table old.
