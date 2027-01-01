---
"@shivaedev/sql": patch
---

### Fixed

- Two people who press at the same second no longer both win. Inside `transact`, `findById` and `findOne` keep the row that they read until the transaction ends, so a command that reads, decides and writes meets the other one's change. Nothing to change in your app; a read by which a command decides belongs inside its `transact`.
