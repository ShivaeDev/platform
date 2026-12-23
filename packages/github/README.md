# @shivaedev/github

Reads and writes GitHub from an Effect application, with a token or as a GitHub App. It follows pages, asks for unchanged data without using up your rate limit, and stops calling when GitHub says to wait.

```ts
import { Effect, Layer, Schema } from "effect";
import { FetchHttpClient } from "effect/http";
import { GitHub } from "@shivaedev/github/github/service.ts";
import { GitHubToken } from "@shivaedev/github/GitHubToken.ts";

const Issue = Schema.Struct({ number: Schema.Number, title: Schema.String });

const createIssue = Effect.gen(function* () {
	const github = yield* GitHub;
	const response = yield* github.write("POST", "/repos/acme/widgets/issues", { title: "A new issue" });
	return yield* response.decode(Issue);
});

const client = GitHub.layer.pipe(Layer.provide(FetchHttpClient.layer), Layer.provide(GitHubToken.layer()));

await Effect.runPromise(createIssue.pipe(Effect.provide(client)));
```

Install `@shivaedev/github` beside `effect`.

`GitHubToken.layer()` reads `GH_TOKEN`, then `GITHUB_TOKEN`. When neither is set, it calls GitHub without a token, so a private repository answers "not found". `GitHubToken.layerOrCli()` asks the `gh` command next, which suits a script on your own machine. A variable with another name is a `Config`:

```ts
import { Config } from "effect";
import { GitHubToken } from "@shivaedev/github/GitHubToken.ts";

const token = GitHubToken.layer(Config.option(Config.Redacted("BOT_GITHUB_TOKEN")));
```

Provide the client once around the application. It remembers answers and rate limits, and a second client would not know them.

## Act as a GitHub App

Replace the token with `githubApp()`. It reads `GITHUB_APP_ID`, `GITHUB_APP_PRIVATE_KEY` (the PEM file from GitHub) and `GITHUB_APP_INSTALLATION_ID`:

```ts
import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import { Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { GitHub } from "@shivaedev/github/github/service.ts";
import { githubApp } from "@shivaedev/github/githubApp.ts";

const appClient = GitHub.layer.pipe(Layer.provideMerge(githubApp()), Layer.provide(FetchHttpClient.layer), Layer.provide(NodeCrypto.layerSignature));
```

`webHost` provides `NodeCrypto.layerSignature` itself. A missing variable or an unusable key fails at the start and names the variable. Tokens are fetched and renewed for you.

An App that many accounts install leaves `GITHUB_APP_INSTALLATION_ID` unset and asks for a client per installation:

```ts
import { Effect } from "effect";
import { GitHubApp } from "@shivaedev/github/app/service.ts";

const latestCommit = Effect.fn("latestCommit")(function* (installationId: number) {
	const github = yield* (yield* GitHubApp).installation(installationId, { scope: { permissions: { contents: "read" } } });
	return yield* github.getCommit("acme", "widgets", "main");
});
```

`scope` asks for less than the App may do, and can be left out. Call `installation` for each operation instead of keeping the client: an unused one is dropped after 30 minutes. Without an installation ID, `GitHub` itself can only call what belongs to the App, such as `/app/installations`.

When GitHub refuses the App, the operation fails with `GitHubAppError`, and its `detail` is GitHub's own reason, such as "This installation has been suspended".

## Read

