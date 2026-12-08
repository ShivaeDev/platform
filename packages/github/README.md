# @shivaedev/github

GitHub integrations should share one client instead of repeating token headers, page loops and quota handling in every application. This package turns GitHub REST and GraphQL responses into Schema-decoded Effects and streams while keeping rate limits typed.

## Read GitHub with less application code

Describe the response you need and read it. Unchanged responses reuse their decoded value after ETag revalidation; paged lists fetch as you consume them.

```ts
import { Schema } from "effect";
import { read } from "@shivaedev/github/read.ts";

const Repository = Schema.Struct({ name: Schema.String });
const repository = read("/repos/acme/widgets", Repository);
```

## Using the client

`parseRepositoryAddress` from `@shivaedev/github/repositoryAddress.ts` parses repository shorthand (`owner/name` or `github:owner/name`), GitHub HTTP(S), Git, SCP-style SSH and `ssh://git@github.com/` remotes, including `git+` prefixes and `.git` suffixes. It trims surrounding whitespace and returns an Effect `Result` containing `{ kind, owner, name, repository, number }`. `kind` distinguishes `remote`, `shorthand` and `pull-request`, so a Git remote reader can reject shorthand that Git treats as a local path. `repository` is `owner/name`; `number` is undefined for repositories and a positive safe integer for canonical `https://github.com/owner/name/pull/number` addresses. Unsupported hosts, malformed addresses and invalid PR numbers return the string-tagged `GitHubAddressInvalid` error from `@shivaedev/github/errors.ts`. PR subpages, queries and fragments are rejected.

`GitHub` is a native Context service declared with `defineService`. Its Layer owns the conditional response cache and resource observations. Operations yield transport, token, refresh hook and configuration from their declared environment; initializer state contains only owned caches and quota state. Paginated streams keep that bound environment when consumed later. Provide an Effect `HttpClient` and a `GitHubToken` once, then use the Schema-aware `read`, `listPages` and `write` operations. Schema decoding services remain visible in their requirements.

```ts
import { Effect, Layer, Schema, Stream } from "effect";
import { FetchHttpClient } from "effect/http";
import { GitHub } from "@shivaedev/github/github/service.ts";
import { read } from "@shivaedev/github/read.ts";
import { write } from "@shivaedev/github/write.ts";
import { GitHubToken } from "@shivaedev/github/GitHubToken.ts";

const github = GitHub.layer.pipe(Layer.provide(FetchHttpClient.layer), Layer.provide(GitHubToken.layer()));
const Issue = Schema.Struct({ number: Schema.Number, title: Schema.String });
const program = Effect.gen(function* () {
	const github = yield* GitHub;
	const issue = yield* read("/repos/acme/widgets/issues/1", Issue);
	const pages = yield* github.listPages("/repos/acme/widgets/issues", Issue);
	const first = yield* pages.pipe(
		Stream.flatMap((page) => Stream.fromIterable(page.items)),
		Stream.take(1),
		Stream.runCollect,
	);
	const created = yield* write("POST", "/repos/acme/widgets/issues", { title: "A new issue" }, Issue);
	return { issue, first, created };
});

await Effect.runPromise(program.pipe(Effect.provide(github)));
```

`GitHubToken.layer()` is the one way to provide the token. By default it reads `GH_TOKEN`, then `GITHUB_TOKEN`, through Effect Config, and if neither is set, requests are unauthenticated. An application whose variable has another name passes that `Config`, such as `GitHubToken.layer(Config.option(Config.Redacted("BOT_GITHUB_TOKEN")))`; a fixed token is `Config.succeed(Option.some(Redacted.make(token)))`, and anonymous access is `Config.succeed(Option.none())`. Requests send `Accept: application/vnd.github+json` and `X-GitHub-Api-Version: 2022-11-28`.

