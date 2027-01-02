# Changelog

## 0.34.8 - 2027-01-02

### Changed

- Align published dependency requirements with the workspace.

## 0.34.7 - 2027-01-02

### Changed

- Update `@shivaedev/http` from 0.30.0 to 0.30.1.

## 0.34.6 - 2027-01-01

### Changed

- Update `@shivaedev/http` from 0.29.1 to 0.30.0.

## 0.34.5 - 2027-01-01

### Changed

- Align published dependency requirements with the workspace.

## 0.34.4 - 2027-01-01

### Changed

- Update `@shivaedev/http` from 0.29.0 to 0.29.1.

## 0.34.3 - 2027-01-01

### Changed

- Update `@shivaedev/http` from 0.28.0 to 0.29.0.

## 0.34.2 - 2027-01-01

### Changed

- Update `@shivaedev/http` from 0.27.1 to 0.28.0.

## 0.34.1 - 2026-12-31

### Changed

- Update `@shivaedev/http` from 0.27.0 to 0.27.1.

## 0.34.0 - 2026-12-31

### Breaking

- A list has no `onDecodeError` and no `skipped`. An item that does not match your schema fails the call, as it did without the option. Make a field optional in the schema when GitHub may leave it out.

## 0.33.6 - 2026-12-31

### Changed

- Update `@shivaedev/http` from 0.26.3 to 0.27.0.

## 0.33.5 - 2026-12-31

### Changed

- Update `@shivaedev/http` from 0.26.2 to 0.26.3.

## 0.33.4 - 2026-12-31

### Changed

- Align published dependency requirements with the workspace.

## 0.33.3 - 2026-12-31

### Changed

- Update `@shivaedev/http` from 0.26.0 to 0.26.1.

## 0.33.2 - 2026-12-28

### Changed

- Align published dependency requirements with the workspace.

## 0.33.1 - 2026-12-26

### Changed

- Update `@shivaedev/http` from 0.25.0 to 0.26.0.

## 0.33.0 - 2026-12-25

### Fixed

- A page of a hundred long issues, or the file tree of a large repository, no longer fails because it is over 1 MiB.
- Each client keeps at most 64 MiB of GitHub's answers in memory.

### Breaking

- `getIssue`, `getPullRequest`, `getCommit`, `compareCommits`, `getTree`, `getCollaboratorPermission`, `write`, `graphql` and the lists no longer take a byte limit, and `GitHubConfig` has no `responseByteLimit`. Every answer may now hold 32 MiB, so remove the limits you passed. `read` still takes a lower one as its second argument.
- `list` is gone. Use `listBounded`, which decodes the items and takes the number of pages, or `listIssues`, `listCommits` and `listPullRequestFiles`.
- `listIssues`, `listCommits` and `listPullRequestFiles` take no `onDecodeError` and no `arrayKey`, and `listPullRequestFiles` no `query`. If you need one of them, call `listBounded` with the path.
- `graphql` answers without `body`. Read the answer with `decode`, which gives `data` and `errors`.
- The `beforeRequest` hook and `observations()` are gone. A spent rate limit fails with `GitHubRateLimited` and its `retryAt`. To see what is left, call `read("/rate_limit")`, which GitHub does not count.
- `GitHubToken.layerOrCli()` and `GitHubTokenError` are gone. Set `GH_TOKEN`, for example with `GH_TOKEN=$(gh auth token)`, and use `GitHubToken.layer()`.
- GraphQL calls go to `/graphql` on the client's own `apiUrl`. The `apiUrl` option of a single call and the other address of a GitHub Enterprise server are gone.
- `GitHubArtifactExtractionError` has no `reason`. It always means that the archive cannot be read.
- Import `PullRequestComment` from `PullRequestComment.ts` instead of `stickyCommentSchemas.ts`, which is gone with the `StickyComment` schema.

## 0.32.5 - 2026-12-25

### Changed

- Update `@shivaedev/errors` from 0.25.1 to 0.25.2.
- Update `@shivaedev/http` from 0.23.0 to 0.24.0.

## 0.32.4 - 2026-12-24

### Changed

- Update `@shivaedev/http` from 0.22.2 to 0.23.0.

## 0.32.3 - 2026-12-24

### Changed

- Update `@shivaedev/errors` from 0.25.0 to 0.25.1.
- Update `@shivaedev/http` from 0.22.1 to 0.22.2.

## 0.32.2 - 2026-12-24

### Changed

- Update `@shivaedev/errors` from 0.24.0 to 0.25.0.
- Update `@shivaedev/http` from 0.22.0 to 0.22.1.

## 0.32.1 - 2026-12-23

### Changed

- Update `@shivaedev/service` from 0.10.2 to 0.11.0.

## 0.32.0 - 2026-12-23

### Breaking

- `verifyWebhook` takes no schema and only checks the signature. Decode the body after it: `Schema.decodeUnknownEffect(Schema.fromJsonString(MySchema))(new TextDecoder().decode(body))`.
- `github.text()` is gone. Use `github.read(path)` and decode its JSON; a file's content is in `content` as base64, and `listPullRequestFiles` gives the patch of each file.
- `github.resource()` is gone. `github.observations()` names the resource of each observed limit.
- the module `mergeResponseHeaders.ts` is gone, without a replacement.

## 0.31.0 - 2026-12-23

### Fixed

- When GitHub drops a request, the failure no longer carries the query of its address, so a private search or a private `ref` cannot reach a log through it. No token was ever in it. The failure still names the path and why the connection broke, and a call that GitHub leaves unanswered now says so in its cause.

