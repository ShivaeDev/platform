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

`GitHubToken.layer()` reads `GH_TOKEN`, then `GITHUB_TOKEN`. **When neither is set, it calls GitHub without a token,** so a private repository answers "not found". For another variable, pass `Config.option(Config.Redacted("BOT_GITHUB_TOKEN"))`.

Provide the client once around the application. It remembers answers and when GitHub said to wait, and a second client would not know it.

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

`webHost` provides `NodeCrypto.layerSignature` itself. Tokens are fetched and renewed for you.

An App that many accounts install leaves `GITHUB_APP_INSTALLATION_ID` unset and asks for a client per installation:

```ts
import { Effect } from "effect";
import { GitHubApp } from "@shivaedev/github/app/service.ts";

const latestCommit = Effect.fn("latestCommit")(function* (installationId: number) {
	const github = yield* (yield* GitHubApp).installation(installationId, { scope: { permissions: { contents: "read" } } });
	return yield* github.getCommit("acme", "widgets", "main");
});
```

`scope` asks for less than the App may do, and can be left out. Call `installation` in each operation; the client behind it is kept for you. Without an installation ID, `GitHub` itself can only call what belongs to the App, such as `/app/installations`.

## Read

`read(path)` reaches any address of [GitHub's REST API](https://docs.github.com/en/rest), and you decode the answer as above. What most applications read has a method that needs no schema, such as `getIssue`, `getPullRequest`, `getCommit` and `listIssues`.

- **Ask a pull request for `merged`, not for `mergeCommitSha`.** An open one has that too, for GitHub's test merge.
- **`compareCommits` can return fewer commits than there are,** so compare them with `totalCommits`.
- An answer over 32 MiB fails. For a file that a stranger may have written, give `read` a lower limit in bytes as its second argument.

### Lists

`listBounded` reads up to a number of pages, here 2, and says in `truncated` whether GitHub has more:

```ts
import { Effect, Schema } from "effect";
import { GitHub } from "@shivaedev/github/github/service.ts";

const Artifact = Schema.Struct({ id: Schema.Number, name: Schema.String });

const artifacts = Effect.gen(function* () {
	const github = yield* GitHub;
	return yield* github.listBounded("/repos/acme/widgets/actions/artifacts?per_page=100", Artifact, 2, { arrayKey: "artifacts" });
});
```

`arrayKey` names the list when GitHub wraps it in an object. One item that does not match the schema fails the whole call.

### GraphQL

`github.graphql(query, variables)` is decoded like a write, and gives `{ data, errors }`. **GitHub can answer a part and refuse the rest,** so make what may be refused nullable in the schema, and look at `errors`.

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

**A test's name or error can come from a stranger's pull request.** `tableCell`, and `codeSpan` outside a table, show it as plain code, so it can mention nobody and break no table.

## Download a workflow's artifact

`github.downloadArtifactArchive({ owner, repo, artifactId, byteLimit })` gives `{ path, bytes }` for each file, in memory. `byteLimit` is for the download; the unpacked files may hold 100 MiB together unless you set `totalSizeLimit`. An artifact that is gone fails with `GitHubArtifactError` and the `status` 404 or 410.

An archive that tries to leave its folder or to fill your memory gives no files at all. What is inside a file can still come from a stranger's pull request, so decode it with a Schema.

## Receive a webhook

Use [`@shivaedev/webhooks`](https://github.com/ShivaeDev/platform/tree/main/packages/webhooks#readme), which also keeps deliveries and runs them as jobs. In a server without it, `verifyWebhook` from `@shivaedev/github/verifyWebhook.ts` checks the signature. Give it the bytes as they came, because JSON that was parsed and written again has another signature.

## When GitHub says to wait

A call over the rate limit fails with `GitHubRateLimited`. The client does not wait for you. In a job, let pg-boss wait with [`RetryAt`](https://github.com/ShivaeDev/platform/tree/main/packages/jobs#when-a-job-fails), which uses up no try:

```ts
import { Effect } from "effect";
import { RetryAt } from "@shivaedev/jobs/server/definition.ts";

const patient = createIssue.pipe(
	Effect.catchTag("GitHubRateLimited", ({ retryAt }) => Effect.fail(new RetryAt({ at: retryAt, reason: "GitHub's rate limit" }))),
);
```

Everything else that GitHub refuses fails with a class from `@shivaedev/http/errors.ts`, such as `RemoteNotFound`.

## Test it

`fakeGitHubApp` from test-kits [stands in for GitHub](https://github.com/ShivaeDev/platform/blob/main/packages/test-kits/docs/github.md), and your real client talks to it.

## Install

```sh
pnpm add @shivaedev/github effect
```
