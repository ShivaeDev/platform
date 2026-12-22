import { Effect, Schema, Stream } from "effect";
import { ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { type Client, PullRequest } from "#test/calls.ts";
import type { Acting, Engine } from "#test/engine.ts";
import { credentials, REPOSITORY } from "#test/fakeGitHub.ts";
import { type ArchiveEntry, zipArchive } from "#test/zipArchive.ts";

const Labels = Schema.Array(Schema.Struct({ name: Schema.String }));
const Check = Schema.Struct({ name: Schema.String });

interface Limits {
	readonly byteLimit?: number;
	readonly totalSizeLimit?: number;
}

function download(client: Client, limits: Limits) {
	return client
		.downloadArtifactArchive({ artifactId: 7, byteLimit: 10 * 1024 * 1024, owner: "acme", repo: "widgets", ...limits })
		.pipe(Effect.map((files) => files.map(({ bytes, path }) => `${path}: ${Buffer.from(bytes).toString("latin1")}`)));
}

export function repositoryVerbs({ state }: Engine, { withClient }: Acting, tell: (line: string) => void) {
	const paced: string[] = [];
	function numbers(client: Client, ...pacing: [pace?: (resource: string) => Effect.Effect<void, ServiceUnavailable>]) {
		return client.list(`${REPOSITORY}/pulls`, ...pacing).pipe(
			Effect.map((pages) =>
				pages.pipe(
					Stream.mapEffect((page) => page.decode(Schema.Array(PullRequest))),
					Stream.flattenIterable,
					Stream.map(({ number }) => number),
				),
			),
		);
	}
	return {
		comments: () => Effect.sync(() => state.comments.map(({ body, user }) => `${user?.login}: ${body}`)),
		downloadArtifact: (limits: Limits = {}) => withClient("the client downloads artifact 7", (client) => download(client, limits)),
		downloadArtifactWith: (entries: readonly ArchiveEntry[], limits: Limits = {}) =>
			withClient("someone uploads artifact 7 and the client downloads it", (client) => {
				state.archive = { chunks: [zipArchive(entries)] };
				return download(client, limits);
			}),
		issue: () => Effect.sync(() => ({ labels: state.labels, title: state.issues.get(6) })),
		labelIssue: (...labels: readonly string[]) =>
			withClient(`the client labels issue 6 ${labels.join(", ")}`, (client) =>
				client.write("PUT", `${REPOSITORY}/issues/6/labels`, { labels }).pipe(Effect.flatMap((response) => response.decode(Labels))),
			),
		listCheckRuns: (pageCap: number, options: { readonly arrayKey?: string; readonly onDecodeError?: "fail" | "skip" } = {}) =>
			withClient(`the client lists at most ${pageCap} pages of check runs`, (client) =>
				client.listBounded(`${REPOSITORY}/commits/head/check-runs`, Check, pageCap, { arrayKey: "check_runs", ...options }),
			),
		listFirst: () =>
			withClient("the client takes the first pull request of the list", (client) =>
				numbers(client).pipe(Effect.flatMap((items) => items.pipe(Stream.take(1), Stream.runCollect))),
			),
		listPaced: (refusedCheck?: number) =>
			withClient("the client lists pull requests at the pace its caller allows", (client) =>
				numbers(client, (resource) =>
					Effect.suspend(() => {
						paced.push(resource);
						return paced.length === refusedCheck ? Effect.fail(new ServiceUnavailable({ message: "enough for this hour" })) : Effect.void;
					}),
				).pipe(Effect.flatMap(Stream.runCollect)),
			),
		movePage: (page: number, next: number) =>
			Effect.sync(() => {
				tell(`GitHub now links page ${page} to page ${next}`);
				state.pageAfter.set(page, next);
			}),
		openIssue: (title: string) =>
			withClient(`the client opens an issue titled "${title}"`, (client) =>
				client.write("POST", `${REPOSITORY}/issues`, { title }).pipe(Effect.flatMap((response) => response.decode(PullRequest))),
			),
		pacingChecks: () => Effect.sync(() => [...paced]),
		removeLabels: () =>
			withClient("the client removes the labels of issue 6", (client) =>
				client.write("DELETE", `${REPOSITORY}/issues/6/labels`).pipe(Effect.flatMap((response) => response.decode(Schema.Undefined))),
			),
		report: (body: string, { asApp = false }: { readonly asApp?: boolean } = {}) =>
			withClient(`the client reports "${body}" on pull request 1`, (client) =>
				client
					.upsertStickyComment({
						body,
						marker: "coverage",
						number: 1,
						owner: "acme",
						repo: "widgets",
						...(asApp ? { appId: credentials.appId } : {}),
					})
					.pipe(Effect.map(({ id }) => `comment ${id}`)),
			),
		retitleIssue: (title: string) =>
			withClient(`the client retitles issue 6 to "${title}"`, (client) =>
				client.write("PATCH", `${REPOSITORY}/issues/6`, { title }).pipe(Effect.flatMap((response) => response.decode(PullRequest))),
			),
	};
}