### Breaking

- The scope of an App installation no longer takes `repositoryIds`. Name the repositories with `repositories: ["widgets"]`.
- `upsertStickyComment` requires `appId`, and only edits a comment that this GitHub App wrote. Without it, the comment of anyone who wrote the same marker could be edited. Pass `appId: yield* (yield* GitHubApp).appId()`.

## 0.30.0 - 2026-12-22

### Breaking

- import `PaginationLinkError` from `@shivaedev/github/errors.ts` instead of `@shivaedev/http/errors.ts`.

## 0.29.0 - 2026-12-22

### Changed

- `tableCell` always protects its text with a code span.

### Fixed

- A page of `GitHub.list` decodes to the type of its Schema in an installed package. Its published declaration named a missing type parameter, so `page.decode(...)` was `any`.

### Breaking

- `GitHub` no longer has `createCheckRun`, `updateCheckRun`, `findLatestCheckRun` and `upsertCheckRun`, and `checkRunSchemas.ts` is gone. Use `write("POST", "/repos/{owner}/{repo}/check-runs", …)` to create a check run, `write("PATCH", …)` to update one and `listBounded` with `arrayKey: "check_runs"` to find one, each with a Schema of the fields you read.
- `GitHub.listPages` is gone. Use `list(path)` and decode each page with `page.decode(Schema.Array(Item))`, or `listBounded` for an envelope or for skipping invalid items.
- `GitHub.bytes` is gone. Use `text` for a text body and `downloadArtifactArchive` for an artifact.
- `GitHub.getUser` is gone. Use `read("/user")` or `read("/users/{username}")` with your own Schema.
- `GitHubApp.viewerRepositories` is gone. An application that needs it reads `/installation/repositories` and `getCollaboratorPermission` through `GitHubApp.installation(id)`.
- `githubApp` no longer looks up an installation from `owner` and `repository`. Pass `installationId`; without one the client signs App JWTs. `GET /repos/{owner}/{repo}/installation` with such a client returns the ID.
- `upsertStickyComment` no longer takes `author`. A GitHub App passes `appId` to edit only its own comment.
- `tableCell` no longer takes a format. Its result is what `tableCell(text, "code")` returned.
- `ListOptions` moved from `pagedLists.ts` to `ListOptions.ts`.

## 0.28.2 - 2026-12-22

### Changed

- Update `@shivaedev/http` from 0.18.1 to 0.19.0.

## 0.28.1 - 2026-12-22

### Changed

- Align published dependency requirements with the workspace.

## 0.28.0 - 2026-12-22

### Changed

- `downloadArtifactArchive` checks every entry of an archive before it unpacks the first one.

### Breaking

- The response Schemas no longer cap the length of a login, name, SHA, URL, path or other string that GitHub answers with; the response byte limit bounds the answer. `@shivaedev/github/answerStrings.ts` and its `Login`, `Word`, `Name`, `AuthoredName`, `Url`, `Sha` and `Path` are removed. Use `Schema.String` instead.
- `downloadArtifactArchive` no longer takes `entryLimit` and `compressionRatioLimit`. Remove both. An archive over 10,000 entries, or with an entry that unpacks to more than 100 times its compressed size, is always refused. `totalSizeLimit` and `byteLimit` stay.
- `GitHubArtifactExtractionError` no longer has the reason `"invalid-limits"`. Remove its handling.

## 0.27.1 - 2026-12-21

### Changed

- Update `@shivaedev/http` from 0.17.0 to 0.18.0.

## 0.27.0 - 2026-12-21

### Added

- Read one pull request with `GitHub.getPullRequest(owner, repo, number, byteLimit?)`, decoded as `PullRequest` with its state, `merged` and `draft` flags, head and base refs and SHAs, merge commit SHA, author and timestamps.
- Decode an issue's `state_reason` as `stateReason` in `getIssue` and `listIssues`: `null` on an open issue and a string such as `not_planned` on a closed one.

## 0.26.3 - 2026-12-21

### Changed

- Update `@shivaedev/errors` from 0.21.1 to 0.22.0.
- Update `@shivaedev/http` from 0.16.3 to 0.17.0.

## 0.26.2 - 2026-12-13

### Changed

- Update `@shivaedev/errors` from 0.21.0 to 0.21.1.
- Update `@shivaedev/http` from 0.16.2 to 0.16.3.

## 0.26.1 - 2026-12-09

### Changed

- Update `@shivaedev/errors` from 0.20.0 to 0.21.0.
- Update `@shivaedev/http` from 0.16.1 to 0.16.2.

## 0.26.0 - 2026-12-08

### Breaking

- `githubApp(config)` decodes the App's private key while its Layer is built, whichever `Config` supplied it, and refuses a key that is not an RSA private key in PKCS#1 or PKCS#8 PEM with `Config.ConfigError` naming `GITHUB_APP_PRIVATE_KEY`, before any request. Such a key used to fail only when the first token was requested, as `GitHubAppError` with reason `"sign"`. Handle an unusable key where the application handles its other `ConfigError`s at startup, and delete startup code that requested a token, such as running the `GitHubToken` Effect after `Effect.isEffect`, only to check the key.
- `appJwt` in `appJwt.ts` signs with the decoded key that the new `appSigner(credentials)` returns instead of decoding the PEM on each call, and `GitHubAppCredentials` holds that `signer` in place of `credentials`. Code that called them directly decodes once with `appSigner` and passes its result.
- `GitHubAppError` no longer has the reason `"sign"`. The key is decoded when the Layer is built, so signing an App JWT afterwards can only fail on a defect, and `appJwt` dies instead of failing. Delete any branch that matched `reason === "sign"`; an unusable key arrives as the Layer's `ConfigError`.

