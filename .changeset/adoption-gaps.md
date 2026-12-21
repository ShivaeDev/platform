---
"@shivaedev/server": minor
"@shivaedev/test-story": patch
---

### Breaking

- `@shivaedev/server`: `appHost({ migrations, postgresSettings, application })` refuses HTTP host options beside `application`, such as `aliasHosts`, `assets`, `browserTraces`, `routes`, `sessions`, `policy` or HTTP `config` keys, as a type error. The host never read them there and served only the options the `application` Effect returns, so an alias host or asset root given beside it was silently dropped. Move each such option into the object the `application` Effect returns; `config.sensitiveKeys` and the database `config` stay beside `application`.

### Fixed

- `@shivaedev/server`: a request to a prerendered `/` that carries cookies waits at most one second for the session lookup and then serves the app shell, which checks the session again in the browser, so a slow auth database no longer holds back the page.
- `@shivaedev/test-story`: an `outcomes` call whose wrong row sits beside a row that a matching `expect.objectContaining` or `expect.arrayContaining` checks reports the labelled diff instead of failing with "Maximum call stack size exceeded" while Vitest prints the difference.
