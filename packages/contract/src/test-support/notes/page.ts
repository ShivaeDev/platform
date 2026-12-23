import { type Context, Effect, Layer } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type * as Reactivity from "effect/reactivity/Reactivity";
import { RpcClient, RpcSerialization } from "effect/rpc";
import { watchHints } from "@shivaedev/test-kits/contract/testing.ts";
import { causeWords, errorWords } from "@shivaedev/test-story/server/answers.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import { LiveConnection } from "#automaticLive.ts";
import { clientActivity, isClientIdle, isClientSettled } from "#clientActivity.ts";
import { makeClient } from "#makeClient.ts";
import { querySignals } from "#querySignals.ts";
import { socketIdentity } from "#rpcClient.ts";
import { runningCommands } from "#runningCommands.ts";
import { screenSync } from "#screenSync.ts";
import { commandSyncHeaders, streamSyncHeaders } from "#syncHeader.ts";
import { Journal } from "#test/journal/Journal.ts";
import { Board } from "#test/notes/Board.ts";
import { Notes } from "#test/notes/Notes.ts";
import type { Device } from "#test/notes/openDevice.ts";
import { pageViews, type Question, questions, type View } from "#test/notes/questions.ts";
import { Cabin } from "#test/trips/Cabin.ts";
import { TripsClient } from "#test/trips/Client.ts";

export type Door = "post" | "socket";

// What the person would read: the kind of failure and the sentence that came with it.
export function sentence(error: unknown) {
	return error instanceof Error && error.message !== "" ? `${errorWords(error)}: ${error.message}` : errorWords(error);
}

function posted(url: string, person: string) {
	return RpcClient.layerProtocolHttp({
		transformClient: (client) => HttpClient.mapRequest(client, HttpClientRequest.setHeader("cookie", `person=${person}`)),
		url,
	}).pipe(Layer.provide([FetchHttpClient.layer, RpcSerialization.layerNdjson]));
}

export const openPage = Effect.fnUntraced(function* (device: Device, url: string, person: string, door: Door) {
	const registry = yield* Effect.acquireRelease(
		Effect.sync(() => AtomRegistry.make()),
		(current) => Effect.sync(() => current.dispose()),
	);
	const made = makeClient(
		{ board: Board, cabin: Cabin, journal: Journal, notes: Notes, trips: TripsClient },
		{
			...(door === "post" ? { protocol: posted(`${url}/rpc`, person) } : { webSocketConstructor: device.webSocketConstructor }),
			runtime: device.runtime,
			url: `${url}/rpc`,
		},
	);
	const { cabin, journal, notes, trips } = made.api;
	const views = pageViews(made.api);
	function viewOf(view: View): Atom.Atom<AsyncResult.AsyncResult<string, unknown>> {
		return views[view];
	}
	const { paused, status } = notes[LiveConnection];
	const shown = new Map<View, string[]>();
	const stops = new Map<View, () => void>();
	function run<A, E>(effect: Effect.Effect<A, E, Context.Service.Identifier<typeof made.Client> | Reactivity.Reactivity>) {
		return AtomRegistry.getResult(registry, made.runtime.atom(effect).pipe(Atom.setIdleTTL(0)));
	}
	registry.mount(made.runtime);
	registry.mount(status);
	const startsOpening = Effect.fnUntraced(function* (view: View) {
		const seen: string[] = [];
		shown.set(view, seen);
		yield* Effect.acquireRelease(
			Effect.sync(() => registry.subscribe(viewOf(view), (result) => record(seen, result), { immediate: true })),
			(stop) => Effect.sync(stop),
		).pipe(Effect.map((stop) => stops.set(view, stop)));
	});
	return {
		activity: clientActivity(made),
		asks: (question: Question) =>
			run(
				Effect.flatMap(made.Client, (client): Effect.Effect<string, unknown> => {
					switch (question) {
						case "alice's notes":
							return client("notes.of", { owner: "alice" });
						case "bob's notes":
							return client("notes.of", { owner: "bob" });
						case "every note":
							return client("notes.all", undefined);
						case "my notes":
							return client("notes.mine", undefined);
					}
				}),
			),
		asksForBoard: () => run(Effect.flatMap(made.Client, (client) => client("board.read", undefined))),
		cabin,
		closes: Effect.sync(() => registry.dispose()),
		closesView: (view: View) => Effect.sync(() => stops.get(view)?.()),
		commandRuns: Effect.sync(() => registry.get(runningCommands)),
		device,
		journal,
		// One subscription with several queries, as a client of the wire may send it. A bound client opens one for each.
		listens: (asked: readonly Question[]) =>
			Effect.flatMap(run(made.Client), (client) =>
				watchHints(
					client("notes.$changes", { queries: asked.map((question) => questions[question]) }, { headers: streamSyncHeaders(`${person}-listens`) }),
				),
			),
		liveUpdates: Effect.sync(() => registry.get(status).connection),
		notes,
		opens: Effect.fnUntraced(function* (view: View) {
			yield* startsOpening(view);
			yield* until(AtomRegistry.toStream(registry, viewOf(view)), answered, { name: `${view} answered` });
		}),
		pauses: (pause: boolean) => registry.set(paused, pause),
		refreshes: (view: View) => {
			const signals = querySignals(viewOf(view));
			const before = registry.get(signals).completed;
			registry.refresh(viewOf(view));
			return until(AtomRegistry.toStream(registry, signals), ({ completed }) => completed > before, { name: `${view} refreshed` });
		},
		run,
		seen: (view: View) => Effect.sync(() => [...(shown.get(view) ?? [])]),
		sendsNumbered: (text: string, id: number) =>
			run(
				Effect.flatMap(made.Client, (client) =>
					client("notes.write", { texts: [text] }, { headers: commandSyncHeaders({ client: `${person}-listens`, id }) }),
				),
			),
		settles: until(clientActivity(made), (state) => isClientSettled(state) && isClientIdle(state), { name: "a page that has nothing left to do" }),
		signsIn: Effect.sync(() => registry.set(socketIdentity, person)),
		startsOpening,
		sync: screenSync(made, registry),
		trips,
		untilHeldBack: (count: number) =>
			until(AtomRegistry.toStream(registry, status), ({ pending }) => pending >= count, { name: `${count} updates held back` }),
		untilShows: (view: View, words: string) =>
			until(AtomRegistry.toStream(registry, viewOf(view)), (result) => wordsOf(result) === words, { name: `${view} shows ${words}` }),
	};
});

export type Page = Effect.Success<ReturnType<typeof openPage>>;

function answered(result: AsyncResult.AsyncResult<string, unknown>) {
	return !(AsyncResult.isInitial(result) || result.waiting);
}

function wordsOf(result: AsyncResult.AsyncResult<string, unknown>) {
	if (!answered(result) || AsyncResult.isInitial(result)) {
		return undefined;
	}
	return AsyncResult.isSuccess(result) ? result.value : causeWords(result.cause, sentence);
}

function record(seen: string[], result: AsyncResult.AsyncResult<string, unknown>) {
	const words = wordsOf(result);
	if (words !== undefined && words !== seen.at(-1)) {
		seen.push(words);
	}
}