## 0.25.0 - 2026-12-08

### Added

- `GitHubApp.appId()` returns the configured App ID, so an application passes it to `upsertStickyComment`, `findLatestCheckRun` and `upsertCheckRun` without reading `GITHUB_APP_ID` itself.

### Breaking

- `githubApp()` decodes `GITHUB_APP_ID` as a positive integer, so text, zero or a negative value fails building the Layer with `Config.ConfigError` naming the variable, before any request. The App ID in `githubApp(config)` and `AppCredentials` is now a number: pass `appId: 123456` instead of `appId: "123456"`.

## 0.24.0 - 2026-12-08

### Breaking

- `read`, `write` and `graphql` from `@shivaedev/github/read.ts`, `write.ts` and `graphql.ts` are removed; the `GitHub` service's methods are the one way to call GitHub. Replace `read(path, Schema, limit)` with `github.read(path, limit).pipe(Effect.flatMap((response) => response.decode(Schema)))`, and do the same for `github.write(method, path, body, limit)` and `github.graphql(query, variables, options)`. Decode a 204 write with `Schema.Void`.
- `withInstallation` from `@shivaedev/github/withInstallation.ts` is removed. Select the client with `(yield* GitHubApp).installation(id, { scope })` and provide it as `GitHub` with `Effect.provideService(effect, GitHub, client)`.
- `listPages`, `listBounded`, `decodedPages` and `decodePages` (`decodePages.ts`) no longer take a number as their last argument. Pass `{ responseByteLimit }` instead.
- `renderRows`, `renderSections` (`markdownRows.ts`) and their `MarkdownBudgetTooSmall` error are removed. Join rendered rows yourself and bound the body where it is posted.
- `parseRepositoryAddress` (`repositoryAddress.ts`) and its `GitHubAddressInvalid` error are removed, with no replacement.
- `plainText` and `details` are removed from `markdown.ts`. `tableCell(text)` escapes text the same way, after flattening line endings and protecting pipes.

## 0.23.1 - 2026-12-08

### Changed

- Update `@shivaedev/service` from 0.9.3 to 0.10.0.

## 0.23.0 - 2026-12-08

### Added

- `@shivaedev/github/answerStrings.ts` exports the capped string Schemas the response Schemas use: `Login` (39 characters), `Word` (32), `Name` (255), `AuthoredName` (1024), `Url` (2048), `Sha` (64) and `Path` (4096). Reuse them in your own GitHub response Schemas. An application that decodes the collaborator-permission endpoint with its own capped Schema can call `GitHub.getCollaboratorPermission(owner, repo, username, byteLimit?)` instead.

### Changed

- starts its child processes through `@shivaedev/command`. A child that is neither given input nor run interactively finds stdin closed instead of an open pipe nobody writes to.

### Breaking

- GitHub response Schemas cap their strings, so an answer that decoded before now fails with `Schema.SchemaError` when one of these fields is over its cap:
  - `User`: `login` (39), `type` (32), `avatarUrl` and `htmlUrl` (2048).
  - `Issue`: label names (255), `htmlUrl` and `pullRequest.url` (2048), `createdAt`, `updatedAt` and `closedAt` (32), and its `user`.
  - `PullRequestFile`: `filename` and `previousFilename` (4096), `sha` (64) and `status` (32).
  - `CollaboratorPermission`: `permission` (32), `roleName` (255) and its `user`.
  - `Commit`, `CommitDetail` and `Comparison`: commit author and committer `name` and `email` (1024), commit, parent and tree SHAs (64), their URLs and `htmlUrl` (2048), commit dates (32), and their users and files.
  - `GitTree`: `sha` and entry SHAs (64), entry `path` (4096), entry `mode` (32) and its URLs (2048).
  - `CheckRun`: `name` (1024) and `detailsUrl` (2048).
  - `PullRequestComment`: the author's `login` (39) and `type` (32).
  - `GitHubApp.viewerRepositories`: the account login and repository owner logins (39), repository names (255), repository `htmlUrl` (2048) and the collaborator permission (32).
- One over-cap value fails the whole answer or list page. Issue and comment bodies, commit messages, patches and check-run output stay bounded only by the response byte limit. To migrate, handle `Schema.SchemaError` where an over-cap answer should be skipped, for example with `onDecodeError: "skip"` on a list.
- `exchangeTimeout` from `exchangeTimeout.ts` is removed; use `withinExchangeBudget` from `@shivaedev/http/withinExchangeBudget.ts`, with `DEFAULT_EXCHANGE_BUDGET` for the same thirty seconds.
- Token services take their secret one way, a Layer built from an Effect `Config` with the package's default variable. An application whose variable has another name passes a different `Config`.
  - `GitHubToken.fromEnv` → `GitHubToken.layer()`. Another variable: `GitHubToken.layer(Config.option(Config.Redacted("NAME")))`. A fixed token: `GitHubToken.layer(Config.succeed(Option.some(token)))`, anonymous: `Config.succeed(Option.none())`.
  - `GitHubToken.fromEnvOrCli` → `GitHubToken.layerOrCli()`, which takes the same optional `Config`.
  - `githubApp(credentials)` → `githubApp(Config.succeed(credentials))`.