`read(path)` reaches any address of [GitHub's REST API](https://docs.github.com/en/rest). For what most applications read there are methods that need no schema: `getIssue`, `getPullRequest`, `getCommit`, `compareCommits`, `getTree` and `getCollaboratorPermission`.

```ts
import { Effect } from "effect";
import { GitHub } from "@shivaedev/github/github/service.ts";

const isMerged = Effect.gen(function* () {
	const github = yield* GitHub;
	const pull = yield* github.getPullRequest("acme", "widgets", 12);
	return pull.merged;
});
```

Ask `merged`, not `mergeCommitSha`: an open pull request has one too, for GitHub's test merge. `compareCommits` can return fewer commits than there are, so compare them with `totalCommits`.

### Lists

`listBounded` reads up to a number of pages and says in `truncated` whether GitHub has more:

```ts
import { Effect, Schema } from "effect";
import { GitHub } from "@shivaedev/github/github/service.ts";

const Artifact = Schema.Struct({ id: Schema.Number, name: Schema.String });

const artifacts = Effect.gen(function* () {
	const github = yield* GitHub;
	return yield* github.listBounded("/repos/acme/widgets/actions/artifacts?per_page=100", Artifact, 2, { arrayKey: "artifacts" });
});
```

`arrayKey` names the list when GitHub wraps it in an object. One item that does not match the schema fails the whole call; with `onDecodeError: "skip"` it is left out and counted in `skipped`.

`list` gives the pages as a `Stream` and fetches the next one only when you want it. `listIssues`, `listCommits` and `listPullRequestFiles` do the same with their schemas.

### GraphQL

```ts
import { Effect, Schema } from "effect";
import { GitHub } from "@shivaedev/github/github/service.ts";

const Viewer = Schema.Struct({ viewer: Schema.Struct({ login: Schema.String }) });

const viewer = Effect.gen(function* () {
	const github = yield* GitHub;
	const response = yield* github.graphql("query { viewer { login } }", {});
	return yield* response.decode(Viewer);
});
```

You get `{ data, errors }`. GitHub can answer a part and refuse the rest, so make what may be refused nullable in the schema, and look at `errors`.

### Large answers

An answer over 1 MiB fails with `ResponseBodyTooLarge`. Each method takes a higher limit in bytes, and `GitHubConfig` sets one for the whole client. It also takes the `apiUrl` of a GitHub Enterprise server.

## Keep one comment on a pull request

This needs a [GitHub App](#act-as-a-github-app). Its first run writes the comment, and later runs with the same `marker` edit it. A comment that somebody else wrote is never edited, even when it holds your marker.

```ts
import { Effect } from "effect";
import { GitHubApp } from "@shivaedev/github/app/service.ts";
import { GitHub } from "@shivaedev/github/github/service.ts";
import { tableCell } from "@shivaedev/github/markdown.ts";

const report = Effect.fn("report")(function* (failed: readonly { readonly name: string; readonly error: string }[]) {
	const github = yield* GitHub;
	const rows = failed.map(({ error, name }) => `| ${tableCell(name)} | ${tableCell(error)} |`);
	return yield* github.upsertStickyComment({
		appId: yield* (yield* GitHubApp).appId(),
		owner: "acme",
		repo: "widgets",
		number: 12,
		marker: "failed-tests",
		body: ["| Test | Error |", "| --- | --- |", ...rows].join("\n"),
	});
});
```

A test's name or error can come from a stranger's pull request. `tableCell` and `codeSpan` show it as plain code, so it can mention nobody and break no table.

An App that may not comment fails with `GitHubPermissionDenied`, and a locked conversation with `GitHubConversationLocked`.

## Download a workflow's artifact

```ts
import { Effect } from "effect";
import { GitHub } from "@shivaedev/github/github/service.ts";

const files = Effect.gen(function* () {
	const github = yield* GitHub;
	return yield* github.downloadArtifactArchive({ owner: "acme", repo: "widgets", artifactId: 7, byteLimit: 10 * 1024 * 1024 });
});
```

You get `{ path, bytes }` for each file, in memory. `byteLimit` is for the download; the unpacked files may hold 100 MiB together unless you set `totalSizeLimit`. An artifact that is gone fails with `GitHubArtifactError` and the `status` 404 or 410.

An artifact can come from a stranger's pull request. An archive with a path that leaves its folder, a link or a decompression bomb gives no files at all, but what is inside a file is still theirs.

## Receive a webhook

Use [`@shivaedev/webhooks`](https://github.com/ShivaeDev/platform/tree/main/packages/webhooks#readme), which also keeps deliveries and runs them as jobs. In a server without it, `verifyWebhook` checks the signature:

```ts
import { Effect, type Redacted, Schema } from "effect";
import { verifyWebhook } from "@shivaedev/github/verifyWebhook.ts";

const WorkflowRun = Schema.fromJsonString(Schema.Struct({ action: Schema.String, workflow_run: Schema.Struct({ id: Schema.Number }) }));

const received = Effect.fn("received")(function* (rawBody: Uint8Array, signature: string | undefined, secret: Redacted.Redacted<string>) {
	yield* verifyWebhook(rawBody, signature, secret);
	return yield* Schema.decodeUnknownEffect(WorkflowRun)(new TextDecoder().decode(rawBody));
});
```

`signature` is the header `X-Hub-Signature-256`. Pass the bytes as they came: JSON that was parsed and written again has another signature. Outside `webHost`, provide `NodeCrypto.layerMac` from `@effect/platform-node`.

## When GitHub says to wait

A call over the rate limit fails with `GitHubRateLimited`, and `retryAt` says when to come back. Until then, calls under the same limit fail at once without reaching GitHub. The client does not wait for you, so a job sleeps until then or tries again later:

```ts
import { DateTime, Effect } from "effect";

const patient = createIssue.pipe(
	Effect.catchTag("GitHubRateLimited", ({ retryAt }) =>
		Effect.gen(function* () {
			const now = yield* DateTime.now;
			yield* Effect.sleep(DateTime.distance(now, retryAt));
			return yield* createIssue;
		}),
	),
);
```

Everything else that GitHub refuses fails with a class from [`@shivaedev/http/errors.ts`](https://github.com/ShivaeDev/platform/tree/main/packages/http#readme), such as `RemoteNotFound`. GitHub answers "not found" also for a private repository that the token may not see.
