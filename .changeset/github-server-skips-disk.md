---
"@shivaedev/test-sql": minor
---

### Breaking

- In a GitHub Actions job, the test database Layer needs a superuser in its URL, like the `postgres` role of the official image, because it now changes server settings.

### Changed

- PostgreSQL tests in a GitHub Actions job no longer stop while the server waits for a slow disk. The Layer turns off `fsync`, `full_page_writes` and `synchronous_commit`, because the job throws the server away. Apps need no change to their workflow. Platform's own test groups took about 4 % less time with these settings.
