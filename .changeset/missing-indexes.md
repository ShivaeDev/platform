---
"@shivaedev/test-kits": minor
"@shivaedev/create-app": patch
---

### Breaking

- `@shivaedev/test-kits`: `appTestDatabase` fails when a table has a foreign key with `on delete cascade` and no index that starts with that column. Add a migration with the `create index` line of the message. Without the index PostgreSQL reads the whole table for each person's list: in a load test with 60,000 notes it used a full processor for 300 open pages, and 6 % with the index.

### Fixed

- `@shivaedev/create-app`: New apps, and the resources that `create-app` adds, come with the index on the person whose rows they are.
