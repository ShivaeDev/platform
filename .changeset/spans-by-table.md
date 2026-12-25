---
"@shivaedev/sql": minor
---

### Breaking

- `makeRepository` takes no `spanPrefix`. Delete it. The spans of a repository carry its table's name, such as `notes.findMany`.
