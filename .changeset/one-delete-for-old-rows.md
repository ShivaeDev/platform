---
"@shivaedev/sql": minor
---

### Breaking

- Remove `deleteBatched` from repositories. Delete with SQL inside `transact` and announce the table once with `invalidateOnCommit([table.list])`, or use `delete({ … })` with a filter when the rows are few. A run that must not overlap another one takes `advisoryXactLock` first.