- `githubAppFromEnv` → `githubApp()`, which reads the same variables by default.

## 0.22.0 - 2026-12-07

### Added

- `githubAppFromEnv` builds the `githubApp` Layer from `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY` (redacted) and an optional `GITHUB_APP_INSTALLATION_ID` through Effect Config. A missing App ID or key, or a non-integer installation ID, fails the Layer with `Config.ConfigError` before any request.
- `GitHubApp.installation(id, { scope })` and `withInstallation(id, effect, { scope })` return an installation client whose token is narrowed to the `permissions`, `repositories` or `repositoryIds` of the `InstallationScope`. Clients are cached per installation and scope, keep that scope when their token is exchanged again after expiry, and share the existing 100-client limit and 30-minute idle lifetime. Without a scope the client keeps the installation's full access, as before.

### Fixed

- An application graph that provides `GitHub.layer` beside `githubApp` no longer hands that memoized client to every installation. `withInstallation` and the App's own client now build their own `GitHub` service, so installation requests carry their installation token instead of the App JWT and no longer fail with 401.
- `githubAppFromEnv` refuses a `GITHUB_APP_INSTALLATION_ID` of zero or below as not configured before any request. Before, it exchanged tokens for an installation that cannot exist.

## 0.21.0 - 2026-12-07

### Added

- `verifyWebhook` is traced as `GitHub.verifyWebhook`, and a GitHub App installation-token exchange as `GitHub.installationToken`.

### Changed

- a 403 that is neither a permission refusal, a locked conversation nor a spent budget now fails as `RemoteForbidden` and still keeps GitHub's message excerpt.

### Fixed

- `createCheckRun`, `updateCheckRun`, `findLatestCheckRun` and `upsertStickyComment` encode the owner and repository into their own path segments, so an owner such as `acme/../evil` can no longer address another repository's API path.

## 0.20.6 - 2026-12-07

### Fixed

- A REST call that GitHub never answers, or whose body never arrives, now fails with `GitHubTransportError` after thirty seconds instead of waiting forever.

## 0.20.5 - 2026-12-07

### Changed

- Update `@shivaedev/errors` from 0.16.0 to 0.17.0.
- Update `@shivaedev/http` from 0.10.1 to 0.11.0.

## 0.20.4 - 2026-12-07

### Changed

- Update `@shivaedev/errors` from 0.15.1 to 0.16.0.
- Update `@shivaedev/http` from 0.10.0 to 0.10.1.

## 0.20.3 - 2026-12-07

### Changed

- Update `@shivaedev/http` from 0.9.4 to 0.10.0.

## 0.20.2 - 2026-12-06

### Changed

- Align published dependency requirements with the workspace.

## 0.20.1 - 2026-11-21

### Changed

- Update `@shivaedev/errors` from 0.14.1 to 0.15.0.
- Update `@shivaedev/http` from 0.9.2 to 0.9.3.

## 0.20.0 - 2026-11-21

### Added

- `GitHubAppError` carries GitHub's own `message` as the optional `detail` when GitHub refuses a token exchange or installation lookup with 401, or a token exchange for a suspended installation with 403. The message is redacted like every response excerpt, and the error message names the status and that detail, such as `GitHub refused the App request with HTTP 401: Bad credentials`. A revoked key and a refused JWT no longer both read as a bare 401.

### Fixed

- The GitHub App JWT now expires nine minutes after signing instead of ten. The old `exp` lay exactly at GitHub's documented ten-minute limit, so a host clock ahead of GitHub's put it past that limit; the JWT now ends a minute inside it, which keeps it within the rule while the host clock runs less than a minute ahead of GitHub's.

## 0.19.0 - 2026-11-21

### Breaking

- `verifyWebhook` checks the `X-Hub-Signature-256` tag with `Mac` from `effect/crypto` and now requires `Mac` in its Effect's type. Inside the application host nothing changes, because the host provides `NodeCrypto.layer`. Code that verifies outside a host, such as a script or a test without a story kit, provides `NodeCrypto.layerMac` from `@effect/platform-node/NodeCrypto`. An empty webhook secret now refuses every delivery with `GitHubWebhookSignatureError`.
- `githubApp` signs App JWTs with `Signature` from `effect/crypto`, so its Layer now requires `Signature`. Inside the application host nothing changes; elsewhere provide `NodeCrypto.layerSignature` from `@effect/platform-node/NodeCrypto`. The private key stays the PKCS#1 PEM GitHub issues, or the same key as PKCS#8.

## 0.18.0 - 2026-11-21

### Breaking

- import from `@shivaedev/github/githubClientsLayer.ts` instead of `@shivaedev/github/adapters/githubClientsLayer.ts`, which moved out of `adapters/`.
- import from `@shivaedev/github/manualRedirects.ts` instead of `@shivaedev/github/adapters/manualRedirects.ts`, which moved out of `adapters/`.
- import from `@shivaedev/github/mergeResponseHeaders.ts` instead of `@shivaedev/github/adapters/mergeResponseHeaders.ts`, which moved out of `adapters/`.
- import from `@shivaedev/github/pagination.ts` instead of `@shivaedev/github/adapters/pagination.ts`, which moved out of `adapters/`.
- import from `@shivaedev/github/resolveApiUrl.ts` instead of `@shivaedev/github/adapters/resolveApiUrl.ts`, which moved out of `adapters/`.

## 0.17.8 - 2026-11-20

### Changed

