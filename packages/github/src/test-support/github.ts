import { type Duration, Effect, Fiber, Schema } from "effect";
import * as TestClock from "effect/testing/TestClock";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { passes, untilTimer } from "@shivaedev/test-story/server/watchedClock.ts";
import { accountVerbs } from "#test/accountVerbs.ts";
import type { Resource } from "#test/budgets.ts";
import { type Call, calls, PullRequest, type TypedRead, typedReads } from "#test/calls.ts";
import { acting, createEngine, type Engine } from "#test/engine.ts";
import { REPOSITORY } from "#test/fakeGitHub.ts";
import { repositoryVerbs } from "#test/repositoryVerbs.ts";
import { PRIVATE_QUERY, secretsSeen, warnings } from "#test/secrets.ts";

const SearchResult = Schema.Struct({ totalCount: Schema.Number }).pipe(Schema.encodeKeys({ totalCount: "total_count" }));
const SECONDARY_LIMIT = "You have exceeded a secondary rate limit. Please wait a few minutes before you try again.";
const EXCHANGE = /\/access_tokens /u;

function sent({ credentialOf, server }: Engine) {
	return server.requests.map((request) => `${request.method} ${request.path} ${request.status} with ${credentialOf(request)}`);
}

export const github = storyKit({
	*create() {
		return yield* createEngine();
	},
	inspect: (engine) => sent(engine),
	name: "GitHub",
	stages: ["caller", "github"],
	verbs: (engine, story) => {
		const { recording, server, state } = engine;
		server.narrate(story.tell);
		const act = acting(engine, story.tell);
		function call(kind: Call) {
			return act.withClient<unknown, unknown, never>(`the client makes a ${kind} call`, calls[kind]);
		}
		return {
			...accountVerbs(engine, act, story.tell),
			...repositoryVerbs(engine, act, story.tell),
			call,
			callsSent: () => Effect.sync(() => sent(engine).filter((request) => !EXCHANGE.test(request))),
			connectionReleased: (path: string) =>
				server.untilAbandoned((request) => request.path === path, { name: `connection of ${path} released` }).pipe(Effect.as("released")),
			limitStrikes: () => {
				story.tell("GitHub meets the next read with a limit that names no time");
				return server.scriptFault("pull", { kind: "status", reply: { body: { message: SECONDARY_LIMIT }, status: 403 } });
			},
			read: () => call("read"),
			readTogether: (readers: number) =>
				Effect.all(
					Array.from({ length: readers }, () => call("read")),
					{ concurrency: "unbounded" },
				),
			readTyped: (kind: TypedRead) => act.withClient<unknown, unknown, never>(`the client reads the ${kind}`, typedReads[kind]),
			readUnfinished: () =>
				Effect.gen(function* () {
					story.tell("GitHub starts to answer the client's first read and never finishes");
					yield* server.stall("pull");
					const reading = yield* Effect.forkChild(call("read"));
					// The token exchange and the read each start one timer for their headers and one for their body.
					yield* Effect.repeat(untilTimer("30 seconds"), { times: 3 });
					return yield* passes("30 seconds", Fiber.join(reading));
				}),
			readWhile: (trouble: "dropped" | "reset" | "silent") =>
				Effect.gen(function* () {
					story.tell(`GitHub is ${trouble} when the client reads`);
					if (trouble !== "silent") {
						yield* server.scriptFault("pull", { kind: trouble === "dropped" ? "drop" : "reset" });
						return yield* call("read");
					}
					const silence = yield* server.hold("pull");
					const reading = yield* Effect.forkChild(call("read"));
					yield* silence.waiting;
					const answer = yield* passes("30 seconds", Fiber.join(reading));
					yield* silence.release;
					return answer;
				}),
			readWithin: (byteLimit: number) =>
				act.withClient(`the client reads pull request 1 and takes at most ${byteLimit} bytes`, (service) =>
					service.read(`${REPOSITORY}/pulls/1`, byteLimit).pipe(Effect.flatMap((response) => response.decode(PullRequest))),
				),
			readWithPrivateQuery: () =>
				act.withClient("the client reads pull request 1 with a private query", (service) =>
					service.read(`${REPOSITORY}/pulls/1?ref=${PRIVATE_QUERY}`).pipe(Effect.flatMap((response) => response.decode(PullRequest))),
				),
			requests: () => Effect.sync(() => sent(engine)),
			search: () =>
				act.withClient("the client searches issues", (service) =>
					service.read(`/search/issues?q=${PRIVATE_QUERY}`).pipe(
						Effect.flatMap((response) => response.decode(SearchResult)),
						Effect.map((result) => `${result.totalCount} found`),
					),
				),
			secretsSeen: () => Effect.sync(() => secretsSeen(engine, recording)),
			spanNames: () => Effect.sync(() => recording.spans.map(({ name }) => name)),
			spend: (resource: Resource, until: number) =>
				Effect.sync(() => {
					story.tell(`the ${resource} budget is spent`);
					state.budgets.exhaust(resource, until);
				}),
			timePasses: (duration: Duration.Input) => {
				story.tell(`${duration} pass`);
				return TestClock.adjust(duration);
			},
			warnings: () => Effect.sync(() => warnings(recording)),
		};
	},
});
