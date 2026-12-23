import { Cause, Context, Effect, Exit, Layer, Scope } from "effect";
import { HttpServer } from "effect/http";
import * as NetAddress from "effect/net/NetAddress";
import { moduleHandlers } from "@shivaedev/contract/moduleHandlers.ts";
import { BoundaryWording } from "@shivaedev/errors/BoundaryWording.ts";
import { authenticatedUserLayer } from "@shivaedev/identity/server/session.ts";
import { appHost } from "@shivaedev/server/appHost.ts";
import { logRecorder } from "@shivaedev/test-story/server/logRecorder.ts";
import { spanRecorder } from "@shivaedev/test-story/server/spanRecorder.ts";
import { builtPages } from "#test/notes/builtPages.ts";
import { Diary, Me } from "#test/notes/Diary.ts";
import type { notesInMemory } from "#test/notes/inMemory.ts";
import { Notes } from "#test/notes/Notes.ts";
import { people } from "#test/notes/people.ts";
import { NoteStore } from "#test/notes/Store.ts";
import { storeFaults } from "#test/notes/storeFaults.ts";

const BODY_LIMIT = 20_000;
const wording = { message: "The notes server broke. We have been told.", unavailable: "Your notes are out of reach. Try again in a minute." };

export type Forgettable = "notes.get" | "notes.remove";

export type NotesLayer<R = never> = Layer.Layer<Layer.Success<typeof notesInMemory>, unknown, R>;

export const openHost = Effect.fnUntraced(function* <R>(notes: NotesLayer<R>) {
	const faults = yield* storeFaults;
	const sessions = yield* people(faults);
	const recorder = yield* logRecorder;
	const spans = yield* spanRecorder;
	const site = yield* builtPages;
	const serves = Effect.fnUntraced(function* () {
		// One live server for the handlers and the host, because memoized Layers differ between the two.
		const kept = yield* Layer.build(notes);
		const store = Context.get(kept, NoteStore);
		const listens = Effect.fnUntraced(function* (build: string, on: number, forgets: readonly Forgettable[] = []) {
			yield* site.builds(build);
			const services = yield* Layer.build(
				appHost({
					assets: { root: site.root },
					config: { gracefulShutdownTimeout: "100 millis", maxBodySize: BODY_LIMIT, port: on },
					group: Notes.omit(...forgets).merge(Diary, Me),
					handlers: Layer.mergeAll(moduleHandlers(Notes), moduleHandlers(Diary), moduleHandlers(Me)).pipe(
						Layer.provide(Layer.succeed(BoundaryWording, wording)),
						Layer.provideMerge(authenticatedUserLayer()),
						Layer.provideMerge(sessions.coaching),
					),
					routes: sessions.routes,
					services: Layer.succeedContext(Context.add(kept, NoteStore, faults.faulty(store))),
					sessions: sessions.policy,
				}).pipe(Layer.provide([recorder.layer, spans.layer])),
			);
			const server = Context.get(services, HttpServer.HttpServer);
			if (!NetAddress.isInetAddress(server.address)) {
				return yield* Effect.die("Expected a TCP listener");
			}
			return server.address.port;
		});
		const running = { scope: yield* Scope.make() };
		yield* Effect.addFinalizer((exit) => Scope.close(running.scope, exit));
		const port = yield* Scope.provide(listens("first", 0), running.scope);
		// A deploy ends the host and all its connections, and starts the next build in its place.
		const deploys = Effect.fnUntraced(function* <E>(build: string, whileItIsDown: Effect.Effect<void, E>, forgets?: readonly Forgettable[]) {
			yield* Scope.close(running.scope, Exit.void);
			yield* whileItIsDown;
			running.scope = yield* Scope.make();
			yield* Effect.orDie(Scope.provide(listens(build, port, forgets), running.scope));
		});
		return { deploys, store, url: `http://127.0.0.1:${port}` };
	});
	const first = yield* serves();
	const browserErrors = Effect.sync(() =>
		recorder.logs
			.filter(({ annotations }) => annotations["browser.kind"] !== undefined)
			.map(({ annotations, cause }) => ({ message: Cause.prettyErrors(cause)[0]?.message, user: annotations["user.id"] })),
	);
	return { ...first, browserErrors, faults, people: sessions, phoneUrl: first.url, serves, spans };
});

export type Host = Effect.Success<ReturnType<typeof openHost>>;
