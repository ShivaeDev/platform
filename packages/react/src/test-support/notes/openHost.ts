import { Cause, Context, Effect, Layer } from "effect";
import { HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import * as Reactivity from "effect/reactivity/Reactivity";
import { liveServerLayer } from "@shivaedev/contract/live-server/layer.ts";
import { moduleHandlers } from "@shivaedev/contract/moduleHandlers.ts";
import { BoundaryWording } from "@shivaedev/errors/BoundaryWording.ts";
import { authenticatedUserLayer } from "@shivaedev/identity/server/session.ts";
import { appHost } from "@shivaedev/server/appHost.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { memoryStore } from "#test/notes/memoryStore.ts";
import { Notes } from "#test/notes/Notes.ts";
import { people } from "#test/notes/people.ts";
import { NoteStore } from "#test/notes/Store.ts";
import { storeFaults } from "#test/notes/storeFaults.ts";

const BODY_LIMIT = 20_000;
const wording = { message: "The notes server broke. We have been told.", unavailable: "Your notes are out of reach. Try again in a minute." };

export const openHost = Effect.gen(function* () {
	const reactivity = yield* Reactivity.make;
	const store = yield* Effect.provideService(memoryStore, Reactivity.Reactivity, reactivity);
	const faults = yield* storeFaults;
	const sessions = yield* people(faults);
	const recorder = yield* logRecorder;
	// One live server for the handlers and the host, because memoized Layers differ between the two.
	const live = yield* Layer.build(liveServerLayer).pipe(Effect.provideService(Reactivity.Reactivity, reactivity));
	const services = yield* Layer.build(
		appHost({
			browserErrors: { includeUserId: true, log: true },
			config: { maxBodySize: BODY_LIMIT, port: 0 },
			group: Notes,
			handlers: moduleHandlers(Notes).pipe(
				Layer.provide([Layer.succeed(NoteStore, faults.faulty(store)), Layer.succeed(BoundaryWording, wording)]),
				Layer.provideMerge(authenticatedUserLayer()),
			),
			routes: sessions.routes,
			services: Layer.merge(Layer.succeedContext(live), Layer.succeed(Reactivity.Reactivity, reactivity)),
			sessions: sessions.policy,
		}).pipe(Layer.provide(recorder.layer)),
	);
	const server = Context.get(services, HttpServer.HttpServer);
	if (!NetAddress.isInetAddress(server.address)) {
		return yield* Effect.die("Expected a TCP listener");
	}
	// What an operator of the app reads about the errors in people's browsers.
	const browserErrors = Effect.sync(() =>
		recorder.logs
			.filter(({ annotations }) => annotations["browser.kind"] !== undefined)
			.map(({ annotations, cause }) => ({ message: Cause.prettyErrors(cause)[0]?.message, user: annotations["user.id"] })),
	);
	return { browserErrors, faults, people: sessions, store, url: `http://127.0.0.1:${server.address.port}` };
});

export type Host = Effect.Success<typeof openHost>;
