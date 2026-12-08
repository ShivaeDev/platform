---
"@shivaedev/quality": minor
---

### Breaking

- `@shivaedev/quality`: `boundaries/node-env` no longer takes an `owners` option and reports a `NODE_ENV` read in every file. List the module that reads it in `exceptions` with its reason and `rules: ["boundaries/node-env"]`.
- `@shivaedev/quality`: `boundaries/http-status` no longer takes an `edge` option. List each HTTP adapter that branches on a status in `exceptions` with its reason and `rules: ["boundaries/http-status"]`. Exceptions name files, so a glob becomes the files the rule reports.
- `@shivaedev/quality`: `boundaries/auth-sql` no longer takes an `owners` option. It recognizes the auth migrations Identity generates by their `do $auth_migration$` block in a numbered migration file under `src/server/migrations`, keeps the tables they create private and never reports their SQL. Drop those files from the config. List any other file that manages auth storage, such as a hand-written role migration, in `exceptions` with `rules: ["boundaries/auth-sql"]`.
- `@shivaedev/quality`: `files/named-after-export`, `files/other-names` and `files/folder-names` no longer take a `toolOwned` option. List a file whose name a tool fixes in `exceptions` for the rule that reports it.
