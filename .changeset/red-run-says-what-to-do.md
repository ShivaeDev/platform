---
"@shivaedev/server": patch
"@shivaedev/test-sql": minor
"@shivaedev/test-story": patch
"@shivaedev/vitest-rerun": patch
---

### Breaking

- `@shivaedev/test-sql`: `connectionLimitHint` is now `connectionHint`, because it explains more than the connection limit. Import it from `@shivaedev/test-sql/server/connectionHint.ts`.

### Changed

- `@shivaedev/vitest-rerun`: Without `--reruns`, a failed test runs again only where the `CI` variable is set. On your own machine it runs once and answers at once; pass `--reruns 1` to get the second chance there too.
- `@shivaedev/test-story`: A failing `outcomes` table names each wrong row in the first line of the error, with what the story expected and what it got. Where a refusal was expected and did not come, the line says that it was allowed.
- `@shivaedev/test-story`: A story that uses `yield*` on a plain value, such as the text of a screen, is told to drop the `yield*`.
- `@shivaedev/test-story`: When a kit's `create` fails, the message says that the story did not start and names the `*.dom.spec.ts` file name for a missing `window`.
- `@shivaedev/test-sql`: A missing test database and a stopped PostgreSQL server are named in the error, with the setup command to run.
- `@shivaedev/server`: `setupDatabases` prints the names of the databases that it prepared.
