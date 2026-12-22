# @shivaedev/github

GitHub integrations should share one client instead of repeating token headers, page loops and quota handling in every application. This package turns GitHub REST and GraphQL responses into Schema-decoded Effects and streams while keeping rate limits typed.

## One report on a pull request

A job that runs on every push should keep one comment up to date instead of adding another. Name the report with a marker: the first run posts the comment, and every later run edits it.

```ts
import { Effect } from "effect";
import { GitHub } from "@shivaedev/github/github/service.ts";

const report = Effect.gen(function* () {
	const github = yield* GitHub;
	return yield* github.upsertStickyComment({
		owner: "acme",
		repo: "widgets",
		number: 1,
		marker: "coverage",
		body: "Coverage: 90%",
	});
});
```

## Using the client

`GitHub` is an Effect service. Its Layer holds the cache of unchanged responses and the rate limits GitHub reported, so provide it once around the application or job. It needs an Effect `HttpClient` and a `GitHubToken`.

```ts
import { Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { GitHub } from "@shivaedev/github/github/service.ts";
import { GitHubToken } from "@shivaedev/github/GitHubToken.ts";

const client = GitHub.layer.pipe(Layer.provide(FetchHttpClient.layer), Layer.provide(GitHubToken.layer()));

await Effect.runPromise(report.pipe(Effect.provide(client)));
```