`GitHubToken.layerOrCli()` takes the same `Config` and default, then runs `gh auth token` through [`@shivaedev/command`](https://github.com/ShivaeDev/platform/tree/main/packages/command#readme) when neither variable is set. Provide Effect's `ChildProcessSpawner`, such as `NodeServices.layer` from `@effect/platform-node`, with this Layer. Authentication failure is a typed `GitHubTokenError` with a string `reason` (`config`, `command` or `refused`) and a non-enumerable `cause`.

The default base URL is `https://api.github.com`. Provide `GitHubConfig` from `@shivaedev/github/GitHubConfig.ts` with `{ apiUrl }` for another GitHub API endpoint.

`graphql(query, variables, schema, options?)` from `@shivaedev/github/graphql.ts` returns `{ data, errors }`: Schema-decoded `data` together with typed `{ message: string }` error entries. Clean responses have an empty `errors` array. Partial data succeeds when it matches the caller's Schema; describe inaccessible nodes with nullable fields. Errors with absent or null data fail with `GitHubGraphqlError` from `errors.ts`; its `errors` carry the messages and its `message` joins them with semicolons. Invalid data fails with `Schema.SchemaError`, and decoding services stay in the caller's requirements.

GraphQL shares REST authentication, quota observations, bounded responses and the single installation-token refresh. The configured API base selects `/graphql`, or `/api/graphql` for an Enterprise `/api/v3` base, with either trailing-slash form supported.

```ts
import { graphql } from "@shivaedev/github/graphql.ts";

const Viewer = Schema.Struct({ viewer: Schema.Struct({ login: Schema.String }) });
const viewer = graphql("query { viewer { login } }", {}, Viewer);
```

The service's `graphql(query, variables, options?)` returns a representation with `decode(dataSchema)`. Both it and `decodeGraphqlData(body, dataSchema)` from `graphqlRequests.ts` return the same `{ data, errors }` result as the helper. The Schema describes `data` directly, without the envelope. `GraphqlOptions` from `graphqlRequests.ts` accepts `responseByteLimit` for a per-request cap and `apiUrl` to override the configured REST base for that call. GraphQL and REST core quotas stay separate. The representation also exposes the raw JSON `body` for transport adapters.

`read(path, schema)` decodes a JSON response. The service's `listPages(path, itemSchema, options?)` returns decoded pages across GitHub's Link pages, and stops fetching when consumption stops. Use `listBounded(path, itemSchema, pageCap, options?)` to collect a prefix within a page cap. `write(method, path, body, schema)` sends JSON with `POST`, `PATCH`, `PUT` or `DELETE` and decodes its response. Pass `undefined` for a bodyless request. For a 204 response, omit the schema to receive `void`, or pass `Schema.Void` explicitly; the service representation also supports `decode(Schema.Void)`. These mutations share authentication, quota observations and the single installation-token refresh. JSON response bodies default to a 1 MiB cap. Set `GitHubConfig.responseByteLimit` once for a client or pass a trailing byte-limit argument to the service operation for one request. The cap applies to each list page and is enforced while reading, before Schema decoding; exceeding it fails with typed `ResponseBodyTooLarge` without buffering the complete body. The conditional cache holds up to 1000 representations and keeps decoded values separate for each Schema.

For large comparisons and listings, allow up to 16 MiB through the same bounded, Schema-decoded path instead of maintaining a separate fetch, body reader and decoder in the application.

```ts
import { GitHubConfig } from "@shivaedev/github/GitHubConfig.ts";

const largeGithub = GitHub.layer.pipe(
	Layer.provide(FetchHttpClient.layer),
	Layer.provide(GitHubToken.layer()),
	Layer.provide(
		Layer.succeed(GitHubConfig)({
			apiUrl: "https://api.github.com",
			responseByteLimit: 16 * 1024 * 1024,
		}),
	),
);
const Comparison = Schema.Struct({ total_commits: Schema.Number });
const comparison = read("/repos/acme/widgets/compare/main...feature", Comparison, 16 * 1024 * 1024);
```

`largeGithub` raises the client default; the final argument on `comparison` overrides the cap for that request, including when using a client with the default cap. A per-request cap can also lower the client default.

For diff text and other raw bodies, obtain the service and call `text(path, accept, byteLimit)` or `bytes(path, accept, byteLimit)`. Both bound the body before returning it and use your chosen media type.

```ts
const diff = Effect.gen(function* () {
	const github = yield* GitHub;
	return yield* github.text("/repos/acme/widgets/pulls/1", "application/vnd.github.diff", 256 * 1024);
});
```

The service's `read(path)` and `write(method, path, body)` return a representation with a generic `decode(schema)` method. Its `list(path)` returns an Effect containing a Stream of page representations. These methods accept the same trailing byte limit: `read(path, byteLimit)`, `write(method, path, body, byteLimit)` and `list(path, beforeRequest, byteLimit)`; pass `undefined` for `beforeRequest` when no pacing callback is needed. Each page representation exposes `hasNext`, which reports whether its Link header names a next page without fetching it. A caller with a pacing policy can pass `github.list(path, beforeRequest)`: the callback receives the resource name before each page request, and its typed failure stops the stream. `github.resource(path)` returns the observed resource for that path, defaulting to core or search before the first response.

Use the service's `listBounded(path, itemSchema, pageCap, options?)` to collect a prefix within a positive page cap. It returns `{ items, skipped, truncated }`; `truncated` is true exactly when the last fetched page names a next page. It never requests or decodes a page beyond the cap, and uses the same pagination and per-page byte limits as `list`.

```ts
const issues = Effect.flatMap(GitHub, (github) => github.listBounded("/repos/acme/widgets/issues", Issue, 2));
```

### Enveloped lists and partial decoding

`listPages` and `listBounded` accept either a numeric byte cap or a `ListOptions` object (from `@shivaedev/github/pagedLists.ts`) as their last argument. Set `arrayKey` to read an array inside an envelope, such as `check_runs` or `artifacts`. The options also accept `responseByteLimit` and the `beforeRequest` pacing callback. Item Schemas retain their decoding service requirements.

```ts
const checks = Effect.flatMap(GitHub, (github) =>
	github.listBounded("/repos/acme/widgets/commits/main/check-runs", CheckRun, 2, {
		arrayKey: "check_runs",
		onDecodeError: "skip",
		responseByteLimit: 2 * 1024 * 1024,
	}),
);
```

Import `CheckRun` from `@shivaedev/github/checkRunSchemas.ts`. Decoding fails at the first invalid item by default. With `onDecodeError: "skip"`, valid items keep their order and `skipped` counts rejected items across the fetched pages. Invalid JSON, a missing envelope key, a non-array value, HTTP failures and byte-limit failures still fail the read. A page containing only rejected items still follows its next Link. The page cap counts fetched pages, including empty pages, and never counts pages beyond the cap.

`listPages(path, itemSchema, options?)` returns an Effect containing a Stream of `{ items, skipped, hasNext }` pages for consumers that need streaming counts. Flatten decoded items with `Stream.flatMap((page) => Stream.fromIterable(page.items))`. Both list operations fetch only while consumed.

### Daily repository reads

The `GitHub` service includes Schema-decoded reads for common repository work:

| Method                                                         | Result                                                             |
| -------------------------------------------------------------- | ------------------------------------------------------------------ |
| `getIssue(owner, repo, number, byteLimit?)`                    | `Issue`                                                            |
| `getUser(username, byteLimit?)`                                | `User`                                                             |
| `getCollaboratorPermission(owner, repo, username, byteLimit?)` | `CollaboratorPermission`                                           |
| `getCommit(owner, repo, ref, byteLimit?)`                      | `CommitDetail`, including stats and optional files                 |
| `compareCommits(owner, repo, base, head, byteLimit?)`          | `Comparison`, including commits, optional files and `totalCommits` |
| `getTree(owner, repo, ref, options?)`                          | `GitTree`, including GitHub's `truncated` flag                     |
| `listIssues(owner, repo, options?)`                            | Effect containing a Stream of decoded issue pages                  |
| `listPullRequestFiles(owner, repo, number, options?)`          | Effect containing a Stream of decoded file pages                   |
| `listCommits(owner, repo, options?)`                           | Effect containing a Stream of decoded commit pages                 |

The Schemas live in `@shivaedev/github/repositorySchemas.ts` and `@shivaedev/github/gitSchemas.ts`. Results use camelCase field names. Commit authors can be null, file patches can be absent for binary files, and renamed files expose `previousFilename`. GitHub answers are hostile input, so the response Schemas cap their strings with the Schemas in `@shivaedev/github/answerStrings.ts`: `Login` (39 characters) for user and repository-owner logins; `Word` (32) for permissions, user types, file statuses, tree modes and timestamps; `Name` (255) for role, label and repository names; `AuthoredName` (1024) for commit author and committer names and emails and check-run names, which forks and workflows choose; `Url` (2048) for URLs, including a check run's `detailsUrl`; `Sha` (64) for commit, tree and file SHAs; and `Path` (4096) for file names and tree paths. These caps apply to `User`, `Issue`, `PullRequestFile`, `CollaboratorPermission`, `Commit`, `CommitDetail`, `Comparison`, `GitTree`, `CheckRun`, `PullRequestComment` and the answers `GitHubApp.viewerRepositories` reads. An answer with one value over a cap fails with `Schema.SchemaError`, and a list page fails with it. Issue and comment bodies, commit messages, patches and check-run output stay bounded only by the response byte limit.

```ts
const review = Effect.gen(function* () {
	const github = yield* GitHub;
	const issue = yield* github.getIssue("acme", "widgets", 3);
	const pages = yield* github.listPullRequestFiles("acme", "widgets", 3, { responseByteLimit: 2 * 1024 * 1024 });
	const files = yield* pages.pipe(
		Stream.flatMap((page) => Stream.fromIterable(page.items)),
		Stream.runCollect,
	);
	return { issue, files };
});
```

These reads share the client's authentication, conditional representations and body caps. List options accept `query` for GitHub filters such as issue `state` or commit `sha`, along with the decoding and pacing options above. Lists request `per_page=100` unless overridden in `query`. Tree options accept `recursive` and `responseByteLimit`. Refs containing slashes are encoded as path segments. Compare and single-commit reads return one GitHub response; use `totalCommits` and GitHub's endpoint limits when choosing whether the response is sufficient for your application.

### Acting as a GitHub App

Provide `githubApp(config)` as the `GitHubToken` Layer. Its `Config` yields the credentials. With just the App ID and a PEM private key wrapped in `Redacted`, the client signs App JWTs for App-level requests. Add an installation ID for installation requests. Both use the same Schema-aware `read` and paginated `list` functions.

The Layer signs with `Signature` from `effect/crypto`, so it requires that service. The application host provides it through `NodeCrypto.layer`; elsewhere, such as a CLI or script, provide `NodeCrypto.layerSignature` from `@effect/platform-node/NodeCrypto`. The private key is the PKCS#1 PEM that GitHub issues, or the same key as PKCS#8.

`githubApp()` without a `Config` reads `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY` as a redacted value, and an optional positive integer `GITHUB_APP_INSTALLATION_ID` through Effect Config. Without an installation ID it signs App JWTs for App-level requests. When the App ID or key is missing or empty, or the installation ID is not a positive integer, building the Layer fails with `Config.ConfigError` naming the variable, before any request.

```ts
import { Config, Layer, Redacted, Schema, Stream } from "effect";
import { FetchHttpClient } from "effect/http";
import { GitHub } from "@shivaedev/github/github/service.ts";
import { read } from "@shivaedev/github/read.ts";
import { githubApp } from "@shivaedev/github/githubApp.ts";

const clients = (privateKey: Redacted.Redacted<string>) => {
	const credentials = { appId: "123456", privateKey };
	const client = (auth: ReturnType<typeof githubApp>) => GitHub.layer.pipe(Layer.provide(auth), Layer.provide(FetchHttpClient.layer));
	return {
		app: client(githubApp(Config.succeed(credentials))),
		background: client(githubApp(Config.succeed({ ...credentials, installationId: 7 }))),
		accessCheck: client(
			githubApp(
				Config.succeed({
					...credentials,
					installationId: 7,
					scope: { repositoryIds: [42], permissions: { metadata: "read" } },
				}),
			),
		),
	};
};
const appInfo = read("/app", Schema.Struct({ id: Schema.Number, slug: Schema.String }));
const installations = Effect.gen(function* () {
	const github = yield* GitHub;
	const pages = yield* github.listPages("/app/installations", Schema.Struct({ id: Schema.Number }));
	return yield* pages.pipe(
		Stream.flatMap((page) => Stream.fromIterable(page.items)),
		Stream.runCollect,
	);
});
const repository = read("/repos/acme/widgets", Schema.Struct({ id: Schema.Number, name: Schema.String }));
```

Provide `clients(privateKey).app` to `appInfo` or `installations`, and `.accessCheck` to `repository`, using `Effect.provide`. The `.background` client receives a full installation token. These Layers replace application-written JWT signing, installation-token exchanges, expiry timers and the resource-401 refresh wrapper; provide the client Layer once around the application or job for each installation and scope to share its token cache.

A single `githubApp(config)` Layer also provides `GitHubApp`, whose `installation(id)` method returns a cached `GitHub` client. Use `withInstallation` to run the usual GitHub operations for a selected installation without maintaining client Layers in the application:

```ts
import { Config, Effect, Layer, Redacted, Schema } from "effect";
import { FetchHttpClient } from "effect/http";
import { read } from "@shivaedev/github/read.ts";
import { githubApp } from "@shivaedev/github/githubApp.ts";
import { withInstallation } from "@shivaedev/github/withInstallation.ts";

const app = (privateKey: Redacted.Redacted<string>) =>
	githubApp(Config.succeed({ appId: "123456", privateKey })).pipe(Layer.provide(FetchHttpClient.layer));
const Repositories = Schema.Struct({ repositories: Schema.Array(Schema.Struct({ id: Schema.Number, name: Schema.String })) });
const repositories = read("/installation/repositories", Repositories);
const bothInstallations = Effect.all([withInstallation(7, repositories), withInstallation(8, repositories)]);
```

Provide `app(privateKey)` once around `bothInstallations` or the application. `githubApp` supplies the `GitHubClients` provider required by `GitHubApp.layer`; consumers do not assemble installation-client Layers themselves. Each installation has its own full-access token, conditional representations and rate-limit state. A 401 refreshes only that installation's rejected token; a rate limit blocks only that installation's resource. Existing scoped single-installation Layers remain available for access checks.

The shared cache holds at most 100 installation clients and evicts the least recently used client when full. Selecting a client renews its 30-minute idle lifetime; a client idle for that interval is replaced on its next selection. Expiry is lazy, with no background timer. Eviction discards the client's token and request state, and its next request exchanges a new token. Keep operations inside `withInstallation` so each selection uses the cache's current client.

To narrow an installation's token, pass a scope: `withInstallation(7, repositories, { scope: { permissions: { contents: "read" }, repositories: ["widgets"] } })`, or `GitHubApp.installation(7, { scope })`. The scope takes the same `permissions`, `repositories` and `repositoryIds` as the single-installation Layer below and goes into the token exchange's request body. Clients are cached per installation and scope, so a full-access client and each scoped client of one installation keep separate tokens, conditional representations and rate-limit state; a scope written with its keys or repositories in another order selects the same client. A scoped client's token is exchanged again with the same scope when it expires. Scoped clients share the 100-client limit and 30-minute idle lifetime above.

### Repositories visible to an account

Pass the target GitHub account to `GitHubApp.viewerRepositories(account)`. A number is a GitHub account ID; a string is a login. Provide the same `githubApp(config)` Layer as above. The account is the target of the lookup, not the acting caller. The package has no dependency on your session or identity service.

```ts
import { Effect } from "effect";
import { GitHubApp } from "@shivaedev/github/app/service.ts";

const access = Effect.gen(function* () {
	const app = yield* GitHubApp;
	return yield* app.viewerRepositories(12345);
});
```

The result contains `readable` and `administrable` arrays. Each entry has `id`, `name`, `owner.login`, `htmlUrl`, `private` and `installationId`. Only repositories installed for this App are included, across all installation and repository pages. Public repositories are readable even without a collaborator grant. Private repositories require GitHub's `read`, `triage`, `write`, `maintain` or `admin` permission; only `admin` grants administration. A permission lookup returning 404 means no collaborator grant. Other lookup failures fail the operation instead of returning partial access. The App needs repository Metadata read permission for these lookups.

Successful results are cached for 60 seconds, across at most 100 account keys, evicting the least recently used key when full. Login casing shares a key. Reads do not extend the lifetime. After expiry, the next call revalidates installation lists, repository lists and permissions, so revoked access, changed roles and removed repositories remain cached for at most that interval. Failed lookups are immediately eligible for another attempt. These are cached observations of GitHub access; the application chooses its authorization policy.

`scope` accepts `repositoryIds` or `repositories` (repository names), and a `permissions` record of GitHub permission names to `"read"`, `"write"` or `"admin"`. Omit `scope` for the installation's full access. Explicit `{ permissions: { metadata: "read" } }` requests a metadata-only token for access checks. GitHub decides whether the requested scope is allowed.

Alternatively, pass `{ appId, privateKey, owner: "acme", repository: "widgets", scope? }`. The Layer resolves the installation through `GET /repos/{owner}/{repo}/installation` before exchanging the App JWT for an installation token. The RS256 JWT carries the App ID as `iss`, `iat` 60 seconds before the current time, and `exp` nine minutes after the current time, a ten-minute window that ends a minute inside GitHub's documented limit. GitHub's documentation allows an `exp` no more than ten minutes into the future and recommends an `iat` in the past against clock drift; under that rule the JWT stays valid while the host clock runs less than a minute ahead of GitHub's or less than nine minutes behind it.

`GitHubToken` accepts a static Option or a lazy Effect returning one; the client resolves it on each request. Code that reads the service directly must evaluate an Effect value before inspecting the Option, using `Effect.isEffect(value) ? yield* value : value`.

An installation token is fetched on the first request and reused until five minutes before `expires_at`, using Effect's Clock. Concurrent requests through the same Layer share the in-flight exchange, including at refresh. A resource 401 invalidates only the rejected cached token and retries once with a newly exchanged token; simultaneous 401s share that exchange. A second 401 fails with typed `RemoteUnauthorized`. App-level JWTs and custom tokens are not automatically retried.

Installation lookups and token exchanges follow the same primary and secondary rate-limit rules as resource and App-level requests: they fail with `GitHubRateLimited` and block further authentication requests locally until `retryAt`. Retry scheduling belongs to the caller.

Other App authentication failures use `GitHubAppError` from `errors.ts`. Its string `reason` distinguishes `"sign"` (JWT signing), `"encode"` (request body encoding), `"transport"` (sending or reading the response), `"status"` (an HTTP refusal) and `"response"` (invalid or oversized response data). When GitHub refuses an exchange or installation lookup with 401, or an exchange for a suspended installation with 403, the error carries the status and GitHub's own `message` from the response body as `detail`. GitHub answering `{ "message": "Bad credentials" }` with 401 fails with `{ detail: "Bad credentials", reason: "status", status: 401 }` and the error message `GitHub refused the App request with HTTP 401: Bad credentials`; a suspended installation fails with `{ detail: "This installation has been suspended", reason: "status", status: 403 }`. `detail` is read from the response excerpt after the same redaction every excerpt gets, so an App JWT GitHub echoes reads `<redacted>`. Caught failures remain available as a non-enumerable `cause`, excluded from JSON serialization; causes can contain credentials from the underlying HTTP request, so keep them in trusted diagnostics. The serialized errors, logs and spans exclude the private key, App JWT and installation token.

### Downloading and extracting workflow artifacts

The package includes the ZIP reader needed to extract artifacts.

Call `downloadArtifactArchive` with the artifact ID and a download byte cap. It requests GitHub's ZIP endpoint with the current installation token, reads the 302 Location explicitly, and issues a fresh request to storage without the GitHub Authorization or API-version headers. Fetch requests use manual redirects and omit ambient credentials; provide an HTTP client without automatic redirect middleware.

```ts
import { Effect } from "effect";
import { GitHub } from "@shivaedev/github/github/service.ts";

const files = Effect.gen(function* () {
	const github = yield* GitHub;
	return yield* github.downloadArtifactArchive({
		owner: "acme",
		repo: "widgets",
		artifactId: 7,
		byteLimit: 10 * 1024 * 1024,
		totalSizeLimit: 100 * 1024 * 1024,
		compressionRatioLimit: 100,
		entryLimit: 10_000,
	});
});
```

Provide an installation client such as `clients(privateKey).background` from the GitHub App example above. The result is an array of `{ path, bytes }` files (`ArtifactFile` from `artifactExtraction.ts`), with relative POSIX paths and `Uint8Array` contents. Directory entries are validated and omitted from the result. Extraction happens in memory and writes no files. The ZIP reader loads on demand.

`byteLimit` caps the downloaded ZIP while streaming and fails with `GitHubArtifactTooLarge({ limit })` from `errors.ts`. Extraction defaults to a `totalSizeLimit` of 100 MiB across all entries, a per-entry `compressionRatioLimit` of 100:1, and an `entryLimit` of 10,000 files and directories. All caps are inclusive. The total and entry limits must be non-negative safe integers; the ratio must be finite and positive. The entry cap is checked before validating or reading each entry, including directories omitted from the result. Limits check declared sizes before decompression and emitted bytes before retaining them. No partial file list is returned after a refusal.

Extraction failures come from `artifactErrors.ts`:

| Error                                             | Refusal                                                                                                           |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `GitHubArtifactPathTraversal({ path })`           | Absolute paths, drive paths, backslashes, colons, NUL, empty or dot path components, and parent traversal         |
| `GitHubArtifactSymlink({ path })`                 | Symbolic links                                                                                                    |
| `GitHubArtifactDuplicateEntry({ path })`          | Duplicate paths and file/directory conflicts                                                                      |
| `GitHubArtifactCompressionRatio({ path, limit })` | An entry exceeds the ratio cap                                                                                    |
| `GitHubArtifactExtractedTooLarge({ limit })`      | Combined extracted contents exceed the total cap                                                                  |
| `GitHubArtifactTooManyEntries({ limit })`         | The number of files and directories exceeds the entry cap                                                         |
| `GitHubArtifactExtractionError({ reason })`       | Missing reader (`"reader-unavailable"`), malformed ZIP (`"invalid-archive"`) or invalid caps (`"invalid-limits"`) |

Paths remain case-sensitive.

A missing (404) or expired (410) artifact fails with `GitHubArtifactError({ stage: "redirect", status })`. A storage HTTP failure uses the same error with `stage: "download"`. Transport and GitHub rate-limit failures retain their usual typed errors.

### Verifying webhooks

Use [`@shivaedev/webhooks`](https://github.com/ShivaeDev/platform/tree/main/packages/webhooks#readme) to receive deliveries through the application host with receipts, deduplication and transactional job enqueueing. This package owns signature verification only.

Pass the raw request bytes and the `X-Hub-Signature-256` header to `verifyWebhook` before parsing the body. It checks the HMAC SHA-256 tag with `Mac.verify` from `effect/crypto`, which compares in constant time, then decodes JSON with your Schema. A missing or malformed header, tampered body, wrong or empty secret fails with `GitHubWebhookSignatureError` before Schema decoding. The Effect requires `Mac`: the application host provides it through `NodeCrypto.layer`, and code outside a host provides `NodeCrypto.layerMac` from `@effect/platform-node/NodeCrypto`.

```ts
import { Redacted, Schema } from "effect";
import { verifyWebhook } from "@shivaedev/github/verifyWebhook.ts";

const WorkflowRun = Schema.Struct({
	action: Schema.String,
	workflowRun: Schema.Struct({ id: Schema.Number, conclusion: Schema.String }),
}).pipe(Schema.encodeKeys({ workflowRun: "workflow_run" }));
const receiveWorkflowRun = (rawBody: Uint8Array, signature: string | undefined, secret: Redacted.Redacted<string>) =>
	verifyWebhook(rawBody, signature, secret, WorkflowRun);
```

Omit the Schema argument to verify the signature only, without decoding the body. With a Schema, this decodes a signed `workflow_run` delivery with the fields the application needs. Keep the body bytes as received: parsing and reserializing JSON changes what was signed.

### Sticky comments and check runs

Use the service's `upsertStickyComment` to keep a report in one pull-request comment. Pass a marker name; the method prefixes the body with `<!-- name -->`, searches comment pages, and edits the first match. It creates a comment when no match exists. By default the marker can appear anywhere in the existing body. An optional `author` login restricts matching to that author's comments, leaving another author's report alone.

For a GitHub App, pass its numeric `appId`. Matching then requires the body to start with the marker, `performed_via_github_app.id` to equal that App ID, and `user.type` to be `"Bot"`. This replaces an application-owned comment scan and ownership predicate. The optional `author` login further restricts matching when supplied.

```ts
const report = Effect.gen(function* () {
	const github = yield* GitHub;
	return yield* github.upsertStickyComment({
		owner: "acme",
		repo: "widgets",
		number: 1,
		marker: "coverage",
		appId: 123456,
		body: "Coverage: 90%",
	});
});
```

`createCheckRun(owner, repo, input)` creates a check for `headSha` with a name and status. `updateCheckRun(owner, repo, id, input)` moves it to `in_progress` or `completed`; both creation and update with `status: "completed"` require a conclusion, including runtime validation before any request. Output contains `title`, `summary` and optional `text`. An optional `detailsUrl` on creation and either update shape links to an external report; the returned `CheckRun.detailsUrl` is the GitHub URL or `null` when none exists. It is sent and decoded as `details_url`. Request and response Schemas are exported from `checkRunSchemas.ts`.

`findLatestCheckRun(owner, repo, { headSha, name?, appId? })` pages the commit's check runs and returns an `Option<CheckRun>`. Supply a name, an app ID, or both; both filters must match when supplied together. It selects the greatest run ID across all pages. `CheckRun.app` exposes the app ID when GitHub supplies it. Read statuses include GitHub Actions-only `waiting`, `requested` and `pending`, so another app's run in one of those states does not prevent ownership lookup.

`upsertCheckRun(owner, repo, input, appId?)` uses the same name and commit lookup, then updates the latest match or creates a run when none exists. Pass the app ID to keep another app's same-named check untouched. Without an app ID, use a name unique to your app. A lookup failure propagates without creating a run. Lookup and mutation are separate GitHub requests, so concurrent callers can create duplicates; callers own serialization.

```ts
const publishCheck = (headSha: string) =>
	Effect.gen(function* () {
		const github = yield* GitHub;
		return yield* github.upsertCheckRun(
			"acme",
			"widgets",
			{
				headSha,
				name: "Coverage",
				status: "completed",
				conclusion: "success",
				output: { title: "Coverage", summary: "90% covered" },
			},
			123456,
		);
	});
```

```ts
const check = (headSha: string) =>
	Effect.gen(function* () {
		const github = yield* GitHub;
		const created = yield* github.createCheckRun("acme", "widgets", {
			headSha,
			name: "Coverage",
			status: "queued",
			detailsUrl: "https://reports.example/coverage",
		});
		yield* github.updateCheckRun("acme", "widgets", created.id, {
			status: "in_progress",
			output: { title: "Coverage", summary: "Measuring" },
		});
		return yield* github.updateCheckRun("acme", "widgets", created.id, {
			status: "completed",
			conclusion: "success",
			output: { title: "Coverage", summary: "90% covered", text: "All targets measured" },
		});
	});
```

### Rendering untrusted text

Use the pure helpers from `markdown.ts` for test names and error messages. `plainText` encodes ASCII punctuation as HTML entities, including HTML delimiters and link syntax, and adds a zero-width separator after `@` and `#` to prevent mentions and issue references. `codeSpan` chooses a backtick fence longer than any run in the input and flattens line endings to spaces. `tableCell` flattens line endings and protects pipes; pass `"code"` for a code span inside a table cell. Emoji are preserved.

`details(summary, text)` wraps raw text in `<details>` and `<summary>`, escaping both inputs with `plainText`. Closing tags, HTML and Markdown in either input remain literal text. Pass raw text rather than rendered Markdown; body line endings and Unicode are preserved.

```ts
import { tableCell } from "@shivaedev/github/markdown.ts";
import { renderRows } from "@shivaedev/github/markdownRows.ts";

const rows = failures.map(({ name, error }) => `| ${tableCell(name)} | ${tableCell(error, "code")} |`);
const summary = renderRows(rows, {
	header: "| Test | Error |\n| --- | --- |",
	byteLimit: 8_000,
});
```

`renderRows` accepts already-rendered rows and a trusted Markdown header. It counts UTF-8 bytes, keeps a prefix of complete rows and, when rows are dropped, appends one `and N more` paragraph. The header and notice count toward the budget; rows, emoji and escapes are never sliced. The default budget is 60,000 bytes. It returns `Result<string, MarkdownBudgetTooSmall>`; a budget too small for the header and notice is a typed failure. `MarkdownBudgetTooSmall` is exported from `errors.ts` and carries the requested `byteLimit`.

For several lists in one comment, `renderSections` takes sections with `rows` and an optional trusted Markdown `header`, plus one `{ byteLimit }` option for the whole result. It joins sections with blank lines and counts those separators, headers and notices in the shared budget, defaulting to 60,000 bytes. Earlier sections receive spare space first while later sections retain room for their headers and either all their rows or an `and N more` paragraph. Each truncated section has its own omitted-row count. Empty sections without headers are omitted; header-only sections remain. If the total budget cannot fit the required headers and notices or complete shorter lists, it returns a `MarkdownBudgetTooSmall` failure carrying the total requested `byteLimit`.

```ts
import { renderSections } from "@shivaedev/github/markdownRows.ts";

const report = renderSections(
	[
		{ header: "## Failures", rows: failureRows },
		{ header: "## Warnings", rows: warningRows },
	],
	{ byteLimit: 8_000 },
);
```

Both row helpers return native Effect `Result` values. Match them with `Result.match`, or convert them with `Effect.fromResult` to pass budget failures through the error channel. Use the successful string as a sticky comment body or check-run summary. The budget covers the rendered body; account for any surrounding text, including the sticky comment marker, when choosing a lower total limit.

### Rate limits and failures

`github.observations()` returns the latest `resource`, `limit`, `remaining`, `used` and UTC `reset` from response headers, including conditional and failed responses. Core and search budgets remain separate. A primary or secondary rate limit fails with `GitHubRateLimited` from `@shivaedev/github/errors.ts`; its `retryAt` is a UTC `DateTime` usable directly by a job scheduler. Requests to a blocked resource fail locally until that instant. Each rate-limited failure records a log and span event with the request path and budget, excluding credentials and query strings.

A 403 with `"Resource not accessible by integration"` fails with `GitHubPermissionDenied`; a locked-conversation 403 fails with `GitHubConversationLocked`. Both come from `@shivaedev/github/errors.ts` and carry the request `path`. Rate-limit detection takes precedence. Other 403s remain `RemoteHttpError`. Applications can handle these tags instead of parsing GitHub error messages:

```ts
const publishReport = report.pipe(
	Effect.catchTag("GitHubPermissionDenied", ({ path }) => Effect.succeed({ published: false, reason: "permissions", path })),
	Effect.catchTag("GitHubConversationLocked", ({ path }) => Effect.succeed({ published: false, reason: "locked", path })),
);
```

Other HTTP status failures use the typed `RemoteNotFound`, `RemoteUnauthorized` and other errors from `@shivaedev/http/errors.ts`. An oversized body fails with `ResponseBodyTooLarge`; invalid response data fails with `Schema.SchemaError`. Transport failures use `GitHubTransportError`, which contains only the request path. A REST response or body that GitHub has not delivered after thirty seconds also fails with `GitHubTransportError`, so a hung call never holds its caller forever.

### Install and limits

```sh
pnpm add @shivaedev/github effect
```

`effect` is a peer dependency, and the package needs Node.js 24 or later. Choose and provide an Effect HTTP client appropriate to your runtime. Scheduling, retries beyond the single installation-token refresh, and application policy stay with the caller.
