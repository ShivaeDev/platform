import { type Duration, Effect, Exit, Scope } from "effect";
import * as HttpStatus from "effect/http/HttpStatus";
import * as TestClock from "effect/testing/TestClock";
import { type FakeHttpRequest, type FakeHttpRequestRecord, fakeHttpService } from "#server/fakeHttpService.ts";
import { storyKit } from "#server/storyKit.ts";
import { until } from "#server/until.ts";
import { attempt } from "#test/attempt.ts";
import { httpClient } from "#test/httpClient.ts";

const API_KEY = { "x-api-key": "story-key" };
const INSTALLED = { authorization: "Bearer installation-token" };

function logged({ method, path, status }: FakeHttpRequestRecord) {
	return `${method} ${path} ${status}`;
}

export const fakeHttpApp = storyKit({
	clock: "test",
	*create() {
		const comments: string[] = [];
		const state = { title: "Draft" };
		const scope = yield* Scope.fork(yield* Scope.Scope);
		const service = yield* fakeHttpService({
			guard: ({ headers }) => headers["x-api-key"] === API_KEY["x-api-key"],
			routes: {
				broken: {
					path: "/broken",
					reply: () => {
						throw Object.assign(new Error("the fixture is missing"), { fixture: "pull 7" });
					},
				},
				comment: {
					method: "POST",
					path: "/pulls/:number/comments",
					reply: ({ body }) => {
						comments.push(body.toString());
						return { body: { stored: true }, status: HttpStatus.fromLiteral("Created") };
					},
				},
				contents: { path: "/contents/:path*", reply: ({ params }) => ({ body: params }) },
				installation: {
					guard: ({ headers }) => headers.authorization === INSTALLED.authorization,
					path: "/installation",
					reply: () => ({ body: { installed: true } }),
				},
				label: { method: "DELETE", path: "/labels/:name", reply: () => ({ status: HttpStatus.fromLiteral("NoContent") }) },
				logo: { path: "/logo", reply: () => ({ body: Uint8Array.from([0, 255, 128]), headers: { "content-type": "image/png" } }) },
				pull: { path: "/pulls/:number", reply: ({ params }) => ({ body: { number: params.number, title: state.title } }) },
				user: { path: "/users/:name", reply: ({ params }) => ({ body: { name: params.name } }) },
			},
		}).pipe(Effect.provideService(Scope.Scope, scope));
		return { comments, scope, service, state };
	},
	inspect: ({ service }) => service.requests.map(logged),
	name: "fake HTTP service",
	stages: [],
	verbs: ({ comments, scope, service, state }, story) => {
		service.narrate(story.tell);
		return {
			...httpClient(service.url, { ...API_KEY, ...INSTALLED }, story.tell),
			abandoned: (path: string) => service.untilAbandoned((request) => request.path === path, { name: `abandoned ${path}` }).pipe(Effect.map(logged)),
			closesService: () => attempt(Scope.close(scope, Exit.void)),
			comments: () => Effect.sync(() => [...comments]),
			completed: (path: string) =>
				until(service.completed, (request) => request.path === path, { name: `completed ${path}` }).pipe(Effect.map(logged)),
			hold: service.hold,
			opensServiceAt: (path: string) => attempt(Effect.scoped(fakeHttpService({ routes: { tree: { path, reply: () => ({}) } } }))),
			received: (path: string) => until(service.received, (request) => request.path === path, { name: `received ${path}` }).pipe(Effect.map(logged)),
			renamesPulls: (title: string) =>
				Effect.sync(() => {
					story.tell(`the pulls are renamed to ${title}`);
					state.title = title;
				}),
			requests: () => Effect.sync(() => service.requests.map(logged)),
			scriptFault: service.scriptFault,
			stall: service.stall,
			timePasses: (duration: Duration.Input) => {
				story.tell(`${String(duration)} pass`);
				return TestClock.adjust(duration);
			},
		};
	},
});

export function rateLimited({ params }: FakeHttpRequest, now: number) {
	return { body: { limited: params.number, until: now + 60_000 }, status: HttpStatus.fromLiteral("TooManyRequests") };
}