- Update `@shivaedev/errors` from 0.14.0 to 0.14.1.
- Update `@shivaedev/http` from 0.9.1 to 0.9.2.

## 0.17.7 - 2026-11-20

### Fixed

- a rate-limit reset header past the last date a `DateTime` holds no longer fails the request with a defect. The client records no budget from it, and a spent-budget refusal backs off as if no reset had been sent.

## 0.17.6 - 2026-11-20

### Changed

- Update `@shivaedev/errors` from 0.13.1 to 0.14.0.
- Update `@shivaedev/http` from 0.9.0 to 0.9.1.

## 0.17.5 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

## 0.17.4 - 2026-11-19

### Changed

- Update `@shivaedev/errors` from 0.12.0 to 0.13.0.

## 0.17.3 - 2026-11-11

### Changed

- Update `@shivaedev/errors` from 0.11.0 to 0.12.0.
- Update `@shivaedev/http` from 0.8.1 to 0.8.2.
- Update `@shivaedev/service` from 0.9.0 to 0.9.1.

## 0.17.2 - 2026-11-08

### Changed

- Update `@shivaedev/errors` from 0.10.1 to 0.11.0.

## 0.17.1 - 2026-11-08

### Changed

- Update `@shivaedev/service` from 0.8.2 to 0.9.0.

## 0.17.0 - 2026-11-07

### Breaking

- Replace `@shivaedev/github/list.ts` with `github.listPages(path, schema, options)` and flatten each page's `items` with `Stream.flatMap` when consuming individual items.
- Replace `@shivaedev/github/listPages.ts` with `github.listPages(path, schema, options)`.
- Replace `@shivaedev/github/listBounded.ts` with `github.listBounded(path, schema, pageCap, options)`.

## 0.16.0 - 2026-11-07

### Added

- Artifact extraction accepts an inclusive `entryLimit` (default 10,000), counting files and directories and refusing excess entries with `GitHubArtifactTooManyEntries` before reading their contents.

### Changed

- Include `@zip.js/zip.js` as a regular dependency for artifact extraction. Consumers may drop their own `@zip.js/zip.js` dependency if only the GitHub package needed it.

## 0.15.1 - 2026-11-07

### Changed

- Require Effect 4.1.1 and its matching platform packages.

## 0.15.0 - 2026-11-05

### Changed

- GitHub operations yield configuration, credentials and transport from their declared environment. Initializers retain only owned caches and rate-limit state; deferred pagination and token exchanges retain the bound environment through adapters.

### Breaking

- Import `GitHub` from `@shivaedev/github/github/service.ts` and `GitHubApp` from `@shivaedev/github/app/service.ts`. Provide `GitHub.layer` or `githubApp(credentials)` once; the App Layer supplies its installation-client provider. Direct `GitHubApp.layer` composition now requires `GitHubClients`. Import `ArtifactArchiveOptions` and `RepositoryListOptions` from their same-named modules.
- Replace dependency-capturing factories (`representations`, `repositoryReads`, `checkRuns`, `stickyComments`, `artifacts`, `initializeArtifacts`, `viewerRepositoryAccess` and `graphqlRequests`) and imports from `operations/` with the yielded `GitHub` or `GitHubApp` service's operations or the Schema-aware `read`, `write`, `list`, `listPages` and `graphql` helpers. Request and pagination helpers now take owned cache state instead of clients and config. Token layer construction lives at `adapters/appTokens.ts`.

## 0.14.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.13.1 - 2026-11-05

### Changed

- Update `@shivaedev/http` from 0.6.1 to 0.7.0.

## 0.13.0 - 2026-11-04

### Breaking

- `graphql()`, the service representation's `decode()` and `decodeGraphqlData()` now return `{ data, errors }`. Read the Schema-decoded answer from `result.data` and inspect `result.errors` for typed message entries; clean responses return an empty errors array. Partial data that matches the caller's Schema succeeds alongside errors. Use nullable fields in the Schema for inaccessible nodes. Errors with absent or null data still fail with `GitHubGraphqlError`. To retain strict rejection of every GraphQL error, fail with `new GitHubGraphqlError({ errors: result.errors })` when `result.errors.length > 0`. To reject errors before validating data, pass `Schema.Unknown`, reject the errors, then decode `result.data` with the application Schema.

## 0.12.1 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.12.0 - 2026-11-04

### Added

- GitHub GraphQL queries share REST authentication, quota observations, bounded responses and installation-token refresh. `graphql(query, variables, schema, options?)` from `@shivaedev/github/graphql.ts` decodes `data` with the caller's Schema and fails with `GitHubGraphqlError` when GitHub returns errors, including with partial data. `decodeGraphqlData` applies the same envelope decoding to responses supplied by an application's transport adapter.

### Breaking

- Import `read`, `write`, `list`, `listPages` and `listBounded` from their own modules, such as `@shivaedev/github/read.ts`, instead of `@shivaedev/github/GitHub.ts`. Import `withInstallation` from `@shivaedev/github/withInstallation.ts` instead of `@shivaedev/github/installationClients.ts`. Service definitions now list named operations with separate initializers; request, authentication and cache behavior stays the same.
- Import check-run schemas from `@shivaedev/github/checkRunSchemas.ts` instead of `@shivaedev/github/checkRuns.ts`, sticky-comment schemas from `@shivaedev/github/stickyCommentSchemas.ts` instead of `@shivaedev/github/stickyComments.ts`, and `GitHubAppCredentials` from `@shivaedev/github/GitHubAppCredentials.ts` instead of `@shivaedev/github/installationClients.ts`.
- Import `GitHubApp` from `@shivaedev/github/app/GitHub.ts` instead of `@shivaedev/github/installationClients.ts`.
- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.11.2 - 2026-11-04

