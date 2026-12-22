---
"@shivaedev/sql": minor
---

### Breaking

- `aggregate` counts and takes `min` and `max`. `sum`, `avg`, `boolOr` and `boolAnd` are gone. Write a sum, an average or a boolean aggregate as native SQL with `SqlSchema`, for example `sum(amount)::text` decoded with `Schema.BigDecimalFromString`.
- A `tupleIn` in the `where` of `latestPerGroup` still filters the rows but no longer pins the groups, so the query ranks all matching rows. Pin each `partitionBy` field with equality, `null` or an `in` list to stop after `limit` rows per group.
- `tupleIn`, `latestPerGroup` and `deleteBatched` run on PostgreSQL only. Their fallbacks for other databases are gone.
- `BatchedDeleteUnavailable` no longer has a `reason`. It always means that `deleteBatched` was called inside a transaction.
