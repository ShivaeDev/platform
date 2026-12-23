---
"@shivaedev/quality": minor
---

### Breaking

- `@shivaedev/quality`: `comments/max-per-file` and `comments/no-jsdoc` take no options any more. The limit is two comments for every file, and no pragma is exempt. Delete the `allow` and `max` options from `quality.config.ts`. If they allowed `@vitest-environment`, name the file `*.dom.test.ts` or `*.dom.spec.ts` and delete the comment, as `comments/no-environment-pragma` asks.

### Changed

- `@shivaedev/quality`: The Effect rules no longer look for names that only Effect 3 has, such as `catchAll`, `forkDaemon` and `Context.Tag`.