### Changed

- Update `@shivaedev/errors` from 0.7.0 to 0.8.0.
- Update `@shivaedev/service` from 0.6.1 to 0.6.2.

## 0.11.1 - 2026-11-03

### Changed

- Update `@shivaedev/errors` from 0.6.0 to 0.7.0.

## 0.11.0 - 2026-11-03

### Added

- Add `details(summary, text)` to render raw text with escaped HTML and Markdown in both the summary and body.
- Add `renderSections` to share one UTF-8 byte budget across row lists, reserving headers and an `and N more` paragraph for each truncated section.
- Export `parseRepositoryAddress` from `repositoryAddress.ts`, returning an Effect `Result` with the address form, repository identity, a pull-request number when present, or a typed `GitHubAddressInvalid` failure.

### Fixed

- Preserve each pagination pacing callback's failure type through raw, decoded, bounded and repository lists.
- Keep cached pagination links when GitHub omits them from a 304 response, so repeated reads return every page.

### Breaking

- `renderRows` now returns `Result<string, MarkdownBudgetTooSmall>` instead of a string or a thrown `RangeError`. Match the native Effect `Result` with `Result.match`, or convert it with `Effect.fromResult`. Budget failures carry the requested `byteLimit`; import `MarkdownBudgetTooSmall` from `@shivaedev/github/errors.ts`.
- Initialize the low-level request cache with `yield* requests(rates)` instead of `requests(client, token, rates, refresh)`. Provide `HttpClient`, `GitHubToken` and, when needed, `TokenRefresh` through the Effect environment. The `GitHub` service API is unchanged.

## 0.10.0 - 2026-11-02

### Added

- Add typed, byte-capped issue, user, collaborator-permission, commit, comparison and tree reads, plus paged issue, pull-request-file and commit lists on the GitHub service.
- Let Schema-aware lists select arrays inside envelopes, pace each request and opt into skipping undecodable items. `listPages` reports decoded items and skipped counts for each page; `listBounded` includes the total `skipped` count alongside `items` and `truncated`. Existing numeric byte-limit arguments remain supported, and decoding still fails by default.
- `GitHubApp.viewerRepositories(account)` accepts a GitHub account ID or login and returns readable and administrable installed repositories, with access results cached for 60 seconds across at most 100 accounts.

### Fixed

- Preserve configured GitHub API path prefixes in representation reads, lists and writes, App installation discovery and token exchange, and artifact API requests. API origins without a path keep their existing behavior.
- Keep shared App clients independent of a single-installation Layer's repository and permission scope.

### Breaking

- `downloadArtifactArchive` now returns an array of `{ path, bytes }` files instead of raw ZIP bytes. Install the optional `@zip.js/zip.js` peer and consume these validated files instead of passing the result to an application ZIP reader. Extraction refuses unsafe paths, symlinks, duplicate paths and file/directory conflicts, with distinct typed errors. The default caps are 100 MiB of extracted contents and a per-entry compression ratio of 100:1; set `totalSizeLimit` and `compressionRatioLimit` to change them. The existing `byteLimit` still caps the downloaded ZIP.
- The low-level `artifacts` constructor now takes `(apiUrl, rates)` and returns an Effect. Yield it with `HttpClient`, `GitHubToken` and `TokenRefresh` provided instead of passing those services as arguments.

## 0.9.0 - 2026-11-02

### Added

- Send PUT and DELETE through the shared authenticated mutation path, omit absent request bodies, and decode bodyless 204 results as `void` by omitting the response schema or using `Schema.Void`.
- Find the latest commit check run by name, app ID, or both with `findLatestCheckRun`, and create or update it with `upsertCheckRun`. Check-run responses expose the app ID when present and recognize GitHub Actions-only read statuses.
- One `githubApp` Layer now provides `GitHubApp` and `withInstallation` to share clients across installations, with separate token refresh, conditional caches and rate-limit state. The cache holds at most 100 clients, evicts the least recently used client when full and replaces clients after 30 minutes idle.

### Fixed

- Installation lookups and token exchanges use the same rate-limit detection and retry deadlines as App and resource requests. Quota exhaustion returns typed `GitHubRateLimited`, and requests fail locally until its deadline instead of repeating authentication requests.
- Read HEAD responses and statuses 204, 205 and 304 as empty bytes or text; JSON decoding still rejects empty input.
- Limit encoded responses by bytes exposed by the native client stream, without comparing compressed Content-Length to decoded bytes. Fetch exposes decompressed bytes; Node's native HTTP transport exposes encoded bytes.
- Keep conditional response caches separate for requests with different query parameters. Refresh pagination Link metadata on 304 responses while reusing cached bodies and decoded values, so lists follow the current next page and stop when its Link disappears.
- Remove userinfo, query strings and fragments from status-error URLs.
- Keep pagination links on the request's origin.
- Release response bodies before returning status or body-size failures, and keep schema failures from holding HTTP connections.
- Release GitHub response bodies on rejection and before refreshing a rejected installation token, so repeated failures do not exhaust the connection pool.

### Breaking

