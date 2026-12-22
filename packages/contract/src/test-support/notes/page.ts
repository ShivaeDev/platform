import * as NodeWs from "@effect/platform-node/NodeWS";
import { type Context, Effect, Layer } from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type * as Reactivity from "effect/reactivity/Reactivity";
import { RpcClient, RpcSerialization } from "effect/rpc";
import * as Socket from "effect/socket/Socket";
import { watchHints } from "@shivaedev/test-kits/contract/testing.ts";
import { causeWords, errorWords } from "@shivaedev/test-story/server/answers.ts";
import { until } from "@shivaedev/test-story/server/until.ts";
import { LiveConnection } from "#automaticLive.ts";
import { makeClient } from "#makeClient.ts";
import { querySignals } from "#querySignals.ts";
import { socketIdentity } from "#rpcClient.ts";
import { Board } from "#test/notes/Board.ts";
import { Notes } from "#test/notes/Notes.ts";

const references = {
	"alice's notes": { payload: { owner: "alice" }, query: "of" },
	"bob's notes": { payload: { owner: "bob" }, query: "of" },
	"every note": { payload: undefined, query: "all" },
	"my notes": { payload: undefined, query: "mine" },
} as const;
export type Question = keyof typeof references;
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

export const openPage = Effect.fnUntraced(function* (url: string, person: string, door: Door) {
	const registry = yield* Effect.acquireRelease(
		Effect.sync(() => AtomRegistry.make()),
		(current) => Effect.sync(() => current.dispose()),
	);
	const webSocketConstructor = Layer.succeed(
		Socket.WebSocketConstructor,
		(address) => new NodeWs.WebSocket(address, { headers: { cookie: `person=${person}`, origin: url } }),
	);
	const made = makeClient(
		{ board: Board, notes: Notes },
		{
			...(door === "post" ? { protocol: posted(`${url}/rpc`, person) } : { webSocketConstructor }),
			registry,
			runtime: Atom.context(),
			url: `${url}/rpc`,
		},
	);
	const { notes } = made.api;
	const views = {
		"alice's notes": notes.of.query({ owner: "alice" }),
		"bob's notes": notes.of.query({ owner: "bob" }),
		"every note": notes.all.query(),
		"my notes": notes.mine.query(),
	};
	const shown = new Map<Question, string[]>();
	function run<A, E>(effect: Effect.Effect<A, E, Context.Service.Identifier<typeof made.Client> | Reactivity.Reactivity>) {
		return AtomRegistry.getResult(registry, made.runtime.atom(effect).pipe(Atom.setIdleTTL(0)));
	}
	registry.mount(made.runtime);
	registry.mount(notes[LiveConnection].status);
	return {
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
		// One subscription with several queries, as a client of the wire may send it. A bound client opens one for each.
		listens: (questions: readonly Question[]) =>
			Effect.flatMap(run(made.Client), (client) =>
				watchHints(client("notes.$changes", { queries: questions.map((question) => references[question]) })),
			),
		liveUpdates: Effect.sync(() => registry.get(notes[LiveConnection].status).connection),
		opens: Effect.fnUntraced(function* (question: Question) {
			const seen: string[] = [];
			shown.set(question, seen);
			yield* Effect.acquireRelease(
				Effect.sync(() => registry.subscribe(views[question], (result) => record(seen, result), { immediate: true })),
				(stop) => Effect.sync(stop),
			);
			yield* until(AtomRegistry.toStream(registry, views[question]), answered, { name: `${question} answered` });
		}),
		refreshes: (question: Question) => {
			const signals = querySignals(views[question]);
			const before = registry.get(signals).completed;
			registry.refresh(views[question]);
			return until(AtomRegistry.toStream(registry, signals), ({ completed }) => completed > before, { name: `${question} refreshed` });
		},
		shown: (question: Question) => Effect.map(run(made.sync), () => [...(shown.get(question) ?? [])]),
		signsIn: Effect.sync(() => registry.set(socketIdentity, person)),
		untilShows: (question: Question, words: string) =>
			until(AtomRegistry.toStream(registry, views[question]), (result) => wordsOf(result) === words, { name: `${question} shows ${words}` }),
		writes: (text: string) => run(notes.write.run({ text })),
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
