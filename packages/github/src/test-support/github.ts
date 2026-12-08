import { Config, Context, type Duration, Effect, Layer, Option, Redacted, Schema, Stream } from "effect";
import { FetchHttpClient } from "effect/http";
import * as HttpStatus from "effect/http/HttpStatus";
import * as TestClock from "effect/testing/TestClock";
import { ServiceUnavailable } from "@shivaedev/errors/taxonomy.ts";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { GitHubConfig } from "#GitHubConfig.ts";
import { GitHubToken } from "#GitHubToken.ts";
import { GitHub } from "#github/service.ts";
import { artifactVerbs } from "#test/artifactVerbs.ts";
import { budgetHeaders } from "#test/budgetHeaders.ts";
import { decodingVerbs } from "#test/decodingVerbs.ts";
import { type FakeRepository, fakeRepository, SECONDARY_LIMIT } from "#test/fakeRepository.ts";
import { FIXTURE_TOKEN, PRIVATE_QUERY, PullRequest } from "#test/fixtures.ts";
import { answered, clockTime } from "#test/outcome.ts";
import { pagedReadVerbs } from "#test/pagedReadVerbs.ts";
import { paginationVerbs } from "#test/paginationVerbs.ts";
import { readWithCliToken } from "#test/readWithCliToken.ts";
import { environmentToken, readWithEnvironment, type TokenVariable } from "#test/readWithEnvironment.ts";
import { repositoryReadVerbs } from "#test/repositoryReadVerbs.ts";
import { stallVerbs } from "#test/stallVerbs.ts";
import { telemetry } from "#test/telemetry.ts";
import { rateLimitEvents, rateLimitLogs, seenIn } from "#test/telemetryReadouts.ts";
import { writeVerbs } from "#test/writeVerbs.ts";

const SearchResult = Schema.Struct({ totalCount: Schema.Number }).pipe(Schema.encodeKeys({ totalCount: "total_count" }));
const credentialNames = new Map<string | undefined, string>([
	[`Bearer ${FIXTURE_TOKEN}`, "the configured token"],
	[`Bearer ${environmentToken("BOT_GITHUB_TOKEN")}`, "BOT_GITHUB_TOKEN"],
	[`Bearer ${environmentToken("GH_TOKEN")}`, "GH_TOKEN"],
	[`Bearer ${environmentToken("GITHUB_TOKEN")}`, "GITHUB_TOKEN"],
	[undefined, "no credential"],
	["Bearer cli-token", "gh credential"],
]);

function credentialOf(authorization: string | undefined) {
	return credentialNames.get(authorization) ?? `an unknown credential: ${authorization}`;
}