- Effectful `GitHubToken` providers can now fail with `GitHubRateLimited` alongside `GitHubAppError`. Consumers handling authentication failures must also handle `GitHubRateLimited` and use its `retryAt` when scheduling another attempt.
- Bounded response readers reject NaN, infinite and negative limits with the typed `InvalidBodyLimit` error from `errors.ts`. Pass a finite nonnegative byte limit and handle the new failure in the error channel.
- GitHub methods using the bounded response reader also expose `InvalidBodyLimit` from `@shivaedev/http/errors.ts` for invalid byte limits. Supply finite nonnegative limits and handle that failure alongside existing response failures.
- `CreateCheckRun` requires a conclusion when `status` is `completed`, with validation before any request. Consumers creating completed runs must supply `conclusion`; use `queued` or `in_progress` when no conclusion is available.
- `CheckRunStatus` includes `waiting`, `requested` and `pending` from GitHub Actions responses. Consumers with exhaustive status handling must add these cases. GitHub App create and update inputs remain restricted to `queued`, `in_progress` and `completed`.
- Pagination rejects automatic fetch redirects so custom headers cannot reach another origin. Pass a direct same-origin page URL instead of a redirecting URL; links to later pages must also use direct URLs. Other fetch options in the current Effect context are preserved. Use a client without redirect-following middleware.
- GitHub listing methods inherit the redirect restriction. List the repository's current API path instead of an endpoint that redirects after a rename or transfer.

## 0.8.6 - 2026-11-01

### Fixed

- Quality reports HTTP error branches written with `HttpStatus.fromLiteral` outside configured HTTP edges, including comparisons, switch cases and status-list membership.
- GitHub App requests and artifact storage downloads use the shared HTTP status filter while retaining their GitHub error tags and reasons.
- Server OTLP exports use the shared HTTP status filter to reset warning suppression after success and report redacted collector failures.

## 0.8.5 - 2026-11-01

### Changed

- Update `@shivaedev/errors` from 0.4.0 to 0.4.1.

## 0.8.4 - 2026-10-31

### Changed

- Update `@shivaedev/errors` from 0.3.0 to 0.4.0.

## 0.8.3 - 2026-10-31

### Changed

- Update `@shivaedev/errors` from 0.2.0 to 0.3.0.

## 0.8.2 - 2026-10-31

### Changed

- Update `@shivaedev/errors` from 0.1.3 to 0.2.0.

## 0.8.1 - 2026-10-31

### Fixed

- Include `CHANGELOG.md` in published package contents so release notes are available in `node_modules`.
- Release checks reject published package `files` lists that omit `CHANGELOG.md`, naming the package and how to include it.

## 0.8.0 - 2026-10-30

### Added

- GitHub provides `GitHubToken.fromEnvOrCli`: resolve `GH_TOKEN`, then `GITHUB_TOKEN`, then `gh auth token` through Effect's child-process service. Authentication failures carry `GitHubTokenError` with string reasons and a non-enumerable cause.

### Fixed

- Fleet consumes the shared token provider and pr-watch's typed-failure metadata.
- GitHub transport and artifact failure mappings retain their original non-enumerable cause. Watcher response, state and outage failures retain their causes.

### Breaking

- Replace `GitHubAppError.stage` with string `reason` literals: `sign`, `encode`, `transport`, `status` and `response`. Migrate `stage === "sign"` handlers to `reason === "sign"`; replace `stage === "exchange"` handlers with the appropriate exchange reason. HTTP refusals retain `status`. Caught signing, encoding, transport and response failures retain their original non-enumerable `cause`; keep causes in trusted diagnostics because underlying requests can contain credentials.
- pr-watch preserves GitHub and HTTP errors in its failure channel. Match their original classes or tags instead of expecting every failure to be `WatchError`. Use `requestFailure` for display and retry metadata; it now returns metadata without replacing the error. `WatchError` requires a string `reason`; use `reason: "cooldown"` instead of `retryable: true` for a local cooldown.
- Replace the removed pr-watch `githubToken` Layer with `GitHubToken.fromEnvOrCli` from `@shivaedev/github/GitHubToken.ts`.
- The CLI uses Effect CLI and NodeRuntime. Signal interruption exits with 130 instead of 0; callers that treat interrupted watches as clean shutdowns must accept 130. Help and parse errors use Effect CLI's format. Replace `argumentsFor` and the static `help` export with `program` for CLI execution or `optionsFor` for validation of parsed settings. `program` now requires Effect CLI's standard environment services. `Watcher.poll` diagnostic callbacks now receive the original typed failure; use `requestFailure(failure).message` to render it. `confirmQueue(options, snapshot)` reads `GitHubHttp` from the Effect environment instead of a service parameter.
- Fleet PR watch streams also preserve these typed failures. Consumers that caught only `WatchError` must match the original GitHub or HTTP failure tags, or the existing authentication `ServiceUnavailable` tag.

## 0.7.2 - 2026-10-30

### Changed

- Require Effect 4.0.6 and align the Effect companion package peers and generated starter catalog to the same exact release. Install the 4.0.6 Effect stack together.

### Fixed

- Register hosted RPC cache-control handling through Effect 4.0.6's request-scoped pre-response API so responses keep `private, no-store`.
- Accept native RPC's `application/x-ndjson` media type while preserving `application/ndjson` callers at the transport guard.
- Keep subscriptions open after their HTTP request body completes; closing the socket still cancels them.

## 0.7.1 - 2026-10-29

### Changed

- Release with updated workspace dependencies.

## 0.7.0 - 2026-10-27

### Added