`GitHubToken.layer()` reads `GH_TOKEN`, then `GITHUB_TOKEN`, through Effect Config; if neither is set, requests are unauthenticated. An application whose variable has another name passes that `Config`, such as `GitHubToken.layer(Config.option(Config.Redacted("BOT_GITHUB_TOKEN")))`. To act as a GitHub App, provide [`githubApp`](#acting-as-a-github-app) instead.

`GitHubToken.layerOrCli()` also runs `gh auth token` when neither variable is set, for commands on a developer's machine. It needs Effect's `ChildProcessSpawner`, such as `NodeServices.layer` from `@effect/platform-node`, and fails with a typed `GitHubTokenError` when `gh` is missing or signed out.

The default base URL is `https://api.github.com`. For GitHub Enterprise, provide `GitHubConfig` from `@shivaedev/github/GitHubConfig.ts` with `{ apiUrl }`.

### Commenting on a pull request

`upsertStickyComment` prefixes the body with `<!-- marker -->`, searches the pull request's comments across all pages, and edits the first one that contains the marker anywhere. It creates a comment when none does.

Anyone can write that marker into a comment. A GitHub App passes its numeric `appId`, and the method then edits only a comment that the App itself wrote and that starts with the marker. `GitHubApp.appId()` returns the configured ID.

Test names and error messages in a report can come from anyone who opens a pull request. Render them with the helpers from `markdown.ts`: `codeSpan` puts text in a code span that no backtick in it can end, and `tableCell` does the same for a table cell, where it also protects pipes. Both flatten line endings, and nothing inside mentions a person or renders as HTML.

```ts
import { tableCell } from "@shivaedev/github/markdown.ts";

const rows = failures.map(({ name, error }) => `| ${tableCell(name)} | ${tableCell(error)} |`);
const summary = ["| Test | Error |", "| --- | --- |", ...rows].join("\n");
```

A token without permission and a locked conversation have their own errors in `@shivaedev/github/errors.ts`, each with the request `path`:

```ts
const publishReport = report.pipe(
	Effect.catchTag("GitHubPermissionDenied", ({ path }) => Effect.succeed({ published: false, reason: "permissions", path })),
	Effect.catchTag("GitHubConversationLocked", ({ path }) => Effect.succeed({ published: false, reason: "locked", path })),
);
```

### Reading and writing

`read(path)` and `write(method, path, body)` reach any REST endpoint and return a response whose `decode(schema)` gives the data. `list(path)` gives a Stream of such responses, one per page, and requests a page only when it is consumed. It fails with `PaginationLinkError` rather than follow a next link to another origin.

```ts
import { Effect, Schema, Stream } from "effect";
import { GitHub } from "@shivaedev/github/github/service.ts";

const Issue = Schema.Struct({ number: Schema.Number, title: Schema.String });
const issues = Effect.gen(function* () {
	const github = yield* GitHub;
	const issue = yield* github.read("/repos/acme/widgets/issues/1").pipe(Effect.flatMap((response) => response.decode(Issue)));
	const created = yield* github
		.write("POST", "/repos/acme/widgets/issues", { title: "A new issue" })
		.pipe(Effect.flatMap((response) => response.decode(Issue)));
	const pages = yield* github.list("/repos/acme/widgets/issues");
	const newest = yield* pages.pipe(
		Stream.mapEffect((page) => page.decode(Schema.Array(Issue))),
		Stream.flattenIterable,
		Stream.take(1),
		Stream.runCollect,
	);
	return { issue, created, newest };
});
```

`write` sends JSON with `POST`, `PATCH`, `PUT` or `DELETE`. Pass `undefined` for a request without a body, and decode a 204 response with `Schema.Void`. A repeated `read` or `list` asks GitHub whether the answer changed and reuses the decoded value when it did not.

`listBounded(path, itemSchema, pageCap, options?)` collects at most `pageCap` pages into `{ items, skipped, truncated }`; `truncated` says whether GitHub has more. `arrayKey` names the array inside an envelope. Decoding fails at the first invalid item unless `onDecodeError` is `"skip"`, which leaves invalid items out and counts them in `skipped`.

```ts
const Artifact = Schema.Struct({ id: Schema.Number, name: Schema.String });
const artifacts = Effect.flatMap(GitHub, (github) =>
	github.listBounded("/repos/acme/widgets/actions/artifacts", Artifact, 2, { arrayKey: "artifacts", onDecodeError: "skip" }),
);
```

`text(path, accept, byteLimit)` returns a body in a media type of your choice, such as a pull request with `application/vnd.github.diff`.

A caller that paces itself passes `beforeRequest` to `list` or in the options of `listBounded`. It receives the name of the rate limit before each page request, and its typed failure stops the list. `resource(path)` returns that name for a path.

#### Common repository reads

These methods come with their Schemas, from `@shivaedev/github/repositorySchemas.ts` and `@shivaedev/github/gitSchemas.ts`, with camelCase field names:

| Method                                                         | Result                                                             |
| -------------------------------------------------------------- | ------------------------------------------------------------------ |
| `getIssue(owner, repo, number, byteLimit?)`                    | `Issue`, including GitHub's optional `stateReason`                 |
| `getPullRequest(owner, repo, number, byteLimit?)`              | `PullRequest`, including `merged`, head and base refs and SHAs     |
| `getCollaboratorPermission(owner, repo, username, byteLimit?)` | `CollaboratorPermission`                                           |
| `getCommit(owner, repo, ref, byteLimit?)`                      | `CommitDetail`, including stats and optional files                 |
| `compareCommits(owner, repo, base, head, byteLimit?)`          | `Comparison`, including commits, optional files and `totalCommits` |
| `getTree(owner, repo, ref, options?)`                          | `GitTree`, including GitHub's `truncated` flag                     |
| `listIssues(owner, repo, options?)`                            | Stream of pages of issues                                          |
| `listPullRequestFiles(owner, repo, number, options?)`          | Stream of pages of files                                           |
| `listCommits(owner, repo, options?)`                           | Stream of pages of commits                                         |

Each page of a list is `{ items, skipped, hasNext }`. The lists take the options of `listBounded` and `query` for GitHub's filters, such as issue `state` or commit `sha`. `getTree` takes `recursive`. While a pull request is open, `mergeCommitSha` can hold GitHub's test merge, so read `merged` to know whether it merged. GitHub limits how many commits and files one comparison returns; compare `totalCommits` with what you received.

#### GraphQL

`graphql(query, variables, options?)` returns a response whose `decode(dataSchema)` gives `{ data, errors }`. Partial data succeeds when it matches your Schema, so describe nodes that may be inaccessible as nullable. Errors without data fail with `GitHubGraphqlError`.

```ts
const Viewer = Schema.Struct({ viewer: Schema.Struct({ login: Schema.String }) });
const viewer = Effect.flatMap(GitHub, (github) => github.graphql("query { viewer { login } }", {})).pipe(
	Effect.flatMap((response) => response.decode(Viewer)),
);
```

`decodeGraphqlData(body, dataSchema)` from `graphqlRequests.ts` gives the same result for a body received another way.

#### Response size

A JSON response may hold 1 MiB; a larger one fails with `ResponseBodyTooLarge` while it is read. Set `GitHubConfig.responseByteLimit` for a whole client, or cap one request: `read`, `write` and `list` take a trailing byte limit, and the other methods take a `byteLimit` argument or a `responseByteLimit` option. A list's limit applies to each page.

### Acting as a GitHub App

`githubApp()` provides the token of a GitHub App. It reads `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY` and an optional `GITHUB_APP_INSTALLATION_ID`. With an installation ID the client acts as that installation. Without one it signs App JWTs, for App-level requests such as `/app/installations`. Pass a `Config` to read the credentials from somewhere else.

```ts
import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import { Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { GitHub } from "@shivaedev/github/github/service.ts";
import { githubApp } from "@shivaedev/github/githubApp.ts";

const appClient = GitHub.layer.pipe(Layer.provide(githubApp()), Layer.provide(FetchHttpClient.layer), Layer.provide(NodeCrypto.layerSignature));
```

Inside the application host, `Signature` is already provided. The private key is the PEM file that GitHub issues, or the same key as PKCS#8. A missing setting or a key that cannot be used fails while the Layer is built with a `Config.ConfigError` that names the variable, so an application that started has a usable key.

An installation token is fetched on the first request, shared by concurrent requests, and renewed five minutes before it ends. When GitHub answers 401, the client exchanges a new token and tries once more; a second 401 fails with `RemoteUnauthorized`. GitHub refuses an App JWT when the host's clock runs a minute or more ahead of GitHub's.

Pass a `scope` with the installation ID to ask for less than the installation's full access: `permissions` maps GitHub permission names to `"read"`, `"write"` or `"admin"`, and `repositories` or `repositoryIds` names the repositories.

#### Many installations

`githubApp` also provides `GitHubApp`, whose `installation(id, { scope }?)` returns a `GitHub` client for one installation:

```ts
import { Effect, Schema } from "effect";
import { GitHubApp } from "@shivaedev/github/app/service.ts";

const Repositories = Schema.Struct({ repositories: Schema.Array(Schema.Struct({ id: Schema.Number, name: Schema.String })) });
const repositories = (installationId: number) =>
	Effect.gen(function* () {
		const github = yield* (yield* GitHubApp).installation(installationId);
		const response = yield* github.read("/installation/repositories");
		return yield* response.decode(Repositories);
	});
```

Each installation and scope has its own token, cached responses and rate limits, so neither data nor trouble crosses from one to another. The App keeps the 100 most recently used clients, each for 30 idle minutes. Call `installation` for each operation instead of keeping its client.

#### When GitHub refuses the App

A token exchange that fails gives `GitHubAppError` from `errors.ts`, or `GitHubRateLimited` when GitHub limits it. Its `reason` is `"status"` (GitHub refused), `"transport"`, `"response"` (unreadable answer) or `"encode"` (unusable scope). A refusal carries `status` and GitHub's own message as `detail`, such as `Bad credentials` or `This installation has been suspended`. The `cause` stays out of JSON, but it can hold credentials, so keep it in trusted diagnostics.

### Downloading workflow artifacts

`downloadArtifactArchive` downloads an artifact and unpacks it in memory into `{ path, bytes }` files, with relative POSIX paths. GitHub's token never reaches the storage host that GitHub redirects to. `FetchHttpClient` works as it is; another HTTP client must not follow redirects by itself.

```ts
const files = Effect.flatMap(GitHub, (github) =>
	github.downloadArtifactArchive({
		owner: "acme",
		repo: "widgets",
		artifactId: 7,
		byteLimit: 10 * 1024 * 1024,
	}),
);
```

`byteLimit` caps the download and fails with `GitHubArtifactTooLarge`. `totalSizeLimit` caps the unpacked files together and defaults to 100 MiB. A missing (404) or expired (410) artifact fails with `GitHubArtifactError` and its `status`.

Whoever can open a pull request can often choose what an artifact contains. Every entry is checked before the first one is unpacked, and an archive with one bad entry gives no files at all. The errors come from `artifactErrors.ts`:

| Error                             | Refusal                                                                                       |
| --------------------------------- | --------------------------------------------------------------------------------------------- |
| `GitHubArtifactPathTraversal`     | A path that is absolute, climbs out, or holds a drive, backslash, colon, NUL or empty segment |
| `GitHubArtifactSymlink`           | A symbolic link                                                                               |
| `GitHubArtifactDuplicateEntry`    | The same path twice, or a file where a folder is                                              |
| `GitHubArtifactCompressionRatio`  | An entry that unpacks to more than 100 times its compressed size                              |
| `GitHubArtifactExtractedTooLarge` | Unpacked files over `totalSizeLimit`                                                          |
| `GitHubArtifactTooManyEntries`    | More than 10,000 files and folders                                                            |
| `GitHubArtifactExtractionError`   | A malformed ZIP, or an entry that unpacks to more than it declares                            |

### Verifying webhooks

To receive deliveries through the application host with receipts, deduplication and jobs, use [`@shivaedev/webhooks`](https://github.com/ShivaeDev/platform/tree/main/packages/webhooks#readme). This package only verifies the signature.

Pass the raw request bytes and the `X-Hub-Signature-256` header to `verifyWebhook`. It checks the signature before it decodes the body with your Schema; without a Schema it only verifies. A missing or wrong signature fails with `GitHubWebhookSignatureError`.

```ts
import { Redacted, Schema } from "effect";
import { verifyWebhook } from "@shivaedev/github/verifyWebhook.ts";

const WorkflowRun = Schema.Struct({ action: Schema.String, workflow_run: Schema.Struct({ id: Schema.Number }) });
const receiveWorkflowRun = (rawBody: Uint8Array, signature: string | undefined, secret: Redacted.Redacted<string>) =>
	verifyWebhook(rawBody, signature, secret, WorkflowRun);
```

Keep the body bytes as received: parsing and writing JSON again changes what was signed. The Effect needs `Mac`, which the application host provides; elsewhere, provide `NodeCrypto.layerMac`.

### Rate limits and failures

A primary or secondary rate limit fails with `GitHubRateLimited` from `errors.ts`, whose `retryAt` is a `DateTime` a job scheduler can use. Until then, requests to the same limit fail without reaching GitHub. Core, search and GraphQL limits stay separate. `observations()` returns the latest `limit`, `remaining`, `used` and `reset` of each.

Other HTTP failures are the typed errors of `@shivaedev/http/errors.ts`, such as `RemoteNotFound` and `RemoteUnauthorized`. Data that does not match your Schema fails with `Schema.SchemaError`. A connection failure, or an answer that is not complete after thirty seconds, fails with `GitHubTransportError`.

Serialized failures, logs and spans hold no credentials and no query strings.

### Install and limits

```sh
pnpm add @shivaedev/github effect
```

`effect` is a peer dependency, and the package needs Node.js 24 or later. Scheduling, retries beyond the single token renewal, and application policy stay with the caller.
