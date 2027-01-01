# @shivaedev/test-sql

You are changing the PostgreSQL isolation layer for Effect tests. Migrations and fixtures run once, ordinary tests use the application's native SQL services inside a transaction that rolls back, and tests that need real commits get a database cloned from the prepared template.

Native Effect semantics win first: preserve typed failures, defects, interruption, scopes and savepoints. Compose `test`'s runner and `sql`'s migration and transaction paths; do not add another runner, migration engine or transaction engine.

Resource lifetimes come next. Close preparation connections before cloning, because PostgreSQL copies only a database that nobody uses, and close test connections before dropping their database. The template stays for the spec files that follow on the same worker, so a suite migrates once per worker, and the next run drops it.