- Check-run creation and updates accept `detailsUrl`, and returned check runs decode the report link from `details_url`.
- List pages expose `hasNext`; `listBounded` returns decoded items and a `truncated` flag without fetching beyond its page cap.
- Call verifyWebhook without a Schema to verify a signature without decoding the body.

## 0.6.0 - 2026-10-27

### Changed

- Depend on `@shivaedev/http` and `@shivaedev/errors` instead of `@shivaedev/contract` and `@shivaedev/platform`. Artifact downloads read through the shared bounded body reader of `@shivaedev/http` and still fail with `GitHubArtifactTooLarge` over the caller's byte cap.

### Breaking

- Rename `@shivaedev/effect-github` to `@shivaedev/github`. Change dependency declarations and imports from `@shivaedev/effect-github/...` to `@shivaedev/github/...`; module paths inside the package are unchanged.

## 0.5.1 - 2026-10-26

### Changed

- Release with updated workspace dependencies.

## 0.5.0 - 2026-10-26

### Added

- Provide the shared expected failure schemas and `rejectedField` in `@shivaedev/effect-contract/errors/`, so browser-safe contract consumers can use them without depending on Platform. Tags, schema fields and RPC encoding remain the same.
- Authenticate App-level requests, including Schema-decoded `GET /app` and paginated `GET /app/installations`, with `githubApp({ appId, privateKey })`.
- Downscope installation tokens with `scope.repositoryIds`, `scope.repositories` and `scope.permissions`, including metadata-only access checks; omit the scope for full installation access.
- Refresh a cached installation token after a resource 401 and retry once, sharing replacement exchanges across concurrent requests and preserving a typed failure on a second 401.
- Download workflow-artifact ZIP archives with `GitHub.downloadArtifactArchive({ owner, repo, artifactId, byteLimit })`. The client reads GitHub's redirect explicitly, requests storage without GitHub credentials, and enforces the caller's byte cap while streaming. Missing or expired artifacts fail with `GitHubArtifactError`; oversized archives stop with `GitHubArtifactTooLarge`. This replaces application-owned redirect handling and archive byte limits.
- Match sticky comments with `appId` to require the marker at the start of the body, the matching `performed_via_github_app.id` and a bot author. Existing marker-inclusion and optional `author` login matching remain available.
- Classify GitHub's integration permission refusal as `GitHubPermissionDenied` and locked conversations as `GitHubConversationLocked`, each with the request path. Other 403s remain HTTP errors; primary and secondary rate limits retain precedence.
- Configure JSON response caps with `GitHubConfig.responseByteLimit` or a trailing byte-limit argument on `read`, `list` and `write`, including their representation methods. The default remains 1 MiB; larger comparisons and listings can allow 16 MiB while retaining streaming size enforcement, typed `ResponseBodyTooLarge` failures and Schema decoding.

### Fixed

- Refresh a rejected GitHub App installation token when downloading a workflow artifact archive and retry once, returning a typed failure on a second 401.

### Breaking

- Move all imports from `@shivaedev/platform/errors/taxonomy.ts` to `@shivaedev/effect-contract/errors/taxonomy.ts`, and from `@shivaedev/platform/errors/rejectedField.ts` to `@shivaedev/effect-contract/errors/rejectedField.ts`. The old modules are removed. Add a direct `@shivaedev/effect-contract` dependency if the consuming package does not already declare one. Admin, GitHub, Work Board and Work Fleet public failure types now refer to these shared classes.
- Generated apps use the new imports. The create-app updater applies the starter changes through its usual three-way patch; it does not rewrite imports in app-owned files. Replace both old import paths above in those files when upgrading existing apps.
- Permission and locked-conversation 403s now fail with the GitHub-specific errors instead of `RemoteHttpError`. Move handlers for those cases to `Effect.catchTag("GitHubPermissionDenied", ...)` and `Effect.catchTag("GitHubConversationLocked", ...)`; keep `RemoteHttpError` handling for other HTTP refusals.

## 0.4.4 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.4.3 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.4.2 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.4.1 - 2026-10-25

### Changed

- Release with updated workspace dependencies.

## 0.4.0 - 2026-10-25

### Added

- Render untrusted text as literal Markdown text, code spans and table cells, and build row reports within a UTF-8 byte budget with a count of omitted rows.

## 0.3.0 - 2026-10-25

### Added

- Upsert sticky pull-request comments by hidden marker across comment pages, optionally matching an author login.
- Create check runs for a head SHA and move them through in progress to completed with a conclusion and output through Schema-typed requests and responses.

## 0.2.0 - 2026-10-25

### Added

- Authenticate GitHub REST requests as an App installation with built-in RS256 signing, repository installation lookup, and cached installation tokens shared across concurrent requests until their refresh point.
- Verify webhook signatures against raw bytes with HMAC SHA-256 and a constant-time comparison before decoding the delivery with the caller's Schema. Signature and App authentication failures stay typed and exclude credentials from errors and telemetry.
- GitHub paged reads accept a caller policy before each request and expose the observed resource for a path.

### Breaking

- `GitHubToken` may now contain a lazy Effect as well as a static Option. Consumers reading the service directly must resolve it with `Effect.isEffect(value) ? yield* value : value` before inspecting the Option. Existing `Layer.succeed(GitHubToken)` providers and `GitHubToken.fromEnv` need no changes.

## 0.1.0 - 2026-10-25

### Added

- Share token-authenticated GitHub REST reads and JSON writes through an Effect service, with Schema decoding, lazy Link pagination, bounded bodies, ETag revalidation and per-resource rate-limit observations and UTC retry instants.
