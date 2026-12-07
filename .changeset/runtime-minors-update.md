---
"@shivaedev/build": minor
"@shivaedev/deploy": minor
"@shivaedev/jobs": minor
"@shivaedev/platform": minor
"@shivaedev/test-kits": minor
---

### Breaking

- `@shivaedev/build`: The `vite` peer moves from 8.3.8 to 8.4.0. Install `vite@8.4.0`.
- `@shivaedev/deploy`: The `railway` peer moves from 3.17.0 to 3.19.1. Install `railway@3.19.1`.
- `@shivaedev/jobs`: The `pg-boss` peer moves from 12.38.2 to 12.40.0. Install `pg-boss@12.40.0`. Its schema moves from version 46 to 48: the first deploy runs pg-boss's two migrations, which add a column each to its `schedule` and `queue` tables, and a host in check mode reports the pg-boss component as pending until they run. pg-boss now sends scheduled jobs without its `send-it` worker. `pgBossLayer` no longer accepts `cronWorkerIntervalSeconds`, which does nothing since pg-boss 12.40; remove it from the options. `getQueue` and `getQueues` results gain `paused` and `pausedOn`, so a hand-built `QueueResult` in an application's tests sets `paused: false` and `pausedOn: null`.
- `@shivaedev/platform`: The `pg-boss` peer moves from 12.38.2 to 12.40.0. Install `pg-boss@12.40.0`.
- `@shivaedev/test-kits`: The `pg-boss` peer moves from 12.38.2 to 12.40.0. Install `pg-boss@12.40.0`. The testing expiry hooks (`expireIn`, `expireAfter` and the controller's expiry) require pg-boss schema version 48.
