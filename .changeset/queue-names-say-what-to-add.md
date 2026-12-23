---
"@shivaedev/jobs": patch
---

### Changed

- `@shivaedev/jobs`: when the jobs of a service and the queue names in its `makePgBoss` differ, the start error names the service and says which name to add, and where. `PgBossQueueNamesError` has a new field `service`.