export const github = storyKit({
	*create() {
		const repository = yield* fakeRepository;
		const recording = yield* telemetry;
		const layer = GitHub.layer.pipe(
			Layer.provide(
				Layer.mergeAll(
					FetchHttpClient.layer,
					GitHubToken.layer(Config.succeed(Option.some(Redacted.make(FIXTURE_TOKEN)))),
					Layer.succeed(GitHubConfig)({ apiUrl: repository.server.url }),
				),
			),
		);
		const context = yield* Layer.build(Layer.fresh(layer));
		const failures: unknown[] = [];
		return { ...repository, client: Context.get(context, GitHub), context, failures, recording };
	},
	inspect: ({ server }) => ({ requests: server.requests.map(({ method, path, status }) => `${method} ${path} ${status}`) }),
	name: "GitHub REST client",
	stages: ["github"],
	verbs: (engine, story) => {
		const { client, context, failures, recording, server, state } = engine;
		server.narrate(story.tell);
		function run<A, E>(effect: Effect.Effect<A, E, Context.Service.Identifier<typeof GitHub>>) {
			return effect.pipe(Effect.provide(context), Effect.withSpan("GitHub request"), Effect.provide(recording.layer));
		}
		function attempt<A, E>(line: string, effect: Effect.Effect<A, E, Context.Service.Identifier<typeof GitHub>>) {
			return Effect.suspend(() => {
				story.tell(line);
				return answered(run(effect), failures);
			});
		}
		const pacingCalls: string[] = [];
		function pacing(refusedCall: number | undefined) {
			return (resource: string) =>
				Effect.suspend(() => {
					pacingCalls.push(resource);
					return pacingCalls.length === refusedCall ? Effect.fail(new ServiceUnavailable({ message: "pacing budget spent" })) : Effect.void;
				});
		}
		function received(route: (path: string) => boolean) {
			return server.requests.filter(({ path }) => route(path.split("?")[0] ?? path));
		}
		return {
			...decodingVerbs(context, story.tell),
			...artifactVerbs(client, engine.archive, story.tell),
			...paginationVerbs(engine, story.tell),
			...repositoryReadVerbs(client, story.tell),
			...stallVerbs(engine, run, failures, story.tell),
			...pagedReadVerbs(context, story.tell),
			...writeVerbs(client, engine satisfies FakeRepository, run, story.tell),
			archiveRequestHeaders: () =>
				Effect.sync(() =>
					received((path) => path === "/repos/acme/widgets/actions/artifacts/7/zip" || path === "/storage/archive.zip").map(({ headers, path }) => ({
						apiVersion: headers["x-github-api-version"] ?? "none",
						credential: credentialOf(headers.authorization),
						to: path.startsWith("/storage/") ? "storage" : "GitHub",
					})),
				),
			bodyReleased: () => {
				story.tell("GitHub waits for the unfinished pull response to be abandoned");
				return server
					.untilAbandoned((request) => request.path === "/repos/acme/widgets/pulls/1", { name: "rejected pull response released" })
					.pipe(Effect.as("released"));
			},
			coreBudgetSpentElsewhere: (remaining: number, reset: number) =>
				Effect.sync(() => {
					story.tell(`other clients spend the core budget down to ${remaining} with its reset moved to ${reset} seconds`);
					state.budgets.core = { ...state.budgets.core, remaining, reset };
				}),
			credentialsSent: () => Effect.sync(() => server.requests.map(({ headers }) => credentialOf(headers.authorization))),
			downloadArchive: (byteLimit = 1024) =>
				attempt(
					`the client downloads artifact 7 within ${byteLimit} bytes`,
					Effect.flatMap(GitHub, (service) => service.downloadArtifactArchive({ artifactId: 7, byteLimit, owner: "acme", repo: "widgets" })),
				),
			failureCauseStorage: () =>
				Effect.sync(() =>
					failures.map((failure) => ({
						enumerable: Object.prototype.propertyIsEnumerable.call(failure, "cause"),
						failure: failure instanceof Error ? failure.name : "unknown",
						hasCause: failure instanceof Error && failure.cause !== undefined,
					})),
				),
			headersSent: () =>
				Effect.sync(() =>
					server.requests.map(({ headers }) => ({
						accept: headers.accept,
						apiVersion: headers["x-github-api-version"],
						credential: credentialOf(headers.authorization),
					})),
				),
			listPulls: (take?: number) =>
				attempt(
					take === undefined ? "the client lists every pull request" : `the client takes ${take} pull request from the list`,
					Effect.gen(function* () {
						const service = yield* GitHub;
						const pages = yield* service.listPages("/repos/acme/widgets/pulls", PullRequest);
						const items = Stream.flatMap(pages, (page) => Stream.fromIterable(page.items));
						return yield* Stream.runCollect(take === undefined ? items : Stream.take(items, take));
					}),
				),
			listPullsBounded: (pageCap: number, byteLimit?: number) =>
				attempt(
					`the client lists pull requests within ${pageCap} pages${byteLimit === undefined ? "" : ` and ${byteLimit} bytes a page`}`,
					Effect.flatMap(GitHub, (service) =>
						service.listBounded("/repos/acme/widgets/pulls", PullRequest, pageCap, { responseByteLimit: byteLimit }),
					),
				),
			listPullsPaced: (refusedCall?: number) =>
				attempt(
					refusedCall === undefined
						? "the client lists every pull request through a pacing callback"
						: `the client lists every pull request through a pacing callback that refuses its call ${refusedCall}`,
					Effect.flatMap(GitHub, (service) => service.list("/repos/acme/widgets/pulls", pacing(refusedCall))).pipe(Effect.flatMap(Stream.runCount)),
				),
			listWithAnotherCallEnvironment: () => {
				story.tell("the client returns pull pages before a caller with other credentials and config consumes them");
				return Effect.flatMap(client.list("/repos/acme/widgets/pulls"), (pages) => Stream.runCollect(pages)).pipe(
					Effect.provideService(GitHubToken, Option.some(Redacted.make("caller-token"))),
					Effect.provideService(GitHubConfig, { apiUrl: `${server.url}/caller` }),
					Effect.asVoid,
				);
			},
			observations: () =>
				Effect.map(client.observations(), (observed) => observed.map(({ reset, ...budget }) => ({ ...budget, reset: clockTime(reset) }))),
			pacingCalls: () => Effect.sync(() => [...pacingCalls]),
			pagesRequested: () =>
				Effect.sync(() => received((path) => path === "/repos/acme/widgets/pulls").map(({ query }) => Number(query.get("page") ?? 1))),
			privateQuerySeenIn: () => Effect.sync(() => seenIn(PRIVATE_QUERY, recording, failures, ["failures", "logs", "span events"])),
			rateLimitEvents: () => Effect.sync(() => rateLimitEvents(recording)),
			rateLimitLogs: () => Effect.sync(() => rateLimitLogs(recording)),
			readDiff: (byteLimit = 1024) =>
				attempt(
					`the client reads pull request 1 as a diff within ${byteLimit} bytes`,
					Effect.flatMap(GitHub, (service) => service.text("/repos/acme/widgets/pulls/1", "application/vnd.github.diff", byteLimit)),
				),
			readLogo: (byteLimit = 1024) =>
				attempt(
					`the client reads logo.png raw within ${byteLimit} bytes`,
					Effect.flatMap(GitHub, (service) => service.bytes("/repos/acme/widgets/contents/logo.png", "application/vnd.github.raw", byteLimit)),
				),
			readPull: (number = 1) =>
				attempt(
					`the client reads pull request ${number}`,
					Effect.flatMap(GitHub, (service) => service.read(`/repos/acme/widgets/pulls/${number}`)).pipe(
						Effect.flatMap((response) => response.decode(PullRequest)),
					),
				),
			readPullAs: <TSchema extends Schema.ConstraintDecoder<unknown>>(name: string, schema: TSchema) =>
				attempt(
					`the client reads pull request 1 as ${name}`,
					Effect.flatMap(GitHub, (service) => service.read("/repos/acme/widgets/pulls/1")).pipe(
						Effect.flatMap((response) => response.decode(schema)),
					),
				),
			readPullWithin: (byteLimit: number) =>
				attempt(
					`the client reads pull request 1 within ${byteLimit} bytes`,
					Effect.flatMap(GitHub, (service) => service.read("/repos/acme/widgets/pulls/1", byteLimit)).pipe(
						Effect.flatMap((response) => response.decode(PullRequest)),
					),
				),
			readPullWithPrivateQuery: () =>
				attempt(
					"the client reads pull request 1 with a private query",
					Effect.flatMap(GitHub, (service) => service.read(`/repos/acme/widgets/pulls/1?ref=${PRIVATE_QUERY}`)).pipe(
						Effect.flatMap((response) => response.decode(PullRequest)),
					),
				),
			readWithCliToken: (token: string | undefined, variables?: Record<string, string>) =>
				Effect.suspend(() => {
					story.tell("a client reads with environment credentials or gh authentication");
					return answered(readWithCliToken(server.url, token, variables), failures);
				}),
			readWithEnvironment: (variables: readonly TokenVariable[], named?: TokenVariable) =>
				Effect.suspend(() => {
					const from = named === undefined ? "" : ` and a Config naming ${named}`;
					story.tell(`a client built from an environment with ${variables.join(" and ") || "no token variable"}${from} reads pull request 1`);
					return answered(readWithEnvironment(server.url, variables, named));
				}),
			readWithMissingGh: () =>
				Effect.suspend(() => {
					story.tell("a client reads without token variables or an installed gh command");
					return answered(readWithCliToken(server.url, undefined, {}, false), failures);
				}),
			requests: () => Effect.sync(() => server.requests.map(({ method, path, status }) => `${method} ${path} ${status}`)),
			resourceOf: (path: string) => Effect.flatMap(GitHub, (service) => service.resource(path)).pipe(Effect.provide(context)),
			revalidations: () =>
				Effect.sync(() =>
					received((path) => path.startsWith("/repos/acme/widgets/pulls/")).map(({ headers }) => headers["if-none-match"] ?? "no ETag"),
				),
			search: () =>
				attempt(
					"the client searches issues with a private query",
					Effect.flatMap(GitHub, (service) => service.read(`/search/issues?q=${PRIVATE_QUERY}`)).pipe(
						Effect.flatMap((response) => response.decode(SearchResult)),
					),
				),
			searchCode: () =>
				attempt(
					"the client searches code",
					Effect.flatMap(GitHub, (service) => service.read("/search/code?q=widgets")).pipe(
						Effect.flatMap((response) => response.decode(SearchResult)),
					),
				),
			secondaryLimitStrikesAgain: () =>
				Effect.gen(function* () {
					story.tell("GitHub strikes the next read of pull request 1 with a message-only secondary rate limit");
					yield* server.scriptFault("pull", {
						kind: "status",
						reply: {
							body: { message: SECONDARY_LIMIT },
							headers: budgetHeaders("core", { limit: 5000, remaining: 40, reset: 3600 }),
							status: HttpStatus.fromLiteral("Forbidden"),
						},
					});
				}),
			spanNames: recording.names,
			timePasses: (duration: Duration.Input) =>
				Effect.suspend(() => {
					story.tell(`${duration} pass`);
					return TestClock.adjust(duration);
				}),
			tokenSeenIn: () => Effect.sync(() => seenIn(FIXTURE_TOKEN, recording, failures, ["failures", "logs", "spans"])),
			writeIssue: (method: "POST" | "PATCH", title: string) =>
				attempt(
					method === "POST" ? `the client opens an issue titled "${title}"` : `the client retitles issue 2 to "${title}"`,
					Effect.flatMap(GitHub, (service) =>
						service.write(method, method === "POST" ? "/repos/acme/widgets/issues" : "/repos/acme/widgets/issues/2", { title }),
					).pipe(Effect.flatMap((response) => response.decode(PullRequest))),
				),
		};
	},
});
